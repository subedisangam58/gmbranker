from app.database.models.scan import Comparison
from collections import defaultdict
from datetime import date, datetime, timedelta
from statistics import mean
from sqlalchemy import select
from app.database.models import Ranking, Report, Business, Keyword
from app.algorithms.linear_regression import forecast
from app.algorithms.moving_average import moving_average


def average(values):
    values = [v for v in values if v is not None]
    return round(mean(values), 4) if values else None


def daily(rows):
    # Keep only the latest complete observation set for each keyword and date.
    groups = defaultdict(list)
    for row in rows:
        groups[row.rank_date, row.keyword_id].append(row)
    days = defaultdict(list)
    for (day, _), points in groups.items():
        latest = max(p.scan_id or 0 for p in points)
        days[day].extend(p for p in points if (p.scan_id or 0) == latest)
    return dict(sorted(days.items()))


def summarize(rows):
    days = daily(rows)
    points = [p for group in days.values() for p in group]
    ranks = {d: average(p.rank for p in group) for d, group in days.items()}
    return dict(average_rank=average(p.rank for p in points),
                samples=len(points), ranked=sum(p.rank is not None for p in points),
                coverage=average(int(p.rank is not None) for p in points),
                legacy_samples=any(p.scan_id is None for p in points),
                days=[d.isoformat() for d in days], daily_rank=list(ranks.values()),
                visibility_trend=[average(p.visibility_score for p in group) for group in days.values()],
                moving_average=[round(float(v), 3) for v in moving_average(
                    [v for v in ranks.values() if v is not None], window=3)] if sum(v is not None for v in ranks.values()) >= 3 else [],
                prediction=forecast(ranks))


class ReportService:
    async def generate_business_report(self, business_id, db, start=None, end=None, keyword_id=None):
        end = end or date.today()
        start = start or end - timedelta(days=29)
        previous = start - (end - start) - timedelta(days=1)
        query = select(Ranking).where(Ranking.business_id == business_id,
                                      Ranking.rank_date.between(previous, end))
        if keyword_id:
            query = query.where(Ranking.keyword_id == keyword_id)
        else:
            query = query.join(Keyword).where(~Keyword.archived)
        rows = (await db.scalars(query)).all()
        current = [r for r in rows if r.rank_date >= start]
        prior = summarize([r for r in rows if r.rank_date < start])
        business = await db.get(Business, business_id)
        keywords = (await db.scalars(select(Keyword).where(Keyword.business_id == business_id))).all()
        by_keyword = defaultdict(list)
        for r in current:
            by_keyword[r.keyword_id].append(r)
        comparison = await db.scalar(select(Comparison).where(Comparison.business_id == business_id,
            Comparison.created_at >= start, Comparison.created_at < end + timedelta(days=1))
            .order_by(Comparison.id.desc()).limit(1))
        snapshot = dict(keyword=comparison.keyword, radius=comparison.radius,
                        date=comparison.created_at.isoformat(), results=comparison.results) if comparison else None
        return dict(competitor_snapshot=snapshot, version=2, business_id=business_id, business=business.name,
                    generated_at=datetime.utcnow().isoformat() + "Z",
                    start=start.isoformat(), end=end.isoformat(),
                    previous_average=prior["average_rank"], previous_coverage=prior["coverage"],
                    keywords={k.text: average(r.rank for group in daily(by_keyword[k.id]).values() for r in group)
                              for k in keywords if (not keyword_id and not k.archived) or k.id == keyword_id},
                    **summarize(current))

    async def save_report(self, business_id, report_data, db):
        report = Report(business_id=business_id, report_type="period",
                        title=f"{report_data['business'][:200]} · {report_data['start']} – {report_data['end']}",
                        data=report_data)
        db.add(report)
        await db.commit()
        await db.refresh(report)
        return report

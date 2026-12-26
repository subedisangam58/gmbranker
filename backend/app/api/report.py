# app/api/report.py
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database.database import get_db
from app.database.models import Business, Report
from app.database.schemas.report import ReportResponse, ReportCreate
from app.services.report_service import ReportService
from app.api.business import get_current_user

router = APIRouter(prefix="/reports", tags=["reports"])

@router.post("/", response_model=ReportResponse)
async def generate_report(
    data: ReportCreate,
    current_user=Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    business = await db.get(Business, data.business_id)
    if not business or business.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Business not found")
    service = ReportService()
    if data.start and data.end and data.start > data.end:
        raise HTTPException(422, "Invalid date range")
    result = await service.generate_business_report(data.business_id, db, data.start, data.end, data.keyword_id)
    return await service.save_report(data.business_id, result, db)


@router.delete("/{report_id}")
async def delete_report(report_id: int, current_user=Depends(get_current_user), db=Depends(get_db)):
    report = await db.scalar(select(Report).join(Business).where(
        Report.id == report_id, Business.user_id == current_user.id))
    if not report:
        raise HTTPException(404, "Report not found")
    await db.delete(report)
    await db.commit()
    return {"deleted": True}


@router.get("/", response_model=list[ReportResponse])
async def list_reports(current_user=Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    # Get all reports for user's businesses
    business_ids = await db.execute(select(Business.id).where(Business.user_id == current_user.id))
    business_ids = [row[0] for row in business_ids]
    if not business_ids:
        return []
    result = await db.execute(select(Report).where(Report.business_id.in_(business_ids)).order_by(Report.id.desc()))
    return result.scalars().all()

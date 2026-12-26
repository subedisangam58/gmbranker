import asyncio
import smtplib
import ssl
from email.message import EmailMessage
from sqlalchemy import select, func
from app.database.models import User, Ranking
from app.core.config import settings


def send(address, subject, body):
    message = EmailMessage()
    message["From"], message["To"], message["Subject"] = settings.SMTP_USER, address, subject
    message.set_content(body)
    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT or 587, timeout=20) as smtp:
        smtp.starttls(context=ssl.create_default_context())
        smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        smtp.send_message(message)


async def notify_change(db, business, scan_id):
    user = await db.get(User, business.user_id)
    if not user.is_active or not (user.preferences or {}).get("emailNotifications"):
        return
    scores = (await db.scalars(select(func.avg(Ranking.visibility_score)).where(
        Ranking.business_id == business.id, Ranking.scan_id <= scan_id).group_by(Ranking.scan_id)
        .order_by(Ranking.scan_id.desc()).limit(2))).all()
    if len(scores) == 2 and round(scores[0], 3) != round(scores[1], 3):
        await asyncio.to_thread(send, user.email, "Visibility changed",
            f"{business.name} visibility changed from {scores[1]:.1%} to {scores[0]:.1%}.")

"""
Notification service — SMS, email, and in-app push notifications.
"""
import random
import string
from typing import Optional
import structlog

from app.core.config import settings
from app.core.redis import get_redis

logger = structlog.get_logger(__name__)


class NotificationService:
    """Sends notifications via SMS (Twilio), Email (SendGrid), and in-app."""

    @staticmethod
    async def send_phone_otp(user_id: str, phone: str) -> None:
        """Generate and send OTP to phone number."""
        otp = "".join(random.choices(string.digits, k=6))
        redis = await get_redis()

        # Store OTP with 10-minute expiry
        await redis.setex(f"otp:{phone}", 600, otp)

        if settings.TWILIO_ACCOUNT_SID:
            try:
                from twilio.rest import Client
                client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
                client.messages.create(
                    body=f"Your Timret verification code is: {otp}. Valid for 10 minutes.",
                    from_=settings.TWILIO_PHONE_NUMBER,
                    to=phone,
                )
                logger.info("OTP sent via SMS", phone=phone)
            except Exception as e:
                logger.error("SMS failed", phone=phone, error=str(e))
        else:
            # Dev mode: log OTP
            logger.info("DEV MODE OTP", phone=phone, otp=otp)

    @staticmethod
    async def send_welcome_email(user_id: str, email: str, name: str) -> None:
        """Send welcome email to new user."""
        if not settings.SENDGRID_API_KEY or not email:
            return
        try:
            from sendgrid import SendGridAPIClient
            from sendgrid.helpers.mail import Mail
            message = Mail(
                from_email=settings.EMAIL_FROM,
                to_emails=email,
                subject="Welcome to Timret — ጥምርት",
                html_content=f"""
                <h2>Welcome to Timret, {name}!</h2>
                <p>We're excited to help you find your life partner.</p>
                <p>Complete your profile to start receiving matches.</p>
                """,
            )
            sg = SendGridAPIClient(settings.SENDGRID_API_KEY)
            sg.send(message)
        except Exception as e:
            logger.error("Welcome email failed", error=str(e))

    @staticmethod
    async def notify_new_interest(
        sender, receiver_id: str, is_mutual: bool
    ) -> None:
        """Notify user they received an interest."""
        from app.websockets.manager import manager
        msg = {
            "type": "notification",
            "data": {
                "notification_type": "mutual_match" if is_mutual else "new_interest",
                "title": "Mutual Match! 🎉" if is_mutual else "New Interest",
                "body": f"You have a new mutual match!"
                if is_mutual
                else f"Someone is interested in you",
                "sender_id": str(sender.id),
            },
        }
        await manager.send_to_user(receiver_id, msg)

    @staticmethod
    async def notify_interest_accepted(
        receiver, sender_id: str, conversation_id: str
    ) -> None:
        """Notify user that their interest was accepted."""
        from app.websockets.manager import manager
        await manager.send_to_user(
            sender_id,
            {
                "type": "notification",
                "data": {
                    "notification_type": "interest_accepted",
                    "title": "Interest Accepted! 💬",
                    "body": "Your interest was accepted. You can now chat!",
                    "conversation_id": conversation_id,
                },
            },
        )

    @staticmethod
    async def notify_virtual_gift(sender, receiver_id: str, gift_name: str) -> None:
        """Notify user they received a virtual gift."""
        from app.websockets.manager import manager
        sender_name = (
            sender.profile.display_name or sender.profile.first_name
            if sender.profile else "Someone"
        )
        await manager.send_to_user(
            receiver_id,
            {
                "type": "notification",
                "data": {
                    "notification_type": "virtual_gift",
                    "title": f"You received a {gift_name}! 🎁",
                    "body": f"{sender_name} sent you a {gift_name}",
                    "sender_id": str(sender.id),
                },
            },
        )

    @staticmethod
    async def notify_success_story(user_a_id: str, user_b_id: str) -> None:
        """Congratulate both users on their relationship."""
        from app.websockets.manager import manager
        msg = {
            "type": "notification",
            "data": {
                "notification_type": "success_story",
                "title": "Congratulations! 🎊",
                "body": "We're so happy for you both! Would you like to share your story?",
            },
        }
        await manager.send_to_user(user_a_id, msg)
        await manager.send_to_user(user_b_id, msg)

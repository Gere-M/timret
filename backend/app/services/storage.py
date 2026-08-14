"""
Storage service — saves files to local disk in development.
In production switch AWS_ACCESS_KEY_ID to use S3.
"""
import uuid
from pathlib import Path
import structlog

from app.core.config import settings

logger = structlog.get_logger(__name__)

UPLOAD_DIR = Path("./uploads")


class StorageService:

    async def upload_profile_photo(self, user_id: str, content: bytes, content_type: str) -> str:
        ext = content_type.split("/")[-1].replace("jpeg", "jpg")
        filename = f"{uuid.uuid4()}.{ext}"
        folder = UPLOAD_DIR / "profiles" / user_id
        folder.mkdir(parents=True, exist_ok=True)
        path = folder / filename
        path.write_bytes(content)
        url = f"/uploads/profiles/{user_id}/{filename}"
        logger.info("Photo saved", url=url)
        return url

    async def upload_voice_note(self, user_id: str, content: bytes, content_type: str) -> str:
        ext = content_type.split("/")[-1]
        filename = f"{uuid.uuid4()}.{ext}"
        folder = UPLOAD_DIR / "voice" / user_id
        folder.mkdir(parents=True, exist_ok=True)
        path = folder / filename
        path.write_bytes(content)
        return f"/uploads/voice/{user_id}/{filename}"

    async def upload_verification_document(self, user_id: str, content: bytes, content_type: str) -> str:
        ext = content_type.split("/")[-1]
        filename = f"{uuid.uuid4()}.{ext}"
        folder = UPLOAD_DIR / "verifications" / user_id
        folder.mkdir(parents=True, exist_ok=True)
        path = folder / filename
        path.write_bytes(content)
        return f"/uploads/verifications/{user_id}/{filename}"

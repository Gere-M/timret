"""
Profile routes — 8-step profile wizard, photo upload, profile retrieval.
"""
import uuid
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.core.config import settings
from app.api.middleware.auth import get_current_active_user
from app.models.user import User
from app.models.profile import Profile, PartnerRequirements, ProfileCompletionStep
from app.schemas.profile import (
    Step1BasicInfo, Step2Physical, Step3Religion, Step4Family,
    Step5Education, Step6Lifestyle, Step7Personality, Step8Requirements,
    ProfileResponse, ProfileDetailResponse,
)
from app.services.profile import ProfileService
from app.services.storage import StorageService

logger = logging.getLogger("timret.profiles")
router = APIRouter(prefix="/profiles", tags=["Profiles"])


async def get_or_create_profile(user: User, db: AsyncSession) -> Profile:
    result = await db.execute(select(Profile).where(Profile.user_id == user.id))
    profile = result.scalar_one_or_none()
    if not profile:
        profile = Profile(user_id=user.id)
        db.add(profile)
        await db.flush()
    return profile


@router.get("/me", response_model=ProfileDetailResponse, summary="Get my profile")
async def get_my_profile(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Profile).where(Profile.user_id == current_user.id))
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return ProfileDetailResponse.model_validate(profile)


@router.put("/me/step/1", response_model=ProfileResponse, summary="Save basic info")
async def save_step1(
    data: Step1BasicInfo,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        profile = await get_or_create_profile(current_user, db)
        service = ProfileService(db)
        profile = await service.update_step1(profile, data)
        return ProfileResponse.model_validate(profile)
    except Exception as e:
        logger.exception("step1 error: %s", e)
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/me/step/2", response_model=ProfileResponse, summary="Save physical info")
async def save_step2(
    data: Step2Physical,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        profile = await get_or_create_profile(current_user, db)
        service = ProfileService(db)
        profile = await service.update_step2(profile, data)
        return ProfileResponse.model_validate(profile)
    except Exception as e:
        logger.exception("step2 error: %s", e)
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/me/step/3", response_model=ProfileResponse, summary="Save religion & culture")
async def save_step3(
    data: Step3Religion,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        profile = await get_or_create_profile(current_user, db)
        service = ProfileService(db)
        profile = await service.update_step3(profile, data)
        return ProfileResponse.model_validate(profile)
    except Exception as e:
        logger.exception("step3 error: %s", e)
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/me/step/4", response_model=ProfileResponse, summary="Save family background")
async def save_step4(
    data: Step4Family,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        profile = await get_or_create_profile(current_user, db)
        service = ProfileService(db)
        profile = await service.update_step4(profile, data)
        return ProfileResponse.model_validate(profile)
    except Exception as e:
        logger.exception("step4 error: %s", e)
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/me/step/5", response_model=ProfileResponse, summary="Save education & career")
async def save_step5(
    data: Step5Education,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        profile = await get_or_create_profile(current_user, db)
        service = ProfileService(db)
        profile = await service.update_step5(profile, data)
        return ProfileResponse.model_validate(profile)
    except Exception as e:
        logger.exception("step5 error: %s", e)
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/me/step/6", response_model=ProfileResponse, summary="Save lifestyle")
async def save_step6(
    data: Step6Lifestyle,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        profile = await get_or_create_profile(current_user, db)
        service = ProfileService(db)
        profile = await service.update_step6(profile, data)
        return ProfileResponse.model_validate(profile)
    except Exception as e:
        logger.exception("step6 error: %s", e)
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/me/step/7", response_model=ProfileResponse, summary="Save personality & values")
async def save_step7(
    data: Step7Personality,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        profile = await get_or_create_profile(current_user, db)
        service = ProfileService(db)
        profile = await service.update_step7(profile, data)
        return ProfileResponse.model_validate(profile)
    except Exception as e:
        logger.exception("step7 error: %s", e)
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/me/step/8", response_model=ProfileResponse, summary="Save partner requirements")
async def save_step8(
    data: Step8Requirements,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    try:
        profile = await get_or_create_profile(current_user, db)
        service = ProfileService(db)
        profile = await service.update_step8(profile, data)
        if profile.is_complete:
            logger.info("Profile complete for user %s", str(current_user.id))
        return ProfileResponse.model_validate(profile)
    except Exception as e:
        logger.exception("step8 error: %s", e)
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/me/photos", status_code=status.HTTP_201_CREATED, summary="Upload profile photo")
async def upload_photo(
    file: UploadFile = File(...),
    is_primary: bool = False,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    if file.content_type not in settings.ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=400, detail="File type not allowed")
    content = await file.read()
    if len(content) > settings.MAX_FILE_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large")
    profile = await get_or_create_profile(current_user, db)
    gallery = profile.photo_gallery or []
    if len(gallery) >= settings.MAX_PROFILE_PHOTOS:
        raise HTTPException(status_code=400, detail="Maximum photos reached")
    storage = StorageService()
    photo_url = await storage.upload_profile_photo(
        user_id=str(current_user.id), content=content, content_type=file.content_type,
    )
    gallery.append(photo_url)
    profile.photo_gallery = gallery
    if is_primary or not profile.profile_photo_url:
        profile.profile_photo_url = photo_url
    return {"photo_url": photo_url, "is_primary": is_primary}


@router.delete("/me/photos/{photo_index}", summary="Delete a profile photo")
async def delete_photo(
    photo_index: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Profile).where(Profile.user_id == current_user.id))
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    gallery = profile.photo_gallery or []
    if photo_index < 0 or photo_index >= len(gallery):
        raise HTTPException(status_code=400, detail="Invalid photo index")
    removed_url = gallery.pop(photo_index)
    profile.photo_gallery = gallery
    if profile.profile_photo_url == removed_url:
        profile.profile_photo_url = gallery[0] if gallery else None
    return {"message": "Photo deleted"}


@router.get("/{user_id}", response_model=ProfileResponse, summary="View another user's profile")
async def get_public_profile(
    user_id: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Profile).where(Profile.user_id == uuid.UUID(user_id)))
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return ProfileResponse.model_validate(profile)

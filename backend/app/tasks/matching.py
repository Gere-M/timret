"""
Celery background tasks for AI match computation.
Runs nightly and on profile completion.
"""
from celery import Celery
import structlog

from app.core.config import settings

logger = structlog.get_logger(__name__)

celery_app = Celery(
    "timret",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
)
celery_app.conf.task_serializer = "json"
celery_app.conf.result_serializer = "json"
celery_app.conf.accept_content = ["json"]
celery_app.conf.timezone = "Africa/Addis_Ababa"


@celery_app.task(bind=True, max_retries=3, default_retry_delay=60)
def compute_matches_for_user(self, user_id: str):
    """
    Compute AI matches for a single user.
    Called when profile is completed.
    """
    import asyncio
    from app.core.database import AsyncSessionLocal
    from app.matching.engine import MatchingEngine
    from app.models.user import User
    from app.models.match import Match
    from sqlalchemy import select
    from datetime import datetime, timezone

    async def _run():
        engine = MatchingEngine()
        async with AsyncSessionLocal() as db:
            result = await db.execute(select(User).where(User.id == user_id))
            user = result.scalar_one_or_none()
            if not user or not user.profile or not user.profile.is_complete:
                return

            profile_a = _profile_to_dict(user.profile)
            requirements_a = _requirements_to_dict(user.profile.requirements)

            # Get all potential candidates
            from app.models.profile import Profile, Gender
            gender_filter = (
                Gender.FEMALE if user.profile.gender == Gender.MALE else Gender.MALE
            )
            candidates = await db.execute(
                select(User).join(User.profile).where(
                    User.id != user.id,
                    User.profile_approved.is_(True),
                    Profile.is_complete.is_(True),
                    Profile.gender == gender_filter,
                )
            )

            matches_created = 0
            for candidate in candidates.scalars().all():
                if not candidate.profile or not candidate.profile.requirements:
                    continue

                profile_b = _profile_to_dict(candidate.profile)
                requirements_b = _requirements_to_dict(candidate.profile.requirements)

                result_match = await engine.compute_match(
                    profile_a=profile_a,
                    requirements_a=requirements_a,
                    profile_b=profile_b,
                    requirements_b=requirements_b,
                )

                if result_match and result_match["total_score"] >= settings.MATCH_SCORE_THRESHOLD:
                    existing = await db.execute(
                        select(Match).where(
                            ((Match.user_a_id == user.id) & (Match.user_b_id == candidate.id)) |
                            ((Match.user_a_id == candidate.id) & (Match.user_b_id == user.id))
                        )
                    )
                    if existing.scalar_one_or_none():
                        continue

                    match = Match(
                        user_a_id=user.id,
                        user_b_id=candidate.id,
                        computed_at=datetime.now(timezone.utc),
                        **result_match,
                    )
                    db.add(match)
                    matches_created += 1

            await db.commit()
            logger.info("Matches computed", user_id=user_id, count=matches_created)

    try:
        asyncio.run(_run())
    except Exception as exc:
        logger.error("Match computation failed", user_id=user_id, error=str(exc))
        raise self.retry(exc=exc)


def _profile_to_dict(profile) -> dict:
    return {
        "user_id": str(profile.user_id),
        "gender": profile.gender.value if profile.gender else None,
        "age": profile.age,
        "city": profile.city,
        "region": profile.region,
        "country": profile.country,
        "religion": profile.religion.value if profile.religion else None,
        "religious_practice": profile.religious_practice.value
        if profile.religious_practice else None,
        "ethnic_group": profile.ethnic_group.value if profile.ethnic_group else None,
        "education_level": profile.education_level.value if profile.education_level else None,
        "profession": profile.profession,
        "smoking": profile.smoking.value if profile.smoking else "no",
        "alcohol": profile.alcohol.value if profile.alcohol else "no",
        "observes_fasting": profile.observes_fasting,
        "core_values": profile.core_values or [],
        "hobbies": profile.hobbies or [],
        "relationship_goal": profile.relationship_goal.value
        if profile.relationship_goal else None,
        "wants_children": profile.wants_children,
        "personality_scores": profile.personality_scores or {},
        "bio": profile.bio,
        "embedding_id": profile.embedding_id,
    }


def _requirements_to_dict(requirements) -> dict:
    if not requirements:
        return {}
    return {
        "min_age": requirements.min_age,
        "max_age": requirements.max_age,
        "required_religion": requirements.required_religion or [],
        "preferred_ethnic_groups": requirements.preferred_ethnic_groups or [],
        "preferred_locations": requirements.preferred_locations or [],
        "acceptable_marital_status": requirements.acceptable_marital_status or [],
        "children_dealbreaker": requirements.children_dealbreaker,
        "smoking_dealbreaker": requirements.smoking_dealbreaker,
        "alcohol_dealbreaker": requirements.alcohol_dealbreaker,
        "preferred_personality_traits": requirements.preferred_personality_traits or [],
        "religion_weight": requirements.religion_weight,
        "location_weight": requirements.location_weight,
        "education_weight": requirements.education_weight,
        "lifestyle_weight": requirements.lifestyle_weight,
        "personality_weight": requirements.personality_weight,
    }

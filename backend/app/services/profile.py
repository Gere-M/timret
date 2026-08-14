"""
Profile service — handles all 8 wizard steps and completion tracking.
"""
from datetime import datetime
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
import structlog

from app.models.profile import (
    Profile, PartnerRequirements, ProfileCompletionStep,
    Gender, Religion, ReligiousPractice, EthnicGroup, EducationLevel,
    EmploymentStatus, MaritalStatus, FamilyType, FamilyInvolvement,
    RelationshipGoal, BodyType, SmokingStatus, AlcoholStatus, IncomeRange,
)
from app.schemas.profile import (
    Step1BasicInfo, Step2Physical, Step3Religion, Step4Family,
    Step5Education, Step6Lifestyle, Step7Personality, Step8Requirements,
)

logger = structlog.get_logger(__name__)

COMPLETION_WEIGHTS = {
    ProfileCompletionStep.BASIC: 15,
    ProfileCompletionStep.PHYSICAL: 10,
    ProfileCompletionStep.RELIGION: 15,
    ProfileCompletionStep.FAMILY: 10,
    ProfileCompletionStep.EDUCATION: 15,
    ProfileCompletionStep.LIFESTYLE: 10,
    ProfileCompletionStep.PERSONALITY: 15,
    ProfileCompletionStep.REQUIREMENTS: 10,
}


class ProfileService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def update_step1(self, profile: Profile, data: Step1BasicInfo) -> Profile:
        profile.first_name = data.first_name
        profile.last_name = data.last_name
        profile.display_name = data.display_name
        profile.gender = Gender(data.gender)
        profile.date_of_birth = data.date_of_birth
        profile.nationality = data.nationality
        profile.country = data.country
        profile.region = data.region
        profile.city = data.city
        profile.languages = data.languages
        profile.bio = data.bio

        # Compute age from DOB
        if data.date_of_birth:
            try:
                from datetime import date
                dob = datetime.strptime(data.date_of_birth, "%Y-%m-%d").date()
                today = date.today()
                profile.age = (
                    today.year - dob.year -
                    ((today.month, today.day) < (dob.month, dob.day))
                )
            except Exception:
                pass

        self._advance_step(profile, ProfileCompletionStep.BASIC)
        self._update_completion(profile)
        await self.db.flush()
        return profile

    async def update_step2(self, profile: Profile, data: Step2Physical) -> Profile:
        profile.height_cm = data.height_cm
        if data.body_type:
            profile.body_type = BodyType(data.body_type)
        profile.photos_private = data.photos_private
        self._advance_step(profile, ProfileCompletionStep.PHYSICAL)
        self._update_completion(profile)
        await self.db.flush()
        return profile

    async def update_step3(self, profile: Profile, data: Step3Religion) -> Profile:
        if data.religion:
            profile.religion = Religion(data.religion)
        if data.religious_practice:
            profile.religious_practice = ReligiousPractice(data.religious_practice)
        if data.ethnic_group:
            profile.ethnic_group = EthnicGroup(data.ethnic_group)
        profile.observes_fasting = data.observes_fasting
        profile.cultural_importance = data.cultural_importance
        self._advance_step(profile, ProfileCompletionStep.RELIGION)
        self._update_completion(profile)
        await self.db.flush()
        return profile

    async def update_step4(self, profile: Profile, data: Step4Family) -> Profile:
        if data.family_type:
            profile.family_type = FamilyType(data.family_type)
        profile.number_of_siblings = data.number_of_siblings
        profile.birth_order = data.birth_order
        if data.family_involvement:
            profile.family_involvement = FamilyInvolvement(data.family_involvement)
        profile.lives_with_family = data.lives_with_family
        profile.father_occupation = data.father_occupation
        profile.mother_occupation = data.mother_occupation
        self._advance_step(profile, ProfileCompletionStep.FAMILY)
        self._update_completion(profile)
        await self.db.flush()
        return profile

    async def update_step5(self, profile: Profile, data: Step5Education) -> Profile:
        if data.education_level:
            profile.education_level = EducationLevel(data.education_level)
        profile.field_of_study = data.field_of_study
        profile.institution = data.institution
        if data.employment_status:
            profile.employment_status = EmploymentStatus(data.employment_status)
        profile.profession = data.profession
        profile.employer = data.employer
        if data.income_range:
            profile.income_range = IncomeRange(data.income_range)
        profile.career_goals = data.career_goals
        self._advance_step(profile, ProfileCompletionStep.EDUCATION)
        self._update_completion(profile)
        await self.db.flush()
        return profile

    async def update_step6(self, profile: Profile, data: Step6Lifestyle) -> Profile:
        if data.smoking:
            profile.smoking = SmokingStatus(data.smoking)
        if data.alcohol:
            profile.alcohol = AlcoholStatus(data.alcohol)
        profile.diet = data.diet
        profile.exercise_habit = data.exercise_habit
        profile.hobbies = data.hobbies
        profile.social_preference = data.social_preference
        profile.has_children = data.has_children
        profile.number_of_children = data.number_of_children
        if data.marital_status:
            profile.marital_status = MaritalStatus(data.marital_status)
        self._advance_step(profile, ProfileCompletionStep.LIFESTYLE)
        self._update_completion(profile)
        await self.db.flush()
        return profile

    async def update_step7(self, profile: Profile, data: Step7Personality) -> Profile:
        profile.personality_scores = data.personality_scores
        profile.core_values = data.core_values
        if data.relationship_goal:
            profile.relationship_goal = RelationshipGoal(data.relationship_goal)
        profile.wants_children = data.wants_children
        profile.timeline_expectation = data.timeline_expectation
        self._advance_step(profile, ProfileCompletionStep.PERSONALITY)
        self._update_completion(profile)
        await self.db.flush()
        return profile

    async def update_step8(self, profile: Profile, data: Step8Requirements) -> Profile:
        from sqlalchemy import select
        result = await self.db.execute(
            select(PartnerRequirements).where(PartnerRequirements.profile_id == profile.id)
        )
        requirements = result.scalar_one_or_none()
        if not requirements:
            requirements = PartnerRequirements(profile_id=profile.id)
            self.db.add(requirements)

        for field, value in data.model_dump(exclude_none=True).items():
            setattr(requirements, field, value)

        self._advance_step(profile, ProfileCompletionStep.REQUIREMENTS)
        self._update_completion(profile)

        if profile.completion_percentage >= 90:
            profile.completion_step = ProfileCompletionStep.COMPLETE
            profile.is_complete = True
            # Build profile text for AI embedding
            profile.profile_text = self._build_profile_text(profile)

        await self.db.flush()
        return profile

    def _advance_step(self, profile: Profile, step: ProfileCompletionStep) -> None:
        """Move profile to next step if current step is lower."""
        step_order = list(ProfileCompletionStep)
        current_idx = step_order.index(profile.completion_step)
        new_idx = step_order.index(step)
        if new_idx > current_idx:
            profile.completion_step = step

    def _update_completion(self, profile: Profile) -> None:
        """Recalculate completion percentage based on filled fields."""
        filled_steps = []
        step_order = list(ProfileCompletionStep)
        current_idx = step_order.index(profile.completion_step)

        for i, step in enumerate(step_order[:8]):
            if i <= current_idx:
                filled_steps.append(step)

        total = sum(COMPLETION_WEIGHTS.get(s, 0) for s in filled_steps)
        profile.completion_percentage = min(100, total)

    def _build_profile_text(self, profile: Profile) -> str:
        """Build searchable text representation of profile."""
        parts = []
        if profile.bio:
            parts.append(profile.bio)
        if profile.religion:
            parts.append(f"Religion: {profile.religion.value}")
        if profile.ethnic_group:
            parts.append(f"Ethnicity: {profile.ethnic_group.value}")
        if profile.education_level:
            parts.append(f"Education: {profile.education_level.value}")
        if profile.profession:
            parts.append(f"Profession: {profile.profession}")
        if profile.core_values:
            parts.append(f"Values: {', '.join(profile.core_values)}")
        if profile.hobbies:
            parts.append(f"Hobbies: {', '.join(profile.hobbies)}")
        return " | ".join(parts)

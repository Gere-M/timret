"""
Profile model — the deep personal information system.
8-step profile wizard data stored here.
"""
import uuid
from enum import Enum
from typing import List, Optional, TYPE_CHECKING

from sqlalchemy import (
    Boolean, Float, ForeignKey, Integer,
    String, Text, Enum as SAEnum, Index, CheckConstraint
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import JSON, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel

if TYPE_CHECKING:
    from app.models.user import User


# ─── Enums ───────────────────────────────────────────────────────────────────

class Gender(str, Enum):
    MALE = "male"
    FEMALE = "female"

class Religion(str, Enum):
    ETHIOPIAN_ORTHODOX = "ethiopian_orthodox"
    MUSLIM = "muslim"
    CATHOLIC = "catholic"
    PROTESTANT = "protestant"
    OTHER = "other"
    NONE = "none"

class ReligiousPractice(str, Enum):
    VERY_PRACTICING = "very_practicing"
    MODERATE = "moderate"
    CULTURAL = "cultural"
    NOT_PRACTICING = "not_practicing"

class EthnicGroup(str, Enum):
    TIGRAYAN = "tigrayan"
    AMHARA = "amhara"
    OROMO = "oromo"
    GURAGE = "gurage"
    SOMALI = "somali"
    SIDAMA = "sidama"
    WOLAITA = "wolaita"
    AFAR = "afar"
    OTHER_ETHIOPIAN = "other_ethiopian"
    DIASPORA = "diaspora"

class EducationLevel(str, Enum):
    PRIMARY = "primary"
    SECONDARY = "secondary"
    DIPLOMA = "diploma"
    BACHELORS = "bachelors"
    MASTERS = "masters"
    PHD = "phd"

class EmploymentStatus(str, Enum):
    EMPLOYED_GOVERNMENT = "employed_government"
    EMPLOYED_NGO = "employed_ngo"
    EMPLOYED_PRIVATE = "employed_private"
    SELF_EMPLOYED = "self_employed"
    STUDENT = "student"
    UNEMPLOYED = "unemployed"
    OTHER = "other"

class MaritalStatus(str, Enum):
    NEVER_MARRIED = "never_married"
    DIVORCED = "divorced"
    WIDOWED = "widowed"

class FamilyType(str, Enum):
    NUCLEAR = "nuclear"
    EXTENDED = "extended"
    SINGLE_PARENT = "single_parent"

class FamilyInvolvement(str, Enum):
    FULL_CONTROL = "full_control"       # Family decides
    ADVISORY = "advisory"               # Family advises
    INFORMED = "informed"               # Family is told
    INDEPENDENT = "independent"         # Personal decision

class RelationshipGoal(str, Enum):
    MARRIAGE = "marriage"
    SERIOUS_RELATIONSHIP = "serious_relationship"
    OPEN = "open"

class BodyType(str, Enum):
    SLIM = "slim"
    ATHLETIC = "athletic"
    AVERAGE = "average"
    FULL_FIGURED = "full_figured"

class SmokingStatus(str, Enum):
    NO = "no"
    YES = "yes"
    OCCASIONALLY = "occasionally"

class AlcoholStatus(str, Enum):
    NO = "no"
    YES = "yes"
    OCCASIONALLY = "occasionally"

class IncomeRange(str, Enum):
    BELOW_5K = "below_5k"
    RANGE_5K_15K = "5k_15k"
    RANGE_15K_30K = "15k_30k"
    RANGE_30K_50K = "30k_50k"
    ABOVE_50K = "above_50k"
    PREFER_NOT_TO_SAY = "prefer_not_to_say"

class ProfileCompletionStep(str, Enum):
    BASIC = "basic"
    PHYSICAL = "physical"
    RELIGION = "religion"
    FAMILY = "family"
    EDUCATION = "education"
    LIFESTYLE = "lifestyle"
    PERSONALITY = "personality"
    REQUIREMENTS = "requirements"
    COMPLETE = "complete"


# ─── Models ──────────────────────────────────────────────────────────────────

class Profile(BaseModel):
    """
    Complete user profile — all 8 steps of the wizard.
    Rich profile data used by the AI matching engine.
    """
    __tablename__ = "profiles"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )

    # ─── Step 1: Basic Info ──────────────────────────────────────────
    first_name: Mapped[str] = mapped_column(String(50), nullable=False)
    last_name: Mapped[str] = mapped_column(String(50), nullable=False)
    display_name: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    gender: Mapped[Gender] = mapped_column(SAEnum(Gender), nullable=False)
    date_of_birth: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)
    age: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    nationality: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    country: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    region: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    city: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    languages: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    bio: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # ─── Step 2: Physical ────────────────────────────────────────────
    height_cm: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    body_type: Mapped[Optional[BodyType]] = mapped_column(SAEnum(BodyType), nullable=True)
    profile_photo_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    photos_private: Mapped[bool] = mapped_column(Boolean, default=True)
    # Photo gallery stored as JSON JSON of URLs
    photo_gallery: Mapped[Optional[list]] = mapped_column(JSON, default=list)

    # ─── Step 3: Religion & Culture ──────────────────────────────────
    religion: Mapped[Optional[Religion]] = mapped_column(SAEnum(Religion), nullable=True)
    religious_practice: Mapped[Optional[ReligiousPractice]] = mapped_column(
        SAEnum(ReligiousPractice), nullable=True
    )
    ethnic_group: Mapped[Optional[EthnicGroup]] = mapped_column(SAEnum(EthnicGroup), nullable=True)
    observes_fasting: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    cultural_importance: Mapped[Optional[int]] = mapped_column(
        Integer, nullable=True
    )  # 1-10 scale

    # ─── Step 4: Family Background ───────────────────────────────────
    family_type: Mapped[Optional[FamilyType]] = mapped_column(SAEnum(FamilyType), nullable=True)
    number_of_siblings: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    birth_order: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    family_involvement: Mapped[Optional[FamilyInvolvement]] = mapped_column(
        SAEnum(FamilyInvolvement), nullable=True
    )
    lives_with_family: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    father_occupation: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    mother_occupation: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # ─── Step 5: Education & Career ──────────────────────────────────
    education_level: Mapped[Optional[EducationLevel]] = mapped_column(
        SAEnum(EducationLevel), nullable=True
    )
    field_of_study: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    institution: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    employment_status: Mapped[Optional[EmploymentStatus]] = mapped_column(
        SAEnum(EmploymentStatus), nullable=True
    )
    profession: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    employer: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    income_range: Mapped[Optional[IncomeRange]] = mapped_column(
        SAEnum(IncomeRange), nullable=True
    )
    career_goals: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # ─── Step 6: Lifestyle ───────────────────────────────────────────
    smoking: Mapped[Optional[SmokingStatus]] = mapped_column(
        SAEnum(SmokingStatus), nullable=True
    )
    alcohol: Mapped[Optional[AlcoholStatus]] = mapped_column(
        SAEnum(AlcoholStatus), nullable=True
    )
    diet: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    exercise_habit: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    hobbies: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    social_preference: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    has_children: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    number_of_children: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    marital_status: Mapped[Optional[MaritalStatus]] = mapped_column(
        SAEnum(MaritalStatus), nullable=True
    )

    # ─── Step 7: Values & Personality ───────────────────────────────
    personality_scores: Mapped[Optional[dict]] = mapped_column(JSON, default=dict)
    # Stores 15-question assessment results
    core_values: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    relationship_goal: Mapped[Optional[RelationshipGoal]] = mapped_column(
        SAEnum(RelationshipGoal), nullable=True
    )
    wants_children: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    timeline_expectation: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    # ─── AI Embedding ────────────────────────────────────────────────
    # Stored as JSON JSON (vector stored in ChromaDB separately)
    embedding_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    profile_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    # Human-readable text for AI embedding

    # ─── Completion Tracking ─────────────────────────────────────────
    completion_step: Mapped[ProfileCompletionStep] = mapped_column(
        SAEnum(ProfileCompletionStep),
        default=ProfileCompletionStep.BASIC,
        nullable=False,
    )
    completion_percentage: Mapped[int] = mapped_column(Integer, default=0)
    is_complete: Mapped[bool] = mapped_column(Boolean, default=False)

    # ─── Moderation ──────────────────────────────────────────────────
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False)
    boost_expires_at: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    reports_count: Mapped[int] = mapped_column(Integer, default=0)
    admin_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # ─── Relationships ───────────────────────────────────────────────
    user: Mapped["User"] = relationship("User", back_populates="profile")
    requirements: Mapped[Optional["PartnerRequirements"]] = relationship(
        "PartnerRequirements", back_populates="profile", uselist=False
    )

    __table_args__ = (
        Index("ix_profiles_gender_religion", "gender", "religion"),
        Index("ix_profiles_city_region", "city", "region"),
        Index("ix_profiles_age", "age"),
        CheckConstraint("age >= 18 AND age <= 100", name="check_age_range"),
        CheckConstraint(
            "completion_percentage >= 0 AND completion_percentage <= 100",
            name="check_completion_percentage",
        ),
    )


class PartnerRequirements(BaseModel):
    """
    What the user is looking for in a partner.
    Used directly by the matching engine as filters.
    """
    __tablename__ = "partner_requirements"

    profile_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("profiles.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )

    # ─── Hard Filters (deal-breakers) ────────────────────────────────
    min_age: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    max_age: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    preferred_gender: Mapped[Optional[Gender]] = mapped_column(
        SAEnum(Gender), nullable=True
    )
    required_religion: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    preferred_ethnic_groups: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    preferred_locations: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    acceptable_marital_status: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    children_dealbreaker: Mapped[bool] = mapped_column(Boolean, default=False)
    smoking_dealbreaker: Mapped[bool] = mapped_column(Boolean, default=False)
    alcohol_dealbreaker: Mapped[bool] = mapped_column(Boolean, default=False)

    # ─── Soft Preferences ────────────────────────────────────────────
    min_height_cm: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    max_height_cm: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    preferred_education: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    preferred_employment: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    preferred_personality_traits: Mapped[Optional[list]] = mapped_column(JSON, default=list)
    preferred_lifestyle: Mapped[Optional[dict]] = mapped_column(JSON, default=dict)

    # ─── Free Text (AI semantic matching) ────────────────────────────
    ideal_partner_description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # ─── Weights (how important is each factor) ──────────────────────
    religion_weight: Mapped[float] = mapped_column(Float, default=1.0)
    location_weight: Mapped[float] = mapped_column(Float, default=1.0)
    education_weight: Mapped[float] = mapped_column(Float, default=1.0)
    lifestyle_weight: Mapped[float] = mapped_column(Float, default=1.0)
    personality_weight: Mapped[float] = mapped_column(Float, default=1.0)

    # ─── Relationships ───────────────────────────────────────────────
    profile: Mapped["Profile"] = relationship("Profile", back_populates="requirements")

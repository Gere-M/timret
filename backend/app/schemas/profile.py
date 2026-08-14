"""
Pydantic schemas for profile creation and updates.
Covers all 8 steps of the profile wizard.
"""
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, field_validator


class Step1BasicInfo(BaseModel):
    first_name: str = Field(..., min_length=2, max_length=50)
    last_name: str = Field(..., min_length=2, max_length=50)
    display_name: Optional[str] = Field(None, max_length=100)
    gender: str
    date_of_birth: str  # YYYY-MM-DD
    nationality: Optional[str] = None
    country: str = Field(default="Ethiopia")
    region: Optional[str] = None
    city: Optional[str] = None
    languages: List[str] = Field(default_factory=list)
    bio: Optional[str] = Field(None, max_length=1000)


class Step2Physical(BaseModel):
    height_cm: Optional[int] = Field(None, ge=100, le=250)
    body_type: Optional[str] = None
    photos_private: bool = True


class Step3Religion(BaseModel):
    religion: Optional[str] = None
    religious_practice: Optional[str] = None
    ethnic_group: Optional[str] = None
    observes_fasting: Optional[bool] = None
    cultural_importance: Optional[int] = Field(None, ge=1, le=10)


class Step4Family(BaseModel):
    family_type: Optional[str] = None
    number_of_siblings: Optional[int] = Field(None, ge=0, le=20)
    birth_order: Optional[str] = None
    family_involvement: Optional[str] = None
    lives_with_family: Optional[bool] = None
    father_occupation: Optional[str] = Field(None, max_length=100)
    mother_occupation: Optional[str] = Field(None, max_length=100)


class Step5Education(BaseModel):
    education_level: Optional[str] = None
    field_of_study: Optional[str] = Field(None, max_length=150)
    institution: Optional[str] = Field(None, max_length=150)
    employment_status: Optional[str] = None
    profession: Optional[str] = Field(None, max_length=150)
    employer: Optional[str] = Field(None, max_length=150)
    income_range: Optional[str] = None
    career_goals: Optional[str] = Field(None, max_length=500)


class Step6Lifestyle(BaseModel):
    smoking: Optional[str] = None
    alcohol: Optional[str] = None
    diet: Optional[str] = None
    exercise_habit: Optional[str] = None
    hobbies: List[str] = Field(default_factory=list)
    social_preference: Optional[str] = None
    has_children: Optional[bool] = None
    number_of_children: Optional[int] = Field(None, ge=0, le=20)
    marital_status: Optional[str] = None


class Step7Personality(BaseModel):
    personality_scores: Dict[str, Any] = Field(default_factory=dict)
    core_values: List[str] = Field(default_factory=list, max_length=10)
    relationship_goal: Optional[str] = None
    wants_children: Optional[bool] = None
    timeline_expectation: Optional[str] = None


class Step8Requirements(BaseModel):
    min_age: Optional[int] = Field(None, ge=18, le=80)
    max_age: Optional[int] = Field(None, ge=18, le=80)
    required_religion: List[str] = Field(default_factory=list)
    preferred_ethnic_groups: List[str] = Field(default_factory=list)
    preferred_locations: List[str] = Field(default_factory=list)
    acceptable_marital_status: List[str] = Field(default_factory=list)
    children_dealbreaker: bool = False
    smoking_dealbreaker: bool = False
    alcohol_dealbreaker: bool = False
    min_height_cm: Optional[int] = Field(None, ge=100, le=250)
    max_height_cm: Optional[int] = Field(None, ge=100, le=250)
    preferred_education: List[str] = Field(default_factory=list)
    preferred_employment: List[str] = Field(default_factory=list)
    preferred_personality_traits: List[str] = Field(default_factory=list)
    ideal_partner_description: Optional[str] = Field(None, max_length=2000)
    religion_weight: float = Field(default=1.0, ge=0.0, le=2.0)
    location_weight: float = Field(default=1.0, ge=0.0, le=2.0)
    education_weight: float = Field(default=1.0, ge=0.0, le=2.0)
    lifestyle_weight: float = Field(default=1.0, ge=0.0, le=2.0)
    personality_weight: float = Field(default=1.0, ge=0.0, le=2.0)


class ProfileResponse(BaseModel):
    id: Optional[str] = None
    user_id: Optional[str] = None
    first_name: str = ""
    last_name: str = ""
    display_name: Optional[str] = None
    gender: Optional[str] = None
    age: Optional[int] = None
    city: Optional[str] = None
    region: Optional[str] = None
    country: Optional[str] = None
    religion: Optional[str] = None
    ethnic_group: Optional[str] = None
    education_level: Optional[str] = None
    profession: Optional[str] = None
    profile_photo_url: Optional[str] = None
    photos_private: bool = True
    completion_percentage: int = 0
    is_complete: bool = False
    bio: Optional[str] = None

    @field_validator("id", "user_id", mode="before")
    @classmethod
    def uuid_to_str(cls, v):
        if v is None:
            return v
        return str(v)

    @field_validator("gender", "religion", "ethnic_group", "education_level", mode="before")
    @classmethod
    def enum_to_str(cls, v):
        if v is None:
            return v
        if hasattr(v, "value"):
            return v.value
        return str(v)

    class Config:
        from_attributes = True


class ProfileDetailResponse(ProfileResponse):
    """Full profile — only shown when match is established."""
    height_cm: Optional[int] = None
    body_type: Optional[str] = None
    religious_practice: Optional[str] = None
    family_type: Optional[str] = None
    family_involvement: Optional[str] = None
    employment_status: Optional[str] = None
    income_range: Optional[str] = None
    smoking: Optional[str] = None
    alcohol: Optional[str] = None
    hobbies: Optional[list] = None
    core_values: Optional[list] = None
    relationship_goal: Optional[str] = None
    wants_children: Optional[bool] = None
    photo_gallery: Optional[list] = None

    @field_validator(
        "body_type", "religious_practice", "family_type",
        "family_involvement", "employment_status", "income_range",
        "smoking", "alcohol", "relationship_goal",
        mode="before"
    )
    @classmethod
    def enum_fields_to_str(cls, v):
        if v is None:
            return v
        if hasattr(v, "value"):
            return v.value
        return str(v)

    class Config:
        from_attributes = True

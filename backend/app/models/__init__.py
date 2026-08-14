# Import all models here so SQLAlchemy can discover them
from app.models.base import BaseModel, TimestampMixin  # noqa: F401
from app.models.user import User, RefreshToken, UserRole, UserStatus, SubscriptionTier  # noqa: F401
from app.models.profile import Profile, PartnerRequirements  # noqa: F401
from app.models.match import Match, Interest, RelationshipProgress, VirtualGift  # noqa: F401
from app.models.message import Conversation, Message, Notification, conversation_participants  # noqa: F401
from app.models.verification import Verification, Report, Block  # noqa: F401

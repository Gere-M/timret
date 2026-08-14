"""
Seed script — creates admin + test users directly in the database.
Run: python seed.py
"""
import asyncio
from app.core.database import AsyncSessionLocal, init_db
from app.models.user import User, UserRole, UserStatus, SubscriptionTier
from app.models.profile import Profile, Gender, Religion, EducationLevel, RelationshipGoal
from app.core.security import hash_password


USERS = [
    {
        "phone": "+251911111111",
        "password": "Admin1234",
        "role": UserRole.ADMIN,
        "name": "Admin User",
        "gender": Gender.MALE,
    },
    {
        "phone": "+251922222222",
        "password": "Test1234",
        "role": UserRole.USER,
        "name": "Hiwot Haile",
        "gender": Gender.FEMALE,
    },
    {
        "phone": "+251933333333",
        "password": "Test1234",
        "role": UserRole.USER,
        "name": "Bereket Tesfay",
        "gender": Gender.MALE,
    },
]


async def seed():
    print("Initialising database...")
    await init_db()

    async with AsyncSessionLocal() as db:
        for u in USERS:
            # Skip if already exists
            from sqlalchemy import select
            existing = await db.execute(select(User).where(User.phone == u["phone"]))
            if existing.scalar_one_or_none():
                print(f"  SKIP  {u['phone']} — already exists")
                continue

            # Create user
            user = User(
                phone=u["phone"],
                hashed_password=hash_password(u["password"]),
                role=u["role"],
                status=UserStatus.ACTIVE,
                phone_verified=True,
                identity_verified=True,
                profile_approved=True,
                subscription_tier=SubscriptionTier.PREMIUM,
            )
            db.add(user)
            await db.flush()

            # Create profile
            first, last = u["name"].split(" ", 1)
            profile = Profile(
                user_id=user.id,
                first_name=first,
                last_name=last,
                gender=u["gender"],
                age=27,
                date_of_birth="1997-01-01",
                country="Ethiopia",
                region="Tigray",
                city="Mekelle",
                religion=Religion.ETHIOPIAN_ORTHODOX,
                education_level=EducationLevel.BACHELORS,
                profession="Engineer" if u["gender"] == Gender.MALE else "Teacher",
                relationship_goal=RelationshipGoal.MARRIAGE,
                bio=f"Hi, I am {u['name']}. Looking for a serious relationship.",
                completion_percentage=90,
                is_complete=True,
            )
            db.add(profile)
            print(f"  CREATED {u['phone']} / {u['password']}  [{u['role'].value}]")

        await db.commit()
        print("\nDone! Login with:")
        for u in USERS:
            print(f"  Phone: {u['phone']}  Password: {u['password']}  Role: {u['role'].value}")


if __name__ == "__main__":
    asyncio.run(seed())

"""
Profile embedding service using OpenAI embeddings + ChromaDB.
Converts rich text profiles into vectors for semantic similarity.
"""
from typing import Optional
import chromadb
from chromadb.config import Settings as ChromaSettings
import structlog

from app.core.config import settings

logger = structlog.get_logger(__name__)

# ChromaDB collection name
COLLECTION_NAME = "timret_profiles"


class EmbeddingService:
    """
    Manages profile embeddings for semantic matching.
    Uses OpenAI text-embedding-3-small and ChromaDB for storage.
    """

    def __init__(self):
        self._client: Optional[chromadb.Client] = None
        self._collection = None

    def _get_client(self) -> chromadb.Client:
        if self._client is None:
            self._client = chromadb.PersistentClient(
                path=settings.CHROMA_PERSIST_DIR,
                settings=ChromaSettings(anonymized_telemetry=False),
            )
        return self._client

    def _get_collection(self):
        if self._collection is None:
            client = self._get_client()
            self._collection = client.get_or_create_collection(
                name=COLLECTION_NAME,
                metadata={"hnsw:space": "cosine"},
            )
        return self._collection

    def build_profile_text(self, profile: dict) -> str:
        """
        Convert profile dict into rich text for embedding.
        More detail = better semantic matching.
        """
        parts = []

        if profile.get("bio"):
            parts.append(f"About me: {profile['bio']}")

        if profile.get("religion"):
            parts.append(f"Religion: {profile['religion']}")
            if profile.get("religious_practice"):
                parts.append(f"Religious practice: {profile['religious_practice']}")

        if profile.get("ethnic_group"):
            parts.append(f"Ethnic background: {profile['ethnic_group']}")

        if profile.get("education_level"):
            parts.append(f"Education: {profile['education_level']}")
        if profile.get("field_of_study"):
            parts.append(f"Studied: {profile['field_of_study']}")
        if profile.get("profession"):
            parts.append(f"Profession: {profile['profession']}")

        if profile.get("core_values"):
            parts.append(f"Core values: {', '.join(profile['core_values'])}")

        if profile.get("hobbies"):
            parts.append(f"Interests and hobbies: {', '.join(profile['hobbies'])}")

        if profile.get("career_goals"):
            parts.append(f"Career goals: {profile['career_goals']}")

        if profile.get("relationship_goal"):
            parts.append(f"Looking for: {profile['relationship_goal']}")

        if profile.get("family_involvement"):
            parts.append(f"Family involvement: {profile['family_involvement']}")

        # Partner requirements for semantic matching
        if profile.get("ideal_partner_description"):
            parts.append(f"Ideal partner: {profile['ideal_partner_description']}")

        return " | ".join(parts)

    async def embed_profile(
        self, user_id: str, profile: dict
    ) -> str:
        """
        Generate and store embedding for a user profile.
        Returns the embedding ID (user_id used as ChromaDB document ID).
        """
        profile_text = self.build_profile_text(profile)

        if not profile_text.strip():
            logger.warning("Empty profile text, skipping embedding", user_id=user_id)
            return user_id

        try:
            import openai
            client = openai.AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

            response = await client.embeddings.create(
                model=settings.OPENAI_EMBEDDING_MODEL,
                input=profile_text,
            )
            embedding = response.data[0].embedding

            collection = self._get_collection()
            collection.upsert(
                ids=[user_id],
                embeddings=[embedding],
                documents=[profile_text],
                metadatas=[{
                    "user_id": user_id,
                    "gender": profile.get("gender", ""),
                    "religion": profile.get("religion", ""),
                    "city": profile.get("city", ""),
                }],
            )

            logger.info("Profile embedded", user_id=user_id)
            return user_id

        except Exception as e:
            logger.error("Embedding failed", user_id=user_id, error=str(e))
            return user_id

    async def compute_similarity(
        self,
        embedding_id_a: str,
        embedding_id_b: str,
    ) -> float:
        """
        Compute cosine similarity between two stored embeddings.
        Returns value between 0 and 1.
        """
        try:
            collection = self._get_collection()
            results = collection.get(
                ids=[embedding_id_a, embedding_id_b],
                include=["embeddings"],
            )

            if len(results["embeddings"]) < 2:
                return 0.5  # Default if missing

            import numpy as np
            vec_a = np.array(results["embeddings"][0])
            vec_b = np.array(results["embeddings"][1])

            # Cosine similarity
            dot = np.dot(vec_a, vec_b)
            norm_a = np.linalg.norm(vec_a)
            norm_b = np.linalg.norm(vec_b)

            if norm_a == 0 or norm_b == 0:
                return 0.5

            similarity = dot / (norm_a * norm_b)
            return float(max(0.0, min(1.0, similarity)))

        except Exception as e:
            logger.error("Similarity computation failed", error=str(e))
            return 0.5

    async def find_similar_profiles(
        self,
        user_id: str,
        n_results: int = 50,
        filter_gender: Optional[str] = None,
    ) -> list[dict]:
        """
        Find n most semantically similar profiles.
        Used as a pre-filter before detailed scoring.
        """
        try:
            collection = self._get_collection()
            query_result = collection.get(ids=[user_id], include=["embeddings"])

            if not query_result["embeddings"]:
                return []

            where_filter = {}
            if filter_gender:
                where_filter["gender"] = filter_gender

            results = collection.query(
                query_embeddings=query_result["embeddings"],
                n_results=n_results + 1,  # +1 because self will be included
                where=where_filter if where_filter else None,
                include=["metadatas", "distances"],
            )

            similar = []
            for i, meta in enumerate(results["metadatas"][0]):
                if meta["user_id"] == user_id:
                    continue
                similar.append({
                    "user_id": meta["user_id"],
                    "similarity": 1 - results["distances"][0][i],  # distance to similarity
                })

            return similar

        except Exception as e:
            logger.error("Similar profile search failed", error=str(e))
            return []

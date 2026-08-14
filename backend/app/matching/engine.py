"""
AI-powered matching engine.
Combines rule-based scoring with semantic vector similarity
and graph-based relationship analysis.
"""
from datetime import datetime, timezone
from typing import Optional
from uuid import UUID

import numpy as np
import structlog

from app.matching.scorer import CompatibilityScorer
from app.matching.embeddings import EmbeddingService
from app.matching.explainer import MatchExplainer

logger = structlog.get_logger(__name__)


class MatchingEngine:
    """
    Orchestrates the full matching pipeline:
    1. Hard filter pass (deal-breakers)
    2. Compatibility scoring (rule-based, 100 points)
    3. Semantic similarity (AI vector comparison)
    4. Match explanation generation (GPT-4)
    """

    def __init__(self):
        self.scorer = CompatibilityScorer()
        self.embedder = EmbeddingService()
        self.explainer = MatchExplainer()

    async def compute_match(
        self,
        profile_a: dict,
        requirements_a: dict,
        profile_b: dict,
        requirements_b: dict,
    ) -> Optional[dict]:
        """
        Compute full compatibility between two users.

        Returns:
            Match result dict or None if hard filters fail.
        """
        # Step 1: Hard filters — if any deal-breaker fails, no match
        passes_a = self.scorer.check_hard_filters(requirements_a, profile_b)
        passes_b = self.scorer.check_hard_filters(requirements_b, profile_a)

        if not passes_a or not passes_b:
            logger.debug(
                "Hard filter failed",
                user_a=profile_a.get("user_id"),
                user_b=profile_b.get("user_id"),
                a_fails=not passes_a,
                b_fails=not passes_b,
            )
            return None

        # Step 2: Rule-based compatibility scoring
        scores = self.scorer.compute_scores(
            profile_a=profile_a,
            requirements_a=requirements_a,
            profile_b=profile_b,
            requirements_b=requirements_b,
        )

        # Step 3: Semantic similarity via embeddings
        semantic_score = 0.0
        if profile_a.get("embedding_id") and profile_b.get("embedding_id"):
            semantic_score = await self.embedder.compute_similarity(
                embedding_id_a=profile_a["embedding_id"],
                embedding_id_b=profile_b["embedding_id"],
            )
            # Normalize to 0-100 and weight (20% of total)
            scores["semantic_similarity_score"] = semantic_score * 100

        # Step 4: Compute weighted total
        total_score = self.scorer.compute_weighted_total(
            scores=scores,
            weights_a=requirements_a,
            weights_b=requirements_b,
        )

        # Step 5: Generate explanation (async, cached)
        explanation, highlights = await self.explainer.explain_match(
            profile_a=profile_a,
            profile_b=profile_b,
            scores=scores,
            total_score=total_score,
        )

        return {
            "total_score": round(total_score, 2),
            "compatibility_percentage": min(100, int(total_score)),
            "religion_score": scores.get("religion_score", 0),
            "location_score": scores.get("location_score", 0),
            "age_score": scores.get("age_score", 0),
            "education_score": scores.get("education_score", 0),
            "lifestyle_score": scores.get("lifestyle_score", 0),
            "values_score": scores.get("values_score", 0),
            "personality_score": scores.get("personality_score", 0),
            "mutual_preference_score": scores.get("mutual_preference_score", 0),
            "semantic_similarity_score": scores.get("semantic_similarity_score", 0),
            "match_explanation": explanation,
            "compatibility_highlights": highlights,
            "computed_at": datetime.now(timezone.utc).isoformat(),
        }

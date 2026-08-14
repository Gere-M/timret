"""
AI-powered match explanation generator.
Uses GPT-4 to explain WHY two people are compatible.
"""
from typing import Optional
import structlog

from app.core.config import settings
from app.core.redis import get_redis

logger = structlog.get_logger(__name__)


class MatchExplainer:
    """
    Generates human-readable compatibility explanations using GPT-4.
    Results are cached in Redis for 24 hours to reduce API costs.
    """

    async def explain_match(
        self,
        profile_a: dict,
        profile_b: dict,
        scores: dict,
        total_score: float,
    ) -> tuple[str, list[str]]:
        """
        Generate a natural language explanation for why two people match.

        Returns:
            (explanation_text, highlights_list)
        """
        # Build cache key
        ids = sorted([
            profile_a.get("user_id", ""),
            profile_b.get("user_id", ""),
        ])
        cache_key = f"match_explain:{ids[0]}:{ids[1]}"

        # Check cache
        try:
            redis = await get_redis()
            cached = await redis.get(cache_key)
            if cached:
                import json
                data = json.loads(cached)
                return data["explanation"], data["highlights"]
        except Exception:
            pass

        # Build highlights from scores (always available, no API needed)
        highlights = self._build_highlights(profile_a, profile_b, scores)

        # Generate GPT-4 explanation
        explanation = await self._generate_explanation(
            profile_a=profile_a,
            profile_b=profile_b,
            scores=scores,
            total_score=total_score,
            highlights=highlights,
        )

        # Cache for 24 hours
        try:
            redis = await get_redis()
            import json
            await redis.setex(
                cache_key,
                86400,
                json.dumps({"explanation": explanation, "highlights": highlights}),
            )
        except Exception:
            pass

        return explanation, highlights

    def _build_highlights(
        self, profile_a: dict, profile_b: dict, scores: dict
    ) -> list[str]:
        """Build list of key compatibility points."""
        highlights = []

        if scores.get("religion_score", 0) >= 16:
            highlights.append("Share the same faith and level of religious practice")

        if scores.get("location_score", 0) >= 7:
            highlights.append(f"Both in {profile_a.get('city', 'the same area')}")

        if scores.get("values_score", 0) >= 15:
            values_a = set(profile_a.get("core_values", []))
            values_b = set(profile_b.get("core_values", []))
            shared = list(values_a & values_b)[:3]
            if shared:
                highlights.append(f"Shared values: {', '.join(shared)}")

        if scores.get("lifestyle_score", 0) >= 10:
            highlights.append("Compatible lifestyle choices")

        if scores.get("education_score", 0) >= 6:
            highlights.append("Similar educational backgrounds")

        if (
            profile_a.get("relationship_goal") ==
            profile_b.get("relationship_goal") == "marriage"
        ):
            highlights.append("Both seeking marriage")

        if (
            profile_a.get("wants_children") is not None and
            profile_a.get("wants_children") == profile_b.get("wants_children")
        ):
            want = "both want" if profile_a.get("wants_children") else "neither wants"
            highlights.append(f"Aligned on children — {want} children")

        if scores.get("personality_score", 0) >= 12:
            highlights.append("Complementary personality types")

        return highlights[:5]  # Max 5 highlights

    async def _generate_explanation(
        self,
        profile_a: dict,
        profile_b: dict,
        scores: dict,
        total_score: float,
        highlights: list[str],
    ) -> str:
        """Generate GPT-4 explanation or fallback to template."""
        if not settings.OPENAI_API_KEY:
            return self._template_explanation(total_score, highlights)

        try:
            import openai
            client = openai.AsyncOpenAI(api_key=settings.OPENAI_API_KEY)

            prompt = f"""You are a respectful Ethiopian matchmaking advisor.
Write a warm, 2-3 sentence explanation for why these two people are compatible.
Be encouraging, culturally sensitive, and specific.

Compatibility score: {total_score:.0f}/100

Key compatibility points:
{chr(10).join(f'- {h}' for h in highlights)}

Religion score: {scores.get('religion_score', 0):.0f}/20
Values score: {scores.get('values_score', 0):.0f}/20
Personality score: {scores.get('personality_score', 0):.0f}/15
Lifestyle score: {scores.get('lifestyle_score', 0):.0f}/12

Write in second person to User A about User B.
Keep it to 2-3 sentences. Be warm and specific."""

            response = await client.chat.completions.create(
                model=settings.OPENAI_CHAT_MODEL,
                messages=[{"role": "user", "content": prompt}],
                max_tokens=150,
                temperature=0.7,
            )

            return response.choices[0].message.content.strip()

        except Exception as e:
            logger.warning("GPT explanation failed, using template", error=str(e))
            return self._template_explanation(total_score, highlights)

    def _template_explanation(self, total_score: float, highlights: list[str]) -> str:
        """Fallback template explanation when GPT is unavailable."""
        if total_score >= 80:
            strength = "an excellent"
        elif total_score >= 65:
            strength = "a strong"
        elif total_score >= 50:
            strength = "a good"
        else:
            strength = "a potential"

        base = f"You have {strength} compatibility ({total_score:.0f}% match)."

        if highlights:
            top = highlights[0]
            base += f" {top}."

        return base

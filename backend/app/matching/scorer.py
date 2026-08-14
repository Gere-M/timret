"""
Rule-based compatibility scoring engine.
Computes dimension scores for each compatibility factor.
Total possible score: 100 points.
"""
from typing import Any


class CompatibilityScorer:
    """
    Scores compatibility between two profiles across 8 dimensions.

    SCORING BREAKDOWN (100 points total):
    ├── Religion:           20 points
    ├── Location:           10 points
    ├── Age:                10 points
    ├── Education:           8 points
    ├── Lifestyle:          12 points
    ├── Values:             20 points (semantic)
    ├── Personality:        15 points
    └── Mutual preference:   5 points
    """

    MAX_SCORES = {
        "religion_score": 20,
        "location_score": 10,
        "age_score": 10,
        "education_score": 8,
        "lifestyle_score": 12,
        "values_score": 20,
        "personality_score": 15,
        "mutual_preference_score": 5,
    }

    def check_hard_filters(self, requirements: dict, profile: dict) -> bool:
        """
        Check if a profile passes all hard filters (deal-breakers).
        Returns False if ANY deal-breaker fails.
        """
        # Age range check
        if requirements.get("min_age") and profile.get("age"):
            if profile["age"] < requirements["min_age"]:
                return False
        if requirements.get("max_age") and profile.get("age"):
            if profile["age"] > requirements["max_age"]:
                return False

        # Religion check (strict)
        required_religions = requirements.get("required_religion", [])
        if required_religions and profile.get("religion"):
            if profile["religion"] not in required_religions:
                return False

        # Children deal-breaker
        if requirements.get("children_dealbreaker") and profile.get("has_children"):
            return False

        # Smoking deal-breaker
        if requirements.get("smoking_dealbreaker"):
            if profile.get("smoking") in ["yes", "occasionally"]:
                return False

        # Alcohol deal-breaker
        if requirements.get("alcohol_dealbreaker"):
            if profile.get("alcohol") in ["yes", "occasionally"]:
                return False

        # Marital status
        acceptable_status = requirements.get("acceptable_marital_status", [])
        if acceptable_status and profile.get("marital_status"):
            if profile["marital_status"] not in acceptable_status:
                return False

        return True

    def compute_scores(
        self,
        profile_a: dict,
        requirements_a: dict,
        profile_b: dict,
        requirements_b: dict,
    ) -> dict[str, float]:
        """Compute all dimension scores between two profiles."""
        return {
            "religion_score": self._religion_score(profile_a, profile_b),
            "location_score": self._location_score(profile_a, profile_b),
            "age_score": self._age_score(
                profile_a, requirements_a, profile_b, requirements_b
            ),
            "education_score": self._education_score(profile_a, profile_b),
            "lifestyle_score": self._lifestyle_score(profile_a, profile_b),
            "values_score": self._values_score(profile_a, profile_b),
            "personality_score": self._personality_score(profile_a, profile_b),
            "mutual_preference_score": self._mutual_preference_score(
                profile_a, requirements_a, profile_b, requirements_b
            ),
        }

    def compute_weighted_total(
        self,
        scores: dict,
        weights_a: dict,
        weights_b: dict,
    ) -> float:
        """Apply user-specified weights and compute final score."""
        # Average weights from both sides
        weights = {
            "religion_score": (
                weights_a.get("religion_weight", 1.0) +
                weights_b.get("religion_weight", 1.0)
            ) / 2,
            "location_score": 1.0,
            "age_score": 1.0,
            "education_score": (
                weights_a.get("education_weight", 1.0) +
                weights_b.get("education_weight", 1.0)
            ) / 2,
            "lifestyle_score": (
                weights_a.get("lifestyle_weight", 1.0) +
                weights_b.get("lifestyle_weight", 1.0)
            ) / 2,
            "values_score": 1.0,
            "personality_score": (
                weights_a.get("personality_weight", 1.0) +
                weights_b.get("personality_weight", 1.0)
            ) / 2,
            "mutual_preference_score": 1.0,
        }

        weighted_total = 0.0
        total_weight = 0.0
        max_possible = 0.0

        for dimension, score in scores.items():
            if dimension == "semantic_similarity_score":
                continue
            weight = weights.get(dimension, 1.0)
            max_score = self.MAX_SCORES.get(dimension, 10)
            weighted_total += score * weight
            max_possible += max_score * weight

        # Normalize to 0-100
        base_score = (weighted_total / max_possible * 100) if max_possible > 0 else 0

        # Add semantic similarity bonus (up to 10 extra points)
        semantic_bonus = scores.get("semantic_similarity_score", 0) * 0.1

        return min(100.0, base_score + semantic_bonus)

    # ─── Dimension Scorers ───────────────────────────────────────────────────

    def _religion_score(self, profile_a: dict, profile_b: dict) -> float:
        """Religion compatibility (max 20 points)."""
        religion_a = profile_a.get("religion")
        religion_b = profile_b.get("religion")

        if not religion_a or not religion_b:
            return 10.0  # Neutral if unknown

        if religion_a == religion_b:
            # Same religion — check practice level compatibility
            practice_a = profile_a.get("religious_practice", "moderate")
            practice_b = profile_b.get("religious_practice", "moderate")

            practice_levels = {
                "very_practicing": 4, "moderate": 3,
                "cultural": 2, "not_practicing": 1
            }
            level_a = practice_levels.get(practice_a, 2)
            level_b = practice_levels.get(practice_b, 2)
            diff = abs(level_a - level_b)

            if diff == 0:
                return 20.0
            elif diff == 1:
                return 16.0
            elif diff == 2:
                return 10.0
            else:
                return 5.0
        else:
            # Different religions — partial score
            compatible_pairs = {
                ("ethiopian_orthodox", "catholic"),
                ("ethiopian_orthodox", "protestant"),
                ("catholic", "protestant"),
            }
            pair = tuple(sorted([religion_a, religion_b]))
            if pair in compatible_pairs:
                return 8.0
            return 0.0

    def _location_score(self, profile_a: dict, profile_b: dict) -> float:
        """Location proximity score (max 10 points)."""
        city_a = profile_a.get("city", "").lower()
        city_b = profile_b.get("city", "").lower()
        region_a = profile_a.get("region", "").lower()
        region_b = profile_b.get("region", "").lower()
        country_a = profile_a.get("country", "").lower()
        country_b = profile_b.get("country", "").lower()

        if city_a and city_b and city_a == city_b:
            return 10.0
        elif region_a and region_b and region_a == region_b:
            return 7.0
        elif country_a and country_b and country_a == country_b:
            return 5.0
        else:
            # Different countries — diaspora situation
            return 3.0

    def _age_score(
        self,
        profile_a: dict, requirements_a: dict,
        profile_b: dict, requirements_b: dict,
    ) -> float:
        """Age compatibility (max 10 points)."""
        age_a = profile_a.get("age", 0)
        age_b = profile_b.get("age", 0)

        if not age_a or not age_b:
            return 5.0

        # Check if within each other's preferred range
        a_wants_b = (
            (not requirements_a.get("min_age") or age_b >= requirements_a["min_age"]) and
            (not requirements_a.get("max_age") or age_b <= requirements_a["max_age"])
        )
        b_wants_a = (
            (not requirements_b.get("min_age") or age_a >= requirements_b["min_age"]) and
            (not requirements_b.get("max_age") or age_a <= requirements_b["max_age"])
        )

        if a_wants_b and b_wants_a:
            return 10.0
        elif a_wants_b or b_wants_a:
            return 6.0
        else:
            age_diff = abs(age_a - age_b)
            if age_diff <= 5:
                return 4.0
            return 1.0

    def _education_score(self, profile_a: dict, profile_b: dict) -> float:
        """Education compatibility (max 8 points)."""
        edu_levels = {
            "primary": 1, "secondary": 2, "diploma": 3,
            "bachelors": 4, "masters": 5, "phd": 6
        }
        level_a = edu_levels.get(profile_a.get("education_level", ""), 0)
        level_b = edu_levels.get(profile_b.get("education_level", ""), 0)

        if not level_a or not level_b:
            return 4.0

        diff = abs(level_a - level_b)
        if diff == 0:
            return 8.0
        elif diff == 1:
            return 6.0
        elif diff == 2:
            return 4.0
        else:
            return 2.0

    def _lifestyle_score(self, profile_a: dict, profile_b: dict) -> float:
        """Lifestyle compatibility (max 12 points)."""
        score = 0.0

        # Smoking compatibility (4 points)
        smoking_a = profile_a.get("smoking", "no")
        smoking_b = profile_b.get("smoking", "no")
        if smoking_a == smoking_b:
            score += 4.0
        elif "no" in [smoking_a, smoking_b]:
            score += 1.0
        else:
            score += 2.0

        # Alcohol compatibility (4 points)
        alcohol_a = profile_a.get("alcohol", "no")
        alcohol_b = profile_b.get("alcohol", "no")
        if alcohol_a == alcohol_b:
            score += 4.0
        elif "no" in [alcohol_a, alcohol_b]:
            score += 1.0
        else:
            score += 2.0

        # Fasting compatibility (4 points — important in Ethiopia)
        fasting_a = profile_a.get("observes_fasting")
        fasting_b = profile_b.get("observes_fasting")
        if fasting_a is not None and fasting_b is not None:
            if fasting_a == fasting_b:
                score += 4.0
            else:
                score += 1.0
        else:
            score += 2.0

        return score

    def _values_score(self, profile_a: dict, profile_b: dict) -> float:
        """
        Values alignment score (max 20 points).
        Based on core values overlap.
        Semantic similarity handled separately via embeddings.
        """
        values_a = set(profile_a.get("core_values", []))
        values_b = set(profile_b.get("core_values", []))

        if not values_a or not values_b:
            return 10.0

        intersection = len(values_a & values_b)
        union = len(values_a | values_b)
        jaccard = intersection / union if union > 0 else 0

        # Relationship goals compatibility
        goal_a = profile_a.get("relationship_goal")
        goal_b = profile_b.get("relationship_goal")
        goal_match = 1.0 if goal_a == goal_b else 0.5 if goal_a and goal_b else 0.75

        # Children agreement
        wants_a = profile_a.get("wants_children")
        wants_b = profile_b.get("wants_children")
        children_match = 1.0
        if wants_a is not None and wants_b is not None:
            children_match = 1.0 if wants_a == wants_b else 0.3

        base = jaccard * 12  # Values overlap max 12 points
        goal_bonus = goal_match * 5  # Goal match max 5 points
        children_bonus = children_match * 3  # Children agreement max 3 points

        return min(20.0, base + goal_bonus + children_bonus)

    def _personality_score(self, profile_a: dict, profile_b: dict) -> float:
        """Personality compatibility (max 15 points)."""
        scores_a = profile_a.get("personality_scores", {})
        scores_b = profile_b.get("personality_scores", {})

        if not scores_a or not scores_b:
            return 7.5

        # Compare personality dimensions
        dimensions = [
            "family_orientation", "conflict_style", "communication_style",
            "ambition_level", "social_values", "decision_making"
        ]

        total_diff = 0.0
        count = 0
        for dim in dimensions:
            val_a = scores_a.get(dim, 5)
            val_b = scores_b.get(dim, 5)
            total_diff += abs(val_a - val_b)
            count += 1

        if count == 0:
            return 7.5

        avg_diff = total_diff / count
        # Scale: 0 diff = 15 points, 10 diff = 0 points
        score = max(0, 15 - (avg_diff * 1.5))
        return round(score, 2)

    def _mutual_preference_score(
        self,
        profile_a: dict, requirements_a: dict,
        profile_b: dict, requirements_b: dict,
    ) -> float:
        """
        Score based on how well each person fits
        what the other person explicitly said they want.
        Max 5 points.
        """
        score = 0.0

        # Check preferred personality traits
        traits_a_wants = requirements_a.get("preferred_personality_traits", [])
        traits_b_has = profile_b.get("core_values", [])
        if traits_a_wants:
            overlap = len(set(traits_a_wants) & set(traits_b_has))
            score += min(2.5, overlap * 0.5)

        traits_b_wants = requirements_b.get("preferred_personality_traits", [])
        traits_a_has = profile_a.get("core_values", [])
        if traits_b_wants:
            overlap = len(set(traits_b_wants) & set(traits_a_has))
            score += min(2.5, overlap * 0.5)

        return min(5.0, score)

/**
 * Matching and interest API calls.
 */
import { apiClient } from "./client";
import type { MatchCard, Interest } from "@/types";

export const matchesApi = {
  async getMatches(page = 1, pageSize = 10, minScore = 40): Promise<{
    matches: MatchCard[];
    total: number;
    has_more: boolean;
  }> {
    const response = await apiClient.get("/matches", {
      params: { page, page_size: pageSize, min_score: minScore },
    });
    return response.data;
  },

  async sendInterest(receiverId: string, message?: string): Promise<{
    interest: Interest;
    conversation_id?: string;
    message: string;
  }> {
    const response = await apiClient.post("/matches/interests", {
      receiver_id: receiverId,
      message,
    });
    return response.data;
  },

  async getReceivedInterests(page = 1): Promise<{ interests: Interest[] }> {
    const response = await apiClient.get("/matches/interests/received", {
      params: { page },
    });
    return response.data;
  },

  async respondToInterest(interestId: string, accept: boolean): Promise<{
    interest: Interest;
    conversation_id?: string;
    message: string;
  }> {
    const response = await apiClient.post("/matches/interests/respond", {
      interest_id: interestId,
      accept,
    });
    return response.data;
  },

  async updateRelationshipStage(
    userBId: string,
    stage: string,
    notes?: string
  ): Promise<{ message: string; stage: string }> {
    const response = await apiClient.patch("/matches/relationship-stage", {
      user_b_id: userBId,
      stage,
      notes,
    });
    return response.data;
  },

  async sendGift(
    receiverId: string,
    giftType: string,
    message?: string
  ): Promise<{ message: string }> {
    const response = await apiClient.post("/matches/gifts", {
      receiver_id: receiverId,
      gift_type: giftType,
      message,
    });
    return response.data;
  },
};

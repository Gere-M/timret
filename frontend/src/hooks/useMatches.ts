/**
 * Matches hook — fetches AI match recommendations with pagination.
 */
"use client";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { matchesApi } from "@/lib/api/matches";
import toast from "react-hot-toast";

export function useMatches(minScore = 40) {
  return useInfiniteQuery({
    queryKey: ["matches", minScore],
    queryFn: ({ pageParam = 1 }) =>
      matchesApi.getMatches(pageParam as number, 10, minScore),
    getNextPageParam: (lastPage, allPages) =>
      lastPage.has_more ? allPages.length + 1 : undefined,
    initialPageParam: 1,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useSendInterest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      receiverId,
      message,
    }: {
      receiverId: string;
      message?: string;
    }) => matchesApi.sendInterest(receiverId, message),
    onSuccess: (data) => {
      if (data.conversation_id) {
        toast.success("🎉 Mutual match! Chat is now unlocked.");
        queryClient.invalidateQueries({ queryKey: ["conversations"] });
      } else {
        toast.success("Interest sent!");
      }
      queryClient.invalidateQueries({ queryKey: ["matches"] });
    },
    onError: (error: unknown) => {
      const message =
        (error as { response?: { data?: { detail?: string } } }).response?.data?.detail ||
        "Failed to send interest.";
      toast.error(message);
    },
  });
}

export function useReceivedInterests() {
  return useInfiniteQuery({
    queryKey: ["interests", "received"],
    queryFn: ({ pageParam = 1 }) => matchesApi.getReceivedInterests(pageParam as number),
    getNextPageParam: (lastPage) =>
      (lastPage as { interests: unknown[] }).interests?.length === 20 ? 2 : undefined,
    initialPageParam: 1,
  });
}

export function useRespondToInterest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ interestId, accept }: { interestId: string; accept: boolean }) =>
      matchesApi.respondToInterest(interestId, accept),
    onSuccess: (data) => {
      if (data.conversation_id) {
        toast.success("💬 Interest accepted! Chat is unlocked.");
      } else {
        toast("Interest declined.");
      }
      queryClient.invalidateQueries({ queryKey: ["interests"] });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

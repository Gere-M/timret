/**
 * Messages page — conversation list + chat window.
 */
"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ChatWindow } from "@/components/messaging/ChatWindow";
import { cn, timeAgo } from "@/lib/utils";
import { apiClient } from "@/lib/api/client";
import { useAuthStore } from "@/store/authStore";
import type { Conversation } from "@/types";

export default function MessagesPage() {
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const { user } = useAuthStore();

  const { data, isLoading } = useQuery({
    queryKey: ["conversations"],
    queryFn: async () => {
      const res = await apiClient.get("/messages/conversations");
      return res.data as { conversations: Conversation[]; total: number };
    },
    refetchInterval: 10000,
  });

  const conversations = data?.conversations ?? [];

  return (
    <DashboardLayout>
      <div className="flex h-[calc(100vh-12rem)] lg:h-[calc(100vh-6rem)] gap-4">
        {/* Conversation List */}
        <aside
          className={cn(
            "w-full lg:w-80 flex-shrink-0 bg-white rounded-2xl shadow-card overflow-hidden flex flex-col",
            selectedConversation ? "hidden lg:flex" : "flex"
          )}
        >
          <div className="p-4 border-b">
            <h1 className="font-bold text-gray-900 flex items-center gap-2">
              <MessageCircle className="w-5 h-5 text-primary-500" />
              Messages
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {conversations.length} conversation{conversations.length !== 1 ? "s" : ""}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="space-y-3 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 animate-pulse">
                    <div className="w-10 h-10 bg-gray-200 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-gray-200 rounded w-24" />
                      <div className="h-2 bg-gray-100 rounded w-32" />
                    </div>
                  </div>
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center px-6 py-12">
                <div className="text-4xl mb-3">💬</div>
                <p className="font-semibold text-gray-700 mb-1">No Conversations Yet</p>
                <p className="text-sm text-gray-400">
                  When you match with someone, your conversation will appear here.
                </p>
              </div>
            ) : (
              <ul role="list">
                {conversations.map((conv) => {
                  const other = conv.participants.find((p) => p.user_id !== user?.id);
                  const isSelected = selectedConversation?.id === conv.id;
                  return (
                    <li key={conv.id}>
                      <button
                        onClick={() => setSelectedConversation(conv)}
                        className={cn(
                          "w-full flex items-center gap-3 p-4 hover:bg-gray-50 transition-colors text-left border-b border-gray-50",
                          isSelected && "bg-primary-50 border-primary-100"
                        )}
                        aria-current={isSelected ? "true" : undefined}
                        aria-label={`Conversation with ${other?.display_name}`}
                      >
                        <div className="relative flex-shrink-0">
                          <div className="w-11 h-11 rounded-full bg-primary-100 flex items-center justify-center font-bold text-primary-600">
                            {other?.display_name?.[0]?.toUpperCase()}
                          </div>
                          {other?.is_online && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-white" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <p className="font-semibold text-gray-900 text-sm truncate">
                              {other?.display_name}
                            </p>
                            {conv.last_message_at && (
                              <span className="text-xs text-gray-400 flex-shrink-0 ml-2">
                                {timeAgo(conv.last_message_at)}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-400 truncate mt-0.5">
                            {conv.last_message_preview || "Say hello!"}
                          </p>
                        </div>
                        {conv.unread_count > 0 && (
                          <span className="flex-shrink-0 bg-primary-500 text-white text-xs rounded-full min-w-[20px] h-5 flex items-center justify-center px-1">
                            {conv.unread_count}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* Chat Window */}
        <div
          className={cn(
            "flex-1",
            !selectedConversation ? "hidden lg:block" : "block"
          )}
        >
          {selectedConversation && user ? (
            <ChatWindow
              conversation={selectedConversation}
              currentUserId={user.id}
              onBack={() => setSelectedConversation(null)}
            />
          ) : (
            <div className="hidden lg:flex h-full bg-white rounded-2xl shadow-card items-center justify-center text-center px-8">
              <div>
                <div className="text-5xl mb-4">💭</div>
                <h3 className="font-bold text-gray-900 mb-2">Select a Conversation</h3>
                <p className="text-gray-400 text-sm">
                  Choose a conversation from the left to start chatting.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

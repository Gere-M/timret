/**
 * Chat window component with real-time WebSocket messaging.
 */
"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Mic, Image as ImageIcon, SmilePlus, ArrowLeft } from "lucide-react";
import { cn, timeAgo } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { Message, Conversation } from "@/types";
import { useWebSocket } from "@/hooks/useWebSocket";
import { apiClient } from "@/lib/api/client";

interface ChatWindowProps {
  conversation: Conversation;
  currentUserId: string;
  onBack?: () => void;
}

export function ChatWindow({ conversation, currentUserId, onBack }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [otherUserTyping, setOtherUserTyping] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  const otherParticipant = conversation.participants.find(
    (p) => p.user_id !== currentUserId
  );

  // WebSocket connection
  const { sendMessage: wsSend, isConnected } = useWebSocket({
    onMessage: (data) => {
      if (data.type === "message" && data.data.conversation_id === conversation.id) {
        setMessages((prev) => [...prev, data.data as Message]);
        scrollToBottom();
        // Mark as read
        wsSend({ type: "read", conversation_id: conversation.id, message_ids: [data.data.id] });
      } else if (data.type === "typing" && data.conversation_id === conversation.id) {
        setOtherUserTyping(data.is_typing);
      }
    },
  });

  // Subscribe to conversation
  useEffect(() => {
    if (isConnected) {
      wsSend({ type: "subscribe", conversation_id: conversation.id });
    }
  }, [isConnected, conversation.id]);

  // Load initial messages
  useEffect(() => {
    async function loadMessages() {
      setIsLoading(true);
      try {
        const response = await apiClient.get(
          `/messages/conversations/${conversation.id}`
        );
        setMessages(response.data.messages);
      } catch (error) {
        console.error("Failed to load messages:", error);
      } finally {
        setIsLoading(false);
        scrollToBottom();
      }
    }
    loadMessages();
  }, [conversation.id]);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 50);
  }, []);

  const handleSend = useCallback(() => {
    const content = inputValue.trim();
    if (!content || !isConnected) return;

    wsSend({
      type: "message",
      conversation_id: conversation.id,
      content,
    });

    setInputValue("");
    inputRef.current?.focus();
  }, [inputValue, isConnected, conversation.id, wsSend]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTyping = () => {
    if (!isTyping) {
      setIsTyping(true);
      wsSend({ type: "typing", conversation_id: conversation.id, is_typing: true });
    }
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      wsSend({ type: "typing", conversation_id: conversation.id, is_typing: false });
    }, 2000);
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl shadow-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b bg-white">
        {onBack && (
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
        )}

        <div className="relative">
          <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center">
            {otherParticipant?.profile_photo_url ? (
              <img
                src={otherParticipant.profile_photo_url}
                alt={otherParticipant.display_name}
                className="w-10 h-10 rounded-full object-cover"
              />
            ) : (
              <span className="text-primary-600 font-bold text-sm">
                {otherParticipant?.display_name[0]?.toUpperCase()}
              </span>
            )}
          </div>
          {otherParticipant?.is_online && (
            <span
              className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-400 rounded-full border-2 border-white"
              aria-label="Online"
            />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 truncate">
            {otherParticipant?.display_name}
          </h3>
          <p className="text-xs text-gray-500">
            {otherParticipant?.is_online ? "Online" : "Offline"}
          </p>
        </div>

        {!isConnected && (
          <span className="text-xs text-amber-500 bg-amber-50 px-2 py-0.5 rounded-full">
            Reconnecting...
          </span>
        )}
      </div>

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50"
        role="log"
        aria-label="Chat messages"
        aria-live="polite"
      >
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="text-4xl mb-3">💬</div>
            <p className="text-gray-500 text-sm">
              Start the conversation! Say hello.
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((message, index) => {
              const isOwn = message.sender_id === currentUserId;
              const showTime =
                index === 0 ||
                new Date(message.created_at).getTime() -
                  new Date(messages[index - 1].created_at).getTime() >
                  5 * 60 * 1000;

              return (
                <div key={message.id}>
                  {showTime && (
                    <div className="text-center text-xs text-gray-400 my-2">
                      {timeAgo(message.created_at)}
                    </div>
                  )}
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn("flex", isOwn ? "justify-end" : "justify-start")}
                  >
                    <div
                      className={cn(
                        "max-w-[75%] px-4 py-2.5 rounded-2xl text-sm",
                        isOwn
                          ? "bg-primary-500 text-white rounded-br-md"
                          : "bg-white text-gray-800 shadow-sm rounded-bl-md"
                      )}
                      aria-label={`${isOwn ? "You" : otherParticipant?.display_name}: ${message.content}`}
                    >
                      {message.message_type === "text" && (
                        <p className="leading-relaxed">{message.content}</p>
                      )}
                      {message.message_type === "gift" && (
                        <p className="text-lg">{message.content}</p>
                      )}

                      <div
                        className={cn(
                          "text-right text-xs mt-1",
                          isOwn ? "text-primary-200" : "text-gray-400"
                        )}
                      >
                        {message.status === "read" && isOwn && "✓✓ "}
                        {message.status === "delivered" && isOwn && "✓ "}
                        {new Date(message.created_at).toLocaleTimeString("en", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                  </motion.div>
                </div>
              );
            })}
          </AnimatePresence>
        )}

        {/* Typing Indicator */}
        <AnimatePresence>
          {otherUserTyping && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2"
              aria-live="polite"
              aria-label={`${otherParticipant?.display_name} is typing`}
            >
              <div className="bg-white shadow-sm px-4 py-2.5 rounded-2xl rounded-bl-md flex gap-1">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce-gentle"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t">
        <div className="flex items-center gap-2">
          <button
            className="p-2 text-gray-400 hover:text-primary-500 transition-colors rounded-lg hover:bg-gray-50"
            aria-label="Add emoji"
          >
            <SmilePlus className="w-5 h-5" />
          </button>

          <div className="flex-1">
            <Input
              ref={inputRef}
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                handleTyping();
              }}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              className="rounded-full border-gray-200"
              aria-label="Message input"
              disabled={!isConnected}
              autoComplete="off"
            />
          </div>

          <Button
            onClick={handleSend}
            disabled={!inputValue.trim() || !isConnected}
            size="sm"
            className="rounded-full w-10 h-10 p-0"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

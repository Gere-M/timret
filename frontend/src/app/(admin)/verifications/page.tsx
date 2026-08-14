/**
 * Admin Verifications — review pending ID verification requests.
 */
"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Shield, CheckCircle, XCircle, Clock,
  ChevronLeft, ChevronRight, Eye, ZoomIn,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/forms/Textarea";
import { timeAgo } from "@/lib/utils";
import { apiClient } from "@/lib/api/client";
import toast from "react-hot-toast";

interface Verification {
  id: string;
  user_id: string;
  verification_type: string;
  status: string;
  document_url?: string;
  selfie_url?: string;
  document_number?: string;
  created_at: string;
}

export default function AdminVerificationsPage() {
  const [page, setPage] = useState(1);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "verifications", "pending", page],
    queryFn: async () => {
      const res = await apiClient.get("/admin/verifications/pending", {
        params: { page, page_size: 10 },
      });
      return res.data as { verifications: Verification[]; page: number };
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ id, approved }: { id: string; approved: boolean }) => {
      await apiClient.post(`/admin/verifications/${id}/review`, null, {
        params: {
          approved,
          rejection_reason: !approved ? rejectionReason : undefined,
          notes: notes || undefined,
        },
      });
    },
    onSuccess: (_, { approved }) => {
      toast.success(approved ? "Verification approved ✓" : "Verification rejected");
      queryClient.invalidateQueries({ queryKey: ["admin", "verifications"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
      setReviewingId(null);
      setNotes("");
      setRejectionReason("");
    },
    onError: () => toast.error("Review failed. Please try again."),
  });

  const verifications = data?.verifications ?? [];

  return (
    <DashboardLayout>
      <div className="mb-6">
        <h1 className="section-heading flex items-center gap-2">
          <Shield className="w-6 h-6 text-amber-500" />
          ID Verifications
        </h1>
        <p className="section-subheading">Review pending identity verification requests</p>
      </div>

      {/* Image Preview Modal */}
      {previewUrl && (
        <div
          className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <div className="relative max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
            <img src={previewUrl} alt="Document preview" className="w-full rounded-2xl" />
            <button
              onClick={() => setPreviewUrl(null)}
              className="absolute top-3 right-3 w-8 h-8 bg-white rounded-full flex items-center justify-center text-gray-700 shadow"
              aria-label="Close preview"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl h-36 animate-pulse" />
          ))
        ) : verifications.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-card p-12 text-center">
            <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
            <h3 className="font-bold text-gray-900 mb-1">All Clear!</h3>
            <p className="text-gray-500 text-sm">No pending verifications to review.</p>
          </div>
        ) : (
          verifications.map((v) => (
            <div key={v.id} className="bg-white rounded-2xl shadow-card p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      <Clock className="w-3 h-3" />
                      Pending Review
                    </span>
                    <span className="text-xs text-gray-400 capitalize">
                      {v.verification_type.replace("_", " ")}
                    </span>
                    <span className="text-xs text-gray-400">
                      {timeAgo(v.created_at)}
                    </span>
                  </div>

                  <p className="text-sm text-gray-600 mb-2">
                    <span className="font-semibold">User ID:</span>{" "}
                    <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">{v.user_id}</code>
                  </p>

                  {v.document_number && (
                    <p className="text-sm text-gray-600 mb-3">
                      <span className="font-semibold">Document #:</span> {v.document_number}
                    </p>
                  )}

                  {/* Document thumbnails */}
                  <div className="flex gap-3">
                    {v.document_url && (
                      <button
                        onClick={() => setPreviewUrl(v.document_url!)}
                        className="relative w-20 h-16 bg-gray-100 rounded-lg overflow-hidden border-2 border-gray-200 hover:border-primary-400 transition-all group"
                        aria-label="View document"
                      >
                        <img src={v.document_url} alt="ID Document" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center">
                          <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <p className="absolute bottom-0 inset-x-0 text-center text-[10px] bg-black/50 text-white py-0.5">ID Doc</p>
                      </button>
                    )}
                    {v.selfie_url && (
                      <button
                        onClick={() => setPreviewUrl(v.selfie_url!)}
                        className="relative w-20 h-16 bg-gray-100 rounded-lg overflow-hidden border-2 border-gray-200 hover:border-primary-400 transition-all group"
                        aria-label="View selfie"
                      >
                        <img src={v.selfie_url} alt="Selfie" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center">
                          <ZoomIn className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <p className="absolute bottom-0 inset-x-0 text-center text-[10px] bg-black/50 text-white py-0.5">Selfie</p>
                      </button>
                    )}
                  </div>
                </div>

                {/* Review actions */}
                <div className="flex flex-col items-end gap-2">
                  {reviewingId !== v.id ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setReviewingId(v.id)}
                      leftIcon={<Eye className="w-4 h-4" />}
                    >
                      Review
                    </Button>
                  ) : (
                    <div className="min-w-[260px] border border-gray-200 rounded-xl p-4 bg-gray-50">
                      <p className="text-xs font-semibold text-gray-700 mb-2">Review Decision</p>

                      <Textarea
                        placeholder="Admin notes (optional)"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={2}
                        className="mb-2 text-xs"
                      />

                      {/* Rejection reason field — shown when rejecting */}
                      <Textarea
                        placeholder="Rejection reason (required if rejecting)"
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        rows={2}
                        className="mb-3 text-xs"
                      />

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => reviewMutation.mutate({ id: v.id, approved: true })}
                          isLoading={reviewMutation.isPending}
                          leftIcon={<CheckCircle className="w-3.5 h-3.5" />}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          className="flex-1"
                          onClick={() => {
                            if (!rejectionReason.trim()) {
                              toast.error("Please provide a rejection reason");
                              return;
                            }
                            reviewMutation.mutate({ id: v.id, approved: false });
                          }}
                          isLoading={reviewMutation.isPending}
                          leftIcon={<XCircle className="w-3.5 h-3.5" />}
                        >
                          Reject
                        </Button>
                      </div>

                      <button
                        onClick={() => setReviewingId(null)}
                        className="mt-2 w-full text-xs text-gray-400 hover:text-gray-600"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}

        {/* Pagination */}
        {verifications.length >= 10 && (
          <div className="flex justify-center gap-3 pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              leftIcon={<ChevronLeft className="w-4 h-4" />}
            >
              Previous
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPage(p => p + 1)}
              rightIcon={<ChevronRight className="w-4 h-4" />}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

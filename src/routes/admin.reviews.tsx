import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check, Trash2, Star } from "lucide-react";
import { getAllReviews, setReviewApproval, deleteReview } from "@/lib/api/admin.functions";

export const Route = createFileRoute("/admin/reviews")({
  component: AdminReviewsPage,
});

function AdminReviewsPage() {
  const fn = useServerFn(getAllReviews);
  const approveFn = useServerFn(setReviewApproval);
  const delFn = useServerFn(deleteReview);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin", "reviews"], queryFn: () => fn() });
  const refetch = () => qc.invalidateQueries({ queryKey: ["admin", "reviews"] });

  const approve = useMutation({
    mutationFn: (v: { id: string; approved: boolean }) => approveFn({ data: v }),
    onSuccess: () => { refetch(); toast.success("Updated"); },
    onError: (e) => toast.error((e as Error).message),
  });
  const del = useMutation({
    mutationFn: (v: { id: string }) => delFn({ data: v }),
    onSuccess: () => { refetch(); toast.success("Deleted"); },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl font-extrabold">Reviews</h1>
        <p className="text-sm text-white/60">Approve, feature, or remove customer reviews.</p>
      </header>

      {isLoading && <p className="text-sm text-white/60">Loading…</p>}

      <div className="space-y-3">
        {(data ?? []).map((r) => (
          <div key={r.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-base font-extrabold">{r.customer_name}</p>
                  <span className="inline-flex items-center gap-0.5 text-xs">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={`h-3.5 w-3.5 ${i < r.rating ? "fill-accent text-accent" : "text-white/30"}`} />
                    ))}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${r.approved ? "bg-emerald-500/20 text-emerald-300" : "bg-amber-500/20 text-amber-300"}`}>
                    {r.approved ? "Approved" : "Pending"}
                  </span>
                </div>
                <p className="mt-2 text-sm">{r.body}</p>
                <p className="mt-1 text-xs text-white/40">{new Date(r.created_at).toLocaleString()}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  onClick={() => approve.mutate({ id: r.id, approved: !r.approved })}
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold hover:bg-white/10"
                >
                  <Check className="h-3 w-3" /> {r.approved ? "Unapprove" : "Approve"}
                </button>
                <button
                  onClick={() => { if (confirm("Delete this review?")) del.mutate({ id: r.id }); }}
                  className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/20"
                >
                  <Trash2 className="h-3 w-3" /> Delete
                </button>
              </div>
            </div>
          </div>
        ))}
        {!isLoading && (data ?? []).length === 0 && (
          <p className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center text-sm text-white/50">No reviews yet.</p>
        )}
      </div>
    </div>
  );
}

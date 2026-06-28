import { create } from "zustand";
import { persist } from "zustand/middleware";

export type BranchSlug = "bufferzone";

type BranchState = {
  slug: BranchSlug | null;
  setSlug: (s: BranchSlug) => void;
  clear: () => void;
};

export const useBranch = create<BranchState>()(
  persist(
    (set) => ({
      slug: "bufferzone",
      setSlug: (slug) => set({ slug }),
      clear: () => set({ slug: "bufferzone" }),
    }),
    { name: "pizza-run-branch" },
  ),
);

export const BRANCH_LABELS: Record<BranchSlug, string> = {
  bufferzone: "Pizza Run — Buffer Zone",
};

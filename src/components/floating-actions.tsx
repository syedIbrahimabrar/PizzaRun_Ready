import { Phone, MessageCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getBranches } from "@/lib/api/menu.functions";
import { BRAND } from "@/lib/brand";

export type PickerBranch = {
  id: string;
  slug: string;
  name: string;
  phone: string;
  whatsapp_number?: string | null;
  address?: string;
  instagram_url?: string | null;
  facebook_url?: string | null;
  email?: string | null;
};

export function FloatingActions() {
  const fn = useServerFn(getBranches);
  const { data } = useQuery({ queryKey: ["branches"], queryFn: () => fn() });
  const branch = (data ?? [])[0] as PickerBranch | undefined;

  const phone = (branch?.phone ?? BRAND.primaryPhone).replace(/\s+/g, "");
  const wa = (branch?.whatsapp_number ?? branch?.phone ?? BRAND.whatsappNumber).replace(/\D/g, "");

  return (
    <div className="pointer-events-none fixed bottom-5 right-4 z-40 flex flex-col gap-3 sm:bottom-6 sm:right-6">
      <a
        href={`https://wa.me/${wa}`}
        target="_blank"
        rel="noreferrer noopener"
        aria-label="WhatsApp Pizza Run"
        className="pointer-events-auto grid h-14 w-14 place-items-center rounded-full bg-[oklch(0.65_0.18_150)] text-white shadow-xl shadow-black/20 transition-transform hover:scale-110"
      >
        <MessageCircle className="h-6 w-6" />
      </a>
      <a
        href={`tel:${phone}`}
        aria-label="Call Pizza Run"
        className="pointer-events-auto grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-xl shadow-primary/30 transition-transform hover:scale-110"
        style={{ animation: "pulse-glow 2.5s infinite" }}
      >
        <Phone className="h-6 w-6" />
      </a>
    </div>
  );
}

// Kept for back-compat with any other importers; renders nothing.
export function BranchPicker(_: {
  title: string;
  branches: PickerBranch[];
  onClose: () => void;
  getHref: (b: PickerBranch) => string;
  external?: boolean;
}) {
  return null;
}

import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  LayoutDashboard, ShoppingBag, Pizza, Tags, Star, MapPin,
  Settings as SettingsIcon, LogOut, Lock, Loader2, Eye, EyeOff,
  Menu as MenuIcon, X, Layers,
} from "lucide-react";
import { ASSETS } from "@/lib/assets";
import {
  ADMIN_SESSION_KEY,
  clearAdminSession,
  getAdminBranch,
  getAdminToken,
  setAdminSession,
  verifyAdminPassword,
} from "@/lib/admin-auth";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({ meta: [{ title: "Admin — Pizza Run" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: AdminShell,
});

const NAV: Array<{ to: string; label: string; icon: typeof LayoutDashboard; exact?: boolean }> = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { to: "/admin/menu", label: "Menu", icon: Pizza },
  { to: "/admin/categories", label: "Categories", icon: Layers },
  { to: "/admin/deals", label: "Deals", icon: Tags },
  { to: "/admin/reviews", label: "Reviews", icon: Star },
  { to: "/admin/branches", label: "Branch", icon: MapPin },
  { to: "/admin/settings", label: "Settings", icon: SettingsIcon },
];

const BRANCH_LABEL: Record<string, string> = {
  bufferzone: "Pizza Run — Buffer Zone",
};

function AdminShell() {
  const [unlocked, setUnlocked] = useState(false);
  const [branch, setBranch] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const tok = getAdminToken();
    const br = getAdminBranch();
    setUnlocked(Boolean(tok && br));
    setBranch(br);
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === ADMIN_SESSION_KEY) {
        setUnlocked(Boolean(getAdminToken() && getAdminBranch()));
        setBranch(getAdminBranch());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  if (!ready) return <div className="min-h-screen bg-[#0a0a0d]" />;
  if (!unlocked || !branch) {
    return <LockScreen onUnlock={(b) => { setUnlocked(true); setBranch(b); }} />;
  }
  return <AdminLayout branch={branch} onLogout={() => { setUnlocked(false); setBranch(null); }} />;
}

/* -------------------------- LOCK SCREEN -------------------------- */

const LOCKOUT_KEY = "pr_admin_lockout";
const ATTEMPTS_KEY = "pr_admin_attempts";
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;

function LockScreen({ onUnlock }: { onUnlock: (branch: string) => void }) {
  const verify = useServerFn(verifyAdminPassword);
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);
  const [lockedUntil, setLockedUntil] = useState<number>(() => Number(sessionStorage.getItem(LOCKOUT_KEY) ?? 0));
  const [now, setNow] = useState<number>(Date.now());

  useEffect(() => {
    if (lockedUntil <= Date.now()) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [lockedUntil]);

  const locked = lockedUntil > now;
  const remaining = Math.max(0, Math.ceil((lockedUntil - now) / 1000));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading || locked) return;
    setLoading(true);
    try {
      const res = await verify({ data: { password } });
      if (res.ok) {
        setAdminSession(password, res.branch);
        sessionStorage.removeItem(ATTEMPTS_KEY);
        sessionStorage.removeItem(LOCKOUT_KEY);
        toast.success(`Welcome — ${BRANCH_LABEL[res.branch]}`);
        onUnlock(res.branch);
      } else {
        const attempts = Number(sessionStorage.getItem(ATTEMPTS_KEY) ?? 0) + 1;
        sessionStorage.setItem(ATTEMPTS_KEY, String(attempts));
        setShake(true); setTimeout(() => setShake(false), 500);
        if (attempts >= MAX_ATTEMPTS) {
          const until = Date.now() + LOCKOUT_MS;
          sessionStorage.setItem(LOCKOUT_KEY, String(until));
          setLockedUntil(until);
          sessionStorage.setItem(ATTEMPTS_KEY, "0");
          toast.error("Too many attempts. Locked for 30s.");
        } else {
          toast.error(`Incorrect password (${MAX_ATTEMPTS - attempts} left)`);
        }
        setPassword("");
      }
    } catch (err) {
      console.error(err);
      toast.error("Could not verify. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-[#0a0a0d] p-4 text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-primary/30 blur-3xl animate-pulse" />
        <div className="absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-accent/25 blur-3xl animate-pulse [animation-delay:1s]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-20%,rgba(255,255,255,0.06),transparent_60%)]" />
      </div>

      <div className={`relative w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-8 shadow-2xl backdrop-blur-2xl transition-transform ${shake ? "animate-[shake_0.4s]" : ""}`}>
        <style>{`@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}`}</style>
        <div className="flex flex-col items-center gap-3 text-center">
          <img src={ASSETS.logo} alt="Pizza Run" className="h-16 w-16 object-contain drop-shadow-[0_0_20px_rgba(215,20,26,0.5)]" />
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight">
              <span className="text-primary">PIZZA</span><span className="text-accent"> RUN</span>
            </h1>
            <p className="mt-1 text-xs font-bold uppercase tracking-[0.25em] text-white/60">Admin Console</p>
            <p className="mt-2 text-[11px] text-white/50">Enter the admin password to continue</p>
          </div>
        </div>

        <form onSubmit={submit} className="mt-8 space-y-4">
          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/70">
              <Lock className="h-3.5 w-3.5" /> Access password
            </span>
            <div className="relative">
              <input
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading || locked}
                autoFocus
                placeholder="Enter branch password"
                className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3.5 pr-12 text-sm text-white placeholder-white/40 outline-none transition-colors focus:border-primary focus:bg-white/10 disabled:opacity-50"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white"
                aria-label={showPwd ? "Hide password" : "Show password"}
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </label>

          <button
            type="submit"
            disabled={loading || locked || !password}
            className="relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl gradient-fire px-6 py-3.5 text-sm font-bold text-white shadow-fire transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {locked ? `Locked · ${remaining}s` : loading ? "Verifying…" : "Unlock dashboard"}
          </button>

          <p className="text-center text-[11px] text-white/40">Protected area. Unauthorized access is prohibited.</p>
        </form>
      </div>
    </div>
  );
}

/* -------------------------- ADMIN LAYOUT -------------------------- */

function AdminLayout({ branch, onLogout }: { branch: string; onLogout: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => setMobileOpen(false), [pathname]);

  function logout() {
    clearAdminSession();
    onLogout();
    navigate({ to: "/admin" });
    toast.success("Signed out");
  }

  const branchLabel = BRANCH_LABEL[branch] ?? branch;

  return (
    <div className="flex min-h-screen bg-[#0b0b0f] text-white">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-white/[0.02] backdrop-blur md:flex">
        <div className="flex items-center gap-2 border-b border-white/10 px-5 py-5">
          <img src={ASSETS.logo} alt="" className="h-9 w-9 object-contain" />
          <div>
            <p className="font-display text-base font-extrabold leading-none">
              <span className="text-primary">PIZZA</span><span className="text-accent"> RUN</span>
            </p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-white/50">Admin</p>
          </div>
        </div>
        <div className="border-b border-white/10 px-5 py-3">
          <p className="text-[10px] font-bold uppercase tracking-wider text-white/40">Logged in as</p>
          <p className="mt-0.5 text-sm font-extrabold text-accent">{branchLabel}</p>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {NAV.map((n) => {
            const active = n.exact ? pathname === n.to : pathname.startsWith(n.to);
            const Icon = n.icon;
            return (
              <Link key={n.to} to={n.to as "/admin"}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                  active ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30" : "text-white/70 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" /> {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-3">
          <button onClick={logout} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/70 hover:bg-white/5 hover:text-white">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/10 bg-[#0b0b0f]/80 px-4 py-3 backdrop-blur-xl md:px-6">
          <button onClick={() => setMobileOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] md:hidden" aria-label="Open menu">
            <MenuIcon className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full bg-accent/20 px-3 py-1 text-xs font-bold text-accent sm:inline-block">{branchLabel}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <a href="/" target="_blank" rel="noreferrer" className="hidden rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-white/70 hover:bg-white/10 sm:inline-flex">View site ↗</a>
            <button onClick={logout} className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10 md:hidden" aria-label="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 md:px-8 md:py-8"><Outlet /></main>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 flex h-full w-72 flex-col border-r border-white/10 bg-[#0b0b0f]">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
              <div className="flex items-center gap-2">
                <img src={ASSETS.logo} alt="" className="h-9 w-9 object-contain" />
                <div>
                  <p className="font-display text-base font-extrabold">
                    <span className="text-primary">PIZZA</span><span className="text-accent"> RUN</span>
                  </p>
                  <p className="text-[10px] font-bold uppercase text-accent">{branchLabel}</p>
                </div>
              </div>
              <button onClick={() => setMobileOpen(false)} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-white/10"><X className="h-4 w-4" /></button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {NAV.map((n) => {
                const active = n.exact ? pathname === n.to : pathname.startsWith(n.to);
                const Icon = n.icon;
                return (
                  <Link key={n.to} to={n.to as "/admin"}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                      active ? "bg-primary text-primary-foreground" : "text-white/70 hover:bg-white/5"
                    }`}
                  >
                    <Icon className="h-4 w-4" /> {n.label}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-white/10 p-3">
              <button onClick={logout} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/70 hover:bg-white/5">
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

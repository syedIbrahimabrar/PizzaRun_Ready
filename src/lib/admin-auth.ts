import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";

export const ADMIN_SESSION_KEY = "pr_admin_session";
export const ADMIN_BRANCH_KEY = "pr_admin_branch";

export type AdminBranchSlug = "bufferzone";

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  try { return window.sessionStorage.getItem(ADMIN_SESSION_KEY); } catch { return null; }
}
export function getAdminBranch(): AdminBranchSlug | null {
  if (typeof window === "undefined") return null;
  try {
    const tok = window.sessionStorage.getItem(ADMIN_SESSION_KEY);
    return tok ? "bufferzone" : null;
  } catch { return null; }
}
export function setAdminSession(token: string, _branch: AdminBranchSlug = "bufferzone") {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ADMIN_SESSION_KEY, token);
    window.sessionStorage.setItem(ADMIN_BRANCH_KEY, "bufferzone");
  } catch { /* noop */ }
}
export function clearAdminSession() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    window.sessionStorage.removeItem(ADMIN_BRANCH_KEY);
  } catch { /* noop */ }
}

function expectedPassword(): string {
  return (
    process.env.BUFFERZONE_ADMIN_PASSWORD ||
    process.env.ADMIN_PASSWORD ||
    ""
  );
}

/** Middleware: requires matching admin password. Exposes branch on context. */
export const adminAuth = createMiddleware({ type: "function" })
  .client(async ({ next }) => {
    const token = getAdminToken();
    return next({
      headers: token ? { "x-admin-password": token, "x-admin-branch": "bufferzone" } : {},
    });
  })
  .server(async ({ next }) => {
    const provided = getRequestHeader("x-admin-password") ?? "";
    const expected = expectedPassword();
    if (!expected) throw new Response("Admin not configured", { status: 500 });
    if (provided !== expected) throw new Response("Unauthorized", { status: 401 });
    return next({ context: { branch: "bufferzone" as AdminBranchSlug } });
  });

/** Public endpoint the lock screen calls. */
export const verifyAdminPassword = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) =>
    z.object({ password: z.string().min(1).max(200) }).parse(d),
  )
  .handler(async ({ data }) => {
    await new Promise((r) => setTimeout(r, 250));
    const expected = expectedPassword();
    if (expected && data.password === expected) {
      return { ok: true as const, branch: "bufferzone" as AdminBranchSlug };
    }
    return { ok: false as const };
  });

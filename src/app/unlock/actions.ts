"use server";
import { cookies } from "next/headers";

/**
 * Checking a referral or access code.
 *
 * The backend owns the codes: a teen's referral code from their clinician or
 * school, or an access code from the admin list. This server forwards what was
 * typed and gets yes or no back; no code is ever sent to a browser.
 *
 * If the API cannot be reached nobody gets in. It fails closed and says so.
 */
const API =
  process.env.NEXT_PUBLIC_API_BASE ?? "https://zenomi.elitceler.com/api/v1";

export async function unlock(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim();
  if (!code) return { ok: false, reason: "empty" as const };

  try {
    const res = await fetch(`${API}/access/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product: "zenomilearn", code }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (res.status === 401 || res.status === 400) return { ok: false, reason: "wrong" as const };
    if (!res.ok) return { ok: false, reason: "unavailable" as const };

    const data = await res.json();
    if (!data?.ok) return { ok: false, reason: "wrong" as const };
  } catch {
    return { ok: false, reason: "unavailable" as const };
  }

  (await cookies()).set("zl_unlocked", "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    // A school year: teens should not be asked again every month.
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  return { ok: true as const };
}

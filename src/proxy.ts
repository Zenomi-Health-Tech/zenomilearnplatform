import { NextRequest, NextResponse } from "next/server";

/**
 * ZenomiLearn opens with a referral code.
 *
 * Teens type the referral code their clinician or school gave them (it is also
 * on their Zenomi profile), or arrive from their Zenomi dashboard with it
 * already filled in. Staff and demos can use an access code from the admin
 * list. This runs on the server, so pages are not served at all without the
 * cookie; it is a soft gate for sharing, not an account.
 */
const COOKIE = "zl_unlocked";

/**
 * Open regardless, or the gate cannot render and the site cannot style itself.
 * These are the media folders under public/interactive, not the
 * /interactive/[slug] route, which stays behind the gate.
 */
const OPEN = [
  "/unlock",
  "/_next",
  "/images",
  "/favicon",
  "/icon",
  "/interactive/audio",
  "/interactive/video",
  "/interactive/poster",
];

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (OPEN.some((p) => pathname.startsWith(p))) return NextResponse.next();
  if (req.cookies.get(COOKIE)?.value === "1") return NextResponse.next();

  // Remember where they were headed so the code screen can return them to it.
  // A ?code= on any link is carried over so the screen can fill it in.
  const to = req.nextUrl.clone();
  const code = req.nextUrl.searchParams.get("code");
  to.pathname = "/unlock";
  const params = new URLSearchParams({ next: pathname + search });
  if (code) params.set("code", code);
  to.search = `?${params.toString()}`;
  return NextResponse.redirect(to);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

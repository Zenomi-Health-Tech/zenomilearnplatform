"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import BrandLockup from "@/components/BrandLockup";
import { unlock } from "./actions";

/**
 * The referral code screen.
 *
 * Teens coming from their Zenomi dashboard arrive with ?code= already set, so
 * the code is filled in and checked straight away; they see this screen for a
 * moment at most. Anyone else types the code their clinician or school gave
 * them. The check runs on the server, so this page holds no codes.
 */
export default function UnlockForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const given = params.get("code") ?? "";

  const [code, setCode] = useState(given);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const tried = useRef(false);

  async function check(value: string) {
    setBusy(true);
    setError("");
    const fd = new FormData();
    fd.set("code", value);
    const res = await unlock(fd);
    setBusy(false);
    if (!res.ok) {
      return setError(
        res.reason === "unavailable"
          ? "We cannot check that right now. Please try again in a moment."
          : res.reason === "empty"
            ? "Please enter your referral code."
            : "That code is not right. Please check it and try again."
      );
    }
    router.replace(next);
    router.refresh();
  }

  // Arriving from the Zenomi dashboard: check the code without a tap. React
  // runs effects twice in development, hence the ref.
  useEffect(() => {
    if (!given || tried.current) return;
    tried.current = true;
    void check(given);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [given]);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12 font-[family-name:var(--font-poppins)]">
      <div aria-hidden className="zl-brandband absolute inset-0 -z-10" />
      <div aria-hidden className="zl-hero pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <span className="zl-blob zl-blob-a" />
        <span className="zl-blob zl-blob-b" />
      </div>

      <div className="w-full max-w-md rounded-3xl border border-white/20 bg-white/[0.10] p-7 shadow-[0_30px_80px_-40px_rgba(28,6,24,0.9)] backdrop-blur-xl sm:p-9">
        <BrandLockup boxed />

        <h1 className="mt-7 text-2xl tracking-tight text-white sm:text-[28px]">
          Welcome to Zenomi{" "}
          <span className="font-[family-name:var(--font-fraunces)] italic font-medium text-[#FFC2DD]">
            Learn
          </span>
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-white/70">
          Enter the referral code you were given to open your courses. You only need to do this
          once on this device.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void check(code);
          }}
          className="mt-7"
        >
          <label htmlFor="code" className="block text-[13px] font-medium text-white/80">
            Referral code
          </label>
          <input
            id="code"
            name="code"
            autoFocus={!given}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="For example Zenomi-123456"
            className="mt-2 w-full rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-base tracking-[0.08em] text-white outline-none transition placeholder:tracking-normal placeholder:text-white/35 focus:border-[#CDB8F2]/60 focus:bg-white/[0.10]"
          />
          {error && <p className="mt-2.5 text-sm text-[#FFC2DD]">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="zl-btn-light mt-6 w-full rounded-xl px-6 py-3.5 text-[15px] font-semibold transition disabled:opacity-60"
          >
            {busy ? "Checking..." : "Open my courses"}
          </button>
        </form>

        <div className="mt-6 rounded-2xl bg-white/[0.07] p-4 text-[13px] leading-relaxed text-white/70">
          <p className="font-semibold text-white/90">Where is my code?</p>
          <p className="mt-1">
            It is the code your clinician or school gave you when you joined Zenomi. You can also
            find it on your Zenomi profile, just under your name.
          </p>
        </div>

        <p className="mt-5 text-center text-xs text-white/50">
          Still stuck? Email{" "}
          <a
            href="mailto:support@zenomihealth.com"
            className="text-[#CDB8F2] underline underline-offset-2 hover:text-white"
          >
            support@zenomihealth.com
          </a>
        </p>
      </div>
    </div>
  );
}

/** Only ever send people back to a page on this site. */
function safeNext(n: string | null) {
  if (!n || !n.startsWith("/") || n.startsWith("//")) return "/";
  // Drop the code from where they return to; it has done its job.
  const [path, query = ""] = n.split("?");
  const q = new URLSearchParams(query);
  q.delete("code");
  const rest = q.toString();
  return rest ? `${path}?${rest}` : path;
}

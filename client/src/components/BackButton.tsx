"use client";

import { useRouter } from "next/navigation";

type BackButtonProps = {
  fallbackHref?: string;
  label?: string;
  className?: string;
};

/**
 * Browser-history back button with a graceful fallback (e.g. when the page
 * was opened in a new tab and there is nothing to go back to).
 */
export default function BackButton({
  fallbackHref = "/",
  label = "Back",
  className = "",
}: BackButtonProps) {
  const router = useRouter();

  function handleClick() {
    const canGoBack = typeof window !== "undefined" && window.history.length > 1;
    const doc = document as Document & { startViewTransition?: (cb: () => Promise<void>) => unknown };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!doc.startViewTransition || reduce) {
      if (canGoBack) router.back();
      else router.push(fallbackHref);
      return;
    }

    // Same morph as going forward, played in reverse by the shared element names.
    const from = window.location.pathname;
    document.documentElement.classList.add("vt-active");
    doc.startViewTransition(
      () =>
        new Promise<void>((resolve) => {
          if (canGoBack) router.back();
          else router.push(fallbackHref);
          const started = Date.now();
          const check = () => {
            if (window.location.pathname !== from || Date.now() - started > 2500) setTimeout(resolve, 150);
            else setTimeout(check, 30);
          };
          check();
        })
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Go back"
      className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-qace-muted transition-colors hover:bg-white/[0.05] hover:text-white ${className}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M15 18l-6-6 6-6" />
      </svg>
      <span>{label}</span>
    </button>
  );
}

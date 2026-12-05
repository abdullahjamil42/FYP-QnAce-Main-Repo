"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";

type VTDocument = Document & {
  startViewTransition?: (cb: () => Promise<void> | void) => { finished: Promise<void> };
};

/**
 * A link that morphs shared elements (marked with view-transition-name) into
 * their counterparts on the next page. Falls back to a normal navigation where
 * the View Transitions API is missing or the user prefers reduced motion.
 */
export default function TransitionLink({ href, onClick, ...rest }: ComponentProps<typeof Link>) {
  const router = useRouter();
  const target = typeof href === "string" ? href : href.pathname ?? "/";

  function handle(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const doc = document as VTDocument;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!doc.startViewTransition || reduce || window.location.pathname === target) return;

    e.preventDefault();
    const root = document.documentElement;
    root.classList.add("vt-active");
    const t = doc.startViewTransition(
      () =>
        new Promise<void>((resolve) => {
          router.push(target);
          const started = Date.now();
          const check = () => {
            if (window.location.pathname === target || Date.now() - started > 4000) {
              // let the new page paint before the browser snapshots it
              requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 120)));
            } else {
              setTimeout(check, 30);
            }
          };
          check();
        })
    );
    t.finished.finally(() => root.classList.remove("vt-active"));
  }

  return <Link href={href} onClick={handle} {...rest} />;
}

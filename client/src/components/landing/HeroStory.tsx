"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

const QUESTION = "You mentioned the migration slipped a week. What did you change in how the team planned the next one?";
const ANSWER = [
  "So", "after", "the", "slip,", "I", "moved", "estimation", "to", "the", "whole", "team,", "um,", "and", "we", "added",
  "a", "checkpoint", "at", "the", "halfway", "mark.", "It", "was,", "like,", "a", "small", "change", "but", "it", "kept", "scope", "honest.",
];
const FILLERS = new Set(["um,", "like,"]);
const SCORES = [
  { label: "Content", value: 86 },
  { label: "Delivery", value: 79 },
  { label: "Composure", value: 81 },
];
const PHASES = ["Ask", "Listen", "Score"];

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * The hero is one pinned scroll story: scrolling plays a short interview on the card.
 * Below lg, or with reduced motion, it is not pinned and shows the finished state.
 */
export default function HeroStory({ children }: { children: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [p, setP] = useState(1);
  const [pinned, setPinned] = useState(false);

  useLayoutEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = sectionRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      // The pinned section is 320vh tall, so it scrolls 220vh while the stage stays put.
      setP(clamp(-r.top / (window.innerHeight * 2.2)));
    };
    const request = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const apply = () => {
      setPinned(mq.matches);
      if (mq.matches) {
        update();
        window.addEventListener("scroll", request, { passive: true });
        window.addEventListener("resize", request);
      } else {
        setP(1);
        window.removeEventListener("scroll", request);
        window.removeEventListener("resize", request);
      }
    };
    apply();
    mq.addEventListener("change", apply);
    return () => {
      mq.removeEventListener("change", apply);
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const qChars = Math.round(QUESTION.length * clamp(p / 0.14));
  const words = Math.round(ANSWER.length * clamp((p - 0.16) / 0.38));
  const t = ease(clamp((p - 0.58) / 0.3));
  const phase = p < 0.15 ? 0 : p < 0.57 ? 1 : 2;
  const listening = pinned && p >= 0.15 && p < 0.57;
  const overall = Math.round(82 * t);

  return (
    <section ref={sectionRef} className={pinned ? "relative -mt-[69px] h-[320vh]" : "relative"}>
      <div
        className={
          pinned
            ? "sticky top-0 flex h-screen items-center overflow-hidden"
            : "flex items-center lg:min-h-[calc(100vh-88px)]"
        }
      >
        <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pb-20 pt-8 sm:px-6 md:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-0 lg:pt-16">
          <div className="space-y-6">
            {children}
            {pinned && (
              <div className="pt-6" aria-hidden="true">
                <div className="flex gap-6 text-sm">
                  {PHASES.map((label, i) => (
                    <span key={label} className={`flex items-center gap-2 transition-colors ${i === phase ? "text-white" : "text-qace-faint"}`}>
                      <span className="font-mono text-xs">0{i + 1}</span>
                      {label}
                    </span>
                  ))}
                </div>
                <div className="mt-3 h-px w-full max-w-sm bg-white/10">
                  <div className="h-px bg-qace-primary" style={{ width: `${p * 100}%` }} />
                </div>
              </div>
            )}
          </div>

          <div>
            <div style={{ viewTransitionName: "auth-card" }} className="overflow-hidden rounded-2xl border border-white/[0.1] bg-qace-surface">
              <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3">
                <div className="flex items-center gap-2 text-sm text-white">
                  <span className={`h-2 w-2 rounded-full ${listening ? "animate-pulse bg-red-400" : "bg-emerald-400"}`} />
                  Behavioral interview
                </div>
                <span className="font-mono text-xs text-qace-faint">{["Asking", "Listening", "Scoring"][phase]}</span>
              </div>

              <div className="space-y-5 p-5">
                <div className="rounded-lg bg-black/25 p-4">
                  <p className="text-xs text-qace-faint">Interviewer</p>
                  <p className="mt-1.5 min-h-[4.5rem] text-sm leading-relaxed text-white">{QUESTION.slice(0, qChars)}</p>
                </div>

                <div className="rounded-lg border border-white/[0.08] p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-qace-faint">You</p>
                    <div className="flex h-4 items-center gap-[3px]" aria-hidden="true">
                      {Array.from({ length: 18 }).map((_, i) => (
                        <span
                          key={i}
                          className={`w-[3px] rounded-full bg-qace-primary/70 ${listening ? "wave-bar" : ""}`}
                          style={{ height: listening ? undefined : 3, animationDelay: `${(i % 6) * 0.11}s` }}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-1.5 min-h-[6rem] text-sm leading-relaxed text-qace-muted">
                    {ANSWER.slice(0, words).map((w, i) => (
                      <span key={i} className={FILLERS.has(w) ? "rounded bg-amber-400/20 px-0.5 text-amber-200" : ""}>
                        {w}{" "}
                      </span>
                    ))}
                  </p>
                </div>

                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-sm text-qace-muted">Overall score</p>
                    <p className="mt-1 font-mono text-5xl font-medium tabular-nums text-white">{p < 0.58 ? "–" : overall}</p>
                  </div>
                  <p className="pb-1.5 text-sm text-qace-muted transition-opacity" style={{ opacity: t > 0.95 ? 1 : 0 }}>
                    <span className="text-emerald-400">+6</span> vs last session
                  </p>
                </div>

                <div className="space-y-3.5">
                  {SCORES.map((row) => (
                    <div key={row.label}>
                      <div className="mb-1.5 flex justify-between text-sm">
                        <span className="text-qace-muted">{row.label}</span>
                        <span className="font-mono tabular-nums text-white">{Math.round(row.value * t)}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/[0.08]">
                        <div className="h-1.5 rounded-full bg-qace-primary" style={{ width: `${row.value * t}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <p
                  className="border-t border-white/[0.08] pt-4 text-sm leading-relaxed text-qace-muted"
                  style={{ opacity: clamp((p - 0.9) / 0.08) }}
                >
                  Strong pacing. Two filler words. Open the answer with the result, then explain how you got there.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div
          className="pointer-events-none absolute bottom-6 left-1/2 z-10 -translate-x-1/2"
          style={{ opacity: pinned ? 1 - clamp(p / 0.05) : 1 }}
          aria-hidden="true"
        >
          <div className="flex items-center gap-2 rounded-full border border-white/15 bg-qace-raised/90 px-4 py-2 text-sm text-qace-text shadow-lg backdrop-blur">
            Scroll to see how it works
            <ChevronDown size={16} strokeWidth={1.5} className="animate-bounce text-qace-primary" />
          </div>
        </div>
      </div>
    </section>
  );
}

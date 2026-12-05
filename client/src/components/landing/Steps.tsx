"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Mic } from "lucide-react";

const steps = [
  { step: "01", title: "Pick your interview mode", detail: "Choose a role, a round and a length. Quick is about ten minutes." },
  { step: "02", title: "Run a live call", detail: "Join a room with the AI interviewer, a running transcript and per-answer scoring." },
  { step: "03", title: "Review and retry", detail: "Read the report breakdown and trends, then drill the weak points." },
];

function Visual({ i }: { i: number }) {
  if (i === 0)
    return (
      <div className="space-y-2">
        {["Software engineer", "Verbal interview", "Quick interview"].map((t, k) => (
          <div key={t} className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${k === 0 ? "border-qace-primary/60 bg-white/[0.06] text-white" : "border-white/10 text-qace-muted"}`}>
            {t}
            <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${k === 0 ? "border-qace-primary bg-qace-primary text-neutral-950" : "border-white/20"}`}>
              {k === 0 && <Check size={12} strokeWidth={3} />}
            </span>
          </div>
        ))}
      </div>
    );
  if (i === 1)
    return (
      <div className="space-y-3">
        <div className="flex aspect-video items-center justify-center rounded-lg bg-black/30">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/[0.08]">
            <Mic size={22} strokeWidth={1.5} className="text-qace-muted" />
          </span>
        </div>
        <div className="flex h-5 items-center gap-[3px]">
          {Array.from({ length: 36 }).map((_, k) => (
            <span key={k} className="wave-bar w-[3px] rounded-full bg-qace-primary/70" style={{ animationDelay: `${(k % 9) * 0.1}s` }} />
          ))}
        </div>
        <p className="text-xs text-qace-faint">Transcript: “So after the slip, I moved estimation to the whole team…”</p>
      </div>
    );
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <p className="font-mono text-4xl tabular-nums text-white">82</p>
        <p className="text-sm text-qace-muted"><span className="text-emerald-400">+6</span> vs last session</p>
      </div>
      {[["Content", 86], ["Delivery", 79], ["Composure", 81]].map(([l, v]) => (
        <div key={l as string}>
          <div className="mb-1.5 flex justify-between text-sm text-qace-muted"><span>{l}</span><span className="font-mono text-white">{v}</span></div>
          <div className="h-1.5 rounded-full bg-white/[0.08]"><div className="h-1.5 rounded-full bg-qace-primary" style={{ width: `${v}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

/** Steps light up as you scroll, a line fills down the side, and the panel on the right follows the active step. */
export default function Steps() {
  const listRef = useRef<HTMLOListElement>(null);
  const [progress, setProgress] = useState(1);
  const [active, setActive] = useState(0);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setAnimate(true);
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = listRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const line = window.innerHeight * 0.55;
      const prog = Math.max(0, Math.min(1, (line - r.top) / r.height));
      setProgress(prog);
      setActive(Math.min(steps.length - 1, Math.floor(prog * steps.length * 0.999)));
    };
    const request = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-16">
      <ol ref={listRef} className="relative flex flex-col gap-12 self-start pl-8 lg:gap-24">
        <span className="absolute left-0 top-1 bottom-1 w-px bg-white/10" aria-hidden="true" />
        <span className="absolute left-0 top-1 w-px bg-qace-primary" style={{ height: `${progress * 100}%`, maxHeight: "calc(100% - 8px)" }} aria-hidden="true" />
        {steps.map((s, i) => {
          const on = !animate || i <= active;
          return (
            <li key={s.step} className="relative transition-opacity duration-500" style={{ opacity: on ? 1 : 0.35 }}>
              <span className={`absolute -left-[37px] top-1 h-2.5 w-2.5 rounded-full border transition-colors ${on ? "border-qace-primary bg-qace-primary" : "border-white/30 bg-qace-dark"}`} />
              <p className="font-mono text-sm text-qace-primary">{s.step}</p>
              <h3 className="mt-2 text-xl font-medium text-white">{s.title}</h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-qace-muted">{s.detail}</p>
            </li>
          );
        })}
      </ol>

      <div className="hidden lg:block">
        <div className="sticky top-28 rounded-2xl border border-white/10 bg-qace-surface p-5">
          {steps.map((s, i) => (
            <div key={s.step} className={`transition-all duration-500 ${i === active ? "relative translate-y-0 opacity-100" : "pointer-events-none absolute inset-5 translate-y-2 opacity-0"}`}>
              <Visual i={i} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

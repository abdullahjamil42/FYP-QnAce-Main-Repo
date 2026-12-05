"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import AppShell from "@/components/AppShell";
import { listSessions, type SessionRecord } from "@/lib/interview-session-store";

export default function DashboardPage() {
  const [sessions, setSessions] = useState<SessionRecord[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const rows = await listSessions();
      if (!cancelled) {
        setSessions(rows);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const hasSessions = sessions.length > 0;
  const currentScore = sessions[0]?.final_score ?? 0;
  const delta = sessions.length > 1 ? currentScore - sessions[1].final_score : null;
  const trend = useMemo(
    () => sessions.slice(0, 7).map((session) => Math.max(0, Math.min(100, session.final_score))).reverse(),
    [sessions]
  );

  const avg = (pick: (s: SessionRecord) => number) =>
    sessions.length === 0 ? 0 : sessions.reduce((sum, item) => sum + pick(item), 0) / sessions.length;

  const areas = useMemo(
    () =>
      [
        { label: "Content", value: avg((s) => s.content_score) },
        { label: "Delivery", value: avg((s) => s.delivery_score) },
        { label: "Composure", value: avg((s) => s.composure_score) },
      ].sort((a, b) => a.value - b.value),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sessions]
  );
  const weakest = areas[0];
  const strongest = areas[areas.length - 1];

  // Line chart geometry
  const W = 640;
  const H = 240;
  const pad = { l: 32, r: 12, t: 12, b: 24 };
  const xs = (i: number) => pad.l + (trend.length < 2 ? (W - pad.l - pad.r) / 2 : (i * (W - pad.l - pad.r)) / (trend.length - 1));
  const ys = (v: number) => pad.t + (1 - v / 100) * (H - pad.t - pad.b);
  const path = trend.map((v, i) => `${i === 0 ? "M" : "L"}${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join(" ");

  return (
    <AppShell
      title="Progress"
      subtitle="Scores from your saved sessions, and the area to practise next."
      actions={
        <Link href="/practice" className="rounded-lg bg-qace-primary px-4 py-2 text-sm font-medium text-neutral-950 transition hover:bg-accent-300">
          Start practice
        </Link>
      }
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-qace-surface p-5">
          <p className="text-sm text-qace-muted">Latest score</p>
          <p className="mt-3 text-3xl font-medium tabular-nums">{hasSessions ? currentScore.toFixed(0) : "–"}</p>
          <p className="mt-2 text-xs text-qace-faint">
            {delta === null ? "No earlier session to compare" : `${delta >= 0 ? "+" : ""}${delta.toFixed(0)} vs previous session`}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-qace-surface p-5">
          <p className="text-sm text-qace-muted">Sessions</p>
          <p className="mt-3 text-3xl font-medium tabular-nums">{sessions.length}</p>
          <p className="mt-2 text-xs text-qace-faint">{hasSessions ? "Saved to history" : "None yet"}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-qace-surface p-5">
          <p className="text-sm text-qace-muted">Strongest area</p>
          <p className="mt-3 text-3xl font-medium">{hasSessions ? strongest.label : "–"}</p>
          <p className="mt-2 text-xs text-qace-faint">{hasSessions ? `Average ${strongest.value.toFixed(0)} across sessions` : "Appears after your first session"}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="rounded-xl border border-white/10 bg-qace-surface p-5 lg:col-span-2">
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-medium">Overall score by session</h2>
            <span className="font-mono text-xs text-qace-faint">0–100</span>
          </div>
          {trend.length === 0 ? (
            <div className="mt-4 flex h-60 items-center justify-center rounded-lg border border-dashed border-white/10 text-sm text-qace-faint">
              Finish a live session to see your trend
            </div>
          ) : (
            <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 h-60 w-full" role="img" aria-label="Overall score per session">
              {[0, 25, 50, 75, 100].map((g) => (
                <g key={g}>
                  <line x1={pad.l} x2={W - pad.r} y1={ys(g)} y2={ys(g)} stroke="rgba(255,255,255,0.07)" />
                  <text x={pad.l - 8} y={ys(g) + 4} textAnchor="end" fontSize="11" fill="#6c6c74" fontFamily="var(--font-mono)">{g}</text>
                </g>
              ))}
              <path d={path} fill="none" stroke="#ff8a4c" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              {trend.map((v, i) => (
                <circle key={i} cx={xs(i)} cy={ys(v)} r={i === trend.length - 1 ? 4 : 3} fill={i === trend.length - 1 ? "#ff8a4c" : "#151517"} stroke="#ff8a4c" strokeWidth="1.5" />
              ))}
            </svg>
          )}
        </section>

        <section className="rounded-xl border border-white/10 bg-qace-surface p-5">
          <h2 className="text-base font-medium">Next focus</h2>
          <p className="mt-1 text-sm text-qace-muted">
            {hasSessions ? `${weakest.label} is your lowest average` : "Ranked by average score"}
          </p>
          <ul className="mt-5 space-y-4">
            {areas.map((a, i) => (
              <li key={a.label}>
                <div className="flex items-center justify-between text-sm">
                  <span className={i === 0 && hasSessions ? "text-white" : "text-qace-muted"}>{a.label}</span>
                  <span className="font-mono tabular-nums text-qace-muted">{a.value.toFixed(0)}</span>
                </div>
                <div className="mt-2 h-1 rounded-full bg-white/[0.08]">
                  <div
                    className={`h-1 rounded-full ${i === 0 && hasSessions ? "bg-qace-primary" : "bg-white/30"}`}
                    style={{ width: `${Math.max(0, Math.min(100, a.value))}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}

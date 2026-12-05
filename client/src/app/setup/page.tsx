"use client";

import Glyph from "@/components/Glyph";
import Link from "next/link";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/AppShell";
import { jobRoles, interviewTypes, roundTypes } from "@/lib/mock-data";
import { loadSetupConfig, saveSetupConfig } from "@/lib/interview-session-store";
import { apiGet } from "@/lib/coding-api";

const difficulties = [
  { id: "Easy", title: "Easy", description: "Fundamentals — arrays, strings, hash maps.", icon: "🟢" },
  { id: "Medium", title: "Medium", description: "Intermediate — trees, graphs, dynamic programming.", icon: "🟡" },
  { id: "Hard", title: "Hard", description: "Advanced — complex algorithms and optimizations.", icon: "🔴" },
];

export default function SetupPage() {
  const router = useRouter();
  const [jobRole, setJobRole] = useState("software_engineer");
  const [roundType, setRoundType] = useState<"verbal" | "coding">("verbal");
  const [interviewType, setInterviewType] = useState<"quick" | "extensive">("quick");
  const [codingDifficulty, setCodingDifficulty] = useState("Easy");
  const [startingCoding, setStartingCoding] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const existing = loadSetupConfig();
    setJobRole(existing.jobRole);
    setRoundType(existing.roundType);
    setInterviewType(existing.interviewType);
  }, []);

  useEffect(() => {
    const selected = interviewTypes.find((t) => t.id === interviewType);
    saveSetupConfig({
      mode: "technical",
      difficulty: interviewType === "extensive" ? "hard" : "standard",
      durationMinutes: selected?.durationMinutes ?? 10,
      jobRole,
      interviewType,
      roundType,
    });
  }, [jobRole, interviewType, roundType]);

  const selectedType = interviewTypes.find((t) => t.id === interviewType);

  async function handleStartCoding() {
    setStartingCoding(true);
    try {
      const res = await apiGet<{ problems: { id: number; title: string }[] }>(
        `/coding/dsa/problems?difficulty=${encodeURIComponent(codingDifficulty)}`
      );
      if (!res.problems?.length) {
        alert("No problems found for this difficulty.");
        return;
      }
      const random = res.problems[Math.floor(Math.random() * res.problems.length)];
      router.push(`/interview/coding?problemId=${random.id}&source=dsa`);
    } catch {
      alert("Failed to load problems. Is the backend running?");
    } finally {
      setStartingCoding(false);
    }
  }

  const role = jobRoles.find((r) => r.id === jobRole);
  const round = roundTypes.find((r) => r.id === roundType);
  const last = 2;
  const steps = ["Role", "Round", roundType === "verbal" ? "Format" : "Difficulty"];

  const option = (on: boolean) =>
    `group flex w-full items-start gap-4 rounded-xl border p-5 text-left transition ${
      on ? "border-qace-primary/60 bg-white/[0.06]" : "border-white/10 bg-qace-surface hover:border-white/20 hover:bg-white/[0.04]"
    }`;
  const mark = (on: boolean) => (
    <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${on ? "border-qace-primary bg-qace-primary text-neutral-950" : "border-white/20"}`}>
      {on && <Check size={12} strokeWidth={3} />}
    </span>
  );

  const primary =
    step < last ? (
      <button
        type="button"
        onClick={() => setStep(step + 1)}
        className="w-full rounded-lg bg-qace-primary px-4 py-2.5 text-sm font-medium text-neutral-950 transition hover:bg-accent-300"
      >
        Next: {steps[step + 1].toLowerCase()}
      </button>
    ) : roundType === "verbal" ? (
      <Link
        href="/session/lobby"
        className="block w-full rounded-lg bg-qace-primary px-4 py-2.5 text-center text-sm font-medium text-neutral-950 transition hover:bg-accent-300"
      >
        Continue to lobby
      </Link>
    ) : (
      <button
        onClick={handleStartCoding}
        disabled={startingCoding}
        className="w-full rounded-lg bg-qace-primary px-4 py-2.5 text-sm font-medium text-neutral-950 transition hover:bg-accent-300 disabled:opacity-50"
      >
        {startingCoding ? "Loading…" : "Start coding"}
      </button>
    );

  return (
    <AppShell title="Interview setup" subtitle="Three choices, then you are in the room.">
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <ol className="mb-8 flex items-center gap-3 text-sm">
            {steps.map((label, i) => (
              <li key={label} className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(i)}
                  className={`flex items-center gap-2 ${i === step ? "text-white" : "text-qace-faint hover:text-qace-muted"}`}
                >
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border text-xs tabular-nums ${
                      i === step ? "border-qace-primary text-qace-primary" : i < step ? "border-white/30 bg-white/10 text-white" : "border-white/15"
                    }`}
                  >
                    {i < step ? <Check size={12} strokeWidth={2.5} /> : i + 1}
                  </span>
                  {label}
                </button>
                {i < last && <span className="h-px w-8 bg-white/10" />}
              </li>
            ))}
          </ol>

          {step === 0 && (
            <section>
              <h2 className="text-xl font-medium">What role are you interviewing for?</h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {jobRoles.map((r) => (
                  <button key={r.id} type="button" onClick={() => setJobRole(r.id)} className={option(jobRole === r.id)}>
                    <Glyph name={r.icon} size={22} className="mt-0.5" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-medium">{r.title}</span>
                      <span className="mt-1 block text-sm text-qace-muted">{r.description}</span>
                    </span>
                    {mark(jobRole === r.id)}
                  </button>
                ))}
              </div>
            </section>
          )}

          {step === 1 && (
            <section>
              <h2 className="text-xl font-medium">What kind of round?</h2>
              <div className="mt-5 grid gap-3">
                {roundTypes.map((rt) => (
                  <button key={rt.id} type="button" onClick={() => setRoundType(rt.id as "verbal" | "coding")} className={option(roundType === rt.id)}>
                    <Glyph name={rt.icon} size={22} className="mt-0.5" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-medium">{rt.title}</span>
                      <span className="mt-1 block text-sm text-qace-muted">{rt.description}</span>
                    </span>
                    {mark(roundType === rt.id)}
                  </button>
                ))}
              </div>
            </section>
          )}

          {step === 2 && roundType === "verbal" && (
            <section>
              <h2 className="text-xl font-medium">How long should it run?</h2>
              <div className="mt-5 grid gap-3">
                {interviewTypes.map((t) => (
                  <button key={t.id} type="button" onClick={() => setInterviewType(t.id as "quick" | "extensive")} className={option(interviewType === t.id)}>
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-medium">{t.title}</span>
                      <span className="mt-1 block text-sm text-qace-muted">{t.description}</span>
                      <span className="mt-3 flex items-center gap-3 font-mono text-xs text-qace-faint">
                        <span>{t.durationMinutes > 0 ? `${t.durationMinutes} min` : "No time limit"}</span>
                        <span>~{t.questionCount} questions</span>
                        {t.id === "extensive" && <span>Emotion analysis</span>}
                      </span>
                    </span>
                    {mark(interviewType === t.id)}
                  </button>
                ))}
              </div>
            </section>
          )}

          {step === 2 && roundType === "coding" && (
            <section>
              <h2 className="text-xl font-medium">How hard?</h2>
              <div className="mt-5 grid gap-3">
                {difficulties.map((d) => (
                  <button key={d.id} type="button" onClick={() => setCodingDifficulty(d.id)} className={option(codingDifficulty === d.id)}>
                    <Glyph name={d.icon} size={22} className="mt-0.5" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-medium">{d.title}</span>
                      <span className="mt-1 block text-sm text-qace-muted">{d.description}</span>
                    </span>
                    {mark(codingDifficulty === d.id)}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="h-fit rounded-xl border border-white/10 bg-qace-surface p-5 lg:sticky lg:top-8">
          <p className="text-sm text-qace-muted">Your session</p>
          <dl className="mt-4 divide-y divide-white/[0.08] text-sm">
            {[
              ["Role", role?.title],
              ["Round", round?.title],
              ...(roundType === "verbal"
                ? [
                    ["Format", selectedType?.title],
                    ["Length", selectedType && selectedType.durationMinutes > 0 ? `${selectedType.durationMinutes} min` : "No limit"],
                  ]
                : [
                    ["Difficulty", codingDifficulty],
                    ["Language", "Python 3"],
                  ]),
            ].map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="text-qace-muted">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 space-y-2">
            {primary}
            {step > 0 && (
              <button type="button" onClick={() => setStep(step - 1)} className="w-full rounded-lg px-4 py-2 text-sm text-qace-muted transition hover:text-white">
                Back
              </button>
            )}
          </div>
        </aside>
      </div>
    </AppShell>
  );
}

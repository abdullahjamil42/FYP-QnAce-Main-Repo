"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import InteractiveNetworkBg from "@/components/InteractiveNetworkBg";
import Logo from "@/components/Logo";
import TransitionLink from "@/components/TransitionLink";
import { ArrowRight, Mic, LineChart, History as HistoryIcon } from "lucide-react";
import Footer from "@/components/Footer";
import { clearLoginMarker, getSupabaseClient } from "@/lib/supabase";

const benefitCards = [
  {
    icon: Mic,
    title: "An interviewer that talks back",
    text: "A speaking avatar asks follow-up questions based on what you just said, in a meeting-style room.",
  },
  {
    icon: LineChart,
    title: "Scored on more than words",
    text: "Transcript quality, pacing, vocal emotion and composure are combined into one score for each answer.",
  },
  {
    icon: HistoryIcon,
    title: "Every session is kept",
    text: "Compare sessions over time and see which communication habits to work on next.",
  },
];

const journey = [
  {
    step: "01",
    title: "Pick your interview mode",
    detail: "Choose technical, behavioral or leadership, then set difficulty and timing.",
  },
  {
    step: "02",
    title: "Run a live call",
    detail: "Join a room with the AI interviewer, a running transcript and per-answer scoring.",
  },
  {
    step: "03",
    title: "Review and retry",
    detail: "Read the report breakdown and trends, then drill the weak points.",
  },
];

const sampleScores = [
  { label: "Content", value: 86 },
  { label: "Delivery", value: 79 },
  { label: "Composure", value: 81 },
];

export default function LandingPage() {
  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const profileLabel = useMemo(() => {
    const fullName = user?.user_metadata?.full_name;
    if (typeof fullName === "string" && fullName.trim()) {
      return fullName;
    }
    return user?.email ?? "Profile";
  }, [user]);

  const initials = useMemo(() => {
    const base = profileLabel.trim();
    if (!base) {
      return "U";
    }
    const parts = base.split(/\s+/).filter(Boolean);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }, [profileLabel]);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      return;
    }

    let mounted = true;

    client.auth.getUser().then((res: { data: { user: User | null }; error: unknown }) => {
      if (mounted) {
        setUser(res.data.user ?? null);
      }
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event: any, session: any) => {
      setUser(session?.user ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
          }
        });
      },
      {
        rootMargin: "0px 0px -12% 0px",
        threshold: 0.15,
      }
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  async function handleSignOut() {
    const client = getSupabaseClient();
    if (!client) {
      return;
    }
    await client.auth.signOut();
    clearLoginMarker();
    setMenuOpen(false);
  }

  const primaryHref = user ? "/setup" : "/signup";
  const primaryLabel = user ? "Start a session" : "Create an account";

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-qace-dark text-qace-text">
      <InteractiveNetworkBg />

      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-6 md:px-8">
        <Logo />
        {user ? (
          <div className="relative flex items-center gap-2">
            <Link href="/dashboard" className="hidden rounded-lg px-3 py-2 text-sm text-qace-muted transition-colors hover:text-white sm:inline-block">
              Dashboard
            </Link>
            <button
              onClick={() => setMenuOpen((open) => !open)}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-white transition-colors hover:bg-white/[0.06]"
              aria-label="Open profile menu"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.1] text-xs font-medium text-white">
                {initials}
              </span>
              <span className="hidden max-w-28 truncate sm:inline">{profileLabel}</span>
            </button>
            {menuOpen ? (
              <div className="absolute right-0 top-12 w-56 rounded-xl border border-white/[0.1] bg-qace-surface p-2">
                <p className="px-2 pt-1 text-xs text-qace-faint">Signed in as</p>
                <p className="truncate px-2 pb-2 text-sm text-white">{user.email}</p>
                <Link href="/setup" onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-white transition-colors hover:bg-white/[0.06]">
                  Open app
                </Link>
                <button onClick={handleSignOut} className="w-full rounded-lg px-3 py-2 text-left text-sm text-red-300 transition-colors hover:bg-red-500/10">
                  Sign out
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="flex items-center gap-1">
            <TransitionLink href="/login" className="rounded-lg px-3 py-2 text-sm text-qace-muted transition-colors hover:text-white">
              Log in
            </TransitionLink>
            <TransitionLink href="/signup" className="rounded-lg bg-qace-primary px-4 py-2 text-sm font-medium text-neutral-950 transition-colors hover:bg-qace-accent">
              Sign up
            </TransitionLink>
          </div>
        )}
      </header>

      <section className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pb-20 pt-8 sm:px-6 md:px-8 lg:min-h-[calc(100vh-88px)] lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pt-0">
        <div data-reveal className="reveal space-y-6">
          <h1 style={{ viewTransitionName: "hero-title" }} className="text-4xl font-medium leading-[1.1] text-white sm:text-5xl md:text-6xl">
            Practice the interview before it counts
          </h1>
          <p style={{ viewTransitionName: "hero-copy" }} className="max-w-lg text-base text-qace-muted sm:text-lg">
            Mock interviews with an AI interviewer. Each answer is scored on content, delivery and composure, and every session is saved so you can see what improved.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <TransitionLink href={primaryHref} className="inline-flex items-center gap-2 rounded-lg bg-qace-primary px-5 py-3 text-sm font-medium text-neutral-950 transition-colors hover:bg-qace-accent">
              {primaryLabel}
              <ArrowRight size={16} strokeWidth={1.75} />
            </TransitionLink>
            <Link href={user ? "/dashboard" : "/session/lobby"} className="rounded-lg px-4 py-3 text-sm text-white transition-colors hover:bg-white/[0.06]">
              {user ? "Open dashboard" : "See the live room"}
            </Link>
          </div>
        </div>

        <div data-reveal className="reveal reveal-delay-1">
          <SessionPreview />
        </div>
      </section>

      <section className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6 md:px-8">
        <div data-reveal className="reveal max-w-xl">
          <h2 className="text-2xl font-medium text-white sm:text-3xl">Mock, measure, retry</h2>
          <p className="mt-3 text-qace-muted">
            The fastest way to improve is a realistic mock, measurable feedback and an immediate second attempt.
          </p>
        </div>
        <div className="reveal-stagger-row mt-8 grid gap-4 md:grid-cols-3">
          {benefitCards.map((card) => {
            const Icon = card.icon;
            return (
              <article key={card.title} data-reveal className="reveal rounded-xl border border-white/[0.08] bg-qace-surface p-6">
                <Icon size={18} strokeWidth={1.5} className="text-qace-primary" />
                <h3 className="mt-4 text-base font-medium text-white">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-qace-muted">{card.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6 md:px-8">
        <div data-reveal className="reveal mb-8">
          <h2 className="text-2xl font-medium text-white sm:text-3xl">How a session runs</h2>
        </div>
        <ol className="reveal-stagger-row grid gap-px overflow-hidden rounded-xl border border-white/[0.08] bg-white/[0.08] md:grid-cols-3">
          {journey.map((item) => (
            <li key={item.title} data-reveal className="reveal bg-qace-surface p-6">
              <p className="font-mono text-sm text-qace-primary">{item.step}</p>
              <h3 className="mt-4 text-lg font-medium text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-qace-muted">{item.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6 md:px-8">
        <div data-reveal className="reveal flex flex-col items-start justify-between gap-6 rounded-2xl border border-white/[0.1] bg-qace-surface p-8 md:flex-row md:items-center">
          <h2 className="max-w-md text-2xl font-medium text-white sm:text-3xl">Run your first mock interview</h2>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/setup" className="inline-flex items-center gap-2 rounded-lg bg-qace-primary px-5 py-3 text-sm font-medium text-neutral-950 transition-colors hover:bg-qace-accent">
              {user ? "Open setup" : "Try it now"}
              <ArrowRight size={16} strokeWidth={1.75} />
            </Link>
            {!user && (
              <TransitionLink href="/login" className="rounded-lg px-4 py-3 text-sm text-white transition-colors hover:bg-white/[0.06]">
                Log in
              </TransitionLink>
            )}
          </div>
        </div>
      </section>

      <Footer variant="marketing" />
    </main>
  );
}

/** A sample of the report a session produces. Figures are illustrative. */
function SessionPreview() {
  return (
    <div style={{ viewTransitionName: "auth-card" }} className="overflow-hidden rounded-2xl border border-white/[0.1] bg-qace-surface">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3">
        <div className="flex items-center gap-2 text-sm text-white">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Behavioral interview
        </div>
        <span className="font-mono text-xs tabular-nums text-qace-faint">12:48</span>
      </div>

      <div className="space-y-5 p-5">
        <div className="rounded-lg bg-black/25 p-4">
          <p className="text-xs text-qace-faint">Interviewer</p>
          <p className="mt-1.5 text-sm leading-relaxed text-white">
            You mentioned the migration slipped a week. What did you change in how the team planned the next one?
          </p>
        </div>

        <div className="flex items-end justify-between">
          <div>
            <p className="text-sm text-qace-muted">Overall score</p>
            <p className="mt-1 font-mono text-5xl font-medium tabular-nums text-white">82</p>
          </div>
          <p className="pb-1.5 text-sm text-qace-muted">
            <span className="text-emerald-400">+6</span> vs last session
          </p>
        </div>

        <div className="space-y-3.5">
          {sampleScores.map((row) => (
            <div key={row.label}>
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="text-qace-muted">{row.label}</span>
                <span className="font-mono tabular-nums text-white">{row.value}</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/[0.08]">
                <div className="h-1.5 rounded-full bg-qace-primary" style={{ width: `${row.value}%` }} />
              </div>
            </div>
          ))}
        </div>

        <p className="border-t border-white/[0.08] pt-4 text-sm leading-relaxed text-qace-muted">
          Strong pacing. Open the answer with the result, then explain how you got there.
        </p>
      </div>
    </div>
  );
}

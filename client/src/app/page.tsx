"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import Logo from "@/components/Logo";
import TransitionLink from "@/components/TransitionLink";
import { ArrowRight, Mic, LineChart, History as HistoryIcon } from "lucide-react";
import Footer from "@/components/Footer";
import HeroStory from "@/components/landing/HeroStory";
import Steps from "@/components/landing/Steps";
import CountUp from "@/components/landing/CountUp";
import { clearLoginMarker, getSupabaseClient } from "@/lib/supabase";

const benefitCards = [
  {
    icon: Mic,
    stat: 2,
    statLabel: "interviewers alternate",
    title: "An interviewer that talks back",
    text: "A speaking avatar asks follow-up questions based on what you just said, in a meeting-style room.",
  },
  {
    icon: LineChart,
    stat: 3,
    statLabel: "scores on every answer",
    title: "Scored on more than words",
    text: "Transcript quality, pacing, vocal emotion and composure are combined into one score for each answer.",
  },
  {
    icon: HistoryIcon,
    stat: 7,
    statLabel: "sessions in your trend",
    title: "Every session is kept",
    text: "Compare sessions over time and see which communication habits to work on next.",
  },
];

export default function LandingPage() {
  const [user, setUser] = useState<User | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = document.getElementById("cursor-glow");
    if (!el) return;
    const move = (e: PointerEvent) => {
      el.style.transform = `translate(${e.clientX - 200}px, ${e.clientY - 200}px)`;
      el.style.opacity = "1";
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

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
    <main className="relative min-h-screen text-qace-text">
      <div
        id="cursor-glow"
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[1] h-[400px] w-[400px] rounded-full opacity-0 transition-opacity duration-500"
        style={{ background: "radial-gradient(closest-side, rgba(255,138,76,0.07), transparent)" }}
      />
      <div className={`sticky top-0 z-30 border-b transition-colors duration-300 ${scrolled ? "border-white/[0.08] bg-qace-dark/80 backdrop-blur-md" : "border-transparent"}`}>
      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6 md:px-8">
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
      </div>

      <HeroStory>
        <div className="space-y-6">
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

      </HeroStory>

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
                <p className="mt-5 flex items-baseline gap-2"><span className="font-mono text-3xl font-medium text-white"><CountUp to={card.stat} /></span><span className="text-xs text-qace-faint">{card.statLabel}</span></p>
                <h3 className="mt-3 text-base font-medium text-white">{card.title}</h3>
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
        <Steps />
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

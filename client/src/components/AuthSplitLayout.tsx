"use client";

import TransitionLink from "@/components/TransitionLink";
import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";
import Logo from "@/components/Logo";

type AuthSplitLayoutProps = {
  mode: "login" | "signup";
  title: string;
  subtitle: string;
  children: ReactNode;
};

export default function AuthSplitLayout({ mode, title, subtitle, children }: AuthSplitLayoutProps) {
  // Already signed in: login and signup are never shown, go straight to the dashboard.
  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) return;
    client.auth.getSession().then(({ data }: { data: { session: unknown } }) => {
      if (data.session) window.location.replace("/dashboard");
    });
  }, []);

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden text-qace-text">
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-6 md:px-8">
        <Logo />
        <Link
          href="/dashboard"
          className="flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-sm text-qace-muted transition-colors hover:text-white"
        >
          <ChevronLeft size={14} strokeWidth={1.5} />
          Dashboard
        </Link>
      </header>

      <section className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 gap-10 px-4 pb-12 sm:px-6 md:px-8 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-16">
        <div className="auth-left-shift space-y-5 text-center lg:text-left">
          <h1 style={{ viewTransitionName: "hero-title" }} className="text-4xl font-medium leading-[1.1] text-white sm:text-5xl">
            Practice the interview before it counts
          </h1>
          <p style={{ viewTransitionName: "hero-copy" }} className="mx-auto max-w-md text-base text-qace-muted lg:mx-0">
            Mock interviews with an AI interviewer. Every answer is scored on content, delivery and composure, and every session is saved so you can see what improved.
          </p>
        </div>

        <div className="auth-right-appear mx-auto w-full max-w-md">
          <div style={{ viewTransitionName: "auth-card" }} className="rounded-2xl border border-white/[0.1] bg-qace-surface p-6 sm:p-8">
            <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-black/30 p-1">
              {(["login", "signup"] as const).map((m) => (
                <TransitionLink
                  key={m}
                  href={`/${m}`}
                  className={`rounded-md px-3 py-2 text-center text-sm transition-colors ${
                    mode === m ? "bg-white/[0.09] text-white" : "text-qace-muted hover:text-white"
                  }`}
                >
                  {m === "login" ? "Log in" : "Sign up"}
                </TransitionLink>
              ))}
            </div>

            <div className="mb-5">
              <h2 className="text-xl font-medium text-white">{title}</h2>
              <p className="mt-1 text-sm text-qace-muted">{subtitle}</p>
            </div>

            {children}
          </div>
        </div>
      </section>
    </main>
  );
}

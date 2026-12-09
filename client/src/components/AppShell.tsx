"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import {
  clearLoginMarker,
  getSupabaseClient,
  loginAgeMs,
  SESSION_MAX_AGE_MS,
} from "@/lib/supabase";
import { LayoutDashboard, Video, History, Dumbbell, FileText, Settings, CircleHelp, Info, Menu, X, LogOut } from "lucide-react";
import Logo from "@/components/Logo";
import BackButton from "@/components/BackButton";
import Footer from "@/components/Footer";

type AppShellProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  actions?: ReactNode;
  showBackButton?: boolean;
  backHref?: string;
};

const navGroups = [
  {
    label: "Interview",
    items: [
      // Setup and the session lobby/room are one flow, so one link covers both
      { label: "Live session", href: "/setup", icon: Video, also: ["/session"] },
      { label: "Practice", href: "/practice", icon: Dumbbell },
    ],
  },
  {
    label: "Progress",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "History", href: "/history", icon: History },
      { label: "Reports", href: "/reports", icon: FileText },
    ],
  },
  {
    label: "Account",
    items: [
      { label: "Settings", href: "/settings", icon: Settings },
      { label: "Help", href: "/help", icon: CircleHelp },
      { label: "About", href: "/about", icon: Info },
    ],
  },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function AppShell({
  title,
  subtitle,
  children,
  actions,
  showBackButton = true,
  backHref = "/",
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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
    } = client.auth.onAuthStateChange((_event: unknown, session: any) => {
      setUser(session?.user ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Close mobile nav whenever the route changes.
  useEffect(() => {
    setMobileNavOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  // Lock body scroll when the mobile drawer is open.
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (mobileNavOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [mobileNavOpen]);

  // 24-hour absolute logout watchdog. Catches users who keep a tab open
  // without navigating (which would otherwise miss the middleware check).
  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) return;

    let cancelled = false;

    async function checkExpiry() {
      if (cancelled) return;
      const age = loginAgeMs();
      if (age !== null && age > SESSION_MAX_AGE_MS) {
        cancelled = true;
        clearLoginMarker();
        try {
          await client!.auth.signOut();
        } catch {
          // ignore — we redirect regardless
        }
        router.replace("/login?reason=expired");
      }
    }

    void checkExpiry();
    const interval = window.setInterval(() => void checkExpiry(), 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [router]);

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

  async function handleSignOut() {
    const client = getSupabaseClient();
    if (!client) {
      return;
    }
    await client.auth.signOut();
    clearLoginMarker();
    setMenuOpen(false);
    router.push("/login");
  }

  const shouldShowBack = showBackButton && pathname !== "/";

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Logo />
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        {navGroups.map((group) => (
          <div key={group.label} className="mt-6 first:mt-2">
            <p className="mb-2 px-2 text-xs text-qace-faint">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = [item.href, ...(("also" in item && item.also) || [])].some((h) => isActive(pathname, h));
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors ${
                        active
                          ? "bg-white/[0.07] text-white shadow-[inset_2px_0_0_#ff8a4c]"
                          : "text-qace-muted hover:bg-white/[0.04] hover:text-white"
                      }`}
                    >
                      <Icon size={16} strokeWidth={1.5} className="shrink-0" />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/[0.08] p-3">
        {user ? (
          <div className="flex items-center gap-2.5 px-1">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-xs font-medium text-white">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-white">{profileLabel}</p>
              <p className="truncate text-xs text-qace-faint">{user.email}</p>
            </div>
            <button
              onClick={handleSignOut}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-qace-muted transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <LogOut size={16} strokeWidth={1.5} />
            </button>
          </div>
        ) : (
          <Link
            href="/login"
            className="flex h-9 items-center justify-center rounded-lg bg-qace-primary px-3 text-sm font-medium text-neutral-950 transition-colors hover:bg-qace-accent"
          >
            Log in
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-qace-dark text-qace-text lg:grid lg:grid-cols-[256px_1fr]">
      <aside className="sticky top-0 hidden h-screen self-start border-r border-white/[0.08] bg-qace-surface lg:block">
        {sidebar}
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/[0.08] bg-qace-dark px-4 lg:hidden">
        <Logo />
        <button
          type="button"
          onClick={() => setMobileNavOpen((open) => !open)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/[0.06]"
          aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileNavOpen}
        >
          {mobileNavOpen ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
        </button>
      </header>

      {mobileNavOpen ? (
        <>
          <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setMobileNavOpen(false)} aria-hidden="true" />
          <aside className="fixed left-0 top-0 z-50 h-full w-[84vw] max-w-72 border-r border-white/[0.08] bg-qace-surface lg:hidden" role="dialog" aria-modal="true">
            {sidebar}
          </aside>
        </>
      ) : null}

      <div className="flex min-h-screen min-w-0 flex-col">
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          {shouldShowBack ? (
            <div className="mb-4">
              <BackButton fallbackHref={backHref} />
            </div>
          ) : null}

          <section className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="space-y-1.5">
              <h1 className="animate-fade-up text-2xl font-medium text-white sm:text-3xl">{title}</h1>
              {subtitle ? (
                <p className="animate-fade-up-delayed max-w-2xl text-sm text-qace-muted sm:text-base">{subtitle}</p>
              ) : null}
            </div>
            {actions ? <div className="animate-fade-up-delayed-2">{actions}</div> : null}
          </section>
          {children}
        </main>
        <Footer variant="app" />
      </div>
    </div>
  );
}

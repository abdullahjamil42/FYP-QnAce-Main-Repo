"use client";

import Link from "next/link";
import Logo from "@/components/Logo";

type FooterProps = {
  variant?: "app" | "marketing";
};

const productLinks = [
  { label: "Setup", href: "/setup" },
  { label: "Live session", href: "/session/lobby" },
  { label: "Practice", href: "/practice" },
  { label: "Reports", href: "/reports" },
];

const supportLinks = [
  { label: "About", href: "/about" },
  { label: "Help center", href: "/help" },
  { label: "Settings", href: "/settings" },
];

export default function Footer({ variant = "app" }: FooterProps) {
  const year = new Date().getFullYear();
  const wide = variant === "marketing";

  if (!wide) {
    return (
      <footer className="relative z-10 mt-12 border-t border-white/[0.08]">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between px-4 py-4 text-xs text-qace-faint sm:px-6 lg:px-10">
          <span>&copy; {year} Q&amp;Ace</span>
          <span>Final year project</span>
        </div>
      </footer>
    );
  }

  return (
    <footer className="relative z-10 mt-16 border-t border-white/[0.08]">
      <div className={`mx-auto w-full px-4 py-10 sm:px-6 ${wide ? "max-w-6xl md:px-8" : "max-w-[1280px] lg:px-10"}`}>
        <div className="grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm text-qace-muted">
              Mock interviews with an AI interviewer, scored on content, delivery and composure.
            </p>
          </div>

          {[
            { title: "Product", links: productLinks },
            { title: "Support", links: supportLinks },
          ].map((col) => (
            <div key={col.title}>
              <h4 className="text-sm text-white">{col.title}</h4>
              <ul className="mt-3 space-y-2 text-sm text-qace-muted">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col justify-between gap-2 border-t border-white/[0.08] pt-5 text-xs text-qace-faint sm:flex-row">
          <p>&copy; {year} Q&amp;Ace</p>
          <p>Final year project</p>
        </div>
      </div>
    </footer>
  );
}

"use client";

import { usePathname } from "next/navigation";
import InteractiveNetworkBg from "@/components/InteractiveNetworkBg";

const PUBLIC = new Set(["/", "/login", "/signup", "/forgot-password", "/reset-password"]);

/** Mounted once in the root layout so the network keeps running between landing and auth pages. */
export default function PublicBackground() {
  const pathname = usePathname();
  return PUBLIC.has(pathname) ? <InteractiveNetworkBg /> : null;
}

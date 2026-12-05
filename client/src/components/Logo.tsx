import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";

/** Brand mark plus wordmark. Always links to the landing page. */
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" aria-label="Q&Ace home" className={`inline-flex items-center gap-2 ${className}`}>
      <BrandLogo className="h-7 w-auto" />
      <span className="text-lg font-medium tracking-tight text-white">Q&amp;Ace</span>
    </Link>
  );
}

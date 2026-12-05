import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk, JetBrains_Mono } from "next/font/google";
import PublicBackground from "@/components/PublicBackground";
import "./globals.css";

const body = Schibsted_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Q&Ace | AI Interview Coach",
  description:
    "Real-time interview preparation with AI coaching, multimodal feedback, and performance analytics.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#051a15",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${body.variable} ${mono.variable} min-h-screen bg-qace-dark text-qace-text antialiased`}
      >
        <PublicBackground />
        {children}
      </body>
    </html>
  );
}

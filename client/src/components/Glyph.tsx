import { Cloud, Bot, BarChart3, Globe, Code2, Mic, Terminal, Circle, RotateCcw, ClipboardList, LineChart, Video, VideoOff } from "lucide-react";
import type { LucideIcon } from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  "☁️": Cloud,
  "🤖": Bot,
  "📊": BarChart3,
  "🌐": Globe,
  "💻": Code2,
  "🎤": Mic,
  "🧑‍💻": Terminal,
  "🎯": RotateCcw,
  "📝": ClipboardList,
  "📈": LineChart,
  "🎥": Video,
  "📷": VideoOff,
};

const DOT: Record<string, string> = { "🟢": "text-emerald-400", "🟡": "text-amber-400", "🔴": "text-red-400" };

/** Maps the emoji used in data files to a line icon. */
export default function Glyph({ name, size = 20, className = "" }: { name: string; size?: number; className?: string }) {
  if (DOT[name]) return <Circle size={10} fill="currentColor" strokeWidth={0} className={`${DOT[name]} ${className}`} />;
  const Icon = MAP[name] ?? Circle;
  return <Icon size={size} strokeWidth={1.5} className={`text-qace-muted ${className}`} />;
}

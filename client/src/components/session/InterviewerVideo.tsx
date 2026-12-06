"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const IDLE_SRC = "/avatars/interviewer-idle.mp4";
const TALKING_SRC = "/avatars/interviewer-talking.mp4";

/**
 * Two looping clips of the same interviewer, cross-faded by state: an idle loop
 * (listening, thinking) and a talking loop (while the TTS is speaking). If either
 * file is missing or fails to load, `fallback` is shown instead.
 */
export default function InterviewerVideo({ speaking, fallback }: { speaking: boolean; fallback: ReactNode }) {
  const idleRef = useRef<HTMLVideoElement>(null);
  const talkRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState({ idle: false, talk: false });
  const [failed, setFailed] = useState(false);

  // The video can become playable before React attaches onCanPlay (server-rendered
  // markup), so also check the state directly on mount.
  useEffect(() => {
    const idle = idleRef.current;
    const talk = talkRef.current;
    setReady({
      idle: !!idle && idle.readyState >= 3,
      talk: !!talk && talk.readyState >= 3,
    });
    if (idle?.error || talk?.error) setFailed(true);
  }, []);

  useEffect(() => {
    // Autoplay can be blocked until the user has interacted; Join provides that gesture.
    void idleRef.current?.play().catch(() => {});
    void talkRef.current?.play().catch(() => {});
  }, [ready.idle, ready.talk]);

  const loaded = ready.idle && ready.talk && !failed;
  const clip = "absolute inset-0 h-full w-full object-cover transition-opacity duration-300";

  return (
    <>
      {!loaded && fallback}
      {!failed && (
        <>
          <video
            ref={idleRef}
            src={IDLE_SRC}
            muted
            loop
            playsInline
            autoPlay
            preload="auto"
            aria-hidden="true"
            onCanPlay={() => setReady((r) => ({ ...r, idle: true }))}
            onError={() => setFailed(true)}
            className={`${clip} ${loaded && !speaking ? "opacity-100" : "opacity-0"}`}
          />
          <video
            ref={talkRef}
            src={TALKING_SRC}
            muted
            loop
            playsInline
            autoPlay
            preload="auto"
            aria-hidden="true"
            onCanPlay={() => setReady((r) => ({ ...r, talk: true }))}
            onError={() => setFailed(true)}
            className={`${clip} ${loaded && speaking ? "opacity-100" : "opacity-0"}`}
          />
        </>
      )}
    </>
  );
}

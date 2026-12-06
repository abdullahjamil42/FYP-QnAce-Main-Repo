"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SimliClient, LogLevel } from "simli-client";
import { authHeaders, getApiUrl } from "@/lib/backend";

/**
 * Lip-synced interviewer from Simli. The interview's TTS audio track is fed to Simli,
 * which returns video and audio together. If Simli is not configured or fails to
 * connect, `fallback` stays on screen and `onLive(false)` keeps the normal TTS audio.
 */
export default function SimliAvatar({
  stream,
  enabled,
  voice,
  onLive,
  fallback,
}: {
  stream: MediaStream | null;
  enabled: boolean;
  voice: "male" | "female";
  onLive: (live: boolean) => void;
  fallback: ReactNode;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [live, setLive] = useState(false);
  const track = stream?.getAudioTracks()[0] ?? null;

  useEffect(() => {
    if (!enabled || !track || !videoRef.current || !audioRef.current) return;
    let cancelled = false;
    let client: SimliClient | null = null;

    (async () => {
      try {
        const res = await fetch(`${getApiUrl()}/simli/session`, {
          method: "POST",
          headers: { ...(await authHeaders()), "Content-Type": "application/json" },
          body: JSON.stringify({ voice }),
        });
        if (!res.ok) return;
        const { session_token } = (await res.json()) as { session_token: string };
        if (cancelled || !videoRef.current || !audioRef.current) return;
        client = new SimliClient(session_token, videoRef.current, audioRef.current, null, LogLevel.ERROR);
        client.on("error", () => {
          setLive(false);
          onLive(false);
        });
        await client.start();
        if (cancelled) {
          void client.stop();
          return;
        }
        client.listenToMediastreamTrack(track);
        setLive(true);
        onLive(true);
      } catch (err) {
        console.warn("Simli unavailable, using the video loops:", err);
        setLive(false);
        onLive(false);
      }
    })();

    return () => {
      cancelled = true;
      setLive(false);
      onLive(false);
      void client?.stop().catch(() => {});
    };
    // onLive is a state setter from the parent
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, track, voice]);

  return (
    <>
      {!live && fallback}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-300 ${live ? "opacity-100" : "opacity-0"}`}
      />
      <audio ref={audioRef} autoPlay />
    </>
  );
}

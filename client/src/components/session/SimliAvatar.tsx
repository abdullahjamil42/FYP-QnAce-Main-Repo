"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SimliClient, LogLevel } from "simli-client";
import { authHeaders, getApiUrl } from "@/lib/backend";

export type SimliState = "off" | "loading" | "live" | "failed";

/**
 * Lip-synced interviewer from Simli. The session starts as soon as the call starts
 * connecting, and the interview's TTS audio track is attached once it arrives. `onState`
 * reports "live" only when Simli is streaming AND the audio is attached, so the server can
 * wait for that before it speaks. If Simli is not configured or fails, `fallback` stays on
 * screen and the state is "failed" (the normal TTS audio plays instead).
 */
export default function SimliAvatar({
  stream,
  enabled,
  voice,
  onState,
  fallback,
}: {
  stream: MediaStream | null;
  enabled: boolean;
  voice: "male" | "female";
  onState: (state: SimliState) => void;
  fallback: ReactNode;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const backdropRef = useRef<HTMLVideoElement>(null);
  const clientRef = useRef<SimliClient | null>(null);
  const attachedRef = useRef<MediaStreamTrack | null>(null);
  const [started, setStarted] = useState(false);
  const [live, setLive] = useState(false);
  const track = stream?.getAudioTracks()[0] ?? null;

  const report = (s: SimliState) => {
    setLive(s === "live");
    onState(s);
  };

  // Start (and restart when the interviewer's voice, and so the face, changes).
  useEffect(() => {
    if (!enabled || !videoRef.current || !audioRef.current) return;
    let cancelled = false;
    let client: SimliClient | null = null;
    attachedRef.current = null;
    setStarted(false);
    report("loading");

    (async () => {
      try {
        const res = await fetch(`${getApiUrl()}/simli/session`, {
          method: "POST",
          headers: { ...(await authHeaders()), "Content-Type": "application/json" },
          body: JSON.stringify({ voice }),
        });
        if (!res.ok) throw new Error(`token ${res.status}`);
        const { session_token } = (await res.json()) as { session_token: string };
        if (cancelled || !videoRef.current || !audioRef.current) return;
        client = new SimliClient(session_token, videoRef.current, audioRef.current, null, LogLevel.ERROR);
        client.on("error", () => {
          if (!cancelled) report("failed");
        });
        await client.start();
        if (cancelled) {
          void client.stop().catch(() => {});
          return;
        }
        clientRef.current = client;
        setStarted(true);
      } catch (err) {
        console.warn("Simli unavailable, using the plain tile:", err);
        if (!cancelled) report("failed");
      }
    })();

    return () => {
      cancelled = true;
      clientRef.current = null;
      setStarted(false);
      report("off");
      void client?.stop().catch(() => {});
    };
    // onState is a stable callback from the parent
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, voice]);

  // Attach the TTS audio once both Simli and the track exist.
  useEffect(() => {
    const client = clientRef.current;
    if (!started || !client || !track || attachedRef.current === track) return;
    attachedRef.current = track;
    client.listenToMediastreamTrack(track);
    report("live");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, track]);

  // The square avatar leaves bars on a wide tile; fill them with a blurred copy of the same video.
  useEffect(() => {
    const src = videoRef.current;
    const back = backdropRef.current;
    if (!live || !src || !back) return;
    back.srcObject = src.srcObject;
    void back.play().catch(() => {});
  }, [live]);

  return (
    <>
      {!live && fallback}
      <video
        ref={backdropRef}
        autoPlay
        playsInline
        muted
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full scale-125 object-cover blur-3xl transition-opacity duration-300 ${live ? "opacity-100" : "opacity-0"}`}
      />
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

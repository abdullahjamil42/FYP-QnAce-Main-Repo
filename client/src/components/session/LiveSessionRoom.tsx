"use client";

import {
  AudioLines, Camera, CameraOff, ChevronLeft, Mic, MicOff, PanelRight, PhoneOff, Square, User,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDataChannel, type PerceptionEvent, type TranscriptEvent } from "@/hooks/useDataChannel";
import { useWebRTC } from "@/hooks/useWebRTC";
import VideoCanvas from "@/components/VideoCanvas";
import SimliAvatar, { type SimliState } from "@/components/session/SimliAvatar";
import { getApiUrl } from "@/lib/backend";
import CodingRoundView from "@/components/coding/CodingRoundView";
import { loadSetupConfig, persistSession } from "@/lib/interview-session-store";
import { jobRoles } from "@/lib/mock-data";

// ── Module-level constants ──────────────────────────────────────────────────
const EMOTION_SENTIMENT: Record<string, number> = {
  excellent: 95, confident: 88, composed: 82, engaged: 78, happy: 80,
  positive: 80, good: 75, neutral: 50, average: 45,
  uncertain: 30, nervous: 28, anxious: 22, stressed: 15, poor: 12,
};

const SCORE_CRITERIA: Record<string, string[]> = {
  Content:  ["Relevance to question", "Technical depth", "Answer structure", "Use of examples"],
  Delivery: ["Speaking pace (WPM)", "Clarity of diction", "Filler word frequency", "Confidence markers"],
  Composure:["Pause frequency", "Hesitation patterns", "Vocal stability", "Emotional consistency"],
};

const EMOTION_COLORS: Record<string, { bg: string; text: string; ring: string; dot: string }> = {
  confident: { bg: "bg-emerald-500/20", text: "text-emerald-200", ring: "ring-emerald-400", dot: "#34d399" },
  composed:  { bg: "bg-emerald-500/20", text: "text-emerald-200", ring: "ring-emerald-400", dot: "#34d399" },
  engaged:   { bg: "bg-accent-500/20",    text: "text-accent-200",    ring: "ring-accent-400",    dot: "#ffa070" },
  happy:     { bg: "bg-yellow-500/20",  text: "text-yellow-200",  ring: "ring-yellow-400",  dot: "#fbbf24" },
  positive:  { bg: "bg-emerald-500/20", text: "text-emerald-200", ring: "ring-emerald-400", dot: "#34d399" },
  good:      { bg: "bg-emerald-500/20", text: "text-emerald-200", ring: "ring-emerald-400", dot: "#34d399" },
  excellent: { bg: "bg-accent-500/20",     text: "text-accent-200",     ring: "ring-accent-400",     dot: "#ff8a4c" },
  neutral:   { bg: "bg-slate-500/20",   text: "text-slate-200",   ring: "ring-slate-400",   dot: "#94a3b8" },
  average:   { bg: "bg-slate-500/20",   text: "text-slate-200",   ring: "ring-slate-400",   dot: "#94a3b8" },
  uncertain: { bg: "bg-amber-500/20",   text: "text-amber-200",   ring: "ring-amber-400",   dot: "#f59e0b" },
  nervous:   { bg: "bg-amber-500/20",   text: "text-amber-200",   ring: "ring-amber-400",   dot: "#f59e0b" },
  anxious:   { bg: "bg-amber-500/20",   text: "text-amber-200",   ring: "ring-amber-400",   dot: "#f59e0b" },
  stressed:  { bg: "bg-red-500/20",     text: "text-red-200",     ring: "ring-red-400",     dot: "#f87171" },
  poor:      { bg: "bg-red-500/20",     text: "text-red-200",     ring: "ring-red-400",     dot: "#f87171" },
};
const EMOTION_DEFAULT_COLORS = { bg: "bg-slate-500/20", text: "text-slate-200", ring: "ring-slate-400", dot: "#94a3b8" };
// ────────────────────────────────────────────────────────────────────────────

export default function LiveSessionRoom() {
  const router = useRouter();
  const sp = useSearchParams();
  const {
    state,
    error,
    sessionId,
    dataChannel,
    auChannel,
    webcamStream,
    remoteAudioStream,
    remoteVideoStream,
    isMicEnabled,
    isCamEnabled,
    toggleMic,
    toggleCam,
    start,
    stop,
    addVideoTrack,
  } = useWebRTC();
  const {
    transcripts,
    scores,
    perception,
    statusLog,
    currentPhase,
    currentQuestion,
    questionHistory,
    interviewEnd,
    latestTranscript,
    codingStart,
    sendCommand,
    sendCodingDebrief,
    clearTranscripts,
    sendAUTelemetry,
  } = useDataChannel(dataChannel, auChannel);

  const startedAtRef = useRef<string | null>(null);
  const isSavingRef = useRef(false);
  const [showTranscriptPanel, setShowTranscriptPanel] = useState(false);
  const [panelTab, setPanelTab] = useState<"transcript" | "insights" | "questions">("transcript");
  const [elapsed, setElapsed] = useState(0);
  const [countdown, setCountdown] = useState<number>(0);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [perceptionHistory, setPerceptionHistory] = useState<{ vocal: number[]; face: number[]; tone: number[] }>({ vocal: [], face: [], tone: [] });
  const [autoScrollPaused, setAutoScrollPaused] = useState(false);
  const transcriptScrollRef = useRef<HTMLDivElement>(null);

  const isConnected = state === "connected";
  const isConnecting = state === "connecting";

  const ttsAudioRef = useRef<HTMLAudioElement>(null);
  const [simliState, setSimliState] = useState<SimliState>("off");
  const simliLive = simliState === "live";
  const simliLiveRef = useRef(false);
  useEffect(() => {
    simliLiveRef.current = simliLive;
    if (ttsAudioRef.current) ttsAudioRef.current.muted = simliLive;
  }, [simliLive]);

  // Tell the server when the avatar is ready (or will not be), so it holds the first
  // question, and each voice change, until the face can lip-sync it.
  useEffect(() => {
    if (simliState !== "live" && simliState !== "failed") return;
    const dc = dataChannel;
    if (!dc) return;
    const send = () => dc.send(JSON.stringify({ type: "avatar_ready", ok: simliState === "live" }));
    if (dc.readyState === "open") {
      send();
      return;
    }
    dc.addEventListener("open", send, { once: true });
    return () => dc.removeEventListener("open", send);
  }, [simliState, dataChannel]);

  // Warm everything the call needs while the user is still on the join card.
  useEffect(() => {
    void import("simli-client");
    void import("@mediapipe/tasks-vision");
    void fetch(`${getApiUrl()}/health`).catch(() => {});
    [
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm/vision_wasm_internal.js",
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm/vision_wasm_internal.wasm",
      "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
    ].forEach((u) => void fetch(u).catch(() => {}));
  }, []);

  const setup = loadSetupConfig();
  const roleName = jobRoles.find((r) => r.id === setup.jobRole)?.title ?? "Interview";

  // Phase label (no countdown needed)
  useEffect(() => {
    // No timer — phases are unlimited
  }, [currentPhase]);

  useEffect(() => {
    const audioEl = ttsAudioRef.current;
    if (!audioEl) return;

    if (!remoteAudioStream) {
      audioEl.pause();
      audioEl.srcObject = null;
      return;
    }

    audioEl.autoplay = true;
    audioEl.setAttribute("playsinline", "true");
    audioEl.muted = simliLiveRef.current;
    audioEl.srcObject = remoteAudioStream;

    const startPlayback = () => {
      void audioEl.play().catch((err) => {
        console.warn("Remote TTS playback was blocked:", err);
      });
    };

    audioEl.onloadedmetadata = startPlayback;
    startPlayback();

    return () => {
      audioEl.onloadedmetadata = null;
    };
  }, [remoteAudioStream]);

  const handleFaceCropStream = useCallback(
    (stream: MediaStream) => {
      addVideoTrack(stream);
    },
    [addVideoTrack]
  );

  useEffect(() => {
    if (state === "connected" && !startedAtRef.current) {
      startedAtRef.current = new Date().toISOString();
    }
  }, [state]);

  // Side panel is open by default on wide screens only.
  useEffect(() => {
    setShowTranscriptPanel(window.matchMedia("(min-width: 1024px)").matches);
  }, []);

  useEffect(() => {
    if (!isConnected) return;
    const t0 = Date.now() - elapsed * 1000;
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected]);

  const handleStart = useCallback(() => {
    clearTranscripts();
    if (!startedAtRef.current) {
      startedAtRef.current = new Date().toISOString();
    }
    const cfg = loadSetupConfig();
    void start({ jobRole: cfg.jobRole, interviewType: cfg.interviewType });
  }, [clearTranscripts, start]);

  const handleBackToLobby = useCallback(() => {
    if (!confirm("Leave the interview and return to the lobby?")) return;
    stop();
    clearTranscripts();
    startedAtRef.current = null;
    router.push("/session/lobby");
  }, [stop, clearTranscripts, router]);

  const handleDropCall = useCallback(() => {
    stop();
    clearTranscripts();
    startedAtRef.current = null;
  }, [clearTranscripts, stop]);

  const handleTranscriptScroll = useCallback(() => {
    const el = transcriptScrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop <= el.clientHeight + 24;
    setAutoScrollPaused(!atBottom);
  }, []);

  const handleStopAndSave = useCallback(async () => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;

    const cfg = loadSetupConfig();
    const startTime = startedAtRef.current ?? new Date().toISOString();
    const endTime = new Date().toISOString();

    try {
      const saved = await persistSession({
        mode: cfg.mode,
        difficulty: cfg.difficulty,
        durationMinutes: cfg.durationMinutes,
        startedAt: startTime,
        endedAt: endTime,
        status: "completed",
        scores,
        transcripts,
        perception,
        webrtcSessionId: sessionId,
        perQuestionScores: interviewEnd?.per_question_scores ?? [],
        avgTotalScore: interviewEnd?.avg_total_score,
      });
      stop();
      router.push(`/session/summary?sessionId=${saved.id}`);
    } catch {
      stop();
      router.push("/session/summary");
    } finally {
      isSavingRef.current = false;
      startedAtRef.current = null;
    }
  }, [interviewEnd, perception, router, scores, sessionId, stop, transcripts]);

  // Auto-navigate to summary when interview ends
  useEffect(() => {
    if (interviewEnd && isConnected) {
      const timer = setTimeout(() => {
        void handleStopAndSave();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [interviewEnd, isConnected, handleStopAndSave]);

  // Rolling perception history for sparklines
  useEffect(() => {
    if (!perception) return;
    const toScore = (e: string) => EMOTION_SENTIMENT[e.toLowerCase()] ?? 50;
    setPerceptionHistory((prev) => ({
      vocal: [...prev.vocal, toScore(perception.vocal_emotion)].slice(-30),
      face:  [...prev.face,  toScore(perception.face_emotion)].slice(-30),
      tone:  [...prev.tone,  toScore(perception.text_quality_label)].slice(-30),
    }));
  }, [perception]);

  // Auto-scroll transcript container (not the page)
  useEffect(() => {
    if (!autoScrollPaused) {
      const el = transcriptScrollRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    }
  }, [transcripts, autoScrollPaused]);

  const phaseLabel = currentPhase?.phase ?? "idle";
  const isThinking = phaseLabel === "thinking";
  const isAnswering = phaseLabel === "answering";
  const isComplete = phaseLabel === "complete";
  const questionIndex = currentQuestion?.index ?? -1;
  const totalQuestions = currentQuestion?.total ?? 0;
  const currentVoice = currentQuestion?.voice ?? "male";

  // URL-param coding round (manual/legacy) or server-authoritative (data-channel)
  const urlCodingProblemId = sp.get("problemId") || "";
  const serverCodingProblemId = codingStart?.problem_id ?? "";
  const codingProblemId = serverCodingProblemId || urlCodingProblemId;
  const showCodingOverlay =
    codingProblemId.length > 0 &&
    Boolean(sessionId) &&
    (Boolean(codingStart) || (sp.get("coding") === "1" && urlCodingProblemId.length > 0));

  const clock = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  // The avatar is still loading: say so, instead of looking idle or ready.
  const avatarLoading = (isConnecting || isConnected) && simliState === "loading";
  const stageStatus = avatarLoading ? "Connecting"
    : !isConnected
    ? isConnecting ? "Connecting" : "Ready to join"
    : isAnswering ? "Your turn"
    : phaseLabel === "speaking" ? "Interviewer speaking"
    : phaseLabel === "transition" ? "Next question"
    : isComplete ? "Complete"
    : isThinking ? "Thinking"
    : "Listening";
  const interviewerSpeaking = isConnected && phaseLabel === "speaking";
  const userTurn = isConnected && isAnswering;

  const dockBtn =
    "flex h-11 w-11 items-center justify-center rounded-full border text-white transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-qace-primary disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <>
    <main className="flex h-screen flex-col bg-qace-dark text-qace-text">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] px-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={handleBackToLobby}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-qace-muted transition hover:bg-white/[0.06] hover:text-white"
            title="Back to lobby"
            aria-label="Back to lobby"
          >
            <ChevronLeft size={18} strokeWidth={1.5} />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-medium">{roleName} mock interview</h1>
            <p className="font-mono text-xs tabular-nums text-qace-faint">
              {questionIndex >= 0 ? `Question ${questionIndex + 1} of ${totalQuestions} · ` : ""}
              {clock}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-4 text-xs text-qace-muted">
          {sessionId ? <span className="hidden font-mono text-qace-faint sm:inline">{sessionId.slice(0, 8)}</span> : null}
          <span className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${isConnected ? "bg-emerald-400" : isConnecting ? "animate-pulse bg-amber-400" : "bg-qace-faint"}`} />
            <span className="whitespace-nowrap">{isConnected ? "Connected" : isConnecting ? "Connecting" : state === "error" ? "Error" : "Not connected"}</span>
          </span>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <section className="relative flex min-w-0 flex-1 flex-col gap-3 p-3 sm:p-4">
          {error ? (
            <div role="alert" className="rounded-lg border border-red-400/25 bg-red-500/10 px-4 py-3 text-sm text-red-100">
              {error}
            </div>
          ) : null}

          {interviewEnd && (
            <div className="rounded-lg border border-white/10 bg-qace-surface px-4 py-3 text-sm">
              <span className="font-medium text-white">Interview complete.</span>{" "}
              <span className="text-qace-muted">
                {interviewEnd.answered} answered, {interviewEnd.skipped} skipped of {interviewEnd.total_questions}. Saving your session.
              </span>
            </div>
          )}

          {/* Stage */}
          <div
            className={`relative min-h-[280px] flex-1 overflow-hidden rounded-2xl border bg-qace-surface transition-colors ${
              interviewerSpeaking ? "border-qace-primary/60" : userTurn ? "border-white/30" : "border-white/[0.08]"
            }`}
          >
            <audio ref={ttsAudioRef} autoPlay playsInline className="hidden" />

            <div className="absolute left-4 top-4 z-10 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 text-xs text-white">
              <span className={`h-1.5 w-1.5 rounded-full ${userTurn ? "animate-pulse bg-emerald-400" : interviewerSpeaking ? "animate-pulse bg-qace-primary" : "bg-qace-faint"}`} />
              {stageStatus}
            </div>

            <SimliAvatar
              stream={remoteAudioStream}
              enabled={isConnecting || isConnected}
              voice={currentVoice === "female" ? "female" : "male"}
              onState={setSimliState}
              fallback={
                <AIAvatarCard phase={isConnected ? phaseLabel : "idle"}>
                  {avatarLoading && (
                    <p className="mt-3 animate-pulse text-sm text-qace-muted" role="status">Connecting…</p>
                  )}
                </AIAvatarCard>
              }
            />

            {!isConnected && (
              <div className="absolute inset-x-4 bottom-28 z-10 rounded-2xl border border-white/10 bg-black/60 p-5 text-center backdrop-blur-md sm:inset-x-auto sm:bottom-6 sm:left-1/2 sm:w-[22rem] sm:-translate-x-1/2">
                <p className="text-base font-medium text-white">Ready when you are</p>
                <p className="mt-1.5 text-sm text-qace-muted">
                  Joining turns on your mic and camera. The interviewer asks the first question right away.
                </p>
                <button
                  onClick={handleStart}
                  disabled={isConnecting}
                  className="mt-4 h-11 rounded-full bg-qace-primary px-7 text-sm font-medium text-black transition hover:bg-accent-300 disabled:opacity-60"
                >
                  {isConnecting ? "Connecting" : "Join interview"}
                </button>
              </div>
            )}

            <div className="absolute bottom-4 left-4 z-10 rounded-md bg-black/50 px-2.5 py-1 text-xs text-white">
              Interviewer {currentVoice === "female" ? "2" : "1"}
            </div>

            {/* Self view */}
            <div className="absolute bottom-4 right-4 z-10 aspect-video w-40 overflow-hidden rounded-xl border border-white/15 bg-qace-raised shadow-lg sm:w-56">
              {webcamStream ? (
                <VideoCanvas
                  videoStream={webcamStream}
                  onFaceCropStream={handleFaceCropStream}
                  onAUTelemetry={sendAUTelemetry}
                  showOverlay={false}
                  showStats={false}
                  containerClassName="h-full w-full"
                  videoClassName="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-qace-faint">
                  <User size={24} strokeWidth={1.5} />
                  <span className="text-xs">{isConnected ? "Camera off" : "Camera starts on join"}</span>
                </div>
              )}
              <span className="absolute bottom-1.5 left-2 rounded bg-black/55 px-1.5 py-0.5 text-[11px] text-white">You</span>
            </div>

          </div>

          {/* Question caption */}
          {currentQuestion && currentQuestion.text && (
            <div className="rounded-xl border border-white/[0.08] bg-qace-surface px-4 py-3">
              <p className="flex items-center gap-2 text-xs text-qace-faint">
                Current question
                {currentQuestion.question_type === "dsa" && <span className="text-amber-300">Coding</span>}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-white">{currentQuestion.text}</p>
            </div>
          )}

          {/* Control dock */}
          <div className="flex shrink-0 items-center justify-center gap-2">
            <button
              onClick={toggleMic}
              disabled={!isConnected}
              title={isMicEnabled ? "Mute microphone" : "Unmute microphone"}
              aria-label={isMicEnabled ? "Mute microphone" : "Unmute microphone"}
              className={`${dockBtn} ${isMicEnabled ? "border-white/10 bg-qace-raised hover:bg-white/10" : "border-red-400/30 bg-red-500/20 hover:bg-red-500/30"}`}
            >
              {isMicEnabled ? <Mic size={18} strokeWidth={1.5} /> : <MicOff size={18} strokeWidth={1.5} />}
            </button>
            <button
              onClick={toggleCam}
              disabled={!isConnected || !webcamStream}
              title={isCamEnabled ? "Turn camera off" : "Turn camera on"}
              aria-label={isCamEnabled ? "Turn camera off" : "Turn camera on"}
              className={`${dockBtn} ${isCamEnabled ? "border-white/10 bg-qace-raised hover:bg-white/10" : "border-red-400/30 bg-red-500/20 hover:bg-red-500/30"}`}
            >
              {isCamEnabled ? <Camera size={18} strokeWidth={1.5} /> : <CameraOff size={18} strokeWidth={1.5} />}
            </button>
            <button
              onClick={() => setShowTranscriptPanel((v) => !v)}
              title={showTranscriptPanel ? "Hide side panel" : "Show side panel"}
              aria-label={showTranscriptPanel ? "Hide side panel" : "Show side panel"}
              aria-pressed={showTranscriptPanel}
              className={`${dockBtn} ${showTranscriptPanel ? "border-qace-primary/50 bg-qace-primary/15 text-qace-accent" : "border-white/10 bg-qace-raised hover:bg-white/10"}`}
            >
              <PanelRight size={18} strokeWidth={1.5} />
            </button>
            <span className="mx-1 h-6 w-px bg-white/10" aria-hidden="true" />
            <button
              onClick={handleDropCall}
              disabled={!isConnected}
              title="Drop call without saving"
              aria-label="Drop call without saving"
              className={`${dockBtn} border-white/10 bg-qace-raised hover:bg-red-500/25`}
            >
              <PhoneOff size={18} strokeWidth={1.5} />
            </button>
            <button
              onClick={handleStopAndSave}
              disabled={!isConnected}
              className="flex h-11 items-center gap-2 whitespace-nowrap rounded-full bg-red-500 px-4 sm:px-5 text-sm font-medium text-white transition hover:bg-red-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Square size={14} strokeWidth={2} fill="currentColor" />
              End and save
            </button>
          </div>
        </section>

        {/* Side panel */}
        {showTranscriptPanel && (
          <aside className="fixed inset-x-0 bottom-0 top-14 z-30 flex flex-col border-white/[0.08] bg-qace-dark lg:static lg:z-auto lg:w-[360px] lg:shrink-0 lg:border-l">
            <div className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-2">
              <div className="flex" role="tablist">
                {([
                  ["transcript", "Transcript"],
                  ["insights", "Insights"],
                  ["questions", "Questions"],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    role="tab"
                    aria-selected={panelTab === id}
                    onClick={() => setPanelTab(id)}
                    className={`relative px-3 py-3.5 text-sm transition ${panelTab === id ? "text-white" : "text-qace-muted hover:text-white"}`}
                  >
                    {label}
                    {panelTab === id && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-qace-primary" />}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setShowTranscriptPanel(false)}
                className="mr-1 rounded-md px-2 py-1 text-xs text-qace-muted hover:bg-white/[0.06] hover:text-white lg:hidden"
              >
                Close
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {panelTab === "transcript" && (
                <div className="flex h-full flex-col">
                  {latestTranscript && (
                    <div className="mb-3 flex gap-5 rounded-lg border border-white/[0.08] px-3 py-2 text-xs">
                      <span className="font-mono tabular-nums text-white">{Math.round(latestTranscript.wpm)} <span className="text-qace-faint">WPM</span></span>
                      <span className={`font-mono tabular-nums ${latestTranscript.filler_count > 2 ? "text-amber-300" : "text-white"}`}>
                        {latestTranscript.filler_count} <span className="text-qace-faint">filler{latestTranscript.filler_count !== 1 ? "s" : ""}</span>
                      </span>
                    </div>
                  )}
                  <div ref={transcriptScrollRef} onScroll={handleTranscriptScroll} className="min-h-0 flex-1 space-y-3 overflow-y-auto text-sm">
                    {transcripts.length === 0 ? (
                      <p className="text-qace-muted">Your words appear here as you speak.</p>
                    ) : (
                      transcripts.slice(-30).map((t, i) => (
                        <div key={i}>
                          <p className="text-xs text-qace-faint">You · {Math.round(t.wpm)} WPM</p>
                          <p className="mt-0.5 leading-relaxed text-white">{t.text}</p>
                        </div>
                      ))
                    )}
                  </div>
                  {autoScrollPaused && (
                    <button type="button" onClick={() => setAutoScrollPaused(false)} className="mt-2 self-center rounded-full border border-white/10 bg-qace-raised px-3 py-1 text-xs text-white hover:bg-white/10">
                      Jump to latest
                    </button>
                  )}
                </div>
              )}

              {panelTab === "insights" && (
                <div className="space-y-6">
                  {scores ? (
                    <>
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-sm text-qace-muted">Overall</p>
                          <p className="mt-1 font-mono text-5xl font-medium tabular-nums text-white">{scores.final.toFixed(0)}</p>
                        </div>
                        <p className="pb-1.5 text-xs text-qace-faint">Updated live</p>
                      </div>
                      <div className="space-y-4">
                        <RichScoreRow label="Content" value={scores.content} verdict={makeVerdict("Content", scores.content, perception, latestTranscript)} />
                        <RichScoreRow label="Delivery" value={scores.delivery} verdict={makeVerdict("Delivery", scores.delivery, perception, latestTranscript)} />
                        <RichScoreRow label="Composure" value={scores.composure} verdict={makeVerdict("Composure", scores.composure, perception, latestTranscript)} />
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-qace-muted">Scores and coaching notes appear after your first answer.</p>
                  )}
                  {perception && isConnected && (
                    <div>
                      <h2 className="mb-3 text-sm font-medium text-white">Live emotion</h2>
                      <div className="space-y-2.5">
                        <AnimatedEmotionBadge label="Voice" emotion={perception.vocal_emotion} history={perceptionHistory.vocal} />
                        <AnimatedEmotionBadge label="Face" emotion={perception.face_emotion} history={perceptionHistory.face} />
                        <AnimatedEmotionBadge label="Tone" emotion={perception.text_quality_label} history={perceptionHistory.tone} />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {panelTab === "questions" && (
                <div className="space-y-6">
                  {totalQuestions > 0 && (
                    <div className="flex gap-1">
                      {Array.from({ length: totalQuestions }).map((_, i) => (
                        <div
                          key={i}
                          className={`h-1 flex-1 rounded-full ${i < questionIndex ? "bg-qace-primary/50" : i === questionIndex ? "bg-qace-primary" : "bg-white/10"}`}
                        />
                      ))}
                    </div>
                  )}
                  <div className="space-y-3">
                    {questionHistory.length === 0 ? (
                      <p className="text-sm text-qace-muted">Questions appear here as the interview moves on.</p>
                    ) : (
                      questionHistory.slice(-8).map((q, idx) => (
                        <div key={`q-${q.index}-${idx}`} className={`rounded-lg border px-3 py-2.5 ${q.index === questionIndex ? "border-qace-primary/40 bg-qace-primary/[0.06]" : "border-white/[0.08]"}`}>
                          <p className="text-xs text-qace-faint">Question {q.index + 1}</p>
                          <p className="mt-0.5 text-sm leading-relaxed text-white">{q.text}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <div>
                    <h2 className="mb-2 text-sm font-medium text-white">Events</h2>
                    <div className="max-h-32 space-y-1 overflow-y-auto font-mono text-xs text-qace-muted">
                      {statusLog.length === 0 ? <p>No events yet.</p> : statusLog.slice(-8).map((entry, i) => <p key={i}>{entry}</p>)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </main>
    {showCodingOverlay ? (
      <div className="fixed inset-0 z-[100] overflow-auto bg-[#0e0e10] p-2">
        <CodingRoundView
          problemId={codingProblemId}
          sessionId={sessionId ?? undefined}
          onDebriefRequest={(scoring) =>
            sendCodingDebrief(scoring as Record<string, unknown>)
          }
          onClose={() => router.replace("/session/live")}
        />
      </div>
    ) : null}
    </>
  );
}

// ── AI Interviewer Avatar ────────────────────────────────────────────────

function AIAvatarCard({ phase, children }: { phase: string; children?: React.ReactNode }) {
  const isSpeaking = phase === "speaking";
  const isThinking = phase === "thinking" || phase === "evaluating" || phase === "listening";

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center">
      <div className="relative flex h-32 w-32 items-center justify-center">
        {isSpeaking && (
          <>
            <div className="avatar-ring-1 absolute h-24 w-24 rounded-full border border-qace-primary/60" />
            <div className="avatar-ring-2 absolute h-24 w-24 rounded-full border border-qace-primary/40" />
            <div className="avatar-ring-3 absolute h-24 w-24 rounded-full border border-qace-primary/20" />
          </>
        )}
        <div className={`relative z-10 flex h-24 w-24 items-center justify-center rounded-full border border-white/10 bg-qace-raised text-qace-primary ${isThinking ? "avatar-breathe" : ""}`}>
          <AudioLines size={36} strokeWidth={1.5} />
        </div>
      </div>
      <div className="mt-2 flex h-4 gap-1" aria-hidden="true">
        {isThinking &&
          ([0, 0.25, 0.5] as number[]).map((delay) => (
            <div key={delay} className="h-1.5 w-1.5 rounded-full bg-qace-faint" style={{ animation: `avatarBreathe 1.2s ease-in-out ${delay}s infinite` }} />
          ))}
      </div>
      {children}
    </div>
  );
}

// ── Score helpers ─────────────────────────────────────────────────────────

function getScoreBand(v: number): { label: string; color: string; bar: string } {
  if (v >= 90) return { label: "Excellent",  color: "text-accent-300",     bar: "bg-accent-400" };
  if (v >= 75) return { label: "Good",       color: "text-emerald-300", bar: "bg-emerald-400" };
  if (v >= 60) return { label: "Developing", color: "text-amber-300",   bar: "bg-amber-400" };
  return              { label: "Needs work", color: "text-red-300",     bar: "bg-red-400" };
}

function makeVerdict(
  label: string,
  value: number,
  perception: PerceptionEvent | null,
  latest: TranscriptEvent | null,
): string {
  if (label === "Content") {
    if (value >= 90) return "Strong technical depth and clear structure.";
    if (value >= 75) return "Good coverage — a concrete example would strengthen the answer.";
    return "Focus on structuring responses: situation → approach → result.";
  }
  if (label === "Delivery") {
    if (latest) {
      const wpm = Math.round(latest.wpm);
      const f = latest.filler_count;
      return `${wpm} WPM · ${f} filler word${f !== 1 ? "s" : ""} detected.`;
    }
    if (value >= 80) return "Clear, well-paced delivery.";
    return "Work on reducing filler words and steadying pace.";
  }
  if (label === "Composure") {
    if (perception) {
      const vocal = perception.vocal_emotion.toLowerCase();
      const face  = perception.face_emotion.toLowerCase();
      return `Voice ${vocal}, face ${face} — ${value >= 75 ? "projecting composure" : "some tension detected"}.`;
    }
    if (value >= 80) return "Composed and steady throughout.";
    return "Some hesitation or tension detected.";
  }
  return "";
}

function RichScoreRow({ label, value, verdict }: { label: string; value: number; verdict: string }) {
  const safeValue = Math.max(0, Math.min(value, 100));
  const band = getScoreBand(safeValue);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-qace-muted">{label}</span>
        <span className="flex items-baseline gap-2">
          <span className={`text-xs ${band.color}`}>{band.label}</span>
          <span className="font-mono tabular-nums text-white">{safeValue.toFixed(0)}</span>
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-white/[0.08]">
        <div className="h-1.5 rounded-full bg-qace-primary transition-[width] duration-500" style={{ width: `${safeValue}%` }} />
      </div>
      {verdict && <p className="text-xs leading-relaxed text-qace-faint">{verdict}</p>}
    </div>
  );
}

// ── Emotion helpers ────────────────────────────────────────────────────────

function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return <div className="h-3 w-[50px]" />;
  const W = 50, H = 12;
  const pts = values
    .map((v, i) => {
      const x = ((i / (values.length - 1)) * W).toFixed(1);
      const y = (H - (Math.max(0, Math.min(v, 100)) / 100) * H).toFixed(1);
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <svg width={W} height={H} className="overflow-visible opacity-60">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function AnimatedEmotionBadge({ label, emotion, history }: { label: string; emotion: string; history: number[] }) {
  const key = emotion.toLowerCase();
  const colors = EMOTION_COLORS[key] ?? EMOTION_DEFAULT_COLORS;
  const prevRef = useRef<string>("");
  const [flashing, setFlashing] = useState(false);

  useEffect(() => {
    if (prevRef.current && prevRef.current !== key) {
      setFlashing(true);
      const t = setTimeout(() => setFlashing(false), 700);
      return () => clearTimeout(t);
    }
    prevRef.current = key;
  }, [key]);

  return (
    <div className="flex items-center justify-between text-sm">
      <span className="flex items-center gap-2">
        <span className="text-qace-muted">{label}</span>
        <span className={`flex items-center gap-1.5 text-white transition ${flashing ? "opacity-60" : ""}`}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: colors.dot }} />
          <span className="capitalize">{emotion}</span>
        </span>
      </span>
      <Sparkline values={history} color={colors.dot} />
    </div>
  );
}

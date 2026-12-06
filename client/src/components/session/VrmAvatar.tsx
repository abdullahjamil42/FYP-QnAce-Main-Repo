"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  /** The interviewer's TTS audio. The mouth follows its loudness and tone. */
  audioStream: MediaStream | null;
  /** Interview phase, used for a small amount of body language. */
  phase: string;
  className?: string;
  onStatus?: (status: "loading" | "ready" | "failed") => void;
};

const MODEL_URL = "/avatars/interviewer.vrm";

/**
 * A VRM avatar rendered with three.js. Lip sync is driven from the audio the
 * browser already receives: loudness opens the jaw, the balance of low and high
 * energy picks the vowel shape. Blinking and a little head and breathing motion
 * keep it from looking frozen.
 */
export default function VrmAvatar({ audioStream, phase, className, onStatus }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(audioStream);
  const phaseRef = useRef(phase);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  const onStatusRef = useRef(onStatus);
  onStatusRef.current = onStatus;
  useEffect(() => { onStatusRef.current?.(status); }, [status]);

  streamRef.current = audioStream;
  phaseRef.current = phase;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let disposed = false;
    let raf = 0;
    let cleanup = () => {};

    (async () => {
      try {
        const THREE = await import("three");
        const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
        const { VRMLoaderPlugin, VRMUtils } = await import("@pixiv/three-vrm");
        if (disposed) return;

        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        mount.appendChild(renderer.domElement);
        renderer.domElement.style.cssText = "width:100%;height:100%;display:block";

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x303038, 1.1));
        const key = new THREE.DirectionalLight(0xffffff, 1.4);
        key.position.set(1, 1.6, 2);
        scene.add(key);

        const resize = () => {
          const w = mount.clientWidth || 1;
          const h = mount.clientHeight || 1;
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        resize();
        const ro = new ResizeObserver(resize);
        ro.observe(mount);

        const loader = new GLTFLoader();
        loader.register((parser) => new VRMLoaderPlugin(parser));
        const gltf = await loader.loadAsync(MODEL_URL);
        if (disposed) {
          renderer.dispose();
          return;
        }
        const vrm = gltf.userData.vrm;
        VRMUtils.rotateVRM0?.(vrm);
        scene.add(vrm.scene);

        const bone = (name: string) => vrm.humanoid?.getNormalizedBoneNode(name);
        // Relax the arms out of T-pose.
        const lArm = bone("leftUpperArm");
        const rArm = bone("rightUpperArm");
        if (lArm) lArm.rotation.z = -1.2;
        if (rArm) rArm.rotation.z = 1.2;
        const head = bone("head");
        const chest = bone("chest") ?? bone("spine");

        // Frame head and shoulders.
        const headNode = head ?? vrm.scene;
        const headPos = new THREE.Vector3();
        headNode.getWorldPosition(headPos);
        camera.position.set(0, headPos.y - 0.2, 2.1);
        camera.lookAt(0, headPos.y - 0.2, 0);

        // Audio analysis (created lazily; browsers require a gesture first, and the
        // Join click provides it).
        let ctx: AudioContext | null = null;
        let analyser: AnalyserNode | null = null;
        let source: MediaStreamAudioSourceNode | null = null;
        let boundStream: MediaStream | null = null;
        const buf = new Uint8Array(256);

        const bindAudio = () => {
          const s = streamRef.current;
          if (s === boundStream) return;
          source?.disconnect();
          source = null;
          boundStream = s;
          if (!s || s.getAudioTracks().length === 0) return;
          try {
            ctx = ctx ?? new AudioContext();
            analyser = analyser ?? ctx.createAnalyser();
            analyser.fftSize = 512;
            analyser.smoothingTimeConstant = 0.4;
            source = ctx.createMediaStreamSource(s);
            source.connect(analyser); // not connected to destination: playback stays with the <audio> element
            void ctx.resume();
          } catch {
            /* lip sync is cosmetic */
          }
        };

        let aa = 0, ih = 0, ou = 0;
        let nextBlink = 1.5;
        let blink = 0;
        const clock = new THREE.Clock();

        const tick = () => {
          raf = requestAnimationFrame(tick);
          const dt = Math.min(clock.getDelta(), 0.1);
          const t = clock.elapsedTime;
          bindAudio();

          let level = 0;
          let tone = 0.5;
          if (analyser) {
            analyser.getByteFrequencyData(buf);
            let low = 0, high = 0;
            for (let i = 2; i < 24; i++) low += buf[i];
            for (let i = 24; i < 90; i++) high += buf[i];
            low /= 22 * 255;
            high /= 66 * 255;
            level = Math.min(1, (low * 1.6 + high * 2.4));
            if (level < 0.06) level = 0;
            tone = high / (low + high + 1e-4);
          }
          const k = 1 - Math.exp(-dt * 22);
          aa += (Math.min(1, level * 1.4) * (1 - tone * 0.5) - aa) * k;
          ih += ((level > 0 ? tone : 0) * level * 1.2 - ih) * k;
          ou += ((level > 0 ? 1 - tone : 0) * level * 0.6 - ou) * k;

          const em = vrm.expressionManager;
          if (em) {
            em.setValue("aa", Math.min(1, aa));
            em.setValue("ih", Math.min(0.6, ih));
            em.setValue("ou", Math.min(0.5, ou));

            nextBlink -= dt;
            if (nextBlink <= 0) {
              blink = 0.001;
              nextBlink = 2.5 + Math.random() * 3.5;
            }
            if (blink > 0) {
              blink += dt * 9;
              em.setValue("blink", Math.sin(Math.min(blink, Math.PI)));
              if (blink >= Math.PI) blink = 0;
            }
            const p = phaseRef.current;
            em.setValue("happy", p === "transition" || p === "complete" ? 0.35 : 0);
          }

          // Idle body language: slow sway, nod while listening, breathing.
          const listening = phaseRef.current === "answering" || phaseRef.current === "listening";
          if (head) {
            head.rotation.y = Math.sin(t * 0.5) * 0.05;
            head.rotation.x = Math.sin(t * 0.7) * 0.02 + (listening ? Math.sin(t * 1.6) * 0.03 : 0) + level * 0.04;
            head.rotation.z = Math.sin(t * 0.4) * 0.015;
          }
          if (chest) chest.rotation.x = Math.sin(t * 1.1) * 0.012;

          vrm.update(dt);
          renderer.render(scene, camera);
        };
        tick();
        setStatus("ready");

        cleanup = () => {
          cancelAnimationFrame(raf);
          ro.disconnect();
          source?.disconnect();
          void ctx?.close();
          VRMUtils.deepDispose(vrm.scene);
          renderer.dispose();
          renderer.domElement.remove();
        };
      } catch (err) {
        console.warn("VRM avatar failed to load:", err);
        if (!disposed) setStatus("failed");
      }
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanup();
    };
  }, []);

  return (
    <div className={className}>
      <div ref={mountRef} className="h-full w-full" />
      {status === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center text-xs text-qace-faint">Loading interviewer</div>
      )}
    </div>
  );
}

export type VrmAvatarStatus = "loading" | "ready" | "failed";

import { Injectable, signal } from "@angular/core";
import { FilesetResolver, HandLandmarker, NormalizedLandmark } from "@mediapipe/tasks-vision";
import { GestureCue } from "../models/api.models";

export interface FingerPuppetControl {
  active: boolean;
  handsCount: number;
  /** -1..1 wrist/palm roll -> tilts Kattha crossbar & hips */
  crossbarTilt: number;
  /** 0..1 middle-finger / palm height -> lifts & bounces puppet body */
  bodyLift: number;
  /** -1..1 mirrored X hand position -> kamar / hip sway */
  kamarSway: number;
  /** 0..1 index finger curl/height -> left rassi hand pull */
  lFingerPull: number;
  /** 0..1 pinky/ring finger pull -> right rassi hand pull */
  rFingerPull: number;
  /** -1..1 head tilt from index vs ring finger difference */
  headTilt: number;
}

const NEUTRAL_FINGER_CONTROL: FingerPuppetControl = {
  active: false,
  handsCount: 0,
  crossbarTilt: 0,
  bodyLift: 0,
  kamarSway: 0,
  lFingerPull: 0,
  rFingerPull: 0,
  headTilt: 0,
};

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

@Injectable({ providedIn: "root" })
export class HandTrackingService {
  readonly cameraActive = signal(false);
  readonly cameraError = signal<string | null>(null);
  readonly insecureOriginHint = signal(false);
  readonly fps = signal(0);
  readonly handsDetected = signal(0);
  readonly lastDetectedCue = signal<GestureCue>("idle");
  readonly mediapipeReady = signal(false);
  readonly fingerControl = signal<FingerPuppetControl>(NEUTRAL_FINGER_CONTROL);

  private handLandmarker: HandLandmarker | null = null;
  private stream: MediaStream | null = null;
  private rafId: number | null = null;
  private lastVideoTime = -1;
  private frameCounter = 0;
  private fpsWindowStart = performance.now();
  private lastCueDispatchTime = 0;
  private lastDispatchedCue: GestureCue | null = null;

  async initModel(): Promise<void> {
    if (this.handLandmarker) {
      this.mediapipeReady.set(true);
      return;
    }

    const modelUrl =
      "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
    let vision;
    try {
      vision = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
    } catch {
      vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm"
      );
    }

    for (const delegate of ["GPU", "CPU"] as const) {
      try {
        this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: modelUrl,
            delegate,
          },
          runningMode: "VIDEO",
          numHands: 2,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
        this.mediapipeReady.set(true);
        return;
      } catch {
        // Fallback from GPU delegate to CPU delegate cleanly
      }
    }

    throw new Error("Hand tracking model could not initialize.");
  }

  async startCamera(
    videoEl: HTMLVideoElement,
    canvasEl: HTMLCanvasElement,
    onCueDetected: (cue: GestureCue) => void
  ): Promise<void> {
    this.cameraError.set(null);
    this.insecureOriginHint.set(false);
    try {
      if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
        this.insecureOriginHint.set(!window.isSecureContext);
        throw new Error(
          window.isSecureContext
            ? "Webcam API not available in this browser."
            : "Browser blocks webcam on HTTP LAN IP — open localhost:4200 or HTTPS Vercel."
        );
      }

      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 30, max: 60 },
            facingMode: "user",
          },
          audio: false,
        });
      } catch (constraintErr: any) {
        if (
          constraintErr?.name === "OverconstrainedError" ||
          constraintErr?.name === "ConstraintNotSatisfiedError"
        ) {
          this.stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        } else {
          throw constraintErr;
        }
      }

      this.cameraActive.set(true);
      videoEl.srcObject = this.stream;
      await videoEl.play();

      const renderLoop = () => {
        if (!this.cameraActive()) return;
        this.processFrame(videoEl, canvasEl, onCueDetected);
        this.rafId = requestAnimationFrame(renderLoop);
      };
      this.fpsWindowStart = performance.now();
      this.frameCounter = 0;
      this.rafId = requestAnimationFrame(renderLoop);

      // Load MediaPipe after camera preview is active so WASM load never kills webcam
      this.initModel().catch((modelErr: any) => {
        this.cameraError.set(
          modelErr?.message || "Webcam active, hand tracker still loading/offline."
        );
      });
    } catch (err: any) {
      this.stopCamera(videoEl, canvasEl);
      this.cameraError.set(this.formatCameraError(err));
    }
  }

  private formatCameraError(err: any): string {
    const name = err?.name || "";
    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      return "Camera permission denied — allow webcam access in browser site settings.";
    }
    if (name === "NotFoundError" || name === "DevicesNotFoundError") {
      return "No webcam detected on this device.";
    }
    if (name === "NotReadableError" || name === "TrackStartError") {
      return "Camera is already in use by another app (Zoom/Meet/Camera).";
    }
    return err?.message || "Camera unavailable — fallback skeleton preview active.";
  }

  stopCamera(videoEl?: HTMLVideoElement, canvasEl?: HTMLCanvasElement): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
    if (videoEl) {
      videoEl.srcObject = null;
    }
    if (canvasEl) {
      const ctx = canvasEl.getContext("2d");
      ctx?.clearRect(0, 0, canvasEl.width, canvasEl.height);
    }
    this.cameraActive.set(false);
    this.fps.set(0);
    this.handsDetected.set(0);
    this.fingerControl.set(NEUTRAL_FINGER_CONTROL);
  }

  private processFrame(
    videoEl: HTMLVideoElement,
    canvasEl: HTMLCanvasElement,
    onCueDetected: (cue: GestureCue) => void
  ): void {
    const now = performance.now();
    this.frameCounter += 1;
    if (now - this.fpsWindowStart >= 1000) {
      this.fps.set(this.frameCounter);
      this.frameCounter = 0;
      this.fpsWindowStart = now;
    }

    if (!this.handLandmarker || videoEl.readyState < 2) {
      return;
    }

    if (videoEl.currentTime === this.lastVideoTime) {
      return;
    }
    this.lastVideoTime = videoEl.currentTime;

    const results = this.handLandmarker.detectForVideo(videoEl, now);
    const landmarksList = results.landmarks ?? [];
    this.handsDetected.set(landmarksList.length);
    this.fingerControl.set(this.extractFingerControl(landmarksList));

    this.drawLandmarks(canvasEl, landmarksList);

    const detected = this.classifyGesture(landmarksList);
    if (detected && detected !== "idle") {
      this.lastDetectedCue.set(detected);
      const elapsed = now - this.lastCueDispatchTime;
      if (elapsed > 4500 || (detected !== this.lastDispatchedCue && elapsed > 2000)) {
        this.lastCueDispatchTime = now;
        this.lastDispatchedCue = detected;
        onCueDetected(detected);
      }
    }
  }

  private drawLandmarks(canvas: HTMLCanvasElement, hands: NormalizedLandmark[][]): void {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const landmarks of hands) {
      ctx.strokeStyle = "#F59E0B";
      ctx.lineWidth = 2;
      for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
        const a = landmarks[startIdx];
        const b = landmarks[endIdx];
        if (!a || !b) continue;
        ctx.beginPath();
        ctx.moveTo((1 - a.x) * canvas.width, a.y * canvas.height);
        ctx.lineTo((1 - b.x) * canvas.width, b.y * canvas.height);
        ctx.stroke();
      }

      for (let i = 0; i < landmarks.length; i += 1) {
        const pt = landmarks[i];
        ctx.fillStyle = i === 0 || i === 8 || i === 12 ? "#FFFDF9" : "#D97706";
        ctx.beginPath();
        ctx.arc((1 - pt.x) * canvas.width, pt.y * canvas.height, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private extractFingerControl(hands: NormalizedLandmark[][]): FingerPuppetControl {
    if (!hands.length) {
      return NEUTRAL_FINGER_CONTROL;
    }

    const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
    const lm = hands[0];
    const wrist = lm[0];
    const thumbTip = lm[4];
    const indexMcp = lm[5];
    const indexTip = lm[8];
    const middleMcp = lm[9];
    const middleTip = lm[12];
    const pinkyMcp = lm[17];
    const pinkyTip = lm[20];

    // Mirrored X position of palm (-1 left .. +1 right) drives kamar/hip sway
    const mirroredX = 1 - middleMcp.x;
    const kamarSway = clamp((mirroredX - 0.5) * 2.2, -1, 1);

    // Palm height in frame lifts the puppet body like pulling the central crown rassi
    const bodyLift = clamp((0.78 - middleMcp.y) * 1.65, 0, 1);

    // Finger extensions (0 = curled, 1 = raised/pulled up) steer left & right hand rassi strings
    const indexPull = clamp((indexMcp.y - indexTip.y) * 4.2, 0, 1);
    const middlePull = clamp((middleMcp.y - middleTip.y) * 4.0, 0, 1);
    const pinkyPull = clamp((pinkyMcp.y - pinkyTip.y) * 4.4, 0, 1);
    const thumbPull = clamp(Math.hypot(thumbTip.x - indexMcp.x, thumbTip.y - indexMcp.y) * 4.5, 0, 1);

    // Wrist-to-knuckle roll tilts the Kattha crossbar & puppet head
    const rollAngle = Math.atan2(pinkyMcp.y - indexMcp.y, (1 - pinkyMcp.x) - (1 - indexMcp.x));
    const crossbarTilt = clamp(rollAngle * 0.7, -0.55, 0.55);

    if (hands.length === 2) {
      // Two-hand puppeteering: left hand steers left rassi, right hand steers right rassi
      const h0 = hands[0];
      const h1 = hands[1];
      const leftH = (1 - h0[9].x) <= (1 - h1[9].x) ? h0 : h1;
      const rightH = leftH === h0 ? h1 : h0;
      const lPull = clamp((0.78 - leftH[8].y) * 1.8, 0, 1);
      const rPull = clamp((0.78 - rightH[8].y) * 1.8, 0, 1);
      return {
        active: true,
        handsCount: 2,
        crossbarTilt: clamp((rPull - lPull) * 0.45, -0.45, 0.45),
        bodyLift: clamp(((0.78 - leftH[9].y) + (0.78 - rightH[9].y)) * 0.85, 0, 1),
        kamarSway: clamp((((1 - leftH[9].x) + (1 - rightH[9].x)) * 0.5 - 0.5) * 2.2, -1, 1),
        lFingerPull: lPull,
        rFingerPull: rPull,
        headTilt: clamp((lPull - rPull) * 0.35, -0.32, 0.32),
      };
    }

    return {
      active: true,
      handsCount: 1,
      crossbarTilt,
      bodyLift: clamp(bodyLift * 0.65 + middlePull * 0.35, 0, 1),
      kamarSway,
      lFingerPull: clamp(indexPull * 0.75 + thumbPull * 0.25, 0, 1),
      rFingerPull: clamp(pinkyPull * 0.75 + middlePull * 0.25, 0, 1),
      headTilt: clamp((indexPull - pinkyPull) * 0.32 + (wrist.x - middleMcp.x) * 0.8, -0.32, 0.32),
    };
  }

  private classifyGesture(hands: NormalizedLandmark[][]): GestureCue | null {
    if (!hands.length) return null;

    // Two hands close together -> Namaste / Pranam
    if (hands.length === 2) {
      const palmA = hands[0][9];
      const palmB = hands[1][9];
      const dx = palmA.x - palmB.x;
      const dy = palmA.y - palmB.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.22) {
        return "namaste";
      }
      return "folk-dance";
    }

    const lm = hands[0];
    const indexUp = lm[8].y < lm[6].y;
    const middleUp = lm[12].y < lm[10].y;
    const ringUp = lm[16].y < lm[14].y;
    const pinkyUp = lm[20].y < lm[18].y;
    const upCount = [indexUp, middleUp, ringUp, pinkyUp].filter(Boolean).length;

    if (upCount === 4) {
      return "wave";
    }
    if (indexUp && !middleUp && !ringUp && !pinkyUp) {
      return "spin";
    }
    if (indexUp && middleUp && !ringUp && !pinkyUp) {
      return "folk-dance";
    }
    if (upCount === 0) {
      return "namaste";
    }
    return null;
  }
}

import { Injectable, signal } from "@angular/core";
import { FilesetResolver, HandLandmarker, NormalizedLandmark } from "@mediapipe/tasks-vision";
import { GestureCue } from "../models/api.models";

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
  readonly fps = signal(0);
  readonly handsDetected = signal(0);
  readonly lastDetectedCue = signal<GestureCue>("idle");
  readonly mediapipeReady = signal(false);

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
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm"
    );
    this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
        delegate: "GPU",
      },
      runningMode: "VIDEO",
      numHands: 2,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.55,
    });
    this.mediapipeReady.set(true);
  }

  async startCamera(
    videoEl: HTMLVideoElement,
    canvasEl: HTMLCanvasElement,
    onCueDetected: (cue: GestureCue) => void
  ): Promise<void> {
    this.cameraError.set(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Webcam API not available in this browser.");
      }

      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240, frameRate: { ideal: 60 } },
        audio: false,
      });
      videoEl.srcObject = this.stream;
      await videoEl.play();
      this.cameraActive.set(true);

      await this.initModel();

      const renderLoop = () => {
        if (!this.cameraActive()) return;
        this.processFrame(videoEl, canvasEl, onCueDetected);
        this.rafId = requestAnimationFrame(renderLoop);
      };
      this.fpsWindowStart = performance.now();
      this.frameCounter = 0;
      this.rafId = requestAnimationFrame(renderLoop);
    } catch (err: any) {
      this.stopCamera(videoEl, canvasEl);
      this.cameraError.set(
        err?.message || "Camera permission blocked or unavailable — showing skeleton preview."
      );
    }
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

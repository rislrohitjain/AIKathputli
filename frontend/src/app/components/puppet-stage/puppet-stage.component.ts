import { CommonModule } from "@angular/common";
import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
  inject,
  signal,
} from "@angular/core";
import {
  STAGE_LOGICAL_HEIGHT,
  STAGE_LOGICAL_WIDTH,
  renderKathputliStage,
} from "../../engine/kathputli-renderer";
import { PuppetAnimationController } from "../../engine/skeletal-rig";
import { GestureCue, RigFramePacket } from "../../models/api.models";
import { FingerPuppetControl } from "../../services/hand-tracking.service";
import { HeritageStageService } from "../../services/heritage-stage.service";

@Component({
  selector: "app-puppet-stage",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="relative w-full rounded-2xl overflow-hidden border border-[#D49A3A]/55 shadow-card bg-[#240C14]"
      [ngClass]="fullscreen ? 'h-full min-h-[calc(100vh-2rem)]' : 'h-[470px] md:h-[530px]'"
    >
      <!-- 60 FPS Hardware-Accelerated Canvas 2D Stage -->
      <canvas #stageCanvas class="w-full h-full block"></canvas>

      <!-- Active Cue & Rig Telemetry Header -->
      <div class="absolute top-3.5 left-4 right-4 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div
          class="inline-flex items-center gap-2 px-3 py-1 rounded-full jaipur-glass-elevated text-xs font-medium text-[#FCE7F3]"
        >
          <span
            class="w-2 h-2 rounded-full"
            [ngClass]="
              isMusicPlaying || isSpeaking || isThinking || isListening
                ? 'bg-[#F59E0B] animate-ping'
                : 'bg-emerald-400'
            "
          ></span>
          <span>{{ heritage.activeStage().nameEn }}</span>
          <span class="text-[#D49A3A]">•</span>
          <span class="tabular-metric text-[#F59E0B] uppercase tracking-wider">{{ cueLabel }}</span>
        </div>

        <div class="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            (click)="showRigOverlay.set(!showRigOverlay())"
            class="px-2.5 py-1 rounded-full jaipur-glass text-[11px] font-medium transition border"
            [ngClass]="
              showRigOverlay()
                ? 'border-emerald-400 text-emerald-300 bg-emerald-950/70'
                : 'border-[#D49A3A]/40 text-[#FCE7F3] hover:border-[#F59E0B]'
            "
            title="Toggle Virtual Bones & 2-Bone IK Foot Solver Overlay"
          >
            {{ showRigOverlay() ? '🦴 Rig + IK: ON' : '🦴 Show Rig / IK' }}
          </button>

          <div class="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full jaipur-glass text-xs text-[#C8A4B4]">
            <span>लहरिया सूत्रधार</span>
            <span class="text-[#D49A3A]">×</span>
            <span>बांधनी नृत्यांगना</span>
          </div>
        </div>
      </div>

      <!-- Compact Live Corner Telemetry HUD (RIC / Active Heritage Mode) -->
      @if (heritage.telemetryHudEnabled() || heritage.activeStage().showTelemetryHUD) {
        <div
          class="hidden sm:flex flex-col gap-1 absolute right-3.5 bottom-11 z-20 rounded-xl bg-slate-900/75 backdrop-blur-xl border border-white/15 px-3 py-2 text-[10px] text-slate-200 pointer-events-none shadow-lg min-w-[175px]"
        >
          <div class="flex items-center justify-between border-b border-white/10 pb-1">
            <span class="font-semibold text-[#F59E0B] uppercase tracking-wider">Stage Telemetry</span>
            <span class="tabular-metric text-emerald-300 font-semibold">{{ heritage.liveFps() }} FPS</span>
          </div>
          <div class="flex justify-between gap-3">
            <span class="text-slate-400">Mode:</span>
            <span class="tabular-metric text-white truncate max-w-[115px]">{{ heritage.activeStage().key }}</span>
          </div>
          <div class="flex justify-between gap-3">
            <span class="text-slate-400">Stiffness:</span>
            <span class="tabular-metric text-amber-300">{{ heritage.customStiffness().toFixed(2) }}</span>
          </div>
          <div class="flex justify-between gap-3">
            <span class="text-slate-400">Gesture:</span>
            <span class="tabular-metric text-sky-300">
              {{ fingerControl?.active ? 'Finger Live' : activeCue }}
            </span>
          </div>
          <div class="flex justify-between gap-3">
            <span class="text-slate-400">Ollama:</span>
            <span class="tabular-metric text-amber-200">
              {{ lastLatencyMs !== null ? lastLatencyMs + ' ms' : 'Ready' }}
            </span>
          </div>
        </div>
      }

      <!-- Stage Floor Plaques -->
      <div class="absolute bottom-2 left-0 right-0 z-20 flex justify-center gap-10 sm:gap-28 pointer-events-none px-4">
        <span class="px-2.5 py-0.5 rounded-full bg-[#1C070E]/85 border border-[#D49A3A]/40 text-[11px] font-semibold tracking-wide text-[#FDE68A]">
          लहरिया सूत्रधार • Leheriya Sutradhar
        </span>
        <span class="px-2.5 py-0.5 rounded-full bg-[#1C070E]/85 border border-[#D49A3A]/40 text-[11px] font-semibold tracking-wide text-[#FCE7F3]">
          बांधनी नृत्यांगना • Bandhani Nrityangana
        </span>
      </div>
    </div>
  `,
})
export class PuppetStageComponent implements AfterViewInit, OnChanges, OnDestroy {
  private readonly ngZone = inject(NgZone);
  readonly heritage = inject(HeritageStageService);

  @ViewChild("stageCanvas", { static: true })
  stageCanvas!: ElementRef<HTMLCanvasElement>;

  @Input() activeCue: GestureCue = "idle";
  @Input() isSpeaking = false;
  @Input() isThinking = false;
  @Input() isListening = false;
  @Input() isMusicPlaying = false;
  @Input() songTitle = "";
  @Input() beatEnergy = 0;
  @Input() trebleEnergy = 0;
  @Input() isBeatHit = false;
  @Input() fingerControl: FingerPuppetControl | null = null;
  @Input() backendRigFrame: RigFramePacket | null = null;
  @Input() lastLatencyMs: number | null = null;
  @Input() fullscreen = false;

  readonly showRigOverlay = signal(false);

  private readonly controller = new PuppetAnimationController();
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedSec = 0;
  private lastBackendFrameReceivedAt = 0;
  private fpsFrameCount = 0;
  private fpsWindowStart = 0;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["backendRigFrame"] && this.backendRigFrame) {
      this.lastBackendFrameReceivedAt = performance.now();
    }
  }

  ngAfterViewInit(): void {
    this.ngZone.runOutsideAngular(() => {
      this.lastTimestamp = performance.now();
      this.fpsWindowStart = this.lastTimestamp;
      const loop = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
        this.lastTimestamp = now;
        this.elapsedSec += dt;

        this.fpsFrameCount += 1;
        if (now - this.fpsWindowStart >= 1000) {
          const measuredFps = this.fpsFrameCount;
          this.fpsFrameCount = 0;
          this.fpsWindowStart = now;
          this.ngZone.run(() => this.heritage.liveFps.set(measuredFps));
        }

        this.renderFrame(dt, now);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    });
  }

  ngOnDestroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private renderFrame(dt: number, now: number): void {
    const canvas = this.stageCanvas?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const stage = this.heritage.activeStage();
    const effectiveCue: GestureCue = this.heritage.demoCueOverride() ?? this.activeCue;

    const solved = this.controller.step(dt, {
      activeCue: effectiveCue,
      isSpeaking: this.isSpeaking,
      isThinking: this.isThinking,
      isListening: this.isListening,
      isMusicPlaying: this.isMusicPlaying,
      beatEnergy: this.beatEnergy,
      trebleEnergy: this.trebleEnergy,
      isBeatHit: this.isBeatHit,
      fingerControl: this.fingerControl,
      stagePhysics: {
        stiffness: this.heritage.customStiffness(),
        damping: this.heritage.customDamping(),
        stringLength: this.heritage.customStringLength(),
        headTiltSensitivity: this.heritage.headTiltSensitivity(),
        clothSwirlEnabled: this.heritage.clothSwirlEnabled(),
        enableGroupSync: Boolean(stage.enableGroupSync),
        stageKey: stage.key,
      },
      backendRigFrame: this.backendRigFrame,
      backendFrameAgeMs: this.lastBackendFrameReceivedAt
        ? now - this.lastBackendFrameReceivedAt
        : Number.POSITIVE_INFINITY,
    });

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const scaleX = canvas.width / STAGE_LOGICAL_WIDTH;
    const scaleY = canvas.height / STAGE_LOGICAL_HEIGHT;
    const scale = this.fullscreen ? Math.min(scaleX, scaleY) : Math.max(scaleX, scaleY);
    const offsetX = (canvas.width - STAGE_LOGICAL_WIDTH * scale) * 0.5;
    const offsetY = (canvas.height - STAGE_LOGICAL_HEIGHT * scale) * 0.5;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

    renderKathputliStage(
      ctx,
      solved.sutradhar,
      solved.nrityangana,
      this.elapsedSec,
      this.showRigOverlay(),
      {
        spotlightEnabled: this.heritage.spotlightEnabled(),
        stageKey: stage.key,
        accentHex: stage.accentHex,
        palette: this.heritage.puppetColor(),
        companion: solved.companion,
      }
    );
    ctx.restore();
  }

  get cueLabel(): string {
    if (this.heritage.isDemoRunning()) {
      return `🎬 ${this.heritage.demoStepLabel()}`;
    }
    if (this.fingerControl?.active) {
      return `🖐️ रस्सी नियंत्रण (${this.fingerControl.handsCount} Hand Live)`;
    }
    if (this.isListening) return "🎙️ सुन रहे हैं (Listening)";
    if (this.isThinking) return "🧵 हार्दिक विचार कर रहे हैं...";
    if (this.isMusicPlaying && this.activeCue === "idle") {
      return `🎵 ${this.songTitle || "लोक संगीत नृत्य"}`;
    }
    if (this.isSpeaking && (this.activeCue === "idle" || this.activeCue === "chat")) {
      return "🗣️ हार्दिक संवाद नृत्य";
    }
    switch (this.activeCue) {
      case "namaste":
        return "नमस्ते / प्रणाम";
      case "wave":
        return "अभिवादन Wave";
      case "spin":
        return "शाही चक्कर Spin";
      case "folk-dance":
        return "घूमर लोक नृत्य";
      case "chat":
        return "कथा वाचन";
      default:
        return "रंगमंच तैयार";
    }
  }
}

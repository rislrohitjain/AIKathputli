import { Injectable, OnDestroy, signal } from "@angular/core";
import { HERITAGE_STAGES, HeritageStage } from "../data/heritage-stages";
import { GestureCue } from "../models/api.models";

const STORAGE_KEY = "aikatputli_heritage_stage_state_v1";

export interface PuppetPalette {
  id: string;
  label: string;
  primary: string;
  secondary: string;
  accent: string;
}

export const PUPPET_COLOR_PALETTES: PuppetPalette[] = [
  { id: "jaipur-crimson", label: "Jaipur Crimson", primary: "#BE185D", secondary: "#9F1239", accent: "#F59E0B" },
  { id: "saffron-marigold", label: "Saffron Gold", primary: "#D97706", secondary: "#B45309", accent: "#FDE68A" },
  { id: "jodhpur-indigo", label: "Jodhpur Indigo", primary: "#1D4ED8", secondary: "#1E3A8A", accent: "#F59E0B" },
  { id: "udaipur-emerald", label: "Udaipur Emerald", primary: "#047857", secondary: "#065F46", accent: "#FDE68A" },
  { id: "pink-city-rose", label: "Pink City Rose", primary: "#E11D48", secondary: "#881337", accent: "#FFFDF9" },
];

interface PersistedStageState {
  stageId: number;
  stiffness: number;
  damping: number;
  stringLength: number;
  headSensitivity: number;
  puppetColorId: string;
  spotlightEnabled: boolean;
  clothSwirlEnabled: boolean;
  telemetryHudEnabled: boolean;
}

@Injectable({ providedIn: "root" })
export class HeritageStageService implements OnDestroy {
  readonly stages = HERITAGE_STAGES;
  readonly palettes = PUPPET_COLOR_PALETTES;

  readonly activeStage = signal<HeritageStage>(HERITAGE_STAGES[0]);
  readonly customStiffness = signal<number>(HERITAGE_STAGES[0].stringStiffness);
  readonly customDamping = signal<number>(HERITAGE_STAGES[0].damping);
  readonly customStringLength = signal<number>(1.0);
  readonly headTiltSensitivity = signal<number>(HERITAGE_STAGES[0].headTiltSensitivity);
  readonly puppetColor = signal<PuppetPalette>(PUPPET_COLOR_PALETTES[0]);
  readonly spotlightEnabled = signal<boolean>(true);
  readonly clothSwirlEnabled = signal<boolean>(true);
  readonly telemetryHudEnabled = signal<boolean>(true);
  readonly liveFps = signal<number>(60);

  // 15-second Hawa Mahal Quick Demo state
  readonly isDemoRunning = signal<boolean>(false);
  readonly demoProgress = signal<number>(0);
  readonly demoStepLabel = signal<string>("");
  readonly demoCueOverride = signal<GestureCue | null>(null);

  private demoTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.restoreFromStorage();
  }

  selectStage(stageId: number): void {
    const found = HERITAGE_STAGES.find((s) => s.id === stageId);
    if (!found) return;

    this.activeStage.set(found);
    this.customStiffness.set(found.stringStiffness);
    this.customDamping.set(found.damping);
    this.headTiltSensitivity.set(found.headTiltSensitivity);
    this.spotlightEnabled.set(found.showTelemetryHUD ? true : true);
    this.clothSwirlEnabled.set(found.enableGroupSync ? true : this.clothSwirlEnabled());
    if (found.showTelemetryHUD) {
      this.telemetryHudEnabled.set(true);
    }
    this.persist();
  }

  updatePhysics(
    stiffness: number,
    damping: number,
    stringLength?: number,
    headSensitivity?: number
  ): void {
    this.customStiffness.set(Math.min(0.35, Math.max(0.05, Number(stiffness))));
    this.customDamping.set(Math.min(30, Math.max(8, Number(damping))));
    if (typeof stringLength === "number") {
      this.customStringLength.set(Math.min(1.3, Math.max(0.7, stringLength)));
    }
    if (typeof headSensitivity === "number") {
      this.headTiltSensitivity.set(Math.min(2.2, Math.max(0.5, headSensitivity)));
    }
    this.persist();
  }

  setPuppetColor(paletteId: string): void {
    const palette = PUPPET_COLOR_PALETTES.find((p) => p.id === paletteId);
    if (!palette) return;
    this.puppetColor.set(palette);
    this.persist();
  }

  toggleSpotlight(): void {
    this.spotlightEnabled.update((v) => !v);
    this.persist();
  }

  toggleClothSwirl(): void {
    this.clothSwirlEnabled.update((v) => !v);
    this.persist();
  }

  toggleTelemetryHud(): void {
    this.telemetryHudEnabled.update((v) => !v);
    this.persist();
  }

  triggerQuickDemo(onCueStep?: (cue: GestureCue) => void): void {
    this.stopQuickDemo();
    this.isDemoRunning.set(true);
    this.demoProgress.set(0);

    const sequence: Array<{ atSec: number; cue: GestureCue; label: string }> = [
      { atSec: 0, cue: "namaste", label: "1/4 • Namaste Pranam" },
      { atSec: 3.5, cue: "wave", label: "2/4 • Friendly Wave" },
      { atSec: 7.0, cue: "spin", label: "3/4 • Royal Leheriya Spin" },
      { atSec: 10.5, cue: "folk-dance", label: "4/4 • Rajasthani Ghoomar Dance" },
    ];

    let elapsed = 0;
    let lastIndex = -1;
    const totalSec = 15;

    const applyStep = () => {
      for (let i = sequence.length - 1; i >= 0; i -= 1) {
        if (elapsed >= sequence[i].atSec) {
          if (i !== lastIndex) {
            lastIndex = i;
            this.demoCueOverride.set(sequence[i].cue);
            this.demoStepLabel.set(sequence[i].label);
            onCueStep?.(sequence[i].cue);
          }
          break;
        }
      }
    };

    applyStep();
    this.demoTimer = setInterval(() => {
      elapsed += 0.25;
      this.demoProgress.set(Math.min(100, Math.round((elapsed / totalSec) * 100)));
      applyStep();

      if (elapsed >= totalSec) {
        this.stopQuickDemo();
      }
    }, 250);
  }

  stopQuickDemo(): void {
    if (this.demoTimer) {
      clearInterval(this.demoTimer);
      this.demoTimer = null;
    }
    this.isDemoRunning.set(false);
    this.demoProgress.set(0);
    this.demoStepLabel.set("");
    this.demoCueOverride.set(null);
  }

  resetToDefault(): void {
    this.stopQuickDemo();
    this.customStringLength.set(1.0);
    this.puppetColor.set(PUPPET_COLOR_PALETTES[0]);
    this.spotlightEnabled.set(true);
    this.clothSwirlEnabled.set(true);
    this.telemetryHudEnabled.set(true);
    this.selectStage(1);
  }

  private persist(): void {
    try {
      const payload: PersistedStageState = {
        stageId: this.activeStage().id,
        stiffness: this.customStiffness(),
        damping: this.customDamping(),
        stringLength: this.customStringLength(),
        headSensitivity: this.headTiltSensitivity(),
        puppetColorId: this.puppetColor().id,
        spotlightEnabled: this.spotlightEnabled(),
        clothSwirlEnabled: this.clothSwirlEnabled(),
        telemetryHudEnabled: this.telemetryHudEnabled(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }

  private restoreFromStorage(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PersistedStageState>;
      const found = HERITAGE_STAGES.find((s) => s.id === parsed.stageId);
      if (found) {
        this.activeStage.set(found);
      }
      if (typeof parsed.stiffness === "number") this.customStiffness.set(parsed.stiffness);
      if (typeof parsed.damping === "number") this.customDamping.set(parsed.damping);
      if (typeof parsed.stringLength === "number") this.customStringLength.set(parsed.stringLength);
      if (typeof parsed.headSensitivity === "number") {
        this.headTiltSensitivity.set(parsed.headSensitivity);
      }
      if (parsed.puppetColorId) {
        const pal = PUPPET_COLOR_PALETTES.find((p) => p.id === parsed.puppetColorId);
        if (pal) this.puppetColor.set(pal);
      }
      if (typeof parsed.spotlightEnabled === "boolean") {
        this.spotlightEnabled.set(parsed.spotlightEnabled);
      }
      if (typeof parsed.clothSwirlEnabled === "boolean") {
        this.clothSwirlEnabled.set(parsed.clothSwirlEnabled);
      }
      if (typeof parsed.telemetryHudEnabled === "boolean") {
        this.telemetryHudEnabled.set(parsed.telemetryHudEnabled);
      }
    } catch {
      // Ignore malformed stored state
    }
  }

  ngOnDestroy(): void {
    this.stopQuickDemo();
  }
}

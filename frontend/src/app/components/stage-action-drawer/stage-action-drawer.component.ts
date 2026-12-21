import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Input, Output, effect, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { GestureCue } from "../../models/api.models";
import { FolkAudioService } from "../../services/folk-audio.service";
import { HeritageStageService } from "../../services/heritage-stage.service";

interface MuseumCharacter {
  id: string;
  name: string;
  titleHi: string;
  stringsCount: number;
  joints: string;
  history: string;
}

const MUSEUM_CHARACTERS: MuseumCharacter[] = [
  {
    id: "raja",
    name: "Raja (Maharaja)",
    titleHi: "महाराजा कठपुतली",
    stringsCount: 6,
    joints: "Head Crown • Left/Right Wrists • Both Shoulders • Center Waist",
    history:
      "Carved from lightweight mango wood with a royal Leheriya Pagdi; leads court darbar scenes and greets guests with stately bows.",
  },
  {
    id: "rani",
    name: "Rani (Nrityangana)",
    titleHi: "रानी / नृत्यांगना",
    stringsCount: 7,
    joints: "Head Borla • Left/Right Wrists • Shoulders • Kalidar Skirt Hem",
    history:
      "Dressed in crimson Bandhani ghagra & gotapatti odhani; uses extra hem strings for swirling 360° Ghoomar twirls.",
  },
  {
    id: "horseman",
    name: "Marwari Horseman",
    titleHi: "मारवाड़ी घुड़सवार",
    stringsCount: 8,
    joints: "Rider Torso • Spear Arm • Horse Head • Front & Rear Hooves",
    history:
      "Represents valorous Marwar folklore from Jodhpur & Mewar courts with galloping cross-bar rhythms.",
  },
  {
    id: "sapera",
    name: "Snake Charmer",
    titleHi: "सपेरा (कालबेलिया)",
    stringsCount: 5,
    joints: "Pungi/Been Hands • Swaying Head • Basket Lid • Coiled Serpent",
    history:
      "Celebrates desert Kalbeliya traditions where subtle wrist tremors animate both the musician and serpent.",
  },
];

@Component({
  selector: "app-stage-action-drawer",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section
      class="rounded-2xl bg-slate-900/70 backdrop-blur-xl border border-white/10 shadow-card p-5 space-y-4"
    >
      <!-- Active Stage Banner -->
      <div
        class="rounded-xl p-4 bg-gradient-to-r border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3"
        [ngClass]="heritage.activeStage().themeGradient"
      >
        <div>
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded-full bg-black/40 border border-amber-400/50 text-[11px] font-semibold text-amber-300 tabular-metric">
              Stage #{{ heritage.activeStage().id }} • {{ heritage.activeStage().city }}
            </span>
            <span class="text-xs text-slate-200">{{ heritage.activeStage().implementationTitle }}</span>
          </div>
          <h3 class="font-heritage text-2xl font-bold text-[#FFFDF9] mt-1">
            {{ heritage.activeStage().nameEn }} ({{ heritage.activeStage().nameHi }})
          </h3>
          <p class="text-xs text-slate-200/85">{{ heritage.activeStage().specialtyHi }}</p>
        </div>

        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            (click)="heritage.toggleSpotlight()"
            class="px-3 py-1.5 rounded-lg border text-xs font-medium transition"
            [ngClass]="
              heritage.spotlightEnabled()
                ? 'bg-amber-500 text-slate-950 border-amber-300 font-semibold'
                : 'bg-slate-950/60 text-slate-200 border-white/15'
            "
          >
            {{ heritage.spotlightEnabled() ? '💡 Spotlight: ON' : '💡 Spotlight: OFF' }}
          </button>

          <button
            type="button"
            (click)="heritage.toggleClothSwirl()"
            class="px-3 py-1.5 rounded-lg border text-xs font-medium transition"
            [ngClass]="
              heritage.clothSwirlEnabled()
                ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/60'
                : 'bg-slate-950/60 text-slate-300 border-white/15'
            "
          >
            {{ heritage.clothSwirlEnabled() ? '🌀 Cloth Swirl: ON' : '🌀 Cloth Swirl: OFF' }}
          </button>

          <button
            type="button"
            (click)="heritage.toggleTelemetryHud()"
            class="px-3 py-1.5 rounded-lg border text-xs font-medium transition"
            [ngClass]="
              heritage.telemetryHudEnabled()
                ? 'bg-sky-500/25 text-sky-200 border-sky-400/60'
                : 'bg-slate-950/60 text-slate-300 border-white/15'
            "
          >
            {{ heritage.telemetryHudEnabled() ? '📊 HUD: ON' : '📊 HUD: OFF' }}
          </button>
        </div>
      </div>

      <!-- 1. BAPU BAZAR: INTERACTIVE STRING-BINDING LAB -->
      @if (heritage.activeStage().showStringLab) {
        <div class="rounded-xl bg-slate-950/65 border border-amber-400/30 p-4 space-y-4">
          <div class="flex items-center justify-between">
            <h4 class="font-heritage text-xl font-bold text-amber-300">
              🧵 Bapu Bazar — Interactive String-Binding Lab
            </h4>
            <span class="tabular-metric text-[11px] text-slate-300">Live Spring Physics</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <div class="flex justify-between mb-1">
                <span class="text-slate-300">Spring Stiffness</span>
                <span class="tabular-metric text-amber-300">{{ heritage.customStiffness().toFixed(2) }}</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.35"
                step="0.01"
                [ngModel]="heritage.customStiffness()"
                (ngModelChange)="heritage.updatePhysics($event, heritage.customDamping())"
                class="w-full accent-amber-500"
              />
            </div>

            <div>
              <div class="flex justify-between mb-1">
                <span class="text-slate-300">Damping</span>
                <span class="tabular-metric text-amber-300">{{ heritage.customDamping() }}</span>
              </div>
              <input
                type="range"
                min="8"
                max="30"
                step="1"
                [ngModel]="heritage.customDamping()"
                (ngModelChange)="heritage.updatePhysics(heritage.customStiffness(), $event)"
                class="w-full accent-amber-500"
              />
            </div>

            <div>
              <div class="flex justify-between mb-1">
                <span class="text-slate-300">Rassi Length</span>
                <span class="tabular-metric text-amber-300">{{ heritage.customStringLength().toFixed(2) }}x</span>
              </div>
              <input
                type="range"
                min="0.7"
                max="1.3"
                step="0.05"
                [ngModel]="heritage.customStringLength()"
                (ngModelChange)="heritage.updatePhysics(heritage.customStiffness(), heritage.customDamping(), $event)"
                class="w-full accent-amber-500"
              />
            </div>

            <div>
              <div class="flex justify-between mb-1">
                <span class="text-slate-300">Head-Tilt Sensitivity</span>
                <span class="tabular-metric text-amber-300">{{ heritage.headTiltSensitivity().toFixed(2) }}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.2"
                step="0.05"
                [ngModel]="heritage.headTiltSensitivity()"
                (ngModelChange)="heritage.updatePhysics(heritage.customStiffness(), heritage.customDamping(), heritage.customStringLength(), $event)"
                class="w-full accent-amber-500"
              />
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2 pt-1">
            <span class="text-xs text-slate-300 mr-1">Turban &amp; Dress Color:</span>
            @for (pal of heritage.palettes; track pal.id) {
              <button
                type="button"
                (click)="heritage.setPuppetColor(pal.id)"
                class="px-3 py-1 rounded-full border text-[11px] flex items-center gap-1.5 transition"
                [ngClass]="
                  heritage.puppetColor().id === pal.id
                    ? 'border-amber-300 bg-white/15 text-white font-semibold'
                    : 'border-white/15 bg-slate-900 text-slate-300'
                "
              >
                <span class="w-3 h-3 rounded-full" [style.background]="pal.primary"></span>
                <span>{{ pal.label }}</span>
              </button>
            }
          </div>
        </div>
      }

      <!-- 2. BHARTIYA LOK KALA MANDAL: DIGITAL MUSEUM HUB -->
      @if (heritage.activeStage().showMuseumPanel) {
        <div class="rounded-xl bg-slate-950/65 border border-amber-400/30 p-4 space-y-3">
          <div class="flex items-center justify-between">
            <h4 class="font-heritage text-xl font-bold text-amber-300">
              🏛️ Bhartiya Lok Kala Mandal — Digital Kathputli Museum
            </h4>
            <span class="text-[11px] text-slate-300">Click any puppet card to inspect string joints</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            @for (ch of museumCharacters; track ch.id) {
              <button
                type="button"
                (click)="selectedMuseumId.set(ch.id)"
                class="text-left rounded-xl p-3 border transition space-y-1.5"
                [ngClass]="
                  selectedMuseumId() === ch.id
                    ? 'bg-amber-500/15 border-amber-400 text-white'
                    : 'bg-slate-900/75 border-white/10 text-slate-300 hover:border-amber-400/50'
                "
              >
                <div class="flex items-center justify-between">
                  <span class="font-semibold text-xs text-amber-200">{{ ch.name }}</span>
                  <span class="tabular-metric text-[10px] px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                    {{ ch.stringsCount }} Strings
                  </span>
                </div>
                <p class="text-[11px] text-slate-400">{{ ch.titleHi }}</p>
              </button>
            }
          </div>

          @if (selectedCharacter; as sel) {
            <div class="rounded-xl bg-slate-900/80 border border-white/10 p-3.5 text-xs space-y-1.5">
              <p class="text-amber-200 font-semibold">
                {{ sel.name }} ({{ sel.titleHi }}) — Rigging Map:
                <span class="text-slate-200 font-normal">{{ sel.joints }}</span>
              </p>
              <p class="text-slate-300 leading-relaxed">{{ sel.history }}</p>
            </div>
          }
        </div>
      }

      <!-- 3. JAWAHAR KALA KENDRA / MEHRANGARH: AI SCRIPT-TO-THEATRE -->
      @if (heritage.activeStage().enableTheatreMode) {
        <div class="rounded-xl bg-slate-950/65 border border-rose-400/30 p-4 space-y-3">
          <div class="flex items-center justify-between">
            <h4 class="font-heritage text-xl font-bold text-amber-300">
              🎭 {{ heritage.activeStage().nameEn }} — AI Script-to-Theatre Generator
            </h4>
            <span class="tabular-metric text-[11px] text-emerald-300">Ollama Preset Ready</span>
          </div>

          <textarea
            rows="2"
            [ngModel]="scriptPrompt()"
            (ngModelChange)="scriptPrompt.set($event)"
            class="w-full rounded-xl bg-slate-900/90 border border-white/15 p-3 text-xs text-white focus:outline-none focus:border-amber-400"
          ></textarea>

          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-[11px] text-slate-400">
              Generates live dialogue with Hardik AI &amp; animates puppets on stage
            </span>
            <button
              type="button"
              (click)="emitScriptGenerate()"
              class="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 text-xs font-semibold hover:brightness-110 transition"
            >
              ✨ Generate Stage Script
            </button>
          </div>
        </div>
      }

      <!-- 4. HAWA MAHAL: 15-SECOND QUICK PLAY DEMO -->
      @if (heritage.activeStage().enableQuickDemo) {
        <div class="rounded-xl bg-slate-950/65 border border-pink-400/30 p-4 space-y-3">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 class="font-heritage text-xl font-bold text-amber-300">
                🌬️ Hawa Mahal — 15-Second Tourist Mini-Show
              </h4>
              <p class="text-xs text-slate-300">
                {{ heritage.isDemoRunning() ? heritage.demoStepLabel() : 'Automated choreography: Namaste → Wave → Spin → Folk Dance (no webcam needed)' }}
              </p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              @if (!heritage.isDemoRunning()) {
                <button
                  type="button"
                  (click)="playQuickDemo.emit()"
                  class="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-amber-500 text-slate-950 text-xs font-bold shadow-gold hover:brightness-110 transition"
                >
                  ▶ Play 15s Mini-Show
                </button>
              } @else {
                <button
                  type="button"
                  (click)="heritage.stopQuickDemo()"
                  class="px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-semibold"
                >
                  ⏹ Stop Mini-Show
                </button>
              }
            </div>
          </div>

          @if (heritage.isDemoRunning()) {
            <div class="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                class="h-full bg-gradient-to-r from-pink-500 via-amber-400 to-emerald-400 transition-all duration-200"
                [style.width.%]="heritage.demoProgress()"
              ></div>
            </div>
          }
        </div>
      }

      <!-- 5. LIVE STAGE / CITY PALACE / SHILPGRAM / BAGORE / RIC QUICK CONTROLS -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div class="rounded-xl bg-slate-950/60 border border-white/10 p-3">
          <span class="text-slate-400 block">Canvas FPS</span>
          <span class="tabular-metric text-lg font-bold text-emerald-300">{{ heritage.liveFps() }} FPS</span>
        </div>
        <div class="rounded-xl bg-slate-950/60 border border-white/10 p-3">
          <span class="text-slate-400 block">String Stiffness / Tilt</span>
          <span class="tabular-metric text-sm font-semibold text-amber-300">
            k={{ heritage.customStiffness().toFixed(2) }} • {{ heritage.headTiltSensitivity().toFixed(2) }}x
          </span>
        </div>
        <div class="rounded-xl bg-slate-950/60 border border-white/10 p-3">
          <span class="text-slate-400 block">Ollama Latency</span>
          <span class="tabular-metric text-sm font-semibold text-sky-300">
            {{ lastLatencyMs !== null ? lastLatencyMs + ' ms' : 'Ready' }}
          </span>
        </div>
        <div class="rounded-xl bg-slate-950/60 border border-white/10 p-3 flex items-center justify-between gap-2">
          <div>
            <span class="text-slate-400 block">Folk / Royal Audio</span>
            <span class="text-[11px] text-amber-200">{{ folkAudio.isPlaying() ? 'Playing' : 'Standby' }}</span>
          </div>
          <button
            type="button"
            (click)="folkAudio.isPlaying() ? folkAudio.stop() : folkAudio.playPresetTrack('kesariya')"
            class="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 hover:bg-amber-500 hover:text-slate-950 text-[11px] font-semibold transition"
          >
            {{ folkAudio.isPlaying() ? '⏹' : '🎵 Play' }}
          </button>
        </div>
      </div>
    </section>
  `,
})
export class StageActionDrawerComponent {
  readonly heritage = inject(HeritageStageService);
  readonly folkAudio = inject(FolkAudioService);

  @Input() lastLatencyMs: number | null = null;
  @Output() generateScript = new EventEmitter<string>();
  @Output() playQuickDemo = new EventEmitter<void>();
  @Output() triggerCue = new EventEmitter<GestureCue>();

  readonly museumCharacters = MUSEUM_CHARACTERS;
  readonly selectedMuseumId = signal<string>("raja");
  readonly scriptPrompt = signal<string>("");

  constructor() {
    effect(() => {
      const preset = this.heritage.activeStage().ollamaPreset;
      if (preset) {
        this.scriptPrompt.set(preset);
      }
    });
  }

  get selectedCharacter(): MuseumCharacter {
    return (
      this.museumCharacters.find((c) => c.id === this.selectedMuseumId()) ??
      this.museumCharacters[0]
    );
  }

  emitScriptGenerate(): void {
    const prompt = this.scriptPrompt().trim();
    if (!prompt) return;
    this.generateScript.emit(prompt);
  }
}

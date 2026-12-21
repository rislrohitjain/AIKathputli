import { CommonModule } from "@angular/common";
import { Component, EventEmitter, Output, computed, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { HeritageStage } from "../../data/heritage-stages";
import { HeritageStageService } from "../../services/heritage-stage.service";

type FilterTab = "all" | "Jaipur" | "Udaipur" | "Jodhpur" | "interactive";

@Component({
  selector: "app-heritage-stages",
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section
      class="rounded-2xl bg-slate-900/70 backdrop-blur-xl border border-white/10 shadow-card p-5 sm:p-6 space-y-4"
    >
      <!-- Header & Filter Controls -->
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <div class="flex items-center gap-2">
            <span class="px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-[11px] font-semibold text-amber-300">
              10 Live Stage Modes
            </span>
            <span class="text-xs text-slate-400">Active: <strong class="text-[#FFFDF9]">{{ heritage.activeStage().nameEn }}</strong></span>
          </div>
          <h2 class="font-heritage text-2xl sm:text-3xl font-bold text-[#FFFDF9] mt-1">
            Top 10 Rajasthan Heritage Stage Modes
          </h2>
          <p class="text-xs text-[#C8A4B4]">
            Select any iconic Rajasthani venue to switch canvas physics, lighting, Ollama presets, and interactive controls.
          </p>
        </div>

        <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <input
            type="text"
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event)"
            placeholder="Search venue, city, mode..."
            class="rounded-xl bg-slate-950/80 border border-white/15 px-3.5 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-400"
          />
          <button
            type="button"
            (click)="heritage.resetToDefault()"
            class="px-3 py-2 rounded-xl border border-white/15 bg-slate-800/70 hover:bg-slate-800 text-xs text-slate-200 transition whitespace-nowrap"
          >
            ↺ Reset Default
          </button>
        </div>
      </div>

      <!-- Filter Pills -->
      <div class="flex flex-wrap gap-2">
        @for (tab of filterTabs; track tab.key) {
          <button
            type="button"
            (click)="activeFilter.set(tab.key)"
            class="px-3 py-1.5 rounded-full text-xs font-medium border transition"
            [ngClass]="
              activeFilter() === tab.key
                ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold shadow-gold'
                : 'bg-slate-950/60 text-slate-300 border-white/10 hover:border-amber-400/50'
            "
          >
            {{ tab.label }}
          </button>
        }
      </div>

      <!-- Responsive Glassmorphism Table -->
      <div class="overflow-x-auto rounded-xl border border-white/10">
        <table class="w-full text-left text-xs">
          <thead class="bg-slate-950/80 text-amber-300 uppercase tracking-wider">
            <tr>
              <th class="px-3.5 py-3 w-12">क्र.</th>
              <th class="px-3.5 py-3">प्रसिद्ध स्थान</th>
              <th class="px-3.5 py-3">स्थान की मुख्य खूबी</th>
              <th class="px-3.5 py-3">aikatputli प्रोजेक्ट में लागू करें</th>
              <th class="px-3.5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-white/10 bg-slate-900/40">
            @for (stage of filteredStages(); track stage.id) {
              <tr
                (click)="launchStage(stage)"
                class="cursor-pointer transition"
                [ngClass]="
                  heritage.activeStage().id === stage.id
                    ? 'bg-amber-500/15 hover:bg-amber-500/20'
                    : 'hover:bg-white/5'
                "
              >
                <td class="px-3.5 py-3 tabular-metric font-semibold text-amber-300">
                  {{ stage.id }}
                </td>
                <td class="px-3.5 py-3 whitespace-nowrap">
                  <div class="font-semibold text-[#FFFDF9]">{{ stage.nameEn }}</div>
                  <div class="text-[11px] text-[#C8A4B4]">{{ stage.nameHi }} • {{ stage.city }}</div>
                </td>
                <td class="px-3.5 py-3 text-slate-200 max-w-xs">
                  {{ stage.specialtyHi }}
                </td>
                <td class="px-3.5 py-3 max-w-sm">
                  <div class="font-semibold text-amber-200">{{ stage.implementationTitle }}</div>
                  <div class="text-[11px] text-slate-400 mt-0.5">{{ stage.implementationDesc }}</div>
                  <div class="mt-1 flex flex-wrap gap-1.5 text-[10px] tabular-metric text-slate-300">
                    <span class="px-1.5 py-0.5 rounded bg-slate-950/80 border border-white/10">
                      k={{ stage.stringStiffness }}
                    </span>
                    <span class="px-1.5 py-0.5 rounded bg-slate-950/80 border border-white/10">
                      head={{ stage.headTiltSensitivity }}x
                    </span>
                  </div>
                </td>
                <td class="px-3.5 py-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    (click)="launchStage(stage); $event.stopPropagation()"
                    class="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition"
                    [ngClass]="
                      heritage.activeStage().id === stage.id
                        ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    "
                  >
                    {{ heritage.activeStage().id === stage.id ? '● Active' : 'Launch' }}
                  </button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class HeritageStagesComponent {
  readonly heritage = inject(HeritageStageService);

  @Output() stageLaunched = new EventEmitter<HeritageStage>();

  readonly searchQuery = signal("");
  readonly activeFilter = signal<FilterTab>("all");

  readonly filterTabs: Array<{ key: FilterTab; label: string }> = [
    { key: "all", label: "All (10)" },
    { key: "Jaipur", label: "Jaipur (7)" },
    { key: "Udaipur", label: "Udaipur (3)" },
    { key: "Jodhpur", label: "Jodhpur (1)" },
    { key: "interactive", label: "Interactive Modes" },
  ];

  readonly filteredStages = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const tab = this.activeFilter();
    return this.heritage.stages.filter((s) => {
      if (tab === "Jaipur" || tab === "Udaipur" || tab === "Jodhpur") {
        if (s.city !== tab) return false;
      } else if (tab === "interactive") {
        const isInteractive = Boolean(
          s.showMuseumPanel ||
            s.enableTheatreMode ||
            s.enableQuickDemo ||
            s.showStringLab ||
            s.showTelemetryHUD
        );
        if (!isInteractive) return false;
      }

      if (!q) return true;
      return (
        s.nameEn.toLowerCase().includes(q) ||
        s.nameHi.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.specialtyHi.toLowerCase().includes(q) ||
        s.implementationTitle.toLowerCase().includes(q)
      );
    });
  });

  launchStage(stage: HeritageStage): void {
    this.heritage.selectStage(stage.id);
    this.stageLaunched.emit(stage);
  }
}

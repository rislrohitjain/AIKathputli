import { CommonModule } from "@angular/common";
import { Component, OnDestroy, OnInit, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import {
  AIConfigUpdate,
  AdminOverview,
  CulturalQuiz,
  CulturalQuizCreate,
  GestureLogItem,
  OllamaModelInfo,
} from "../../models/api.models";
import { ApiService } from "../../services/api.service";
import { AuthService } from "../../services/auth.service";

type AdminSection = "overview" | "ollama" | "persona" | "quizzes" | "logs";

@Component({
  selector: "app-admin-dashboard",
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: "./admin-dashboard.component.html",
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  readonly auth = inject(AuthService);

  readonly activeSection = signal<AdminSection>("overview");
  readonly overview = signal<AdminOverview | null>(null);
  readonly ollamaModels = signal<OllamaModelInfo[]>([]);
  readonly quizzes = signal<CulturalQuiz[]>([]);
  readonly logs = signal<GestureLogItem[]>([]);
  readonly logsTotal = signal(0);
  readonly logsPage = signal(1);

  readonly toast = signal<{ kind: "ok" | "err"; text: string } | null>(null);
  readonly savingConfig = signal(false);

  // Pull state
  pullModelName = "llama3.2";
  readonly pulling = signal(false);
  readonly pullPercent = signal<number | null>(null);
  readonly pullStatus = signal<string>("");

  // Editable AI Config form
  configForm: AIConfigUpdate = {
    display_name: "Hardik",
    active_model: "llama3.2",
    temperature: 0.7,
    system_prompt: "",
  };

  // Quiz form state
  editingQuizId: number | null = null;
  quizForm: {
    question_hi_en: string;
    option0: string;
    option1: string;
    option2: string;
    option3: string;
    correct_option: number;
    explanation: string;
    is_active: boolean;
  } = this.emptyQuizForm();

  // Log filters
  logCueFilter = "all";
  logSearch = "";
  autoRefreshLogs = true;
  private refreshTimer?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.loadAll();
    this.refreshTimer = setInterval(() => {
      if (this.autoRefreshLogs && (this.activeSection() === "logs" || this.activeSection() === "overview")) {
        this.loadOverview();
        this.loadLogs(this.logsPage());
      }
    }, 5000);
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
  }

  private emptyQuizForm() {
    return {
      question_hi_en: "",
      option0: "",
      option1: "",
      option2: "",
      option3: "",
      correct_option: 0,
      explanation: "",
      is_active: true,
    };
  }

  private showToast(kind: "ok" | "err", text: string): void {
    this.toast.set({ kind, text });
    setTimeout(() => this.toast.set(null), 4000);
  }

  loadAll(): void {
    this.loadOverview();
    this.loadConfig();
    this.loadModels();
    this.loadQuizzes();
    this.loadLogs(1);
  }

  loadOverview(): void {
    this.api.getOverview().subscribe({
      next: (data) => this.overview.set(data),
    });
  }

  loadConfig(): void {
    this.api.getAIConfig().subscribe({
      next: (cfg) => {
        this.configForm = {
          display_name: cfg.display_name,
          active_model: cfg.active_model,
          temperature: cfg.temperature,
          system_prompt: cfg.system_prompt,
        };
      },
    });
  }

  loadModels(): void {
    this.api.getOllamaModels().subscribe({
      next: (models) => this.ollamaModels.set(models),
      error: () => this.ollamaModels.set([]),
    });
  }

  loadQuizzes(): void {
    this.api.getQuizzes().subscribe({
      next: (list) => this.quizzes.set(list),
    });
  }

  loadLogs(page = 1): void {
    this.logsPage.set(page);
    this.api.getLogs(page, 12, this.logCueFilter, this.logSearch).subscribe({
      next: (res) => {
        this.logs.set(res.items);
        this.logsTotal.set(res.total);
      },
    });
  }

  saveAIConfig(): void {
    this.savingConfig.set(true);
    this.api.updateAIConfig(this.configForm).subscribe({
      next: (updated) => {
        this.savingConfig.set(false);
        this.configForm = {
          display_name: updated.display_name,
          active_model: updated.active_model,
          temperature: updated.temperature,
          system_prompt: updated.system_prompt,
        };
        this.loadOverview();
        this.showToast("ok", "Saved Hardik AI config and applied live to Guest Stage.");
      },
      error: (err) => {
        this.savingConfig.set(false);
        this.showToast("err", err?.error?.detail || "Failed to update AI config.");
      },
    });
  }

  startPullModel(modelOverride?: string): void {
    const target = (modelOverride ?? this.pullModelName).trim();
    if (!target || this.pulling()) return;
    this.pullModelName = target;
    this.pulling.set(true);
    this.pullPercent.set(0);
    this.pullStatus.set(`Starting pull for ${target}...`);

    this.api.pullOllamaModel(target).subscribe({
      next: (ev) => {
        this.pullStatus.set(ev.error ? `Error: ${ev.error}` : ev.status);
        if (typeof ev.percent === "number") {
          this.pullPercent.set(ev.percent);
        }
        if (ev.done) {
          this.pulling.set(false);
          if (!ev.error) {
            this.pullPercent.set(100);
            this.loadModels();
            this.showToast("ok", `Model '${target}' pulled successfully.`);
          } else {
            this.showToast("err", ev.error);
          }
        }
      },
      error: (err) => {
        this.pulling.set(false);
        this.showToast("err", err?.message || "Model pull failed.");
      },
    });
  }

  editQuiz(quiz: CulturalQuiz): void {
    this.editingQuizId = quiz.id;
    this.quizForm = {
      question_hi_en: quiz.question_hi_en,
      option0: quiz.options_json[0] ?? "",
      option1: quiz.options_json[1] ?? "",
      option2: quiz.options_json[2] ?? "",
      option3: quiz.options_json[3] ?? "",
      correct_option: quiz.correct_option,
      explanation: quiz.explanation,
      is_active: quiz.is_active,
    };
  }

  cancelEditQuiz(): void {
    this.editingQuizId = null;
    this.quizForm = this.emptyQuizForm();
  }

  saveQuiz(): void {
    const options = [
      this.quizForm.option0.trim(),
      this.quizForm.option1.trim(),
      this.quizForm.option2.trim(),
      this.quizForm.option3.trim(),
    ].filter(Boolean);

    if (options.length < 2) {
      this.showToast("err", "Provide at least 2 quiz options.");
      return;
    }

    const payload: CulturalQuizCreate = {
      question_hi_en: this.quizForm.question_hi_en.trim(),
      options_json: options,
      correct_option: Math.min(this.quizForm.correct_option, options.length - 1),
      explanation: this.quizForm.explanation.trim(),
      is_active: this.quizForm.is_active,
    };

    const req$ =
      this.editingQuizId !== null
        ? this.api.updateQuiz(this.editingQuizId, payload)
        : this.api.createQuiz(payload);

    req$.subscribe({
      next: () => {
        this.showToast("ok", this.editingQuizId ? "Quiz updated." : "Quiz created.");
        this.cancelEditQuiz();
        this.loadQuizzes();
        this.loadOverview();
      },
      error: (err) => {
        this.showToast("err", err?.error?.detail || "Failed to save quiz.");
      },
    });
  }

  toggleQuizActive(quiz: CulturalQuiz): void {
    this.api.updateQuiz(quiz.id, { is_active: !quiz.is_active }).subscribe({
      next: () => {
        this.loadQuizzes();
        this.loadOverview();
      },
    });
  }

  deleteQuiz(id: number): void {
    this.api.deleteQuiz(id).subscribe({
      next: () => {
        this.showToast("ok", "Quiz deleted.");
        this.loadQuizzes();
        this.loadOverview();
      },
    });
  }

  formatBytes(bytes?: number | null): string {
    if (!bytes) return "";
    const gb = bytes / (1024 * 1024 * 1024);
    return gb >= 1 ? `${gb.toFixed(1)} GB` : `${Math.round(bytes / (1024 * 1024))} MB`;
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.logsTotal() / 12));
  }
}

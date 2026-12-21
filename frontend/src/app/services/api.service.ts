import { HttpClient, HttpHeaders, HttpParams } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import {
  AIConfig,
  AIConfigUpdate,
  AdminOverview,
  CulturalQuiz,
  CulturalQuizCreate,
  LogsPaginated,
  OllamaModelInfo,
  OllamaPullProgress,
  StageChatResponse,
  StageConfig,
} from "../models/api.models";
import { AuthService } from "./auth.service";

@Injectable({ providedIn: "root" })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);

  getStageConfig(ollamaUrl = "", ollamaApiKey = ""): Observable<StageConfig> {
    let headers = new HttpHeaders();
    if (ollamaUrl.trim()) headers = headers.set("x-ollama-url", ollamaUrl.trim());
    if (ollamaApiKey.trim()) headers = headers.set("x-ollama-api-key", ollamaApiKey.trim());
    return this.http.get<StageConfig>("/api/stage/config", { headers });
  }

  getPublicOllamaModels(ollamaUrl = "", ollamaApiKey = ""): Observable<OllamaModelInfo[]> {
    let headers = new HttpHeaders();
    if (ollamaUrl.trim()) headers = headers.set("x-ollama-url", ollamaUrl.trim());
    if (ollamaApiKey.trim()) headers = headers.set("x-ollama-api-key", ollamaApiKey.trim());
    return this.http.get<OllamaModelInfo[]>("/api/ollama/models", { headers });
  }

  stageChat(payload: {
    gesture_cue: string;
    text: string;
    language: "hindi" | "rajasthani" | "english";
    model?: string;
    ollama_url?: string;
    ollama_api_key?: string;
    history?: Array<{ role: string; content: string }>;
  }): Observable<StageChatResponse> {
    return this.http.post<StageChatResponse>("/api/stage/chat", payload);
  }

  getOverview(): Observable<AdminOverview> {
    return this.http.get<AdminOverview>("/api/admin/overview");
  }

  getOllamaModels(): Observable<OllamaModelInfo[]> {
    return this.http.get<OllamaModelInfo[]>("/api/admin/ollama/models");
  }

  getAIConfig(): Observable<AIConfig> {
    return this.http.get<AIConfig>("/api/admin/config");
  }

  updateAIConfig(payload: AIConfigUpdate): Observable<AIConfig> {
    return this.http.put<AIConfig>("/api/admin/config", payload);
  }

  getQuizzes(): Observable<CulturalQuiz[]> {
    return this.http.get<CulturalQuiz[]>("/api/admin/quizzes");
  }

  createQuiz(payload: CulturalQuizCreate): Observable<CulturalQuiz> {
    return this.http.post<CulturalQuiz>("/api/admin/quizzes", payload);
  }

  updateQuiz(id: number, payload: Partial<CulturalQuizCreate>): Observable<CulturalQuiz> {
    return this.http.put<CulturalQuiz>(`/api/admin/quizzes/${id}`, payload);
  }

  deleteQuiz(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/quizzes/${id}`);
  }

  getLogs(page = 1, pageSize = 15, cue = "", search = ""): Observable<LogsPaginated> {
    let params = new HttpParams()
      .set("page", page.toString())
      .set("page_size", pageSize.toString());
    if (cue && cue !== "all") {
      params = params.set("cue", cue);
    }
    if (search.trim()) {
      params = params.set("search", search.trim());
    }
    return this.http.get<LogsPaginated>("/api/admin/logs", { params });
  }

  pullOllamaModel(model: string): Observable<OllamaPullProgress> {
    return new Observable<OllamaPullProgress>((subscriber) => {
      const controller = new AbortController();
      const token = this.auth.getToken();

      fetch("/api/admin/ollama/pull", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ model }),
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok || !response.body) {
            throw new Error(`Pull failed with HTTP ${response.status}`);
          }
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const chunks = buffer.split("\n\n");
            buffer = chunks.pop() ?? "";
            for (const raw of chunks) {
              const line = raw
                .split("\n")
                .find((l) => l.startsWith("data:"))
                ?.slice(5)
                .trim();
              if (!line) continue;
              try {
                const parsed = JSON.parse(line) as OllamaPullProgress;
                subscriber.next(parsed);
                if (parsed.done) {
                  subscriber.complete();
                  return;
                }
              } catch {
                // Ignore malformed partial chunk
              }
            }
          }
          subscriber.complete();
        })
        .catch((err) => {
          if (err?.name !== "AbortError") {
            subscriber.error(err);
          }
        });

      return () => controller.abort();
    });
  }
}

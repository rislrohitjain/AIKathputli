import { CommonModule } from "@angular/common";
import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { Subscription } from "rxjs";
import { HeritageStagesComponent } from "../../components/heritage-stages/heritage-stages.component";
import { PuppetStageComponent } from "../../components/puppet-stage/puppet-stage.component";
import { StageActionDrawerComponent } from "../../components/stage-action-drawer/stage-action-drawer.component";
import { HeritageStage } from "../../data/heritage-stages";
import { CulturalQuiz, GestureCue, OllamaModelInfo, StageConfig } from "../../models/api.models";
import { ApiService } from "../../services/api.service";
import { FolkAudioService } from "../../services/folk-audio.service";
import { HandTrackingService } from "../../services/hand-tracking.service";
import { HeritageStageService } from "../../services/heritage-stage.service";
import { SpeechService, StageLanguage } from "../../services/speech.service";
import { StageWsService } from "../../services/stage-ws.service";

export interface KathputliDecadeTrend {
  period: string;
  shortLabel: string;
  popularity: string;
  audience: string;
  medium: string;
  reason: string;
  score: number;
  lowDipScore?: number;
  x: number;
  y: number;
}

const KATHPUTLI_DECADE_TRENDS: KathputliDecadeTrend[] = [
  {
    period: "1990 – 1999",
    shortLabel: "1990–99",
    popularity: "उच्च (High - 8/10)",
    audience: "ग्रामीण जनता, स्कूली बच्चे और शहरी परिवार",
    medium: "गाँव के मेले, दूरदर्शन के कार्यक्रम और सरकारी जागरूकता अभियान (साक्षरता, स्वास्थ्य, पोलियो)।",
    reason: "टीवी की शुरुआत हो चुकी थी, लेकिन लाइव लोक कला का क्रेज़ और सरकारी संरक्षण मजबूत था।",
    score: 8,
    x: 80,
    y: 44,
  },
  {
    period: "2000 – 2009",
    shortLabel: "2000–09",
    popularity: "मध्यम (Moderate - 6/10)",
    audience: "विदेशी पर्यटक, हेरिटेज होटल के मेहमान और NGOs",
    medium: "चोखी ढाणी (जयपुर) जैसे सांस्कृतिक गाँव, 5-स्टार होटल, और 2006 में GI टैग मिलने के बाद हस्तशिल्प बाजार।",
    reason: "केबल टीवी और सिनेमा के विस्तार के कारण स्थानीय परिवारों का ध्यान लाइव शो से हटने लगा।",
    score: 6,
    x: 230,
    y: 80,
  },
  {
    period: "2010 – 2019",
    shortLabel: "2010–19",
    popularity: "निम्न (Low - 3/10)",
    audience: "केवल पर्यटक और सांस्कृतिक उत्सवों के दर्शक",
    medium: "पर्यटन स्थल, स्कूल के वार्षिक उत्सव और पारंपरिक सजावटी सामान (Souvenirs)।",
    reason: "सस्ते स्मार्टफोन, 4G इंटरनेट, YouTube और सोशल मीडिया ने पारंपरिक मनोरंजन को लगभग हाशिए पर धकेल दिया।",
    score: 3,
    x: 380,
    y: 134,
  },
  {
    period: "2020 – 2024",
    shortLabel: "2020–24",
    popularity: "अत्यंत निम्न से पुनरुत्थान (2/10 ➔ 4/10)",
    audience: "ऑनलाइन दर्शक, कला प्रेमी और डिजिटल क्रिएटर्स",
    medium: "कोविड लॉकडाउन में शो पूरी तरह बंद हुए; बाद में इंस्टाग्राम रील्स और YouTube पर छोटे डिजिटल प्रयोग शुरू हुए।",
    reason: "महामारी ने पारंपरिक आजीविका को तोड़ दिया, जिससे कलाकारों को डिजिटल प्लेटफॉर्म अपनाने पर मजबूर होना पड़ा।",
    score: 4,
    lowDipScore: 2,
    x: 530,
    y: 116,
  },
  {
    period: "2025 – 2030 (अनुमानित)",
    shortLabel: "2025–30*",
    popularity: "नया निश क्रेज़ (Emerging Niche - 6/10)",
    audience: "Gen-Z, टेक-प्रेमी दर्शक, एडटेक (EdTech) और हेरिटेज टूरिस्ट",
    medium: "AI-संचालित इंटरैक्टिव कठपुतली (AI Kathputli), मेटावर्स/AR अनुभव, और आधुनिक कहानी कहने की शैली।",
    reason: "पारंपरिक लकड़ी की कठपुतली के साथ AI, वॉयस रिकग्निशन और रियल-टाइम इंटरैक्शन जुड़ने से नई पीढ़ी की रुचि लौट रही है।",
    score: 6,
    x: 680,
    y: 80,
  },
];

const FALLBACK_QUIZZES: CulturalQuiz[] = [
  {
    id: 1,
    question_hi_en:
      "Jaipur ke Hawa Mahal me kitni jharokha (small windows) hain jo thandi hawa ke liye banayi gayi thin? / How many jharokhas does Jaipur's Hawa Mahal have?",
    options_json: ["365 Jharokhas", "953 Jharokhas", "501 Jharokhas", "108 Jharokhas"],
    correct_option: 1,
    explanation:
      "Maharaja Sawai Pratap Singh ne 1799 me Hawa Mahal banwaya tha, jisme 953 nakkashidar jharokhe hain taaki Venturi effect se mahal thanda rahe.",
    is_active: true,
    created_at: "",
  },
  {
    id: 2,
    question_hi_en:
      "Rajasthani Kathputli kala me 'Kath' aur 'Putli' ka kya arth hota hai? / What do 'Kath' and 'Putli' mean in Kathputli?",
    options_json: [
      "Silk aur Gold",
      "Lakdi (Wood) aur Guddi (Doll)",
      "Mitti (Clay) aur Rang",
      "Patthar aur Sona",
    ],
    correct_option: 1,
    explanation:
      "Kathputli do shabdon se bana hai — 'Kath' yaani lakdi (wood) aur 'Putli' yaani guddi.",
    is_active: true,
    created_at: "",
  },
  {
    id: 3,
    question_hi_en:
      "Jaipur ke Sanganer me sthit prachin Shri Digambar Jain Mandir kis naam se prasiddh hai? / Which famous ancient Jain temple is located in Sanganer, Jaipur?",
    options_json: ["Sanghiji Mandir", "Ranakpur Mandir", "Palitana Mandir", "Shravanabelagola"],
    correct_option: 0,
    explanation:
      "Sanganer ka Shri Digambar Jain Atishay Kshetra Sanghiji Mandir lagbhag 1000 saal purani lal patthar ki nakkashi ke liye prasiddh hai.",
    is_active: true,
    created_at: "",
  },
  {
    id: 4,
    question_hi_en:
      "Jaipur ko 'Pink City' (Gulabi Nagari) ka rang kis varsh aur kis ke swagat me diya gaya tha? / When was Jaipur painted terracotta pink?",
    options_json: [
      "1727 — Sawai Jai Singh II ke samay",
      "1876 — Prince of Wales ke swagat me",
      "1947 — Azadi ke utsav me",
      "1805 — Amer Fort utsav me",
    ],
    correct_option: 1,
    explanation:
      "1876 me Maharaja Sawai Ram Singh II ne atithi satkar ke prateek ke roop me poore shahar ko terracotta pink rang se sajwaya tha.",
    is_active: true,
    created_at: "",
  },
];

const CLOUD_RESPONSES: Record<StageLanguage, Record<string, string>> = {
  hindi: {
    namaste: "खम्मा घणी! दोनों कठपुतलियों का सादर प्रणाम।",
    wave: "वाह! देखिए लहरिया सूत्रधार ने हाथ उठाकर जवाब दिया है।",
    spin: "झूम उठा रंगमंच! लहरिया पगड़ी और बांधनी घाघरा तेज़ घूम रहे हैं।",
    "folk-dance": "ढोलक और घुंघरू की थाप पर शानदार राजस्थानी घूमर शुरू!",
    chat: "जयपुर के हवा महल, आमेर और कठपुतली कला की कहानी यहीं जीवंत है।",
  },
  rajasthani: {
    namaste: "खम्मा घणी सा! लहरिया अर बांधनी कठपुतली रो घणो प्रणाम।",
    wave: "वाह सा! सूत्रधार हाथ हिलाय ने आप सूं बतियावे है।",
    spin: "गजब चक्कर! लहरिया पाग अर घाघरो फटाफट घूमे है सा।",
    "folk-dance": "ढोलक री थाप माथे बांधनी नृत्यांगना धमाचौकड़ी घूमर नाचे है!",
    chat: "म्हारे जयपुर री धरोहर अर कठपुतली री कला री बात ही निराली है सा।",
  },
  english: {
    namaste: "Khamma Ghani! Respectful bows from Leheriya and Bandhani.",
    wave: "Look at Sutradhar waving right back with a brisk string flick!",
    spin: "What a crisp twirl! The saffron turban and mirror-work skirt spin fast.",
    "folk-dance": "Dholak beats are up — Bandhani Nrityangana breaks into fast Ghoomar!",
    chat: "From Hawa Mahal's 953 jharokhas to carved mango-wood puppets, Jaipur heritage is live.",
  },
};

@Component({
  selector: "app-guest-stage",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    PuppetStageComponent,
    HeritageStagesComponent,
    StageActionDrawerComponent,
  ],
  templateUrl: "./guest-stage.component.html",
})
export class GuestStageComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  readonly ws = inject(StageWsService);
  readonly handTracking = inject(HandTrackingService);
  readonly speech = inject(SpeechService);
  readonly folkAudio = inject(FolkAudioService);
  readonly heritage = inject(HeritageStageService);

  @ViewChild("webcamVideo") webcamVideo?: ElementRef<HTMLVideoElement>;
  @ViewChild("landmarkCanvas") landmarkCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild("stageFullscreenWrap") stageFullscreenWrap?: ElementRef<HTMLDivElement>;

  private wsSub?: Subscription;
  private cueResetTimer?: ReturnType<typeof setTimeout>;
  private readonly onFullscreenChange = () => {
    this.isStageFullscreen.set(Boolean(document.fullscreenElement));
  };
  private readonly onEscapeKey = (ev: KeyboardEvent) => {
    if (ev.key === "Escape" && this.isStageFullscreen() && !document.fullscreenElement) {
      this.isStageFullscreen.set(false);
    }
  };

  readonly stageConfig = signal<StageConfig>({
    display_name: "Hardik",
    active_model: "llama3.2",
    temperature: 0.7,
    ollama_connected: true,
    quizzes: [],
  });

  readonly activeCue = signal<GestureCue>("idle");
  readonly selectedLanguage = signal<StageLanguage>("hindi");
  readonly lastCueLabel = signal<string>("Waiting for gesture...");
  readonly isStreaming = signal(false);
  readonly lastLatencyMs = signal<number | null>(null);
  readonly activeModelUsed = signal<string>("llama3.2");
  readonly transcript = signal<string>(
    "खम्मा घणी! मैं हार्दिक हूँ — बोलें या इशारा करें।"
  );
  readonly statusMessage = signal<string | null>(null);
  readonly drawerOpen = signal(false);
  readonly ollamaLiveModalOpen = signal(false);
  readonly decadeTrendsModalOpen = signal(false);
  readonly selectedDecadeIndex = signal(4);
  readonly decadeTrends = KATHPUTLI_DECADE_TRENDS;
  readonly fingerGuideOpen = signal(false);
  readonly fingerGuideLang = signal<StageLanguage>("hindi");
  readonly isStageFullscreen = signal(false);
  readonly pipMinimized = signal(false);
  readonly stageLayoutMode = signal<"pip" | "split">("pip");

  readonly availableOllamaModels = signal<OllamaModelInfo[]>([]);
  liveOllamaUrl = "";
  liveOllamaApiKey = "";
  liveOllamaModel = "";
  readonly ollamaTestStatus = signal<string | null>(null);
  private cloudChatHistory: Array<{ role: string; content: string }> = [];

  togglePipMinimized(): void {
    this.pipMinimized.update((v) => !v);
  }

  toggleStageLayout(): void {
    this.stageLayoutMode.update((mode) => (mode === "pip" ? "split" : "pip"));
    if (this.stageLayoutMode() === "split") {
      this.pipMinimized.set(false);
    }
  }

  openFingerGuide(): void {
    this.fingerGuideLang.set(this.selectedLanguage());
    this.fingerGuideOpen.set(true);
  }

  async startCameraFromGuide(): Promise<void> {
    this.fingerGuideOpen.set(false);
    if (!this.handTracking.cameraActive()) {
      await this.toggleCamera();
    }
  }

  async toggleStageFullscreen(): Promise<void> {
    const el = this.stageFullscreenWrap?.nativeElement;
    if (this.isStageFullscreen()) {
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          // Fallback to clearing local fullscreen state
        }
      }
      this.isStageFullscreen.set(false);
      return;
    }

    if (el?.requestFullscreen) {
      try {
        await el.requestFullscreen();
        this.isStageFullscreen.set(true);
        return;
      } catch {
        // Fallback to CSS viewport fullscreen when browser blocks native fullscreen
      }
    }
    this.isStageFullscreen.set(true);
  }

  // Quiz state
  readonly currentQuizIndex = signal(0);
  readonly selectedQuizOption = signal<number | null>(null);

  chatInput = "";
  readonly waveformBars = Array.from({ length: 16 }, (_, i) => i);

  ngOnInit(): void {
    document.addEventListener("fullscreenchange", this.onFullscreenChange);
    document.addEventListener("keydown", this.onEscapeKey);
    try {
      this.liveOllamaUrl = localStorage.getItem("aikatputli_live_ollama_url") || "";
      this.liveOllamaApiKey = localStorage.getItem("aikatputli_live_ollama_api_key") || "";
      this.liveOllamaModel = localStorage.getItem("aikatputli_live_ollama_model") || "";
    } catch {
      // Ignore storage failures
    }

    this.loadStageConfig();
    this.refreshLiveOllamaModels();

    this.ws.connect();
    this.wsSub = this.ws.events$.subscribe((ev) => {
      if (ev.type === "session_ready") {
        if (ev.display_name || ev.active_model) {
          this.stageConfig.update((c) => ({
            ...c,
            display_name: ev.display_name || c.display_name,
            active_model: ev.active_model || c.active_model,
          }));
          if (ev.active_model) this.activeModelUsed.set(ev.active_model);
        }
      } else if (ev.type === "inference_start") {
        this.isStreaming.set(true);
        this.transcript.set("");
        this.statusMessage.set(null);
      } else if (ev.type === "token") {
        this.transcript.update((curr) => curr + (ev.token ?? ""));
        if (ev.model_used) this.activeModelUsed.set(ev.model_used);
      } else if (ev.type === "inference_complete") {
        this.isStreaming.set(false);
        if (ev.response) this.transcript.set(ev.response);
        if (typeof ev.latency_ms === "number") this.lastLatencyMs.set(ev.latency_ms);
        if (ev.model_used) this.activeModelUsed.set(ev.model_used);
        if (ev.response) this.speech.speak(ev.response, this.selectedLanguage());
      } else if (ev.type === "error") {
        this.isStreaming.set(false);
        this.statusMessage.set(ev.message || "Inference error");
      }
    });
  }

  ngOnDestroy(): void {
    document.removeEventListener("fullscreenchange", this.onFullscreenChange);
    document.removeEventListener("keydown", this.onEscapeKey);
    this.wsSub?.unsubscribe();
    if (this.cueResetTimer) clearTimeout(this.cueResetTimer);
    this.handTracking.stopCamera(
      this.webcamVideo?.nativeElement,
      this.landmarkCanvas?.nativeElement
    );
    this.speech.stopSpeaking();
    this.folkAudio.stop();
    this.ws.disconnect();
  }

  onSongFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.folkAudio.playLocalFile(file);
      this.ws.sendStateTrigger("folk-dance", 8.0);
      input.value = "";
    }
  }

  playFolkPreset(trackId: "ghoomar" | "kesariya" | "kalbeliya"): void {
    this.folkAudio.playPresetTrack(trackId);
    if (this.folkAudio.isPlaying()) {
      this.ws.sendStateTrigger("folk-dance", 10.0);
    } else {
      this.ws.sendStateTrigger("idle", 1.0);
    }
  }

  async toggleCamera(): Promise<void> {
    const video = this.webcamVideo?.nativeElement;
    const canvas = this.landmarkCanvas?.nativeElement;
    if (!video || !canvas) return;

    if (this.handTracking.cameraActive()) {
      this.handTracking.stopCamera(video, canvas);
      return;
    }

    await this.handTracking.startCamera(video, canvas, (cue) => {
      this.triggerGesture(cue);
    });
  }

  loadStageConfig(): void {
    this.api.getStageConfig(this.liveOllamaUrl, this.liveOllamaApiKey).subscribe({
      next: (cfg) => {
        const effectiveModel = this.liveOllamaModel || cfg.active_model;
        this.stageConfig.set({ ...cfg, active_model: effectiveModel });
        this.activeModelUsed.set(effectiveModel);
      },
      error: () => {
        this.stageConfig.update((c) => ({
          ...c,
          ollama_connected: false,
          quizzes: c.quizzes.length ? c.quizzes : FALLBACK_QUIZZES,
        }));
        this.activeModelUsed.set(this.liveOllamaModel || "Cloud Stage");
      },
    });
  }

  refreshLiveOllamaModels(): void {
    this.api.getPublicOllamaModels(this.liveOllamaUrl, this.liveOllamaApiKey).subscribe({
      next: (models) => {
        this.availableOllamaModels.set(models);
        if (!this.liveOllamaModel && models.length) {
          this.liveOllamaModel = this.stageConfig().active_model || models[0].name;
        }
      },
      error: () => {},
    });
  }

  saveLiveOllamaSettings(): void {
    try {
      localStorage.setItem("aikatputli_live_ollama_url", this.liveOllamaUrl.trim());
      localStorage.setItem("aikatputli_live_ollama_api_key", this.liveOllamaApiKey.trim());
      localStorage.setItem("aikatputli_live_ollama_model", this.liveOllamaModel.trim());
    } catch {
      // Ignore storage errors
    }
    this.ollamaTestStatus.set("Testing Ollama connection...");
    if (this.liveOllamaModel.trim()) {
      this.activeModelUsed.set(this.liveOllamaModel.trim());
    }
    this.refreshLiveOllamaModels();
    this.api.getStageConfig(this.liveOllamaUrl, this.liveOllamaApiKey).subscribe({
      next: (cfg) => {
        const chosen = this.liveOllamaModel.trim() || cfg.active_model;
        this.stageConfig.set({ ...cfg, active_model: chosen });
        this.activeModelUsed.set(chosen);
        this.ollamaTestStatus.set(
          cfg.ollama_connected
            ? `Connected live to ${chosen}`
            : "Saved settings — waiting for OLLAMA_API_KEY / tunnel URL or local Ollama."
        );
      },
      error: () => {
        this.ollamaTestStatus.set("Could not reach /api/stage/config");
      },
    });
  }

  triggerGesture(cue: GestureCue): void {
    this.activeCue.set(cue);
    this.lastCueLabel.set(cue);
    if (this.cueResetTimer) clearTimeout(this.cueResetTimer);
    this.cueResetTimer = setTimeout(() => {
      this.activeCue.set("idle");
    }, 10000);

    const sent = this.ws.sendGestureOrChat(cue, "", this.selectedLanguage());
    if (!sent) {
      this.runHttpStageChat(cue, "");
    }
  }

  sendChatMessage(): void {
    const text = this.chatInput.trim();
    if (!text) return;
    this.activeCue.set("chat");
    this.lastCueLabel.set("voice / text");
    if (this.cueResetTimer) clearTimeout(this.cueResetTimer);
    this.cueResetTimer = setTimeout(() => {
      this.activeCue.set("idle");
    }, 10000);

    const sent = this.ws.sendGestureOrChat("chat", text, this.selectedLanguage());
    this.chatInput = "";
    if (!sent) {
      this.runHttpStageChat("chat", text);
    }
  }

  private runHttpStageChat(cue: string, text: string): void {
    const lang = this.selectedLanguage();
    this.isStreaming.set(true);
    this.statusMessage.set(null);

    this.api
      .stageChat({
        gesture_cue: cue,
        text,
        language: lang,
        model: this.liveOllamaModel.trim() || this.stageConfig().active_model,
        ollama_url: this.liveOllamaUrl.trim() || undefined,
        ollama_api_key: this.liveOllamaApiKey.trim() || undefined,
        history: this.cloudChatHistory,
      })
      .subscribe({
        next: (res) => {
          this.isStreaming.set(false);
          if (res.ollama_connected && res.response) {
            this.stageConfig.update((c) => ({ ...c, ollama_connected: true }));
            this.activeModelUsed.set(res.model_used);
            this.lastLatencyMs.set(res.latency_ms);
            this.transcript.set(res.response);
            this.cloudChatHistory.push(
              { role: "user", content: text || `[Gesture: ${cue}]` },
              { role: "assistant", content: res.response }
            );
            if (this.cloudChatHistory.length > 4) {
              this.cloudChatHistory = this.cloudChatHistory.slice(-4);
            }
            this.speech.speak(res.response, lang);
          } else {
            this.runCloudFallbackResponse(cue, res.reason);
          }
        },
        error: () => {
          this.isStreaming.set(false);
          this.runCloudFallbackResponse(cue);
        },
      });
  }

  private runCloudFallbackResponse(cue: string, reason?: string): void {
    const lang = this.selectedLanguage();
    const reply = CLOUD_RESPONSES[lang]?.[cue] ?? CLOUD_RESPONSES[lang]["chat"];
    this.statusMessage.set(
      reason ? "Stage fallback active — open 'Ollama Live' in header to connect a model." : null
    );
    this.lastLatencyMs.set(42);
    this.transcript.set(reply);
    this.speech.speak(reply, lang);
  }

  stopFolkAudio(): void {
    this.folkAudio.stop();
    this.ws.sendStateTrigger("idle", 1.0);
  }

  onStageLaunched(stage: HeritageStage): void {
    if (stage.enableBeatSync && !this.folkAudio.isPlaying()) {
      this.folkAudio.playPresetTrack(stage.royalGoldTheme ? "kesariya" : "ghoomar");
      this.ws.sendStateTrigger("folk-dance", 8.0);
    } else if (stage.enableQuickDemo) {
      this.startQuickMiniShow();
    } else if (stage.enableGroupSync) {
      this.activeCue.set("folk-dance");
      this.ws.sendStateTrigger("folk-dance", 8.0);
    }
  }

  startQuickMiniShow(): void {
    this.heritage.triggerQuickDemo((cue) => {
      this.activeCue.set(cue);
      this.lastCueLabel.set(cue);
      this.ws.sendStateTrigger(cue, 3.5);
    });
  }

  generateTheatreScript(promptText: string): void {
    this.activeCue.set("chat");
    this.lastCueLabel.set("theatre script");
    const sent = this.ws.sendGestureOrChat("chat", promptText, this.selectedLanguage());
    if (!sent) {
      this.runHttpStageChat("chat", promptText);
    }
  }

  toggleMic(): void {
    this.ws.sendStateTrigger("listening", 5.0);
    this.speech.startListening(
      (spokenText) => {
        this.chatInput = spokenText;
        this.sendChatMessage();
      },
      (err) => this.statusMessage.set(err),
      this.selectedLanguage()
    );
  }

  get activeQuiz(): CulturalQuiz | null {
    const list = this.stageConfig().quizzes;
    if (!list.length) return null;
    return list[this.currentQuizIndex() % list.length];
  }

  selectQuizOption(idx: number): void {
    this.selectedQuizOption.set(idx);
  }

  nextQuiz(): void {
    const list = this.stageConfig().quizzes;
    if (!list.length) return;
    this.selectedQuizOption.set(null);
    this.currentQuizIndex.update((i) => (i + 1) % list.length);
  }

  get pipelineStep(): number {
    if (this.speech.isSpeaking()) return 4;
    if (this.isStreaming()) return 3;
    if (this.activeCue() !== "idle") return 2;
    if (this.handTracking.cameraActive()) return 1;
    return 0;
  }
}

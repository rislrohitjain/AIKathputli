import { CommonModule } from "@angular/common";
import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { Subscription } from "rxjs";
import { PuppetStageComponent } from "../../components/puppet-stage/puppet-stage.component";
import { CulturalQuiz, GestureCue, StageConfig } from "../../models/api.models";
import { ApiService } from "../../services/api.service";
import { FolkAudioService } from "../../services/folk-audio.service";
import { HandTrackingService } from "../../services/hand-tracking.service";
import { SpeechService, StageLanguage } from "../../services/speech.service";
import { StageWsService } from "../../services/stage-ws.service";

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
    namaste:
      "खम्मा घणी और जय जिनेंद्र! आपके नमस्ते से लहरिया सूत्रधार और बांधनी नृत्यांगना बहुत प्रसन्न हैं। गुलाबी नगरी जयपुर के इस डिजिटल रंगमंच पर आपका हार्दिक स्वागत है।",
    wave:
      "नमस्ते मित्र! पधारो म्हारे देस। मैं हार्दिक हूँ, और आप मुझसे जयपुर के हवा महल, कठपुतली कला या सांगानेर के प्राचीन जैन मंदिरों के बारे में कुछ भी पूछ सकते हैं।",
    spin:
      "वाह! एक शाही चक्कर में लहरिया पगड़ी हवा में लहरा उठी, मानो हवा महल के नौ सौ तिरपन झरोखों से ठंडी पुरवाई चल पड़ी हो।",
    "folk-dance":
      "ताल और घुंघरू की झंकार गूंज उठी है! देखिए, हमारी बांधनी नृत्यांगना ढोलक की थाप पर सुंदर राजस्थानी घूमर नृत्य प्रस्तुत कर रही हैं।",
    chat:
      "खम्मा घणी! जयपुर की समृद्ध धरोहर, जंतर मंतर, आमेर किला और पारंपरिक कठपुतली कला आज भी आपकी तरह जिज्ञासु अतिथियों से जीवंत रहती है।",
  },
  rajasthani: {
    namaste:
      "खम्मा घणी सा, पधारो म्हारे देस! म्हारा लहरिया सूत्रधार और बांधनी नृत्यांगना आपरो हाथ जोड़ ने स्वागत करे है।",
    wave:
      "घणी खम्मा! जयपुर री गुलाबी नगरी सूं हार्दिक आपरो आदर सत्कार करे है। कठपुतली रो खेल और मारवाड़ री बात सुणने खातिर तैयार हो जाओ सा।",
    spin:
      "वाह सा वाह! एक घूमेर चक्कर में लहरिया पाग लहराई, जाणै आमेर री हवा बगिया में बही होवे।",
    "folk-dance":
      "ढोलक और सारंगी री मीठी धुन बाज रही है, अर म्हारी बांधनी नृत्यांगना घूमर री ताल पर थिरक रही है सा!",
    chat:
      "घणी खम्मा सा! म्हारा जयपुर री विरासत, हवा महल और जैन मंदिरों री शिल्पकला री बात सुण ने मन हरषा जावे है।",
  },
  english: {
    namaste:
      "Khamma Ghani and warm Jaipur greetings! Leheriya Sutradhar and Bandhani Nrityangana bow with respect to welcome you to our Pink City puppet theatre.",
    wave:
      "Hello from Jaipur! I am Hardik, your Kathputli Sutradhar. Feel free to trigger a folk dance or ask me about Hawa Mahal, Amer Fort, or Sanganer's Jain heritage.",
    spin:
      "Splendid twirl! Look at the saffron Leheriya turban swirl like the cool breeze flowing through Hawa Mahal's 953 jharokha windows.",
    "folk-dance":
      "Listen to the rhythm of the dholak and ghungroo! Bandhani Nrityangana is performing a joyful Rajasthani Ghoomar celebration on stage.",
    chat:
      "Khamma Ghani! Jaipur's royal architecture, sacred Jain craftsmanship, and wooden Kathputli artistry come alive through your curiosity.",
  },
};

@Component({
  selector: "app-guest-stage",
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PuppetStageComponent],
  templateUrl: "./guest-stage.component.html",
})
export class GuestStageComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  readonly ws = inject(StageWsService);
  readonly handTracking = inject(HandTrackingService);
  readonly speech = inject(SpeechService);
  readonly folkAudio = inject(FolkAudioService);

  @ViewChild("webcamVideo") webcamVideo?: ElementRef<HTMLVideoElement>;
  @ViewChild("landmarkCanvas") landmarkCanvas?: ElementRef<HTMLCanvasElement>;

  private wsSub?: Subscription;
  private cueResetTimer?: ReturnType<typeof setTimeout>;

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
    "खम्मा घणी! मैं हार्दिक हूँ — जयपुर हेरिटेज एडिशन का AI कठपुतली सूत्रधार। हाथ से नमस्ते, वेव, स्पिन या लोक नृत्य का इशारा करें, या नीचे बटन दबाकर हमारे कठपुतली खेल का आनंद लें!"
  );
  readonly statusMessage = signal<string | null>(null);
  readonly drawerOpen = signal(false);
  readonly pipMinimized = signal(false);
  readonly stageLayoutMode = signal<"pip" | "split">("pip");

  togglePipMinimized(): void {
    this.pipMinimized.update((v) => !v);
  }

  toggleStageLayout(): void {
    this.stageLayoutMode.update((mode) => (mode === "pip" ? "split" : "pip"));
    if (this.stageLayoutMode() === "split") {
      this.pipMinimized.set(false);
    }
  }

  // Quiz state
  readonly currentQuizIndex = signal(0);
  readonly selectedQuizOption = signal<number | null>(null);

  chatInput = "";
  readonly waveformBars = Array.from({ length: 16 }, (_, i) => i);

  ngOnInit(): void {
    this.api.getStageConfig().subscribe({
      next: (cfg) => {
        this.stageConfig.set(cfg);
        this.activeModelUsed.set(cfg.active_model);
      },
      error: () => {
        this.stageConfig.update((c) => ({
          ...c,
          ollama_connected: false,
          quizzes: c.quizzes.length ? c.quizzes : FALLBACK_QUIZZES,
        }));
        this.activeModelUsed.set("Cloud Stage");
      },
    });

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
      input.value = "";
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

  triggerGesture(cue: GestureCue): void {
    this.activeCue.set(cue);
    this.lastCueLabel.set(cue);
    if (this.cueResetTimer) clearTimeout(this.cueResetTimer);
    this.cueResetTimer = setTimeout(() => {
      this.activeCue.set("idle");
    }, 10000);

    const sent = this.ws.sendGestureOrChat(cue, "", this.selectedLanguage());
    if (!sent) {
      this.runCloudFallbackResponse(cue);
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
    if (sent) {
      this.chatInput = "";
    } else {
      this.chatInput = "";
      this.runCloudFallbackResponse("chat");
    }
  }

  private runCloudFallbackResponse(cue: string): void {
    const lang = this.selectedLanguage();
    const reply = CLOUD_RESPONSES[lang]?.[cue] ?? CLOUD_RESPONSES[lang]["chat"];
    this.statusMessage.set(null);
    this.lastLatencyMs.set(42);
    this.transcript.set(reply);
    this.speech.speak(reply, lang);
  }

  toggleMic(): void {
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

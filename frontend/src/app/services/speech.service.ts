import { Injectable, signal } from "@angular/core";

export type StageLanguage = "hindi" | "rajasthani" | "english";

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

@Injectable({ providedIn: "root" })
export class SpeechService {
  readonly isSpeaking = signal(false);
  readonly isListening = signal(false);
  readonly voiceMuted = signal(false);
  readonly availableIndianVoices = signal<SpeechSynthesisVoice[]>([]);
  readonly activeVoiceLabel = signal<string>("hi-IN Indian Voice");
  readonly selectedVoiceURI = signal<string>("");
  readonly speechSupported = signal(
    typeof window !== "undefined" &&
      ("SpeechRecognition" in window || "webkitSpeechRecognition" in window)
  );

  private recognition: SpeechRecognitionLike | null = null;

  constructor() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      this.refreshVoices();
      window.speechSynthesis.addEventListener("voiceschanged", () => this.refreshVoices());
    }
  }

  private scoreVoice(voice: SpeechSynthesisVoice): number {
    const lang = voice.lang.toLowerCase();
    const name = voice.name.toLowerCase();
    let score = 0;

    if (lang === "hi-in" || lang.startsWith("hi-")) score += 100;
    else if (lang === "en-in") score += 60;
    else if (name.includes("india") || name.includes("hindi")) score += 50;
    else return -1;

    // Prioritize natural human neural voices on Windows/Edge/Chrome
    if (name.includes("natural") || name.includes("online")) score += 45;
    if (name.includes("google")) score += 38;
    if (name.includes("madhur") || name.includes("swara")) score += 35;
    if (name.includes("prabhat") || name.includes("neerja")) score += 25;
    if (name.includes("hemant") || name.includes("kalpana") || name.includes("heera")) score += 18;
    return score;
  }

  refreshVoices(): void {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const all = window.speechSynthesis.getVoices();
    const indian = all
      .map((v) => ({ v, score: this.scoreVoice(v) }))
      .filter((item) => item.score >= 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.v);

    this.availableIndianVoices.set(indian);

    if (indian.length) {
      const current = indian.find((v) => v.voiceURI === this.selectedVoiceURI()) ?? indian[0];
      this.selectedVoiceURI.set(current.voiceURI);
      this.activeVoiceLabel.set(this.formatVoiceLabel(current));
    }
  }

  setVoiceByURI(uri: string): void {
    this.selectedVoiceURI.set(uri);
    const chosen = this.availableIndianVoices().find((v) => v.voiceURI === uri);
    if (chosen) {
      this.activeVoiceLabel.set(this.formatVoiceLabel(chosen));
    }
  }

  private formatVoiceLabel(v: SpeechSynthesisVoice): string {
    const shortName = v.name
      .replace("Microsoft ", "")
      .replace(" Online (Natural)", "")
      .replace(" - Hindi (India)", "")
      .replace(" - English (India)", "")
      .trim();
    return `${shortName} (${v.lang})`;
  }

  toggleMute(): void {
    const next = !this.voiceMuted();
    this.voiceMuted.set(next);
    if (next) {
      this.stopSpeaking();
    }
  }

  speak(text: string, language: StageLanguage = "hindi"): void {
    if (this.voiceMuted() || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    // Strip markdown, stage brackets, and emojis so human voice reads naturally
    const clean = text
      .replace(/\[[^\]]*\]/g, " ")
      .replace(/[*#_`~]/g, "")
      .replace(/[\u{1F300}-\u{1FAFF}]/gu, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!clean) return;

    this.refreshVoices();
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(clean);
    const voices = this.availableIndianVoices();
    const targetPrefix = language === "english" ? "en-in" : "hi";

    const chosen =
      voices.find((v) => v.voiceURI === this.selectedVoiceURI() && v.lang.toLowerCase().startsWith(targetPrefix)) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix)) ??
      voices.find((v) => v.voiceURI === this.selectedVoiceURI()) ??
      voices[0] ??
      null;

    if (chosen) {
      utterance.voice = chosen;
      utterance.lang = chosen.lang;
      this.activeVoiceLabel.set(this.formatVoiceLabel(chosen));
    } else {
      utterance.lang = language === "english" ? "en-IN" : "hi-IN";
    }

    // Human-like natural Indian storytelling pacing
    utterance.rate = 0.94;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    utterance.onstart = () => this.isSpeaking.set(true);
    utterance.onend = () => this.isSpeaking.set(false);
    utterance.onerror = () => this.isSpeaking.set(false);

    window.speechSynthesis.speak(utterance);
  }

  stopSpeaking(): void {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    this.isSpeaking.set(false);
  }

  startListening(
    onTranscript: (text: string) => void,
    onError?: (msg: string) => void,
    language: StageLanguage = "hindi"
  ): void {
    if (typeof window === "undefined") return;
    const Ctor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Ctor) {
      onError?.("Push-to-Talk speech recognition requires Chrome or Edge.");
      return;
    }

    if (this.isListening()) {
      this.stopListening();
      return;
    }

    const rec: SpeechRecognitionLike = new Ctor();
    rec.lang = language === "english" ? "en-IN" : "hi-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        onTranscript(transcript);
      }
    };

    rec.onerror = (event: any) => {
      this.isListening.set(false);
      onError?.(`Mic recognition issue: ${event?.error || "unavailable"}`);
    };

    rec.onend = () => {
      this.isListening.set(false);
    };

    this.recognition = rec;
    this.isListening.set(true);
    rec.start();
  }

  stopListening(): void {
    this.recognition?.stop();
    this.isListening.set(false);
  }
}

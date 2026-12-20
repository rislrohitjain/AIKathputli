import { Injectable, OnDestroy, signal } from "@angular/core";

export interface FolkTrack {
  id: "ghoomar" | "kesariya" | "kalbeliya";
  titleHi: string;
  titleEn: string;
  bpm: number;
  notesHz: number[];
}

export const FOLK_TRACKS: FolkTrack[] = [
  {
    id: "ghoomar",
    titleHi: "घूमर ढोलक ताल",
    titleEn: "Ghoomar Folk Beat",
    bpm: 112,
    // Rajasthani Bhupali / Desh pentatonic scale
    notesHz: [293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63],
  },
  {
    id: "kesariya",
    titleHi: "पधारो म्हारे देस",
    titleEn: "Padharo Mhare Des",
    bpm: 94,
    // Mand raga inspired phrases
    notesHz: [261.63, 329.63, 392.0, 440.0, 392.0, 349.23, 329.63, 293.66],
  },
  {
    id: "kalbeliya",
    titleHi: "कालबेलिया उत्सव",
    titleEn: "Kalbeliya Dance Beat",
    bpm: 130,
    // Energetic snake-charmer / Bhairavi folk motif
    notesHz: [329.63, 349.23, 415.3, 440.0, 523.25, 440.0, 415.3, 349.23],
  },
];

@Injectable({ providedIn: "root" })
export class FolkAudioService implements OnDestroy {
  readonly tracks = FOLK_TRACKS;
  readonly isPlaying = signal(false);
  readonly activeTrackId = signal<string | null>(null);
  readonly currentTrackTitle = signal<string>("No song playing");
  readonly beatEnergy = signal<number>(0);
  readonly trebleEnergy = signal<number>(0);
  readonly isBeatHit = signal<boolean>(false);

  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private masterGain: GainNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;

  private synthTimer: ReturnType<typeof setInterval> | null = null;
  private stepIdx = 0;
  private rafId: number | null = null;

  private customAudioEl: HTMLAudioElement | null = null;
  private customObjectUrl: string | null = null;
  private customSourceNode: MediaElementAudioSourceNode | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.72;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.65;
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  playPresetTrack(trackId: FolkTrack["id"]): void {
    if (this.isPlaying() && this.activeTrackId() === trackId) {
      this.stop();
      return;
    }

    const track = FOLK_TRACKS.find((t) => t.id === trackId) ?? FOLK_TRACKS[0];
    this.stop();
    const ctx = this.ensureContext();

    this.activeTrackId.set(track.id);
    this.currentTrackTitle.set(`${track.titleHi} • ${track.titleEn}`);
    this.isPlaying.set(true);
    this.stepIdx = 0;

    // 8th-note interval from BPM
    const stepMs = Math.round((60 / track.bpm / 2) * 1000);

    this.triggerSynthStep(ctx, track, 0);
    this.synthTimer = setInterval(() => {
      if (!this.isPlaying()) return;
      this.stepIdx += 1;
      this.triggerSynthStep(ctx, track, this.stepIdx);
    }, stepMs);

    this.startAnalyserLoop();
  }

  playLocalFile(file: File): void {
    this.stop();
    const ctx = this.ensureContext();

    this.customObjectUrl = URL.createObjectURL(file);
    const audio = new Audio(this.customObjectUrl);
    audio.crossOrigin = "anonymous";
    audio.loop = true;

    this.customAudioEl = audio;
    this.customSourceNode = ctx.createMediaElementSource(audio);
    if (this.masterGain) {
      this.customSourceNode.connect(this.masterGain);
    }

    audio.onended = () => {
      this.stop();
    };

    void audio.play();
    this.activeTrackId.set("custom");
    this.currentTrackTitle.set(file.name);
    this.isPlaying.set(true);
    this.startAnalyserLoop();
  }

  stop(): void {
    if (this.synthTimer) {
      clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.customAudioEl) {
      this.customAudioEl.pause();
      this.customAudioEl.src = "";
      this.customAudioEl = null;
    }
    if (this.customSourceNode) {
      this.customSourceNode.disconnect();
      this.customSourceNode = null;
    }
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }
    this.isPlaying.set(false);
    this.activeTrackId.set(null);
    this.currentTrackTitle.set("No song playing");
    this.beatEnergy.set(0);
    this.trebleEnergy.set(0);
    this.isBeatHit.set(false);
  }

  private triggerSynthStep(ctx: AudioContext, track: FolkTrack, step: number): void {
    if (!this.masterGain) return;
    const now = ctx.currentTime;
    const beatInBar = step % 8;

    // 1. Dholak Bass ("Dhim") on beats 0, 3, 4, 6
    if (beatInBar === 0 || beatInBar === 3 || beatInBar === 4 || beatInBar === 6) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(beatInBar === 0 || beatInBar === 4 ? 132 : 108, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.16);
      gain.gain.setValueAtTime(0.75, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.23);
    }

    // 2. Dholak Treble ("Na/Ta") + Ghungroo / Manjira on off-beats
    if (beatInBar % 2 === 1 || beatInBar === 2) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.08);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.1);

      // Manjira shimmer
      const chime = ctx.createOscillator();
      const chimeGain = ctx.createGain();
      chime.type = "triangle";
      chime.frequency.setValueAtTime(2650, now);
      chimeGain.gain.setValueAtTime(0.08, now);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      chime.connect(chimeGain);
      chimeGain.connect(this.masterGain);
      chime.start(now);
      chime.stop(now + 0.08);
    }

    // 3. Rajasthani Sarangi / Bansuri Folk Melody
    const freq = track.notesHz[step % track.notesHz.length];
    const melOsc = ctx.createOscillator();
    const melFilter = ctx.createBiquadFilter();
    const melGain = ctx.createGain();

    melOsc.type = track.id === "kalbeliya" ? "sawtooth" : "triangle";
    melOsc.frequency.setValueAtTime(freq, now);
    // Subtle folk meend/vibrato
    melOsc.frequency.linearRampToValueAtTime(freq * 1.015, now + 0.12);
    melOsc.frequency.linearRampToValueAtTime(freq, now + 0.24);

    melFilter.type = "lowpass";
    melFilter.frequency.setValueAtTime(1450, now);

    melGain.gain.setValueAtTime(0.001, now);
    melGain.gain.linearRampToValueAtTime(0.22, now + 0.04);
    melGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    melOsc.connect(melFilter);
    melFilter.connect(melGain);
    melGain.connect(this.masterGain);
    melOsc.start(now);
    melOsc.stop(now + 0.35);
  }

  private startAnalyserLoop(): void {
    const tick = () => {
      if (!this.isPlaying() || !this.analyser || !this.freqData) return;
      this.analyser.getByteFrequencyData(this.freqData);

      // Low-end bass bins (0..10) for dholak beat bounce
      let bassSum = 0;
      for (let i = 0; i < 10; i += 1) {
        bassSum += this.freqData[i];
      }
      const bassNorm = Math.min(1, bassSum / (10 * 180));

      // Mid/high bins (11..42) for melody & ghungroo arm/skirt motion
      let trebleSum = 0;
      for (let i = 11; i < 42; i += 1) {
        trebleSum += this.freqData[i];
      }
      const trebleNorm = Math.min(1, trebleSum / (31 * 140));

      this.beatEnergy.set(Number(bassNorm.toFixed(3)));
      this.trebleEnergy.set(Number(trebleNorm.toFixed(3)));
      this.isBeatHit.set(bassNorm > 0.52);

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  ngOnDestroy(): void {
    this.stop();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

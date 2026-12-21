import { Injectable, OnDestroy, signal } from "@angular/core";
import { Subject } from "rxjs";
import { RigFramePacket, StageWsEvent } from "../models/api.models";

@Injectable({ providedIn: "root" })
export class StageWsService implements OnDestroy {
  private socket: WebSocket | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private manualClose = false;

  readonly connected = signal(false);
  readonly sessionCode = signal<string>(this.loadOrCreateSessionCode());
  readonly latestRigFrame = signal<RigFramePacket | null>(null);
  readonly latestStateTrigger = signal<string>("idle");
  readonly events$ = new Subject<StageWsEvent>();

  private loadOrCreateSessionCode(): string {
    const key = "aikatputli_guest_session_code";
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const generated = `#GS-${Math.floor(1000 + Math.random() * 9000)}`;
    sessionStorage.setItem(key, generated);
    return generated;
  }

  connect(): void {
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.manualClose = false;
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const encodedCode = encodeURIComponent(this.sessionCode());
    const wsUrl = `${protocol}//${window.location.host}/ws/stage?session_code=${encodedCode}`;

    this.socket = new WebSocket(wsUrl);

    this.socket.onopen = () => {
      this.connected.set(true);
    };

    this.socket.onmessage = (event: MessageEvent<string>) => {
      try {
        const parsed = JSON.parse(event.data) as StageWsEvent;
        if (parsed.session_code) {
          this.sessionCode.set(parsed.session_code);
        }
        if (parsed.type === "rig_frame" && parsed.puppets) {
          this.latestRigFrame.set(parsed as RigFramePacket);
          if (parsed.state_trigger) this.latestStateTrigger.set(parsed.state_trigger);
        } else if (parsed.type === "pose_state_trigger") {
          if (parsed.state_trigger) this.latestStateTrigger.set(parsed.state_trigger);
          if (parsed.rig) this.latestRigFrame.set(parsed.rig);
        }
        this.events$.next(parsed);
      } catch {
        // Ignore unparseable message
      }
    };

    this.socket.onclose = () => {
      this.connected.set(false);
      this.socket = null;
      if (!this.manualClose) {
        this.reconnectTimer = setTimeout(() => this.connect(), 2500);
      }
    };

    this.socket.onerror = () => {
      this.connected.set(false);
    };
  }

  sendGestureOrChat(
    gestureCue: string,
    text = "",
    language: "hindi" | "rajasthani" | "english" = "hindi"
  ): boolean {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      return false;
    }
    this.socket.send(
      JSON.stringify({
        type: text ? "chat" : "gesture",
        gesture_cue: gestureCue,
        text,
        language,
      })
    );
    return true;
  }

  sendStateTrigger(state: string, durationSeconds = 4.0): boolean {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      return false;
    }
    this.socket.send(
      JSON.stringify({
        type: "state_trigger",
        state,
        duration_s: durationSeconds,
      })
    );
    return true;
  }

  disconnect(): void {
    this.manualClose = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.socket?.close();
    this.socket = null;
    this.connected.set(false);
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}

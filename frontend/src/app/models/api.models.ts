export type GestureCue = "namaste" | "wave" | "spin" | "folk-dance" | "chat" | "idle";

export interface CulturalQuiz {
  id: number;
  question_hi_en: string;
  options_json: string[];
  correct_option: number;
  explanation: string;
  is_active: boolean;
  created_at: string;
}

export interface CulturalQuizCreate {
  question_hi_en: string;
  options_json: string[];
  correct_option: number;
  explanation: string;
  is_active: boolean;
}

export interface StageConfig {
  display_name: string;
  active_model: string;
  temperature: number;
  ollama_connected: boolean;
  quizzes: CulturalQuiz[];
}

export interface StageChatResponse {
  ollama_connected: boolean;
  model_used: string;
  latency_ms: number;
  response: string;
  reason?: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  email: string;
  role: string;
}

export interface AIConfig {
  id: number;
  display_name: string;
  active_model: string;
  temperature: number;
  system_prompt: string;
  updated_at: string;
}

export interface AIConfigUpdate {
  display_name: string;
  active_model: string;
  temperature: number;
  system_prompt: string;
}

export interface AdminOverview {
  display_name: string;
  active_model: string;
  temperature: number;
  avg_latency_ms: number;
  total_guest_sessions: number;
  total_interactions: number;
  active_quizzes_count: number;
  postgres_connected: boolean;
  postgres_port: number;
  postgres_db: string;
  ollama_connected: boolean;
}

export interface OllamaModelInfo {
  name: string;
  size?: number | null;
  modified_at?: string | null;
  digest?: string | null;
  parameter_size?: string | null;
  family?: string | null;
}

export interface OllamaPullProgress {
  status: string;
  digest?: string;
  total?: number;
  completed?: number;
  percent?: number | null;
  done: boolean;
  error?: string;
}

export interface GestureLogItem {
  id: number;
  session_id: number;
  session_code: string;
  gesture_cue: string;
  model_used: string;
  latency_ms: number;
  prompt_input: string;
  ai_response: string;
  created_at: string;
}

export interface LogsPaginated {
  items: GestureLogItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface PuppetPosePacket {
  pelvis: [number, number];
  spine_tilt: number;
  head_tilt: number;
  head_nod: number;
  yaw_phase: number;
  crossbar_tilt: number;
  skirt_flare: number;
  jaw_open: number;
  l_wrist: [number, number];
  r_wrist: [number, number];
  l_foot: [number, number];
  r_foot: [number, number];
}

export interface RigFramePacket {
  type: "rig_frame";
  timestamp_ms: number;
  state_trigger: string;
  dance_interval: string;
  tempo_bpm: number;
  puppets: {
    sutradhar: PuppetPosePacket;
    nrityangana: PuppetPosePacket;
  };
}

export interface StageWsEvent {
  type:
    | "session_ready"
    | "inference_start"
    | "token"
    | "inference_complete"
    | "rig_frame"
    | "pose_state_trigger"
    | "error"
    | "pong";
  session_code?: string;
  display_name?: string;
  active_model?: string;
  requested_model?: string;
  model_used?: string;
  gesture_cue?: string;
  token?: string;
  response?: string;
  latency_ms?: number;
  message?: string;
  state_trigger?: string;
  dance_interval?: string;
  tempo_bpm?: number;
  timestamp_ms?: number;
  pose_state?: string;
  puppets?: {
    sutradhar: PuppetPosePacket;
    nrityangana: PuppetPosePacket;
  };
  rig?: RigFramePacket;
}

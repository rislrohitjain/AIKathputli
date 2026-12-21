import math
import time
from typing import Any


STATE_TEMPO_BPM: dict[str, float] = {
    "idle": 82.0,
    "listening": 86.0,
    "thinking": 96.0,
    "speaking": 118.0,
    "namaste": 92.0,
    "wave": 132.0,
    "spin": 152.0,
    "folk-dance": 148.0,
}

STATE_INTERVALS: dict[str, str] = {
    "idle": "rest",
    "listening": "attentive",
    "thinking": "anticipation",
    "speaking": "dialogue",
    "namaste": "bow",
    "wave": "greeting",
    "spin": "twirl",
    "folk-dance": "leap",
}


def _jhatka(phase_rad: float) -> float:
    """Asymmetric string-snap curve: fast upward jerk, gentle gravity settle."""
    return math.pow(max(0.0, math.sin(phase_rad)), 0.34)


class KinematicsService:
    """Generates procedural skeletal joint coordinates and dynamic state triggers (no image URIs)."""

    def build_puppet_pose(
        self,
        role: str,
        state: str,
        phase_rad: float,
        token_pulse: float = 0.0,
    ) -> dict[str, Any]:
        # Partner puppet dances slightly out of phase for natural stage counterpoint
        p = phase_rad + (math.pi * 0.85 if role == "nrityangana" else 0.0)
        partner_sign = -1.0 if role == "nrityangana" else 1.0

        pelvis_x = 0.0
        pelvis_y = 0.0  # 0 = grounded standing height; negative = jump lift
        spine_tilt = 0.0
        head_tilt = 0.0
        head_nod = 0.0
        yaw_phase = 0.0
        crossbar_tilt = 0.0
        skirt_flare = 0.0
        jaw_open = 0.0

        # Default gravity-draped stuffed cloth arms
        l_wrist = [-22.0, 56.0]
        r_wrist = [22.0, 56.0]
        # Default grounded foot targets (y=0 is Makrana marble floor level)
        l_foot = [-18.0, 0.0]
        r_foot = [18.0, 0.0]

        if state == "idle":
            pelvis_y = -3.0 * _jhatka(p * 0.85)
            spine_tilt = 0.04 * math.sin(p * 0.7)
            head_tilt = 0.08 * math.cos(p * 0.65)
            l_wrist = [-22.0 + 4.0 * math.sin(p), 54.0 - 4.0 * _jhatka(p * 0.9)]
            r_wrist = [22.0 - 4.0 * math.sin(p), 54.0 - 4.0 * _jhatka(p * 0.9 + 1.4)]
        elif state == "listening":
            pelvis_y = 4.0
            spine_tilt = -0.09 * partner_sign
            head_tilt = -0.18 * partner_sign
            head_nod = 0.08 * math.sin(p * 1.4)
            l_wrist = [-18.0, 22.0] if role == "sutradhar" else [-23.0, 52.0]
            r_wrist = [23.0, 44.0]
        elif state == "thinking":
            pelvis_y = -5.0 * _jhatka(p)
            spine_tilt = 0.06 * math.sin(p)
            head_tilt = 0.18 * math.sin(p * 0.9)
            l_wrist = [-22.0, 52.0]
            r_wrist = [11.0, -12.0 + 5.0 * math.sin(p * 1.3)]
        elif state == "speaking":
            l_snap = _jhatka(p * 1.9)
            r_snap = _jhatka(p * 1.9 + math.pi)
            pelvis_y = -8.0 * _jhatka(p * 1.8)
            spine_tilt = 0.09 * math.sin(p * 1.2)
            head_tilt = 0.15 * math.sin(p * 1.6)
            head_nod = 0.14 * math.sin(p * 2.8)
            jaw_open = min(1.0, 0.36 + 0.60 * abs(math.sin(p * 3.6)) + token_pulse * 0.45)
            l_wrist = [-34.0 - 16.0 * l_snap, 48.0 - 58.0 * l_snap]
            r_wrist = [34.0 + 16.0 * r_snap, 48.0 - 50.0 * r_snap]
            crossbar_tilt = 0.12 * (l_snap - r_snap)
        elif state == "namaste":
            pelvis_y = 10.0 + 3.0 * math.sin(p)  # deep respectful knee-flex bow
            spine_tilt = 0.05 * math.sin(p * 0.6)
            head_nod = 0.24 + 0.06 * math.sin(p)
            l_wrist = [-4.0, 12.0]
            r_wrist = [4.0, 12.0]
            l_foot = [-16.0, 0.0]
            r_foot = [16.0, 0.0]
        elif state == "wave":
            wave_snap = _jhatka(p * 2.4)
            pelvis_y = -13.0 * _jhatka(p * 1.8)
            pelvis_x = 7.0 * math.sin(p * 1.2)
            spine_tilt = 0.11 * math.sin(p * 1.2)
            head_tilt = -0.11 * math.sin(p * 1.2)
            l_wrist = [-42.0 + 16.0 * math.sin(p * 2.8), -12.0 - 38.0 * wave_snap]
            r_wrist = [24.0, 52.0]
            crossbar_tilt = -0.15 * wave_snap
        elif state == "spin":
            pelvis_y = -18.0 * _jhatka(p * 1.8)
            yaw_phase = (p * 1.55) % (2.0 * math.pi)
            skirt_flare = 0.42 + 0.16 * abs(math.sin(p * 2.4))
            l_wrist = [-54.0 * math.cos(yaw_phase), 10.0 - 16.0 * math.sin(p * 1.4)]
            r_wrist = [54.0 * math.cos(yaw_phase), 10.0 + 16.0 * math.sin(p * 1.4)]
            l_foot = [-24.0, -12.0 * _jhatka(p * 2.4)]
            r_foot = [24.0, -12.0 * _jhatka(p * 2.4 + math.pi)]
            crossbar_tilt = 0.18 * math.sin(p * 2.4)
        elif state == "folk-dance":
            hop = _jhatka(p * 2.3)
            l_snap = _jhatka(p * 2.3)
            r_snap = _jhatka(p * 2.3 + math.pi)
            pelvis_y = -32.0 * hop
            pelvis_x = 16.0 * math.sin(p * 1.15)
            spine_tilt = 0.18 * math.sin(p * 1.15)
            head_tilt = -0.20 * math.sin(p * 1.15) + 0.10 * (l_snap - r_snap)
            head_nod = 0.12 * math.cos(p * 2.3)
            skirt_flare = 0.32 + 0.26 * hop
            l_wrist = [-32.0 - 26.0 * l_snap, 50.0 - 78.0 * l_snap]
            r_wrist = [32.0 + 26.0 * r_snap, 50.0 - 78.0 * r_snap]
            l_foot = [-22.0 + 9.0 * math.sin(p), -22.0 * l_snap]
            r_foot = [22.0 + 9.0 * math.sin(p), -22.0 * r_snap]
            crossbar_tilt = 0.26 * (r_snap - l_snap)

        return {
            "pelvis": [round(pelvis_x, 2), round(pelvis_y, 2)],
            "spine_tilt": round(spine_tilt, 4),
            "head_tilt": round(head_tilt, 4),
            "head_nod": round(head_nod, 4),
            "yaw_phase": round(yaw_phase, 4),
            "crossbar_tilt": round(crossbar_tilt, 4),
            "skirt_flare": round(skirt_flare, 3),
            "jaw_open": round(jaw_open, 3),
            "l_wrist": [round(l_wrist[0], 2), round(l_wrist[1], 2)],
            "r_wrist": [round(r_wrist[0], 2), round(r_wrist[1], 2)],
            "l_foot": [round(l_foot[0], 2), round(l_foot[1], 2)],
            "r_foot": [round(r_foot[0], 2), round(r_foot[1], 2)],
        }

    def build_rig_frame(
        self,
        state: str,
        elapsed_s: float,
        token_pulse: float = 0.0,
    ) -> dict[str, Any]:
        bpm = STATE_TEMPO_BPM.get(state, 96.0)
        phase_rad = elapsed_s * (bpm / 60.0) * math.pi
        return {
            "type": "rig_frame",
            "timestamp_ms": int(time.time() * 1000),
            "state_trigger": state,
            "dance_interval": STATE_INTERVALS.get(state, "groove"),
            "tempo_bpm": bpm,
            "puppets": {
                "sutradhar": self.build_puppet_pose("sutradhar", state, phase_rad, token_pulse),
                "nrityangana": self.build_puppet_pose("nrityangana", state, phase_rad, token_pulse),
            },
        }


kinematics_service = KinematicsService()

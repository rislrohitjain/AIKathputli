import { GestureCue, PuppetPosePacket, RigFramePacket } from "../models/api.models";
import { FingerPuppetControl } from "../services/hand-tracking.service";
import { TwoBoneIKResult, Vec2, groundFootTarget, solveTwoBoneIK } from "./ik-solver";
import { Spring1D, Spring2D } from "./spring-physics";

export type PuppetRole = "sutradhar" | "nrityangana";

export interface SolvedPuppetSkeleton {
  role: PuppetRole;
  anchorX: number;
  floorY: number;
  crossbarCenter: Vec2;
  crossbarTilt: number;
  pelvis: Vec2;
  hipTilt: number;
  kamar: Vec2;
  spineMid: Vec2;
  chest: Vec2;
  neck: Vec2;
  head: Vec2;
  headTilt: number;
  headNod: number;
  yawScaleX: number;
  isBackFacing: boolean;
  skirtFlare: number;
  skirtSwing: number;
  jawOpen: number;
  eyeGazeX: number;
  eyeGazeY: number;
  browLift: number;
  smileAmount: number;
  lShoulder: Vec2;
  rShoulder: Vec2;
  lArmIK: TwoBoneIKResult;
  rArmIK: TwoBoneIKResult;
  lHip: Vec2;
  rHip: Vec2;
  lLegIK: TwoBoneIKResult;
  rLegIK: TwoBoneIKResult;
  pelvisHeightAboveFloor: number;
  lStringSag: number;
  rStringSag: number;
  headStringSag: number;
}

export interface StagePhysicsConfig {
  stiffness: number;
  damping: number;
  stringLength: number;
  headTiltSensitivity: number;
  clothSwirlEnabled: boolean;
  enableGroupSync: boolean;
  stageKey: string;
}

export interface ControllerInputs {
  activeCue: GestureCue;
  isSpeaking: boolean;
  isThinking: boolean;
  isListening: boolean;
  isMusicPlaying: boolean;
  beatEnergy: number;
  trebleEnergy: number;
  isBeatHit: boolean;
  fingerControl?: FingerPuppetControl | null;
  stagePhysics?: StagePhysicsConfig | null;
  backendRigFrame: RigFramePacket | null;
  backendFrameAgeMs: number;
}

interface ExpressiveOffsets {
  hipTilt: number;
  kamarX: number;
  lShoulderLift: number;
  rShoulderLift: number;
  eyeGazeX: number;
  eyeGazeY: number;
  browLift: number;
  smileAmount: number;
}

function rotateOffset(dx: number, dy: number, angle: number): Vec2 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return {
    x: dx * c - dy * s,
    y: dx * s + dy * c,
  };
}

class SinglePuppetRig {
  // Crisp high-tension cotton-string spring-damper states for live Kathputli snaps
  readonly pelvis = new Spring2D(0, 0, 360, 16, 1.0);
  readonly hipTilt = new Spring1D(0, 340, 14, 0.9);
  readonly kamarX = new Spring1D(0, 340, 14, 0.9);
  readonly spineTilt = new Spring1D(0, 310, 15, 1.0);
  readonly lShoulderLift = new Spring1D(0, 380, 15, 0.7);
  readonly rShoulderLift = new Spring1D(0, 380, 15, 0.7);

  readonly headTilt = new Spring1D(0, 380, 15, 0.8);
  readonly headNod = new Spring1D(0, 400, 16, 0.8);
  readonly yawPhase = new Spring1D(0, 220, 14, 1.0);
  readonly crossbarTilt = new Spring1D(0, 420, 16, 0.9);
  readonly skirtFlare = new Spring1D(0, 220, 12, 1.1);
  readonly skirtSwing = new Spring1D(0, 180, 10, 1.2);

  readonly jawOpen = new Spring1D(0, 480, 20, 0.5);
  readonly eyeGazeX = new Spring1D(0, 340, 18, 0.4);
  readonly eyeGazeY = new Spring1D(0, 340, 18, 0.4);
  readonly browLift = new Spring1D(0, 320, 16, 0.5);
  readonly smileAmount = new Spring1D(0.45, 280, 17, 0.6);

  readonly lWrist = new Spring2D(-22, 56, 440, 15, 0.82);
  readonly rWrist = new Spring2D(22, 56, 440, 15, 0.82);
  readonly lFoot = new Spring2D(-18, 0, 420, 16, 0.85);
  readonly rFoot = new Spring2D(18, 0, 420, 16, 0.85);

  constructor(
    public readonly role: PuppetRole,
    public readonly anchorX: number,
    public readonly floorY: number
  ) {}

  applyBeatImpulse(beatEnergy: number): void {
    const boost = 1 + beatEnergy * 0.8;
    const sign = this.role === "sutradhar" ? 1 : -1;
    this.pelvis.y.impulse(-240 * boost);
    this.hipTilt.impulse(sign * 3.8 * boost);
    this.kamarX.impulse(-sign * 95 * boost);
    this.skirtFlare.impulse(2.8 * boost);
    this.crossbarTilt.impulse(sign * 2.2);
    this.lWrist.y.impulse(-190 * boost);
    this.rWrist.y.impulse(-190 * boost);
    this.lShoulderLift.impulse(-75 * boost);
    this.rShoulderLift.impulse(55 * boost);
  }

  stepAndSolve(
    target: PuppetPosePacket,
    expr: ExpressiveOffsets,
    dt: number,
    physics?: StagePhysicsConfig | null
  ): SolvedPuppetSkeleton {
    if (physics) {
      const kScale = physics.stiffness / 0.18;
      const dScale = physics.damping / 16;
      this.pelvis.x.stiffness = 360 * kScale;
      this.pelvis.y.stiffness = 360 * kScale;
      this.pelvis.x.damping = 16 * dScale;
      this.pelvis.y.damping = 16 * dScale;
      this.headTilt.stiffness = 380 * kScale;
      this.headTilt.damping = 15 * dScale;
      this.lWrist.x.stiffness = 440 * kScale;
      this.lWrist.y.stiffness = 440 * kScale;
      this.rWrist.x.stiffness = 440 * kScale;
      this.rWrist.y.stiffness = 440 * kScale;
      this.skirtSwing.stiffness = 180 * kScale;
    }

    const headSens = physics?.headTiltSensitivity ?? 1.0;
    const swirlMult = physics?.clothSwirlEnabled === false ? 0.25 : 1.0;
    const strLen = physics?.stringLength ?? 1.0;

    const [px, py] = this.pelvis.step(target.pelvis[0], target.pelvis[1], dt);
    const hRock = this.hipTilt.step(expr.hipTilt, dt);
    const kShift = this.kamarX.step(expr.kamarX, dt);
    const sTilt = this.spineTilt.step(target.spine_tilt, dt);
    const lShLift = this.lShoulderLift.step(expr.lShoulderLift, dt);
    const rShLift = this.rShoulderLift.step(expr.rShoulderLift, dt);

    const hTilt = this.headTilt.step(target.head_tilt * headSens, dt);
    const hNod = this.headNod.step(target.head_nod * headSens, dt);
    const yaw = this.yawPhase.step(target.yaw_phase, dt);
    const cTilt = this.crossbarTilt.step(target.crossbar_tilt, dt);
    const sFlare = Math.max(0, this.skirtFlare.step(target.skirt_flare * swirlMult, dt));
    const swingTarget = Math.max(
      -0.38,
      Math.min(0.38, (-this.pelvis.x.velocity * 0.0024 - sTilt * 0.55 - hRock * 0.45) * swirlMult)
    );
    const sSwing = this.skirtSwing.step(swingTarget, dt);

    const jaw = Math.min(1, Math.max(0, this.jawOpen.step(target.jaw_open, dt)));
    const gazeX = this.eyeGazeX.step(expr.eyeGazeX, dt);
    const gazeY = this.eyeGazeY.step(expr.eyeGazeY, dt);
    const brow = this.browLift.step(expr.browLift, dt);
    const smile = this.smileAmount.step(expr.smileAmount, dt);

    const [lwx, lwy] = this.lWrist.step(target.l_wrist[0], target.l_wrist[1], dt);
    const [rwx, rwy] = this.rWrist.step(target.r_wrist[0], target.r_wrist[1], dt);
    const [lfx, lfy] = this.lFoot.step(target.l_foot[0], target.l_foot[1], dt);
    const [rfx, rfy] = this.rFoot.step(target.r_foot[0], target.r_foot[1], dt);

    // Grand theatrical Kathputli proportions grounded at floorY (444)
    const restingPelvisY = this.floorY - 108;
    const pelvisPos: Vec2 = {
      x: this.anchorX + px * 1.25,
      y: Math.min(this.floorY - 68, restingPelvisY + py * 1.25),
    };

    // Articulated Kamar (Waist) & Virtual Spine Chain: Pelvis -> Kamar -> SpineMid -> Chest -> Neck -> Head
    const kamarPos: Vec2 = {
      x: pelvisPos.x + kShift,
      y: pelvisPos.y - 16,
    };
    const spineMidOffset = rotateOffset(kShift * 0.45, -34, sTilt * 0.55);
    const chestOffset = rotateOffset(0, -64, sTilt);
    const neckOffset = rotateOffset(0, -18, sTilt + hTilt * 0.5);
    const headOffset = rotateOffset(0, -28, sTilt + hTilt);

    const spineMid: Vec2 = { x: pelvisPos.x + spineMidOffset.x, y: pelvisPos.y + spineMidOffset.y };
    const chest: Vec2 = { x: pelvisPos.x + chestOffset.x, y: pelvisPos.y + chestOffset.y };
    const neck: Vec2 = { x: chest.x + neckOffset.x, y: chest.y + neckOffset.y };
    const head: Vec2 = { x: neck.x + headOffset.x, y: neck.y + headOffset.y };

    const cosYaw = Math.cos(yaw);
    const isBackFacing = cosYaw < 0;
    const yawScaleX = Math.max(0.24, Math.abs(cosYaw));
    const shoulderSpan = 35 * yawScaleX;
    const lShoulderOff = rotateOffset(-shoulderSpan, 5 + lShLift, sTilt);
    const rShoulderOff = rotateOffset(shoulderSpan, 5 + rShLift, sTilt);
    const lShoulder: Vec2 = { x: chest.x + lShoulderOff.x, y: chest.y + lShoulderOff.y };
    const rShoulder: Vec2 = { x: chest.x + rShoulderOff.x, y: chest.y + rShoulderOff.y };

    // 2-Bone Arm IK (Shoulder -> Elbow -> Wrist) with outward natural elbow bends
    const lArmIK = solveTwoBoneIK(
      lShoulder,
      { x: chest.x + lwx * 1.32, y: chest.y + lwy * 1.28 },
      42,
      40,
      1
    );
    const rArmIK = solveTwoBoneIK(
      rShoulder,
      { x: chest.x + rwx * 1.32, y: chest.y + rwy * 1.28 },
      42,
      40,
      -1
    );

    // 2-Bone Leg & Grounded Foot Placement IK (Hip -> Knee -> Foot on floorY)
    // Hips rock up/down with hRock (matak)
    const hipSpan = 16 * yawScaleX;
    const hipRockDy = hRock * 14;
    const lHip: Vec2 = { x: pelvisPos.x - hipSpan, y: pelvisPos.y + 6 - hipRockDy };
    const rHip: Vec2 = { x: pelvisPos.x + hipSpan, y: pelvisPos.y + 6 + hipRockDy };

    const groundedLFoot = groundFootTarget(
      this.anchorX + px * 0.75 + lfx * 1.25,
      this.floorY + lfy * 1.2,
      this.floorY
    );
    const groundedRFoot = groundFootTarget(
      this.anchorX + px * 0.75 + rfx * 1.25,
      this.floorY + rfy * 1.2,
      this.floorY
    );

    const lLegIK = solveTwoBoneIK(lHip, groundedLFoot, 58, 58, 1);
    const rLegIK = solveTwoBoneIK(rHip, groundedRFoot, 58, 58, -1);

    const crossbarCenter: Vec2 = {
      x: this.anchorX + px * 0.3,
      y: Math.max(18, Math.min(80, 44 - (strLen - 1.0) * 32 + py * 0.35)),
    };

    // Real puppeteer string physics: taut (sag ~ 0) when pulling upward, slack/curved when limb drops
    const lStringSag = Math.max(0.5, Math.min(14, (lwy + 18) * 0.16));
    const rStringSag = Math.max(0.5, Math.min(14, (rwy + 18) * 0.16));
    const headStringSag = Math.max(0.5, Math.min(9, 2.5 + py * 0.18));

    return {
      role: this.role,
      anchorX: this.anchorX,
      floorY: this.floorY,
      crossbarCenter,
      crossbarTilt: cTilt,
      pelvis: pelvisPos,
      hipTilt: hRock,
      kamar: kamarPos,
      spineMid,
      chest,
      neck,
      head,
      headTilt: sTilt + hTilt,
      headNod: hNod,
      yawScaleX,
      isBackFacing,
      skirtFlare: sFlare,
      skirtSwing: sSwing,
      jawOpen: jaw,
      eyeGazeX: gazeX,
      eyeGazeY: gazeY,
      browLift: brow,
      smileAmount: smile,
      lShoulder,
      rShoulder,
      lArmIK,
      rArmIK,
      lHip,
      rHip,
      lLegIK,
      rLegIK,
      pelvisHeightAboveFloor: Math.max(0, restingPelvisY - pelvisPos.y),
      lStringSag,
      rStringSag,
      headStringSag,
    };
  }
}

export class PuppetAnimationController {
  readonly sutradhar = new SinglePuppetRig("sutradhar", 308, 444);
  readonly nrityangana = new SinglePuppetRig("nrityangana", 592, 444);
  readonly companion = new SinglePuppetRig("nrityangana", 450, 434);

  private localTime = 0;
  private musicPhase = 0;
  private prevBeatHit = false;
  activeDanceInterval = "rest";
  activeState = "idle";

  step(
    dt: number,
    inputs: ControllerInputs
  ): {
    sutradhar: SolvedPuppetSkeleton;
    nrityangana: SolvedPuppetSkeleton;
    companion?: SolvedPuppetSkeleton;
  } {
    this.localTime += dt;

    let state: string = inputs.activeCue;
    if (state === "idle" || state === "chat") {
      if (inputs.isListening) state = "listening";
      else if (inputs.isMusicPlaying) state = "folk-dance";
      else if (inputs.isSpeaking) state = "speaking";
      else if (inputs.isThinking) state = "thinking";
      else state = "idle";
    }
    this.activeState = state;

    if (inputs.isMusicPlaying) {
      const rhythmRate = 7.4 + inputs.beatEnergy * 5.2;
      this.musicPhase += dt * rhythmRate;
      if (inputs.isBeatHit && !this.prevBeatHit) {
        this.sutradhar.applyBeatImpulse(inputs.beatEnergy);
        this.nrityangana.applyBeatImpulse(inputs.beatEnergy);
      }
    }
    this.prevBeatHit = inputs.isBeatHit;

    const useBackend =
      !inputs.isMusicPlaying &&
      inputs.backendRigFrame !== null &&
      inputs.backendFrameAgeMs < 400;

    let sutradharTarget: PuppetPosePacket;
    let nrityanganaTarget: PuppetPosePacket;
    const phase = inputs.isMusicPlaying ? this.musicPhase : this.localTime * 5.6;

    if (useBackend && inputs.backendRigFrame) {
      this.activeDanceInterval = inputs.backendRigFrame.dance_interval;
      sutradharTarget = { ...inputs.backendRigFrame.puppets.sutradhar };
      nrityanganaTarget = { ...inputs.backendRigFrame.puppets.nrityangana };
    } else {
      this.activeDanceInterval = inputs.isMusicPlaying ? "audio-beat-sync" : state;
      sutradharTarget = this.buildProceduralPose("sutradhar", state, phase, inputs);
      nrityanganaTarget = this.buildProceduralPose("nrityangana", state, phase, inputs);
    }

    const sutradharExpr = this.buildExpressiveOffsets("sutradhar", state, phase, inputs);
    const nrityanganaExpr = this.buildExpressiveOffsets("nrityangana", state, phase, inputs);

    // Direct 60 FPS User Finger Puppeteering Overlay (MediaPipe Hands live control!)
    const fc = inputs.fingerControl;
    if (fc && fc.active) {
      this.activeDanceInterval = "finger-rassi-live";
      this.applyFingerControl(sutradharTarget, sutradharExpr, fc, 1);
      this.applyFingerControl(nrityanganaTarget, nrityanganaExpr, fc, -1);
    }

    // Continuous lip-sync & expressive head/face animation whenever TTS is talking
    if (inputs.isSpeaking) {
      const speechJaw = 0.34 + 0.62 * Math.abs(Math.sin(this.localTime * 11.5));
      const speechNod = 0.07 * Math.sin(this.localTime * 5.2);
      sutradharTarget.jaw_open = Math.max(sutradharTarget.jaw_open, speechJaw);
      sutradharTarget.head_nod += speechNod;
      sutradharExpr.browLift = Math.max(sutradharExpr.browLift, 1.8 + 1.4 * Math.sin(this.localTime * 4.5));
      sutradharExpr.smileAmount = 0.8;
      nrityanganaTarget.jaw_open = Math.max(nrityanganaTarget.jaw_open, speechJaw * 0.35);
    }

    const sp = inputs.stagePhysics ?? null;
    const showCompanion = Boolean(
      sp?.enableGroupSync || sp?.stageKey === "marwar-lore"
    );

    const solved: {
      sutradhar: SolvedPuppetSkeleton;
      nrityangana: SolvedPuppetSkeleton;
      companion?: SolvedPuppetSkeleton;
    } = {
      sutradhar: this.sutradhar.stepAndSolve(sutradharTarget, sutradharExpr, dt, sp),
      nrityangana: this.nrityangana.stepAndSolve(nrityanganaTarget, nrityanganaExpr, dt, sp),
    };

    if (showCompanion) {
      const compTarget = this.buildProceduralPose("nrityangana", state, phase + 1.15, inputs);
      const compExpr = this.buildExpressiveOffsets("nrityangana", state, phase + 1.15, inputs);
      solved.companion = this.companion.stepAndSolve(compTarget, compExpr, dt, sp);
    }

    return solved;
  }

  private applyFingerControl(
    pose: PuppetPosePacket,
    expr: ExpressiveOffsets,
    fc: FingerPuppetControl,
    sign: 1 | -1
  ): void {
    pose.crossbar_tilt = fc.crossbarTilt * 0.85;
    pose.pelvis[1] = Math.min(pose.pelvis[1], -fc.bodyLift * 26);
    pose.pelvis[0] = pose.pelvis[0] * 0.4 + fc.kamarSway * 16;
    pose.spine_tilt = pose.spine_tilt * 0.4 + fc.kamarSway * 0.16;
    pose.head_tilt = pose.head_tilt * 0.4 + fc.headTilt;
    pose.skirt_flare = Math.max(pose.skirt_flare, fc.bodyLift * 0.38 + Math.abs(fc.kamarSway) * 0.22);

    // Left and right rassi strings lift hands directly according to finger pull
    const lPull = sign === 1 ? fc.lFingerPull : fc.rFingerPull;
    const rPull = sign === 1 ? fc.rFingerPull : fc.lFingerPull;
    pose.l_wrist = [
      -34 - lPull * 24 + fc.kamarSway * 6,
      40 - lPull * 66,
    ];
    pose.r_wrist = [
      34 + rPull * 24 + fc.kamarSway * 6,
      40 - rPull * 66,
    ];

    // Kamar, hips & shoulders react directly to user's hand tilt and sway
    expr.hipTilt = fc.kamarSway * 0.26 * sign + fc.crossbarTilt * 0.22;
    expr.kamarX = fc.kamarSway * 9;
    expr.lShoulderLift = -lPull * 9;
    expr.rShoulderLift = -rPull * 9;
    expr.eyeGazeX = fc.kamarSway * 2.2;
    expr.eyeGazeY = -fc.bodyLift * 1.6;
    expr.browLift = 1.4 + fc.bodyLift * 1.6;
  }

  private buildExpressiveOffsets(
    role: PuppetRole,
    state: string,
    phaseRad: number,
    inputs: ControllerInputs
  ): ExpressiveOffsets {
    const p = phaseRad + (role === "nrityangana" ? Math.PI * 0.85 : 0);
    const sign = role === "nrityangana" ? -1 : 1;
    const beatBoost = inputs.isMusicPlaying ? 1 + inputs.beatEnergy * 0.8 : 1;

    if (state === "folk-dance") {
      // Classic Rajasthani Kamar Matak (hip rock + opposing waist shift + shoulder thumka)
      return {
        hipTilt: 0.28 * Math.sin(p) * beatBoost,
        kamarX: -10 * Math.sin(p) * beatBoost,
        lShoulderLift: -7 * Math.max(0, Math.sin(p * 2)),
        rShoulderLift: -7 * Math.max(0, -Math.sin(p * 2)),
        eyeGazeX: 2.0 * Math.sin(p),
        eyeGazeY: -0.6 * Math.abs(Math.sin(p)),
        browLift: 1.5 + 1.1 * Math.abs(Math.sin(p * 2)),
        smileAmount: 0.92,
      };
    }

    if (state === "speaking") {
      return {
        hipTilt: 0.09 * Math.sin(p * 0.9),
        kamarX: 4 * Math.sin(p * 0.9),
        lShoulderLift: -4 * Math.max(0, Math.sin(p * 1.5)),
        rShoulderLift: -3 * Math.max(0, Math.cos(p * 1.4)),
        eyeGazeX: role === "sutradhar" ? 0.8 * Math.sin(p * 0.7) : -1.8, // partner glances warmly at Sutradhar
        eyeGazeY: 0.2 * Math.sin(p * 1.2),
        browLift: 1.6 + 1.2 * Math.abs(Math.sin(p * 1.8)),
        smileAmount: 0.75,
      };
    }

    if (state === "thinking") {
      return {
        hipTilt: 0.06 * Math.sin(p * 0.5),
        kamarX: 3 * Math.sin(p * 0.5),
        lShoulderLift: -2,
        rShoulderLift: -5 * Math.abs(Math.sin(p * 0.7)),
        eyeGazeX: 2.3 * sign,
        eyeGazeY: -2.0,
        browLift: 2.2,
        smileAmount: 0.25,
      };
    }

    if (state === "listening") {
      return {
        hipTilt: -0.08 * sign,
        kamarX: -3 * sign,
        lShoulderLift: -2.5,
        rShoulderLift: -2.5,
        eyeGazeX: 0,
        eyeGazeY: -0.5,
        browLift: 2.4,
        smileAmount: 0.65,
      };
    }

    if (state === "namaste") {
      return {
        hipTilt: 0,
        kamarX: 0,
        lShoulderLift: 3,
        rShoulderLift: 3,
        eyeGazeX: 0,
        eyeGazeY: 1.2,
        browLift: 0.6,
        smileAmount: 0.85,
      };
    }

    if (state === "wave" || state === "spin") {
      return {
        hipTilt: 0.16 * Math.sin(p * 1.4),
        kamarX: -6 * Math.sin(p * 1.4),
        lShoulderLift: -6 * Math.abs(Math.sin(p * 1.6)),
        rShoulderLift: -3 * Math.abs(Math.cos(p * 1.6)),
        eyeGazeX: 1.4 * Math.sin(p),
        eyeGazeY: -0.4,
        browLift: 1.4,
        smileAmount: 0.9,
      };
    }

    // Gentle living idle breathing & subtle weight shift
    return {
      hipTilt: 0.045 * Math.sin(p * 0.55),
      kamarX: 2.2 * Math.sin(p * 0.55),
      lShoulderLift: -1.5 * Math.sin(p * 0.65),
      rShoulderLift: -1.5 * Math.sin(p * 0.65),
      eyeGazeX: 1.2 * Math.sin(p * 0.35),
      eyeGazeY: 0,
      browLift: 0.4 * Math.sin(p * 0.4),
      smileAmount: 0.6,
    };
  }

  private buildProceduralPose(
    role: PuppetRole,
    state: string,
    phaseRad: number,
    inputs: ControllerInputs
  ): PuppetPosePacket {
    const p = phaseRad + (role === "nrityangana" ? Math.PI * 0.85 : 0);
    const sign = role === "nrityangana" ? -1 : 1;
    const beatBoost = inputs.isMusicPlaying ? 1 + inputs.beatEnergy * 0.75 : 1;
    const treble = inputs.isMusicPlaying ? inputs.trebleEnergy : 0.25;

    let px = 0;
    let py = 0;
    let spineTilt = 0;
    let headTilt = 0;
    let headNod = 0;
    let yawPhase = 0;
    let crossbarTilt = 0;
    let skirtFlare = 0;
    let jawOpen = 0;
    let lWrist: [number, number] = [-22, 58];
    let rWrist: [number, number] = [22, 58];
    let lFoot: [number, number] = [-20, 0];
    let rFoot: [number, number] = [20, 0];

    // Asymmetric snap-up / float-down puppeteer jhatka curve (crisp Rajasthani wrist flicks)
    const jhatka = (t: number) => Math.pow(Math.max(0, Math.sin(t)), 0.34);

    if (state === "idle") {
      py = -3.2 * jhatka(p * 0.85);
      spineTilt = 0.04 * Math.sin(p * 0.65);
      headTilt = 0.08 * Math.cos(p * 0.6);
      // Softly draped cloth arms with lively string micro-twitches
      lWrist = [-22 + 4 * Math.sin(p), 54 - 5 * jhatka(p * 0.9)];
      rWrist = [22 - 4 * Math.sin(p), 54 - 5 * jhatka(p * 0.9 + 1.4)];
    } else if (state === "listening") {
      py = 5;
      spineTilt = -0.09 * sign;
      headTilt = -0.18 * sign;
      headNod = 0.08 * Math.sin(p * 1.4);
      lWrist = role === "sutradhar" ? [-18, 22] : [-23, 52];
      rWrist = [23, 46];
    } else if (state === "thinking") {
      py = -5 * jhatka(p);
      spineTilt = 0.06 * Math.sin(p * 0.9);
      headTilt = 0.18 * Math.sin(p * 0.85);
      // Hand brought up near chin by string pull while other drapes
      lWrist = [-22, 54];
      rWrist = [11, -12 + 5 * Math.sin(p * 1.3)];
    } else if (state === "speaking") {
      const lSnap = jhatka(p * 1.9);
      const rSnap = jhatka(p * 1.9 + Math.PI);
      py = -8 * jhatka(p * 1.8);
      spineTilt = 0.09 * Math.sin(p * 1.2);
      headTilt = 0.15 * Math.sin(p * 1.5);
      headNod = 0.14 * Math.sin(p * 2.8);
      jawOpen = 0.36 + 0.60 * Math.abs(Math.sin(p * 3.5));
      lWrist = [-34 - 16 * lSnap, 48 - 58 * lSnap];
      rWrist = [34 + 16 * rSnap, 48 - 50 * rSnap];
      crossbarTilt = 0.12 * (lSnap - rSnap);
    } else if (state === "namaste") {
      py = 11 + 2.5 * Math.sin(p * 0.8);
      spineTilt = 0.05 * Math.sin(p * 0.6);
      headNod = 0.24 + 0.05 * Math.sin(p * 0.9);
      lWrist = [-4, 12];
      rWrist = [4, 12];
      lFoot = [-16, 0];
      rFoot = [16, 0];
    } else if (state === "wave") {
      const waveSnap = jhatka(p * 2.4);
      py = -14 * jhatka(p * 1.8);
      px = 7 * Math.sin(p * 1.2);
      spineTilt = 0.11 * Math.sin(p * 1.2);
      headTilt = -0.11 * Math.sin(p * 1.2);
      lWrist = [-42 + 16 * Math.sin(p * 2.8), -12 - 38 * waveSnap];
      rWrist = [24, 52];
      crossbarTilt = -0.15 * waveSnap;
    } else if (state === "spin") {
      py = -18 * jhatka(p * 1.8);
      yawPhase = (p * 1.55) % (Math.PI * 2);
      skirtFlare = 0.42 + 0.16 * Math.abs(Math.sin(p * 2.4));
      lWrist = [-54 * Math.cos(yawPhase), 10 - 16 * Math.sin(p * 1.4)];
      rWrist = [54 * Math.cos(yawPhase), 10 + 16 * Math.sin(p * 1.4)];
      lFoot = [-24, -12 * jhatka(p * 2.4)];
      rFoot = [24, -12 * jhatka(p * 2.4 + Math.PI)];
      crossbarTilt = 0.18 * Math.sin(p * 2.4);
    } else if (state === "folk-dance") {
      const hop = jhatka(p * 2.3);
      const lSnap = jhatka(p * 2.3);
      const rSnap = jhatka(p * 2.3 + Math.PI);
      py = -32 * hop * beatBoost;
      px = 16 * Math.sin(p * 1.15) * (1 + treble * 0.4);
      spineTilt = 0.18 * Math.sin(p * 1.15) * beatBoost;
      // Snappy Rajasthani neck-jhatka
      headTilt = -0.20 * Math.sin(p * 1.15) + 0.10 * (lSnap - rSnap);
      headNod = 0.12 * Math.cos(p * 2.3);
      skirtFlare = 0.32 + 0.26 * hop + treble * 0.22;
      // Classic alternating fast Kathputli string-jerk arms (one snaps high, other drops)
      lWrist = [
        -32 - 26 * lSnap * beatBoost,
        50 - 78 * lSnap * beatBoost,
      ];
      rWrist = [
        32 + 26 * rSnap * beatBoost,
        50 - 78 * rSnap * beatBoost,
      ];
      lFoot = [-22 + 9 * Math.sin(p), -22 * lSnap * beatBoost];
      rFoot = [22 + 9 * Math.sin(p), -22 * rSnap * beatBoost];
      crossbarTilt = 0.26 * (rSnap - lSnap);
    }

    return {
      pelvis: [px, py],
      spine_tilt: spineTilt,
      head_tilt: headTilt,
      head_nod: headNod,
      yaw_phase: yawPhase,
      crossbar_tilt: crossbarTilt,
      skirt_flare: skirtFlare,
      jaw_open: jawOpen,
      l_wrist: lWrist,
      r_wrist: rWrist,
      l_foot: lFoot,
      r_foot: rFoot,
    };
  }
}

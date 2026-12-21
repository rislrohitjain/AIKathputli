import { PuppetPalette } from "../services/heritage-stage.service";
import { Vec2 } from "./ik-solver";
import { SolvedPuppetSkeleton } from "./skeletal-rig";

export const STAGE_LOGICAL_WIDTH = 900;
export const STAGE_LOGICAL_HEIGHT = 540;

export interface StageRenderOptions {
  spotlightEnabled: boolean;
  stageKey: string;
  accentHex: string;
  palette?: PuppetPalette;
  companion?: SolvedPuppetSkeleton;
}

export function renderKathputliStage(
  ctx: CanvasRenderingContext2D,
  sutradhar: SolvedPuppetSkeleton,
  nrityangana: SolvedPuppetSkeleton,
  timeSec: number,
  showRigOverlay: boolean,
  options?: StageRenderOptions
): void {
  ctx.save();
  drawJaipurBackdrop(ctx, timeSec, options);

  // Render optional 3rd synchronized Kathputli in center background (Shilpgram Ghoomar / Mehrangarh Court)
  if (options?.companion) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.translate(450, 434);
    ctx.scale(0.84, 0.84);
    ctx.translate(-450, -434);
    drawFloorShadow(ctx, options.companion);
    drawPuppet(ctx, options.companion, timeSec, options.palette);
    ctx.restore();
  }

  drawFloorShadow(ctx, sutradhar);
  drawFloorShadow(ctx, nrityangana);

  drawPuppet(ctx, sutradhar, timeSec, options?.palette);
  drawPuppet(ctx, nrityangana, timeSec, options?.palette);

  if (options?.spotlightEnabled) {
    drawDynamicSpotlight(ctx, timeSec, options.accentHex);
  }

  drawToranaFrame(ctx);

  if (showRigOverlay) {
    drawSkeletonOverlay(ctx, sutradhar);
    drawSkeletonOverlay(ctx, nrityangana);
    if (options?.companion) {
      drawSkeletonOverlay(ctx, options.companion);
    }
  }
  ctx.restore();
}

function drawJaipurBackdrop(
  ctx: CanvasRenderingContext2D,
  t: number,
  options?: StageRenderOptions
): void {
  const w = STAGE_LOGICAL_WIDTH;
  const h = STAGE_LOGICAL_HEIGHT;
  const stageKey = options?.stageKey ?? "live-stage";

  // Heritage Stage Ambient Sky Palette
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (stageKey === "marwar-lore" || stageKey === "micro-gesture") {
    sky.addColorStop(0, "#090D1C");
    sky.addColorStop(0.5, "#1E1633");
    sky.addColorStop(1, "#180812");
  } else if (stageKey === "telemetry-spotlight") {
    sky.addColorStop(0, "#0B1120");
    sky.addColorStop(0.5, "#1C1426");
    sky.addColorStop(1, "#110812");
  } else if (stageKey === "royal-theme") {
    sky.addColorStop(0, "#19070D");
    sky.addColorStop(0.5, "#421523");
    sky.addColorStop(1, "#220A12");
  } else {
    sky.addColorStop(0, "#120409");
    sky.addColorStop(0.5, "#310E1A");
    sky.addColorStop(1, "#1D070F");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Warm Overhead Stage Spotlight Cone
  const spot = ctx.createRadialGradient(450, 260, 30, 450, 270, 430);
  spot.addColorStop(0, options?.spotlightEnabled ? "rgba(245, 158, 11, 0.36)" : "rgba(245, 158, 11, 0.16)");
  spot.addColorStop(0.48, "rgba(217, 119, 6, 0.12)");
  spot.addColorStop(1, "rgba(29, 7, 15, 0)");
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);

  // Soft Twilight Stars & Floating Stage Dust Motes
  const stars = [
    [150, 88, 1.4],
    [245, 62, 1.1],
    [380, 96, 1.3],
    [525, 66, 1.5],
    [660, 88, 1.2],
    [748, 62, 1.4],
  ];
  for (let i = 0; i < stars.length; i += 1) {
    const [sx, sy, sr] = stars[i];
    const alpha = 0.32 + 0.28 * Math.sin(t * 2.0 + i);
    ctx.fillStyle = `rgba(255, 253, 249, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hawa Mahal Jharokha Palace Silhouette
  ctx.fillStyle = "#260A14";
  ctx.strokeStyle = "rgba(212, 154, 58, 0.22)";
  ctx.lineWidth = 1;
  const towers = [
    [96, 260, 144, 222, 192],
    [204, 238, 262, 198, 320],
    [580, 238, 638, 198, 696],
    [708, 260, 756, 222, 804],
  ];
  for (const [x1, y1, xm, ym, x2] of towers) {
    ctx.beginPath();
    ctx.moveTo(x1, 396);
    ctx.lineTo(x1, y1);
    ctx.lineTo(xm, ym);
    ctx.lineTo(x2, y1);
    ctx.lineTo(x2, 396);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillRect(330, 252, 240, 144);
  ctx.strokeRect(330, 252, 240, 144);
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(245,158,11,0.14)" : "rgba(245,158,11,0.22)";
    ctx.beginPath();
    ctx.roundRect(360 + i * 45, 278, 24, 34, 12);
    ctx.fill();
  }

  // Traditional Pleated Crimson Kathputli Theatre Curtains
  const curtainL = ctx.createLinearGradient(58, 0, 134, 0);
  curtainL.addColorStop(0, "#3D0414");
  curtainL.addColorStop(0.5, "#881337");
  curtainL.addColorStop(1, "#450618");
  ctx.fillStyle = curtainL;
  ctx.strokeStyle = "rgba(212, 154, 58, 0.48)";
  ctx.beginPath();
  ctx.moveTo(58, 92);
  ctx.quadraticCurveTo(132, 225, 88, 396);
  ctx.lineTo(58, 396);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(842, 92);
  ctx.quadraticCurveTo(768, 225, 812, 396);
  ctx.lineTo(842, 396);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Makrana Marble Floor + Traditional Embroidered Dari Carpet Takht
  const floorGrad = ctx.createLinearGradient(0, 394, 0, 540);
  floorGrad.addColorStop(0, "#3B1220");
  floorGrad.addColorStop(1, "#1D070E");
  ctx.fillStyle = floorGrad;
  ctx.strokeStyle = "rgba(212, 154, 58, 0.55)";
  ctx.beginPath();
  ctx.moveTo(40, 394);
  ctx.lineTo(860, 394);
  ctx.lineTo(900, 540);
  ctx.lineTo(0, 540);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Woven Dari Carpet
  const dariGrad = ctx.createLinearGradient(0, 408, 0, 526);
  dariGrad.addColorStop(0, "#5B182C");
  dariGrad.addColorStop(1, "#3A0E1B");
  ctx.fillStyle = dariGrad;
  ctx.strokeStyle = "rgba(245, 158, 11, 0.36)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(106, 408);
  ctx.lineTo(794, 408);
  ctx.lineTo(840, 528);
  ctx.lineTo(60, 528);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Warm Stage Floor Halo
  ctx.fillStyle = "rgba(245, 158, 11, 0.16)";
  ctx.beginPath();
  ctx.ellipse(450, 448, 325, 36, 0, 0, Math.PI * 2);
  ctx.fill();

  drawDiya(ctx, 138, 392, t);
  drawDiya(ctx, 762, 392, t + 1.2);
}

function drawDynamicSpotlight(
  ctx: CanvasRenderingContext2D,
  t: number,
  accentHex: string
): void {
  ctx.save();
  const swayX = 450 + Math.sin(t * 0.9) * 38;
  const beam = ctx.createLinearGradient(450, 20, swayX, 460);
  beam.addColorStop(0, "rgba(253, 230, 138, 0.18)");
  beam.addColorStop(0.65, "rgba(245, 158, 11, 0.08)");
  beam.addColorStop(1, "rgba(245, 158, 11, 0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(410, 20);
  ctx.lineTo(490, 20);
  ctx.lineTo(swayX + 225, 455);
  ctx.lineTo(swayX - 225, 455);
  ctx.closePath();
  ctx.fill();

  // Accent rim ring on floor
  ctx.strokeStyle = accentHex;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(swayX, 448, 225, 24, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawDiya(ctx: CanvasRenderingContext2D, x: number, y: number, t: number): void {
  ctx.save();
  ctx.translate(x, y);
  const halo = ctx.createRadialGradient(0, -2, 2, 0, -2, 32);
  halo.addColorStop(0, "rgba(245, 158, 11, 0.42)");
  halo.addColorStop(1, "rgba(245, 158, 11, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -2, 32, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#D97706";
  ctx.beginPath();
  ctx.moveTo(-12, 6);
  ctx.quadraticCurveTo(0, 16, 12, 6);
  ctx.closePath();
  ctx.fill();

  const flicker = 1 + 0.14 * Math.sin(t * 9.5);
  ctx.scale(1, flicker);
  ctx.fillStyle = "#F59E0B";
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.quadraticCurveTo(6, -1, 0, 6);
  ctx.quadraticCurveTo(-6, -1, 0, -11);
  ctx.fill();
  ctx.restore();
}

function drawToranaFrame(ctx: CanvasRenderingContext2D): void {
  const marble = ctx.createLinearGradient(0, 0, 0, 540);
  marble.addColorStop(0, "rgba(255, 253, 249, 0.16)");
  marble.addColorStop(1, "rgba(74, 24, 40, 0.94)");

  const gold = ctx.createLinearGradient(0, 0, 900, 0);
  gold.addColorStop(0, "#B4761F");
  gold.addColorStop(0.5, "#FDE68A");
  gold.addColorStop(1, "#D49A3A");

  ctx.fillStyle = marble;
  ctx.strokeStyle = gold;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(900, 0);
  ctx.lineTo(900, 540);
  ctx.lineTo(842, 540);
  ctx.lineTo(842, 155);
  ctx.quadraticCurveTo(842, 95, 775, 90);
  ctx.quadraticCurveTo(690, 82, 650, 48);
  ctx.quadraticCurveTo(550, 95, 450, 36);
  ctx.quadraticCurveTo(350, 95, 250, 48);
  ctx.quadraticCurveTo(210, 82, 125, 90);
  ctx.quadraticCurveTo(58, 95, 58, 155);
  ctx.lineTo(58, 540);
  ctx.lineTo(0, 540);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Marigold (Genda Phool) Festoons along Torana Arch
  const garlandPoints = [
    [140, 88], [175, 81], [210, 69], [285, 60], [330, 66], [385, 60],
    [515, 60], [570, 66], [615, 60], [690, 69], [725, 81], [760, 88],
  ];
  for (let i = 0; i < garlandPoints.length; i += 1) {
    const [gx, gy] = garlandPoints[i];
    ctx.fillStyle = i % 2 === 0 ? "#F59E0B" : "#EA580C";
    ctx.beginPath();
    ctx.arc(gx, gy, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FDE68A";
    ctx.beginPath();
    ctx.arc(gx - 1.2, gy - 1.2, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Golden Hanging Latkans
  const hangings = [
    [250, 48, 74, 4.5],
    [450, 36, 66, 5.5],
    [650, 48, 74, 4.5],
  ];
  for (const [hx, hy1, hy2, r] of hangings) {
    ctx.strokeStyle = "#D49A3A";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(hx, hy1);
    ctx.lineTo(hx, hy2);
    ctx.stroke();
    ctx.fillStyle = "#F59E0B";
    ctx.beginPath();
    ctx.arc(hx, hy2 + r, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFloorShadow(ctx: CanvasRenderingContext2D, skel: SolvedPuppetSkeleton): void {
  const footMidX = (skel.lLegIK.end.x + skel.rLegIK.end.x) * 0.5;
  const hFactor = Math.max(0.55, 1 - skel.pelvisHeightAboveFloor / 115);
  const rx = 74 * hFactor;
  const ry = 13 * hFactor;
  const alpha = (0.78 * hFactor).toFixed(2);

  ctx.fillStyle = `rgba(12, 2, 6, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(footMidX, skel.floorY + 3, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawRassiRope(ctx: CanvasRenderingContext2D, from: Vec2, to: Vec2, sag = 3.5): void {
  const midX = (from.x + to.x) * 0.5;
  const midY = (from.y + to.y) * 0.5 + sag;

  ctx.strokeStyle = "rgba(245, 230, 200, 0.9)";
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(midX, midY, to.x, to.y);
  ctx.stroke();

  ctx.save();
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = "rgba(146, 64, 14, 0.85)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(midX, midY, to.x, to.y);
  ctx.stroke();
  ctx.restore();
}

function drawKatthaCrossbar(ctx: CanvasRenderingContext2D, skel: SolvedPuppetSkeleton): {
  lHandAnchor: Vec2;
  rHandAnchor: Vec2;
  lShoulderAnchor: Vec2;
  rShoulderAnchor: Vec2;
  headAnchor: Vec2;
} {
  const cx = skel.crossbarCenter.x;
  const cy = skel.crossbarCenter.y;
  const tilt = skel.crossbarTilt;

  const rot = (dx: number): Vec2 => ({
    x: cx + dx * Math.cos(tilt),
    y: cy + dx * Math.sin(tilt),
  });

  const leftEnd = rot(-92);
  const rightEnd = rot(92);
  const lHandAnchor = rot(-78);
  const lShoulderAnchor = rot(-38);
  const headAnchor = rot(0);
  const rShoulderAnchor = rot(38);
  const rHandAnchor = rot(78);

  ctx.lineCap = "round";
  ctx.strokeStyle = "#5C260A";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(leftEnd.x, leftEnd.y);
  ctx.lineTo(rightEnd.x, rightEnd.y);
  ctx.stroke();

  ctx.strokeStyle = "#D49A3A";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(leftEnd.x, leftEnd.y);
  ctx.lineTo(rightEnd.x, rightEnd.y);
  ctx.stroke();

  for (const anchor of [lHandAnchor, lShoulderAnchor, headAnchor, rShoulderAnchor, rHandAnchor]) {
    ctx.fillStyle = "#FDE68A";
    ctx.strokeStyle = "#78350F";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(anchor.x - 3.5, anchor.y - 4.5, 7, 9, 2);
    ctx.fill();
    ctx.stroke();
  }

  return { lHandAnchor, rHandAnchor, lShoulderAnchor, rShoulderAnchor, headAnchor };
}

function drawPuppet(
  ctx: CanvasRenderingContext2D,
  skel: SolvedPuppetSkeleton,
  timeSec: number,
  palette?: PuppetPalette
): void {
  const anchors = drawKatthaCrossbar(ctx, skel);

  // Rear Rassi strings with dynamic taut/slack sag
  drawRassiRope(ctx, anchors.headAnchor, { x: skel.head.x, y: skel.head.y - 44 }, skel.headStringSag);
  drawRassiRope(ctx, anchors.lShoulderAnchor, skel.lShoulder, 3);
  drawRassiRope(ctx, anchors.rShoulderAnchor, skel.rShoulder, 3);

  // Rear Drapery (Leheriya Safa Turban Tail or Flowing Bandhani Odhani Cape)
  drawRearDrapery(ctx, skel);

  // Legless Hollow Bell Skirt Driven by IK Foot Corners + Samosa-Gota Lace + Ghungroo Bells
  drawSkirt(ctx, skel, palette);

  // Stuffed Pinched-Waist Angrakha / Choli Torso + Jewel Necklaces + Fringed Patka Sash
  drawTorso(ctx, skel, palette);

  // Soft Gravity-Draped Stuffed Cloth Sleeves + Chooda Bangles + Carved Finger Hands
  drawArm(ctx, skel.lArmIK.root, skel.lArmIK.joint, skel.lArmIK.end, skel.role, -1);
  drawArm(ctx, skel.rArmIK.root, skel.rArmIK.joint, skel.rArmIK.end, skel.role, 1);

  // Translucent Front Odhani Veil Drape for Nrityangana
  if (skel.role === "nrityangana") {
    drawFrontOdhaniVeil(ctx, skel);
  }

  // Hand-tied Rassi strings (taut when pulling up, curved/slack when resting down)
  drawRassiRope(ctx, anchors.lHandAnchor, skel.lArmIK.end, skel.lStringSag);
  drawRassiRope(ctx, anchors.rHandAnchor, skel.rArmIK.end, skel.rStringSag);

  // Hand-Carved Lacquered Mango-Wood Head
  drawHead(ctx, skel, timeSec);
}

function drawRearDrapery(ctx: CanvasRenderingContext2D, skel: SolvedPuppetSkeleton): void {
  const swing = skel.skirtSwing * 48;
  if (skel.role === "sutradhar") {
    // Flowing Saffron-Crimson Leheriya Safa Tail behind right shoulder
    const tailGrad = ctx.createLinearGradient(skel.head.x + 15, skel.head.y, skel.pelvis.x + 50, skel.pelvis.y + 45);
    tailGrad.addColorStop(0, "#DC2626");
    tailGrad.addColorStop(0.5, "#F59E0B");
    tailGrad.addColorStop(1, "#B91C1C");
    ctx.fillStyle = tailGrad;
    ctx.strokeStyle = "#FDE68A";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(skel.head.x + 22, skel.head.y - 16);
    ctx.quadraticCurveTo(skel.chest.x + 50 + swing * 0.6, skel.chest.y + 24, skel.pelvis.x + 48 + swing, skel.pelvis.y + 38);
    ctx.lineTo(skel.pelvis.x + 26 + swing * 0.85, skel.pelvis.y + 32);
    ctx.quadraticCurveTo(skel.chest.x + 34, skel.chest.y + 12, skel.head.x + 14, skel.head.y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Wide Flowing Crimson Bandhani Odhani Cape behind shoulders & arms
    const grad = ctx.createLinearGradient(skel.chest.x - 58, skel.head.y, skel.chest.x + 58, skel.pelvis.y + 44);
    grad.addColorStop(0, "rgba(159, 18, 57, 0.94)");
    grad.addColorStop(0.55, "rgba(190, 18, 60, 0.88)");
    grad.addColorStop(1, "rgba(127, 29, 29, 0.92)");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "#FDE68A";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(skel.head.x - 30, skel.head.y - 14);
    ctx.quadraticCurveTo(skel.head.x, skel.head.y - 42, skel.head.x + 30, skel.head.y - 14);
    ctx.quadraticCurveTo(skel.chest.x + 62 + swing * 0.6, skel.chest.y + 36, skel.pelvis.x + 58 + swing, skel.pelvis.y + 40);
    ctx.quadraticCurveTo(skel.pelvis.x + swing * 0.5, skel.pelvis.y + 52, skel.pelvis.x - 58 + swing, skel.pelvis.y + 40);
    ctx.quadraticCurveTo(skel.chest.x - 62 + swing * 0.6, skel.chest.y + 36, skel.head.x - 30, skel.head.y - 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawFrontOdhaniVeil(ctx: CanvasRenderingContext2D, skel: SolvedPuppetSkeleton): void {
  const swing = skel.skirtSwing * 30;
  // Sheer diagonal Odhani pallu pinned across torso to left wrist
  ctx.save();
  ctx.fillStyle = "rgba(225, 29, 72, 0.34)";
  ctx.strokeStyle = "rgba(253, 230, 138, 0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(skel.lShoulder.x + 4, skel.lShoulder.y - 4);
  ctx.quadraticCurveTo(skel.chest.x + 8, skel.chest.y + 24, skel.pelvis.x + 28 * skel.yawScaleX, skel.pelvis.y + 10);
  ctx.lineTo(skel.pelvis.x + 14 * skel.yawScaleX + swing * 0.4, skel.pelvis.y + 46);
  ctx.quadraticCurveTo(skel.chest.x - 16, skel.pelvis.y + 16, skel.lShoulder.x - 6, skel.lShoulder.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Twinkling gold mukesh dots on sheer pallu
  ctx.fillStyle = "#FDE68A";
  for (const [mx, my] of [
    [skel.chest.x - 6, skel.chest.y + 22],
    [skel.chest.x + 8, skel.chest.y + 36],
    [skel.pelvis.x + 12, skel.pelvis.y + 18],
  ]) {
    ctx.beginPath();
    ctx.arc(mx, my, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGroundedMojari(
  ctx: CanvasRenderingContext2D,
  foot: Vec2,
  isMale: boolean,
  side: -1 | 1
): void {
  ctx.save();
  ctx.translate(foot.x, foot.y);

  // Ghungroo brass bells cluster
  ctx.fillStyle = "#F59E0B";
  ctx.strokeStyle = "#78350F";
  ctx.lineWidth = 0.8;
  for (const gx of [-4, 0, 4]) {
    ctx.beginPath();
    ctx.arc(gx, -6, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Embroidered Mojari
  ctx.fillStyle = isMale ? "#92400E" : "#BE123C";
  ctx.strokeStyle = "#FDE68A";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(side * 2, 0, 12, 5.2, side * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Curled mojari toe
  ctx.beginPath();
  ctx.moveTo(side * 11, 0);
  ctx.quadraticCurveTo(side * 17, -6, side * 13, -9);
  ctx.stroke();
  ctx.restore();
}

function drawSkirt(
  ctx: CanvasRenderingContext2D,
  skel: SolvedPuppetSkeleton,
  palette?: PuppetPalette
): void {
  const isMale = skel.role === "sutradhar";
  const waistY = skel.pelvis.y - 4;
  const hipTiltDy = skel.hipTilt * 14;
  const baseHemY = Math.min(skel.floorY - 4, skel.pelvis.y + 104);
  const footSpread = Math.abs(skel.lLegIK.end.x - skel.rLegIK.end.x) * 0.36;
  const halfTop = 30 * skel.yawScaleX;
  const halfBot = (70 + footSpread + skel.skirtFlare * 38) * Math.max(0.5, skel.yawScaleX);
  const cx = skel.pelvis.x;
  const hemShift = skel.skirtSwing * 56;

  // IK-driven left & right hem corner lift (real legless Kathputli stepping & kicking skirt!)
  const lLift = Math.max(0, skel.floorY - skel.lLegIK.end.y) * 0.65;
  const rLift = Math.max(0, skel.floorY - skel.rLegIK.end.y) * 0.65;
  const leftCornerX = cx - halfBot + hemShift;
  const rightCornerX = cx + halfBot + hemShift;
  const leftCornerY = baseHemY + hipTiltDy * 0.3 - lLift;
  const rightCornerY = baseHemY - hipTiltDy * 0.3 - rLift;
  const midHemY = (leftCornerY + rightCornerY) * 0.5 + 14;

  // Dark Inner Hollow Bell Cavity (Visible When Skirt Lifts During Jump/Step)
  ctx.fillStyle = "#17050C";
  ctx.beginPath();
  ctx.moveTo(leftCornerX + 4, leftCornerY);
  ctx.quadraticCurveTo(cx + hemShift, midHemY - 12, rightCornerX - 4, rightCornerY);
  ctx.quadraticCurveTo(cx + hemShift, midHemY + 6, leftCornerX + 4, leftCornerY);
  ctx.closePath();
  ctx.fill();

  // Subtle tucked Mojari tips peeking ONLY at the skirt hem edge when stepping
  if (lLift > 3 || skel.pelvisHeightAboveFloor > 5) {
    drawGroundedMojari(ctx, { x: leftCornerX + 26, y: leftCornerY + 4 }, isMale, -1);
  }
  if (rLift > 3 || skel.pelvisHeightAboveFloor > 5) {
    drawGroundedMojari(ctx, { x: rightCornerX - 26, y: rightCornerY + 4 }, isMale, 1);
  }

  // Scalloped Ivory Cotton Underskirt (Ghagra Lining) Peeking at Bottom
  ctx.fillStyle = "#FFFDF9";
  ctx.strokeStyle = "#D49A3A";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(leftCornerX + 5, leftCornerY - 2);
  for (let i = -4; i <= 4; i += 1) {
    const u = (i + 4) / 8;
    const sx = leftCornerX + 5 + u * (rightCornerX - leftCornerX - 10);
    const arcY = (1 - u) * leftCornerY + u * rightCornerY + Math.sin(u * Math.PI) * 10;
    const sy = arcY + 9 - (i % 2 === 0 ? 4 : 0);
    ctx.lineTo(sx, sy);
  }
  ctx.lineTo(rightCornerX - 5, rightCornerY - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Kalidar Multi-Panel Skirt Base (Top Waistband Rocks with Hips, Bottom Follows IK Steps)
  const grad = ctx.createLinearGradient(leftCornerX, waistY, rightCornerX, waistY);
  if (palette && palette.id !== "jaipur-crimson") {
    grad.addColorStop(0, palette.secondary);
    grad.addColorStop(0.5, palette.primary);
    grad.addColorStop(1, palette.secondary);
  } else if (isMale) {
    grad.addColorStop(0, "#430517");
    grad.addColorStop(0.22, "#881337");
    grad.addColorStop(0.5, "#BE185D");
    grad.addColorStop(0.78, "#881337");
    grad.addColorStop(1, "#3B0414");
  } else {
    grad.addColorStop(0, "#5C0814");
    grad.addColorStop(0.22, "#DC2626");
    grad.addColorStop(0.5, "#E11D48");
    grad.addColorStop(0.78, "#B91C1C");
    grad.addColorStop(1, "#520711");
  }

  ctx.fillStyle = grad;
  ctx.strokeStyle = "#F59E0B";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cx - halfTop, waistY - hipTiltDy);
  ctx.lineTo(cx + halfTop, waistY + hipTiltDy);
  ctx.quadraticCurveTo(cx + halfTop * 1.18 + hemShift * 0.4, (waistY + rightCornerY) * 0.5, rightCornerX, rightCornerY);
  ctx.quadraticCurveTo(cx + hemShift, midHemY, leftCornerX, leftCornerY);
  ctx.quadraticCurveTo(cx - halfTop * 1.18 + hemShift * 0.4, (waistY + leftCornerY) * 0.5, cx - halfTop, waistY - hipTiltDy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const hemY = (leftCornerY + rightCornerY) * 0.5;

  // 9 Accordion Pleat Folds & Zari Kali Seams
  for (let i = -4; i <= 4; i += 1) {
    const t = i / 4.4;
    const xTop = cx + t * halfTop;
    const xBot = cx + t * halfBot * 0.94 + hemShift * 0.95;

    ctx.strokeStyle = i % 2 === 0 ? "rgba(50, 3, 16, 0.78)" : "rgba(255, 232, 186, 0.28)";
    ctx.lineWidth = i % 2 === 0 ? 3.5 : 1.6;
    ctx.beginPath();
    ctx.moveTo(xTop, waistY + 4);
    ctx.lineTo(xBot, hemY + 3);
    ctx.stroke();

    if (i % 2 !== 0) {
      ctx.strokeStyle = "rgba(253, 230, 138, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xTop, waistY + 4);
      ctx.lineTo(xBot, hemY + 1);
      ctx.stroke();
    }
  }

  // Bandhani Tie-Dye Clusters or Saffron Leheriya Waves
  if (!isMale) {
    for (let r = 0; r < 4; r += 1) {
      const f = (r + 1) / 5.2;
      const yy = waistY + (hemY - waistY) * f;
      const spread = halfTop + (halfBot - halfTop) * f;
      const shift = hemShift * f;
      for (let c = -2; c <= 2; c += 1) {
        const bx = cx + c * spread * 0.37 + shift;
        ctx.fillStyle = "rgba(253, 230, 138, 0.94)";
        ctx.beginPath();
        ctx.arc(bx, yy, 2.3, 0, Math.PI * 2);
        ctx.arc(bx - 3.6, yy + 3.4, 1.4, 0, Math.PI * 2);
        ctx.arc(bx + 3.6, yy + 3.4, 1.4, 0, Math.PI * 2);
        ctx.arc(bx, yy + 6.4, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    ctx.strokeStyle = "rgba(253, 230, 138, 0.42)";
    ctx.lineWidth = 2.6;
    for (let w = 0; w < 3; w += 1) {
      const f = (w + 1) / 4.2;
      const yy = waistY + (hemY - waistY) * f;
      const sp = halfTop + (halfBot - halfTop) * f;
      const sh = hemShift * f;
      ctx.beginPath();
      ctx.moveTo(cx - sp * 0.9 + sh, yy - 8);
      ctx.quadraticCurveTo(cx + sh, yy + 7, cx + sp * 0.9 + sh, yy - 8);
      ctx.stroke();
    }
  }

  // Shisha Mirror Medallions along Lower Tier
  for (const frac of [-0.62, -0.31, 0, 0.31, 0.62]) {
    const mx = cx + frac * halfBot + hemShift * 0.88;
    const my = hemY - 22;
    ctx.fillStyle = "#FFFDF9";
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(mx, my - 5.5);
    ctx.lineTo(mx + 5, my);
    ctx.lineTo(mx, my + 5.5);
    ctx.lineTo(mx - 5, my);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Triangular Samosa-Gota Gold Lace Trim along Hem
  ctx.fillStyle = "#FDE68A";
  ctx.strokeStyle = "#D97706";
  ctx.lineWidth = 0.8;
  const triangles = 12;
  for (let i = 0; i < triangles; i += 1) {
    const u0 = i / triangles;
    const u1 = (i + 1) / triangles;
    const um = (u0 + u1) * 0.5;
    const x0 = leftCornerX + 4 + u0 * (rightCornerX - leftCornerX - 8);
    const x1 = leftCornerX + 4 + u1 * (rightCornerX - leftCornerX - 8);
    const xm = (x0 + x1) * 0.5;
    const yBase = (1 - um) * leftCornerY + um * rightCornerY + Math.sin(um * Math.PI) * 9 - 8;
    ctx.beginPath();
    ctx.moveTo(x0, yBase);
    ctx.lineTo(xm, yBase - 6.5);
    ctx.lineTo(x1, yBase);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Wide Rich Gotapatti Zari Border Band at Skirt Hem
  ctx.strokeStyle = "#FDE68A";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(leftCornerX + 2, leftCornerY - 6);
  ctx.quadraticCurveTo(cx + hemShift, midHemY - 6, rightCornerX - 2, rightCornerY - 6);
  ctx.stroke();

  // Swinging Brass Ghungroo & Silk Pom-Pom Latkans
  for (let i = -4; i <= 4; i += 1) {
    const u = (i + 4) / 8;
    const gx = leftCornerX + 8 + u * (rightCornerX - leftCornerX - 16);
    const gy = (1 - u) * leftCornerY + u * rightCornerY + Math.sin(u * Math.PI) * 10 + 4;
    ctx.fillStyle = i % 2 === 0 ? "#F59E0B" : "#EF4444";
    ctx.strokeStyle = "#FDE68A";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(gx, gy, i === 0 ? 4.2 : 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawTorso(
  ctx: CanvasRenderingContext2D,
  skel: SolvedPuppetSkeleton,
  palette?: PuppetPalette
): void {
  const isMale = skel.role === "sutradhar";
  const shoulderW = 36 * skel.yawScaleX;
  const kamarW = 24 * skel.yawScaleX;
  const hipW = 33 * skel.yawScaleX;
  const hipTiltDy = skel.hipTilt * 13;

  const torsoGrad = ctx.createLinearGradient(
    skel.chest.x - shoulderW,
    skel.chest.y,
    skel.chest.x + shoulderW,
    skel.pelvis.y
  );
  if (palette && palette.id !== "jaipur-crimson") {
    torsoGrad.addColorStop(0, palette.primary);
    torsoGrad.addColorStop(0.6, palette.secondary);
    torsoGrad.addColorStop(1, "#240C14");
  } else {
    torsoGrad.addColorStop(0, isMale ? "#9F1239" : "#BE123C");
    torsoGrad.addColorStop(0.5, isMale ? "#881337" : "#9F1239");
    torsoGrad.addColorStop(1, "#580C22");
  }

  // Articulated Ribcage -> Pinched Kamar (Waist) -> Rocking Hips
  ctx.fillStyle = torsoGrad;
  ctx.strokeStyle = "#F59E0B";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(skel.lShoulder.x, skel.lShoulder.y - 5);
  ctx.quadraticCurveTo(skel.chest.x, skel.chest.y - 4, skel.rShoulder.x, skel.rShoulder.y - 5);
  ctx.quadraticCurveTo(skel.kamar.x + kamarW, skel.kamar.y, skel.pelvis.x + hipW, skel.pelvis.y + hipTiltDy);
  ctx.lineTo(skel.pelvis.x - hipW, skel.pelvis.y - hipTiltDy);
  ctx.quadraticCurveTo(skel.kamar.x - kamarW, skel.kamar.y, skel.lShoulder.x, skel.lShoulder.y - 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (isMale) {
    // Angrakha diagonal gota border following kamar curve
    ctx.strokeStyle = "#FDE68A";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(skel.lShoulder.x + 8, skel.lShoulder.y);
    ctx.quadraticCurveTo(skel.kamar.x, skel.kamar.y, skel.pelvis.x + hipW * 0.45, skel.pelvis.y - 4 + hipTiltDy * 0.4);
    ctx.stroke();

    // Multi-layered Pearl & Ruby Kantha Necklace
    ctx.save();
    ctx.setLineDash([2.5, 3]);
    ctx.strokeStyle = "#FFFDF9";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(skel.chest.x - 16, skel.chest.y + 5);
    ctx.quadraticCurveTo(skel.chest.x, skel.chest.y + 28, skel.chest.x + 16, skel.chest.y + 5);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#DC2626";
    ctx.strokeStyle = "#FDE68A";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(skel.chest.x, skel.chest.y + 20, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Traditional Rajasthani Aad Choker + Rani Haar Necklace
    ctx.strokeStyle = "#FDE68A";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(skel.chest.x - shoulderW * 0.58, skel.chest.y + 5);
    ctx.quadraticCurveTo(skel.chest.x, skel.chest.y + 20, skel.chest.x + shoulderW * 0.58, skel.chest.y + 5);
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([2.5, 3]);
    ctx.strokeStyle = "#FFFDF9";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(skel.chest.x - 15, skel.chest.y + 8);
    ctx.quadraticCurveTo(skel.chest.x, skel.chest.y + 38, skel.chest.x + 15, skel.chest.y + 8);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#DC2626";
    ctx.strokeStyle = "#FDE68A";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(skel.chest.x, skel.chest.y + 16, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Tilted Brocade Kamarbandh Waistband Rocking with Hips
  ctx.save();
  ctx.translate(skel.pelvis.x, skel.pelvis.y - 2);
  ctx.rotate(skel.hipTilt * 0.38);
  ctx.fillStyle = "#F59E0B";
  ctx.strokeStyle = "#78350F";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-hipW - 2, -6, (hipW + 2) * 2, 11, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  if (isMale) {
    // Hanging Kamarbandh Patka Sash with Gold Fringe
    const tipX1 = skel.pelvis.x + 28 + skel.skirtSwing * 28;
    const tipX2 = skel.pelvis.x + 14 + skel.skirtSwing * 28;
    ctx.fillStyle = "#D97706";
    ctx.strokeStyle = "#FDE68A";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(skel.pelvis.x + 16, skel.pelvis.y + 3 + hipTiltDy * 0.5);
    ctx.lineTo(tipX1, skel.pelvis.y + 46);
    ctx.lineTo(tipX2, skel.pelvis.y + 48);
    ctx.lineTo(skel.pelvis.x + 7, skel.pelvis.y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawArm(
  ctx: CanvasRenderingContext2D,
  shoulder: Vec2,
  elbow: Vec2,
  wrist: Vec2,
  role: "sutradhar" | "nrityangana",
  side: -1 | 1
): void {
  const isMale = role === "sutradhar";
  const sleeveColor = isMale ? "#B45309" : "#BE123C";

  // Soft Gravity-Draped Stuffed Cloth Sleeves (Curved Cloth Sag + Puffed Shoulder)
  const sagCtrlY = (shoulder.y + elbow.y) * 0.5 + 8;
  const foreSagY = (elbow.y + wrist.y) * 0.5 + 6;

  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = sleeveColor;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y);
  ctx.quadraticCurveTo((shoulder.x + elbow.x) * 0.5, sagCtrlY, elbow.x, elbow.y);
  ctx.stroke();

  ctx.lineWidth = 11.5;
  ctx.beginPath();
  ctx.moveTo(elbow.x, elbow.y);
  ctx.quadraticCurveTo((elbow.x + wrist.x) * 0.5, foreSagY, wrist.x, wrist.y);
  ctx.stroke();

  // Puffed Cloth Shoulder Cap
  ctx.fillStyle = sleeveColor;
  ctx.strokeStyle = "#FDE68A";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(shoulder.x, shoulder.y, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Golden Zari Trim on Sleeve
  ctx.save();
  ctx.setLineDash([3.5, 4]);
  ctx.strokeStyle = "#FDE68A";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y);
  ctx.quadraticCurveTo((shoulder.x + elbow.x) * 0.5, sagCtrlY, elbow.x, elbow.y);
  ctx.quadraticCurveTo((elbow.x + wrist.x) * 0.5, foreSagY, wrist.x, wrist.y);
  ctx.stroke();
  ctx.restore();

  // Sculpted Wooden Kathputli Hand + 4 Fingers + Chooda Bangles + Rassi Wrist Knot
  const handAngle = Math.atan2(wrist.y - elbow.y, wrist.x - elbow.x);
  ctx.save();
  ctx.translate(wrist.x, wrist.y);
  ctx.rotate(handAngle - Math.PI / 2);

  if (!isMale) {
    const bangles = ["#FFFDF9", "#DC2626", "#FDE68A", "#FFFDF9"];
    for (let b = 0; b < bangles.length; b += 1) {
      ctx.fillStyle = bangles[b];
      ctx.fillRect(-6, -4.5 - b * 2.4, 12, 2);
    }
  } else {
    ctx.fillStyle = "#F59E0B";
    ctx.fillRect(-6, -6, 12, 3);
  }

  // Carved Wooden Palm & Distinct 4-Finger Silhouette
  ctx.fillStyle = isMale ? "#D48450" : "#DA8B58";
  ctx.strokeStyle = "#5C230C";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-4.8, 0);
  ctx.lineTo(-5.8, 9);
  ctx.lineTo(-4.8, 16.5);
  ctx.lineTo(-2.8, 10.5);
  ctx.lineTo(-1.4, 17.8);
  ctx.lineTo(0, 10.5);
  ctx.lineTo(1.6, 17.5);
  ctx.lineTo(3, 10.5);
  ctx.lineTo(4.8, 15.8);
  ctx.lineTo(5.8, 9);
  ctx.lineTo(4.8, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!isMale) {
    ctx.fillStyle = "rgba(185, 28, 28, 0.78)";
    ctx.beginPath();
    ctx.arc(0, 6.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted Thumb
  ctx.fillStyle = isMale ? "#D48450" : "#DA8B58";
  ctx.beginPath();
  ctx.ellipse(-side * 6, 5.5, 2.3, 4.8, side * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Double-Loop Cotton Rassi Wrist Knot Wrap
  ctx.fillStyle = "#F5E6C8";
  ctx.strokeStyle = "#92400E";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-6.2, -2.5, 12.4, 4.8, 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHead(ctx: CanvasRenderingContext2D, skel: SolvedPuppetSkeleton, timeSec: number): void {
  const isMale = skel.role === "sutradhar";

  // Carved Wooden Neck
  ctx.strokeStyle = "#A1552B";
  ctx.lineWidth = 15;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(skel.chest.x, skel.chest.y);
  ctx.lineTo(skel.neck.x, skel.neck.y);
  ctx.stroke();

  ctx.save();
  ctx.translate(skel.head.x, skel.head.y + skel.headNod * 9);
  ctx.rotate(skel.headTilt);
  ctx.scale(Math.max(0.32, skel.yawScaleX), 1);

  if (skel.isBackFacing) {
    ctx.fillStyle = isMale ? "#18060C" : "#881337";
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 27, 29, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isMale) {
      ctx.fillStyle = "#D97706";
      ctx.strokeStyle = "#FFFDF9";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-36, -22);
      ctx.quadraticCurveTo(-39, -62, 0, -66);
      ctx.quadraticCurveTo(39, -62, 36, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = "#FDE68A";
      for (const [bx, by] of [[-9, -7], [7, -9], [0, 5], [-8, 12], [9, 11]]) {
        ctx.beginPath();
        ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  if (!isMale) {
    // Pointed Rajasthani Ghoonghat Kamaan Arch with Gold Gota Trim
    ctx.fillStyle = "#881337";
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-34, 10);
    ctx.quadraticCurveTo(-36, -28, 0, -40);
    ctx.quadraticCurveTo(36, -28, 34, 10);
    ctx.quadraticCurveTo(0, 24, -34, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner Gold Gota Kamaan Border
    ctx.strokeStyle = "#FDE68A";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-29, 6);
    ctx.quadraticCurveTo(-30, -24, 0, -34);
    ctx.quadraticCurveTo(30, -24, 29, 6);
    ctx.stroke();

    // Ebony Hair Parting
    ctx.fillStyle = "#18060C";
    ctx.beginPath();
    ctx.ellipse(0, -12, 26, 17, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted Wooden Ears
  ctx.fillStyle = isMale ? "#C47542" : "#CE7D4C";
  ctx.strokeStyle = "#5C230C";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-26, 2, 4, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(26, 2, 4, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Chiseled Hand-Carved Mango-Wood Face (Cheekbones + Tapered Chin)
  const faceGrad = ctx.createRadialGradient(-6, -8, 4, 0, 0, 32);
  faceGrad.addColorStop(0, isMale ? "#FACBA0" : "#FCD6B2");
  faceGrad.addColorStop(0.56, isMale ? "#D48450" : "#DA8B58");
  faceGrad.addColorStop(1, isMale ? "#7F3716" : "#873D1B");

  ctx.fillStyle = faceGrad;
  ctx.strokeStyle = "#5C230C";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.bezierCurveTo(22, -28, 27, -10, 25, 6);
  ctx.bezierCurveTo(23, 20, 10, 29, 0, 30);
  ctx.bezierCurveTo(-10, 29, -23, 20, -25, 6);
  ctx.bezierCurveTo(-27, -10, -22, -28, 0, -28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lacquer Wood Gloss Highlight + Warm Cheek Rouge
  ctx.fillStyle = "rgba(255, 253, 249, 0.28)";
  ctx.beginPath();
  ctx.ellipse(-7, -14, 6.5, 3, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(220, 38, 38, 0.27)";
  ctx.beginPath();
  ctx.arc(-14.5, 6.5, 5.2, 0, Math.PI * 2);
  ctx.arc(14.5, 6.5, 5.2, 0, Math.PI * 2);
  ctx.fill();

  // Natural Eye Blink
  const blinkPhase = (timeSec + (isMale ? 0 : 1.7)) % 4.6;
  const isBlinking = blinkPhase > 4.46;

  // Dramatic Rajasthani Surma-Winged Almond Eyes with Gaze & Animated Eyebrows
  for (const ex of [-10.5, 10.5]) {
    const dir = ex < 0 ? -1 : 1;
    if (isBlinking) {
      ctx.strokeStyle = "#1C080F";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ex - 8, -3.5);
      ctx.quadraticCurveTo(ex, -0.5, ex + 8, -3.5);
      ctx.stroke();
    } else {
      ctx.fillStyle = "#FFFDF9";
      ctx.strokeStyle = "#1C080F";
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(ex - 8, -3.5);
      ctx.quadraticCurveTo(ex, -10.5, ex + 8, -3.5);
      ctx.quadraticCurveTo(ex, 2.5, ex - 8, -3.5);
      ctx.fill();
      ctx.stroke();

      // Winged surma kajal liner flare
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ex + dir * 8, -3.5);
      ctx.lineTo(ex + dir * 11, -5.5);
      ctx.stroke();

      const gx = ex + skel.eyeGazeX;
      const gy = -3.5 + skel.eyeGazeY;
      ctx.fillStyle = "#240C08";
      ctx.beginPath();
      ctx.arc(gx, gy, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#FFFDF9";
      ctx.beginPath();
      ctx.arc(gx + 1.1, gy - 1.1, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sweeping Rajasthani Kajal Eyebrow
    ctx.strokeStyle = "#1C080F";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(ex - 8, -10.5 - skel.browLift * 0.7);
    ctx.quadraticCurveTo(ex, -15.5 - skel.browLift * 1.1, ex + 8, -10.5 - skel.browLift * 0.7);
    ctx.stroke();
  }

  // Carved Nose Bridge
  ctx.strokeStyle = "#7A3818";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(-2.5, 4.5);
  ctx.lineTo(3, 6);
  ctx.stroke();

  if (isMale) {
    // Crimson Kumkum Tilak + Saffron Dot
    ctx.fillStyle = "#DC2626";
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(3, -13.5);
    ctx.lineTo(-3, -13.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#FDE68A";
    ctx.beginPath();
    ctx.arc(0, -11.5, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Bold Twirled Rajasthani Mustache
    ctx.strokeStyle = "#1C080F";
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-21, 11.5);
    ctx.quadraticCurveTo(-10.5, 4, 0, 11.5);
    ctx.quadraticCurveTo(10.5, 4, 21, 11.5);
    ctx.stroke();
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-21, 11.5);
    ctx.quadraticCurveTo(-25, 7, -22, 4);
    ctx.moveTo(21, 11.5);
    ctx.quadraticCurveTo(25, 7, 22, 4);
    ctx.stroke();
  } else {
    // Traditional Borla, Bindi, Pearl Nath with Ear-Chain & Golden Jhumkas
    ctx.fillStyle = "#DC2626";
    ctx.beginPath();
    ctx.arc(0, -13.5, 2.7, 0, Math.PI * 2);
    ctx.fill();

    // Borla Forehead Jewel + Gold Maang Strand
    ctx.strokeStyle = "#FDE68A";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(0, -26);
    ctx.stroke();

    ctx.fillStyle = "#F59E0B";
    ctx.strokeStyle = "#FFFDF9";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, -25.5, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#DC2626";
    ctx.beginPath();
    ctx.arc(0, -25.5, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Large Traditional Pearl Nath + Fine Chain to Ear
    ctx.strokeStyle = "#FDE68A";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(5, 6.5, 4.6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([1.5, 2.2]);
    ctx.strokeStyle = "#FFFDF9";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(9, 7);
    ctx.quadraticCurveTo(18, 8, 25, 3);
    ctx.stroke();
    ctx.restore();

    // Hanging Gold Bell Jhumkas
    for (const jx of [-27, 27]) {
      ctx.fillStyle = "#F59E0B";
      ctx.strokeStyle = "#78350F";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(jx, 5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(jx - 4.5, 13);
      ctx.lineTo(jx + 4.5, 13);
      ctx.lineTo(jx + 2.5, 6.5);
      ctx.lineTo(jx - 2.5, 6.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Animated Speaking Mouth & Dynamic Smile
  if (skel.jawOpen > 0.08) {
    ctx.fillStyle = "#580C22";
    ctx.beginPath();
    ctx.ellipse(0, 18.5, 5, 1.8 + skel.jawOpen * 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "#991B1B";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-7, 17.5);
  ctx.quadraticCurveTo(0, 17.5 + skel.smileAmount * 4.8 + skel.jawOpen * 2.2, 7, 17.5);
  ctx.stroke();

  if (isMale) {
    // Multi-Coil Twisted Rajasthani Leheriya Safa Turban + Pleated Gold Turra-Kalgi Fan
    const turb = ctx.createLinearGradient(-40, -68, 40, -18);
    turb.addColorStop(0, "#F59E0B");
    turb.addColorStop(0.26, "#DC2626");
    turb.addColorStop(0.52, "#FDE68A");
    turb.addColorStop(0.76, "#D97706");
    turb.addColorStop(1, "#B91C1C");

    // Left & Right Pech Turban Coils
    ctx.fillStyle = turb;
    ctx.strokeStyle = "#FFFDF9";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(-15, -36, 26, 17, -0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(15, -36, 26, 17, 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Central Crown Crest Coil
    ctx.beginPath();
    ctx.ellipse(0, -45, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Leheriya Diagonal Cloth Ribbons
    ctx.strokeStyle = "rgba(255, 253, 249, 0.88)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-34, -30);
    ctx.quadraticCurveTo(0, -48, 34, -30);
    ctx.stroke();

    ctx.strokeStyle = "rgba(127, 29, 29, 0.88)";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-29, -43);
    ctx.quadraticCurveTo(0, -59, 29, -43);
    ctx.stroke();

    // Pleated Gold Foil Turra Fan + Ruby Sarpech Brooch
    ctx.fillStyle = "#FFFDF9";
    ctx.strokeStyle = "#D97706";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(4, -56);
    ctx.lineTo(14, -92);
    ctx.lineTo(28, -86);
    ctx.lineTo(39, -70);
    ctx.quadraticCurveTo(22, -53, 4, -56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#F59E0B";
    ctx.beginPath();
    ctx.arc(4, -55, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#DC2626";
    ctx.beginPath();
    ctx.arc(4, -55, 2.7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSkeletonOverlay(ctx: CanvasRenderingContext2D, skel: SolvedPuppetSkeleton): void {
  ctx.save();
  ctx.strokeStyle = "#34D399";
  ctx.lineWidth = 1.8;

  const drawBone = (a: Vec2, b: Vec2) => {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };

  drawBone(skel.pelvis, skel.kamar);
  drawBone(skel.kamar, skel.spineMid);
  drawBone(skel.spineMid, skel.chest);
  drawBone(skel.chest, skel.neck);
  drawBone(skel.neck, skel.head);

  drawBone(skel.chest, skel.lShoulder);
  drawBone(skel.chest, skel.rShoulder);
  drawBone(skel.lArmIK.root, skel.lArmIK.joint);
  drawBone(skel.lArmIK.joint, skel.lArmIK.end);
  drawBone(skel.rArmIK.root, skel.rArmIK.joint);
  drawBone(skel.rArmIK.joint, skel.rArmIK.end);

  ctx.strokeStyle = "#38BDF8";
  drawBone(skel.pelvis, skel.lHip);
  drawBone(skel.pelvis, skel.rHip);
  drawBone(skel.lLegIK.root, skel.lLegIK.joint);
  drawBone(skel.lLegIK.joint, skel.lLegIK.end);
  drawBone(skel.rLegIK.root, skel.rLegIK.joint);
  drawBone(skel.rLegIK.joint, skel.rLegIK.end);

  const joints = [
    skel.pelvis,
    skel.spineMid,
    skel.chest,
    skel.neck,
    skel.head,
    skel.lShoulder,
    skel.rShoulder,
    skel.lArmIK.joint,
    skel.lArmIK.end,
    skel.rArmIK.joint,
    skel.rArmIK.end,
    skel.lLegIK.joint,
    skel.lLegIK.end,
    skel.rLegIK.joint,
    skel.rLegIK.end,
  ];
  for (const j of joints) {
    ctx.fillStyle = "#FFFDF9";
    ctx.beginPath();
    ctx.arc(j.x, j.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = "#F59E0B";
  ctx.lineWidth = 1.4;
  for (const foot of [skel.lLegIK.end, skel.rLegIK.end]) {
    ctx.beginPath();
    ctx.moveTo(foot.x - 7, foot.y);
    ctx.lineTo(foot.x + 7, foot.y);
    ctx.moveTo(foot.x, foot.y - 7);
    ctx.lineTo(foot.x, foot.y + 7);
    ctx.stroke();
  }
  ctx.restore();
}

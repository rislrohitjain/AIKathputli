export interface Vec2 {
  x: number;
  y: number;
}

export interface TwoBoneIKResult {
  root: Vec2;
  joint: Vec2;
  end: Vec2;
}

/**
 * Analytical 2-Bone Law-of-Cosines Inverse Kinematics solver.
 * Used for:
 *  - Grounded foot placement (hip -> knee -> ankle/foot on Makrana stage floor)
 *  - Expressive rassi-pulled arms (shoulder -> elbow -> wrist)
 */
export function solveTwoBoneIK(
  root: Vec2,
  target: Vec2,
  len1: number,
  len2: number,
  bendDir: 1 | -1
): TwoBoneIKResult {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy);

  const minDist = Math.max(2, Math.abs(len1 - len2) + 1.5);
  const maxDist = len1 + len2 - 0.5;
  const dist = Math.min(maxDist, Math.max(minDist, rawDist));

  const baseAngle = rawDist > 1e-4 ? Math.atan2(dy, dx) : Math.PI / 2;

  // Law of cosines for angle at root joint
  const cosAngle = Math.min(
    1,
    Math.max(-1, (len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist))
  );
  const localAngle = Math.acos(cosAngle);
  const jointAngle = baseAngle + bendDir * localAngle;

  const joint: Vec2 = {
    x: root.x + Math.cos(jointAngle) * len1,
    y: root.y + Math.sin(jointAngle) * len1,
  };

  // Clamp final end effector to reachable distance along root -> target
  const end: Vec2 =
    rawDist > maxDist && rawDist > 1e-4
      ? {
          x: root.x + (dx / rawDist) * maxDist,
          y: root.y + (dy / rawDist) * maxDist,
        }
      : { x: target.x, y: target.y };

  return { root, joint, end };
}

/**
 * Clamps a foot IK target onto or above the stage floor Y plane so feet never sink underground.
 */
export function groundFootTarget(desiredX: number, desiredY: number, floorY: number): Vec2 {
  return {
    x: desiredX,
    y: Math.min(floorY, desiredY),
  };
}

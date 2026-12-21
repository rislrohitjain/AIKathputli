/**
 * 2nd-order Spring-Damper Physics Solvers for Kathputli limb, head, torso, and skirt inertia.
 * Uses sub-stepped semi-implicit Euler integration so variable frame rates stay stable.
 */
export class Spring1D {
  value: number;
  velocity = 0;

  constructor(
    initialValue = 0,
    public stiffness = 190,
    public damping = 18,
    public mass = 1
  ) {
    this.value = initialValue;
  }

  step(target: number, dt: number): number {
    const clampedDt = Math.min(0.05, Math.max(0.001, dt));
    const subSteps = clampedDt > 0.02 ? 2 : 1;
    const h = clampedDt / subSteps;

    for (let i = 0; i < subSteps; i += 1) {
      const displacement = this.value - target;
      const springForce = -this.stiffness * displacement;
      const damperForce = -this.damping * this.velocity;
      const accel = (springForce + damperForce) / this.mass;
      this.velocity += accel * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }

  impulse(deltaVelocity: number): void {
    this.velocity += deltaVelocity;
  }
}

export class Spring2D {
  readonly x: Spring1D;
  readonly y: Spring1D;

  constructor(initialX = 0, initialY = 0, stiffness = 210, damping = 19, mass = 1) {
    this.x = new Spring1D(initialX, stiffness, damping, mass);
    this.y = new Spring1D(initialY, stiffness, damping, mass);
  }

  step(targetX: number, targetY: number, dt: number): [number, number] {
    return [this.x.step(targetX, dt), this.y.step(targetY, dt)];
  }
}

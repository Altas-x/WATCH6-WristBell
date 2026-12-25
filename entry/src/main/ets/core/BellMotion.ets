// Pure ArkTS, shared by the watch and the offline browser preview.
// Inputs are m/s² and monotonically increasing milliseconds. No device coordinates are assumed.
export class Strike {
  direction: number = 1;
  strength: number = 0;
  constructor(direction: number, strength: number) {
    this.direction = direction;
    this.strength = strength;
  }
}

export class ShakeDetector {
  private t: number = -1;
  private armedAt: number = 0;
  private x: number = 0;
  private y: number = 0;
  private z: number = 0;
  private ax: number = 0;
  private ay: number = 0;
  private az: number = 0;
  private peak: number = 0;
  private peakAt: number = 0;
  private px: number = 0;
  private py: number = 0;
  private pz: number = 0;
  private lastHit: number = -1;
  private strikeSide: number = 1;
  private lowRun: number = 0;
  private count: number = 0;
  private latched: boolean = false;

  reset(): void {
    this.t = -1;
    this.peak = 0;
    this.ax = 0;
    this.ay = 0;
    this.az = 0;
    this.count = 0;
    this.lowRun = 0;
    this.lastHit = -1;
    this.latched = false;
    this.strikeSide = 1;
  }

  sample(x: number, y: number, z: number, ms: number, level: number): Strike | null {
    if (!Number.isFinite(x + y + z + ms) || ms < 0) {
      return null;
    }
    if (this.t < 0 || ms < this.t || ms - this.t > 240) {
      this.reset();
      this.x = x;
      this.y = y;
      this.z = z;
      this.t = ms;
      this.armedAt = ms + 160;
      return null;
    }
    const dt = ms - this.t;
    if (dt < 4) {
      return null;
    }
    this.t = ms;
    // A moving gravity estimate followed by a short low-pass rejects slow wrist turns
    // and single-sample high frequency disturbances. Coefficients adapt to sample jitter.
    const g = 1 - Math.exp(-dt / 92);
    const f = 1 - Math.exp(-dt / 17);
    this.x += g * (x - this.x);
    this.y += g * (y - this.y);
    this.z += g * (z - this.z);
    this.ax += f * (x - this.x - this.ax);
    this.ay += f * (y - this.y - this.ay);
    this.az += f * (z - this.z - this.az);
    if (ms < this.armedAt) {
      return null;
    }
    const a = Math.sqrt(this.ax * this.ax + this.ay * this.ay + this.az * this.az);
    const threshold = level === 0 ? 5.65 : (level === 2 ? 2.35 : 3.65);
    const projection = this.ax * this.px + this.ay * this.py + this.az * this.pz;
    const reversed = this.peak > 0 && projection < -0.24 * a * this.peak;
    if (this.latched) {
      this.lowRun = a < threshold * 0.55 ? this.lowRun + dt : 0;
      if (reversed || this.lowRun >= 34) {
        this.latched = false;
        this.peak = 0;
        this.count = 0;
        this.lowRun = 0;
      } else {
        return null;
      }
    }
    if (this.peak > 0 && ms - this.peakAt > 275) {
      this.peak = 0;
      this.count = 0;
    }
    // A directional change within a short window is a clapper impact. Keep only
    // the strongest sample of the first half of the gesture. Gravity alone never triggers.
    if (this.peak >= threshold && this.count >= 2 && reversed &&
        ms - this.peakAt >= 18 && a > threshold * 0.55) {
      const force = Math.max(this.peak, a);
      const side = this.lastHit < 0 || ms - this.lastHit > 520 ?
        (Math.abs(this.px) > 0.8 ? Math.sign(this.px) : (this.py >= 0 ? 1 : -1)) : -this.strikeSide;
      const allowed = this.lastHit < 0 || ms - this.lastHit >= 125;
      this.count = 0;
      this.peak = 0;
      if (allowed) {
        this.lastHit = ms;
        this.strikeSide = side;
        this.px = this.ax;
        this.py = this.ay;
        this.pz = this.az;
        this.peak = a;
        this.latched = true;
        this.lowRun = 0;
        return new Strike(side, Math.min(1, 0.19 + (force - threshold) / 10.8));
      }
    }
    if (a >= threshold * 0.74) {
      this.count += 1;
      if (a > this.peak) {
        this.peak = a;
        this.peakAt = ms;
        this.px = this.ax;
        this.py = this.ay;
        this.pz = this.az;
      }
    }
    return null;
  }
}

// Damped two-pendulum motion, independent of the actual frame rate.
// Angles are in degrees. One fixed-rate substep keeps motion stable on delayed UI frames.
export class BellSwing {
  body: number = 0;
  tongue: number = 0;
  flash: number = 0;
  private speed: number = 0;
  private tongueSpeed: number = 0;
  private last: number = -1;

  clear(): void {
    this.body = 0;
    this.tongue = 0;
    this.flash = 0;
    this.speed = 0;
    this.tongueSpeed = 0;
    this.last = -1;
  }

  strike(hit: Strike, now: number): void {
    this.step(now);
    this.speed = hit.direction * (205 + hit.strength * 325) + 0.10 * this.speed;
    this.tongueSpeed = -hit.direction * (138 + hit.strength * 190);
    this.flash = 0.59 + hit.strength * 0.41;
    this.last = now;
  }

  step(now: number): boolean {
    if (this.last < 0 || now < this.last || now - this.last > 440) {
      this.clear();
      return false;
    }
    let left = (now - this.last) / 1000;
    this.last = now;
    while (left > 0) {
      const dt = Math.min(left, 1 / 160);
      const accel = -256 * this.body - 8.6 * this.speed;
      this.speed += accel * dt;
      this.body += this.speed * dt;
      const relative = -590 * this.tongue - 10.3 * this.tongueSpeed - 0.66 * accel;
      this.tongueSpeed += relative * dt;
      this.tongue += this.tongueSpeed * dt;
      if (Math.abs(this.tongue) > 22) {
        this.tongue = 22 * Math.sign(this.tongue);
        this.tongueSpeed *= -0.40;
      }
      if (Math.abs(this.body) > 26) {
        this.body = 26 * Math.sign(this.body);
        this.speed *= -0.4;
      }
      this.flash *= Math.exp(-7 * dt);
      left -= dt;
    }
    const remaining = Math.abs(this.body) + Math.abs(this.tongue) +
      (Math.abs(this.speed) + Math.abs(this.tongueSpeed)) / 20 + this.flash;
    if (remaining < 0.23) {
      this.clear();
      return false;
    }
    return true;
  }
}

export function loudness(strength: number, level: number): number {
  const gain = level === 0 ? 0.36 : (level === 2 ? 1.0 : 0.68);
  return gain * (0.17 + 0.83 * Math.max(0, Math.min(1, strength)));
}

export const TONES: string[] = ['铜铃', '银铃', '风铃', '赶尸铃', '三清铃', '丁夏碰铃', '水琴'];

export function toneIndex(previous: number, delta: number): number {
  const n = TONES.length;
  return ((previous + delta) % n + n) % n;
}

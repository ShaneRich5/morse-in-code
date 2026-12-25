import { Slicer } from './slicer';

/**
 * Times the buzzing of another phone from this phone's motion sensor.
 *
 * Browsers report motion about 60 times a second, well below the pitch of a
 * vibration motor, so the buzz itself is never visible. What does show is
 * jitter: the readings scatter while the other phone buzzes and settle when it
 * stops. That is only good enough for slow Morse with the phones touching.
 */
export class BuzzListener {
  readonly slicer = new Slicer(50);
  level = 0;
  onChange?: (on: boolean) => void;

  private last?: number;
  private rest = [0, 0, 0];
  private energy = 0;
  private floor = 0.002;
  private peak = 0;
  private seen = 0;

  push(time: number, reading: [number, number, number]) {
    if (this.last === undefined) {
      this.last = time;
      this.rest = [...reading];
      return;
    }
    const ms = Math.min(100, Math.max(1, time - this.last));
    this.last = time;
    this.seen += ms;

    let jitter = 0;
    reading.forEach((value, axis) => {
      const away = value - this.rest[axis];
      this.rest[axis] += away * (1 - Math.exp(-ms / 200));
      jitter += away * away;
    });
    // Quick to rise, slow to fall: when the motor's pitch happens to line up
    // with the sensor's timing, readings mid-buzz can look still for a moment.
    const now = Math.sqrt(jitter);
    this.energy +=
      (now - this.energy) * (1 - Math.exp(-ms / (now > this.energy ? 20 : 90)));

    // Learn how still this surface is before listening.
    if (this.seen < 500) {
      this.floor += (this.energy - this.floor) * 0.2;
      return;
    }

    const least = Math.max(2.4 * this.floor, 0.05);
    this.peak = Math.max(this.energy, this.peak * Math.exp(-ms / 6000));
    const range = Math.max(this.peak, least) - this.floor;
    const share = (this.energy - this.floor) / range;
    const on =
      this.energy > (this.slicer.on ? 0.6 * least : least) &&
      share > (this.slicer.on ? 0.35 : 0.5);
    if (!on && !this.slicer.on) {
      this.floor += (this.energy - this.floor) * (1 - Math.exp(-ms / 1500));
    }
    this.level = Math.max(0, Math.min(1, share));
    if (this.slicer.push(on, ms)) this.onChange?.(this.slicer.on);
  }

  reset() {
    this.slicer.clear();
    this.peak = 0;
  }
}

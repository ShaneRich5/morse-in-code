import type { Segment } from './decoder';

/**
 * Turns a noisy yes/no per frame into clean segments. A change only counts once
 * it has lasted `settle` ms, and is then dated back to when it began.
 */
export class Slicer {
  segments: Segment[] = [];
  on = false;
  private held = 0;
  private changing = 0;

  constructor(private settle: number) {}

  push(on: boolean, ms: number): boolean {
    if (on === this.on) {
      this.held += this.changing + ms;
      this.changing = 0;
      return false;
    }
    this.changing += ms;
    if (this.changing < this.settle) return false;
    if (this.segments.length || this.on) {
      this.segments.push({ on: this.on, ms: this.held });
    }
    this.on = on;
    this.held = this.changing;
    this.changing = 0;
    return true;
  }

  /** Everything so far, including the stretch still in progress. */
  all(): Segment[] {
    if (!this.segments.length && !this.on) return [];
    return [...this.segments, { on: this.on, ms: this.held + this.changing }];
  }

  get silence(): number {
    return this.on ? 0 : this.held;
  }

  clear() {
    this.segments = [];
    this.held = 0;
    this.changing = 0;
    this.on = false;
  }
}

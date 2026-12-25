// The level crossing in the rain. Metres from her eyes when the van stands at the barrier: x to the right, minus z ahead, y up from the tar.
// The van never moves, the road comes to it. She sits at x 0, the middle line is at x -1.2, the tar goes from -4.4 to 2, as in road.js.
export const HIGH = 1.68, LONG = 170, OVER = -46;            // her eyes. How far she drives to the barrier, and how far on behind it
export const BAR = { x0: 2.95, x1: -4.7, y: 1.04, z: -4.6 }; // the barrier: its box stands at x0
export const POST = [2.3, -4.05];                            // a tin post with two red lamps on a cross and a bell on top
export const RED = [[1.84, 2.02, -3.95], [2.76, 2.02, -3.95]], BELL = [2.3, 2.5, -4.0]; // left lamp, right lamp: their glasses look at her
export const RAILS = [-8.7, -10.2], TRAIN = { z: -9.45, wide: 2.9, high: 3.7, long: 11, gap: 1.7, count: 14, fast: 14 };  // it comes from the right
export const SIGNAL = [-5.2, 4.8, -21], GLIM = [-17, 6.5, -150]; // a white lamp beyond the rails, and the lamp above the door of the mill, far out

/** The two wipers, and his head that goes with them. Her hand on the knob is one more thing that moves: he sees it unless he looks to the far side. */
export class Blades {
  constructor(slack = 0) { Object.assign(this, { slack, swing: .5, rest: .14, on: true, t: 0, k: 0, gaze: 1, done: 0, seen: 0, marks: 0, stares: 0 }); } // swing, rest: seconds for one stroke and before the next. k: 0 the blades lie to the right, 1 to the left. slack: how often he has killed her here
  /** Moves the blades. True when a stroke begins. */
  run(dt) {
    if (!this.on) return false; const half = this.swing + this.rest, was = Math.floor(this.t); this.t += dt / half; const i = Math.floor(this.t), u = Math.min(1, (this.t - i) * half / this.swing), e = u * u * (3 - 2 * u); this.k = i % 2 ? 1 - e : e; return i !== was;
  }
  get away() { return this.gaze < -.2; } // the knob is on her right, so he must look to her left
  /** hand: she turns the knob. Gives back 'mark' when he has seen it, 'catch' the third time, 'off' when the blades stand still, else null */
  watch(dt, hand) {
    const goal = this.stares > 0 ? 1 : 1 - 2 * this.k; this.gaze += (goal - this.gaze) * (1 - Math.exp(-6 * dt)); this.stares = Math.max(0, this.stares - dt);
    if (!hand) { this.seen = Math.max(0, this.seen - dt * .6); return null; }
    if (this.away) { this.done = Math.min(1, this.done + dt / 1.5); if (this.done < 1) return null; this.on = false; return 'off'; }
    this.seen += dt; if (this.seen < (this.stares > 0 ? 1.1 : .34) + Math.min(.4, this.slack * .1)) return null; this.seen = 0; this.stares = 1.3; return ++this.marks > 2 + Math.floor(this.slack / 2) ? 'catch' : 'mark';
  }
}

/** The rain has closed the glass, and he makes himself a dry patch to look in. Whatever moves behind it is his. */
export class Peep {
  constructor(slack = 0) { this.slack = slack; this.seen = 0; }
  /** clear: how much can be seen through the patch, 0 to 1. still, moves, gasp: as the player says. Gives back 'catch' or null */
  step(dt, { clear, still, moves, gasp }) {
    if (clear < .5) { this.seen = Math.max(0, this.seen - dt); return null; } if (gasp) return 'catch';
    this.seen = still ? Math.max(0, this.seen - dt * .5) : this.seen + dt * (moves > .4 ? 1.8 : 1); return this.seen > .9 + Math.min(1.2, this.slack * .3) ? 'catch' : null;
  }
}

// He hears her, if the player lets him: the microphone. Nothing is kept and nothing leaves this page. Sixty times a second it is one number, how loud it is, held against how loud the room is when nobody speaks.
const NEED = 20, LEAST = -46, SILENT = -64; // so many decibels over the room are a sound to him. Below LEAST nothing is. No room counts as quieter than SILENT

/** How loud it is against the room. level: 0 nothing, 1 he hears it. */
export class Noise {
  constructor() { this.now = this.room = null; this.level = this.long = this.keeps = 0; }
  /** One step: decibels and seconds. Gives back whether he hears it. */
  step(db, dt) {
    if (this.now === null) this.now = this.room = db;
    this.now += (db - this.now) * (1 - Math.exp(-dt / (db > this.now ? .05 : .15))); /* a key going down is over before it counts */ this.room += (this.now - this.room) * (1 - Math.exp(-dt / (this.now < this.room ? .5 : 14))); // whatever goes on and on is the room
    const over = this.now - Math.max(this.room, SILENT), sound = over > NEED && this.now > LEAST; this.level = Math.min(1, Math.max(0, over / NEED)); this.long = sound ? this.long + dt : 0; this.keeps = this.long > .1 ? .4 : Math.max(0, this.keeps - dt); return this.keeps > 0;
  }
}

const WIRELESS = /airpods|buds|bluetooth|beats|headset|hands-?free|wh-|wf-/i, OWN = /built-?in|macbook|imac|internal|integrad|intern[oa]|array/i, stop = s => s.getTracks().forEach(t => t.stop());
const ask = id => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false, ...id && { deviceId: { exact: id } } } });
let noise, stream, source, meter, data;
export const hears = {
  level: 0, loud: false,
  /** Asks the browser for the microphone. False: it said no. */
  async open(ctx) {
    if (stream) return true;
    try {
      let s = await ask(); if (WIRELESS.test(s.getAudioTracks()[0]?.label)) { const own = (await navigator.mediaDevices.enumerateDevices()).find(d => d.kind === 'audioinput' && OWN.test(d.label)); if (own) { stop(s); s = await ask(own.deviceId); } } // a wireless headset sounds like a telephone as soon as its own microphone is open
      stream = s; s.getAudioTracks()[0].onended = () => this.close(); source = ctx.createMediaStreamSource(s); meter = ctx.createAnalyser(); meter.fftSize = 1024; source.connect(meter); /* and to nothing else: she never hears herself */ data = new Float32Array(1024); noise = new Noise(); return true;
    } catch { this.close(); return false; }
  },
  close() { if (stream) stop(stream); source?.disconnect(); stream = source = meter = null; this.level = 0; this.loud = false; },
  step(dt) { if (!meter) return; meter.getFloatTimeDomainData(data); let sum = 0; for (const v of data) sum += v * v; this.loud = noise.step(10 * Math.log10(sum / data.length + 1e-9), dt); this.level = noise.level; },
};

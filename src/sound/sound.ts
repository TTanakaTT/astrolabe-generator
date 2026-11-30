/**
 * Small mechanical sounds for the controls, synthesised with the Web Audio
 * API so that no audio files are loaded. Sounds can be turned off; the choice
 * is remembered in this browser.
 *
 * Browsers let audio start only after the user has interacted with the page,
 * and every sound here is played in answer to a click, key press or drag, so
 * the audio context is created on the first sound.
 */

export type SoundName =
	/** A key in a bank of keys pressed down (radio buttons, language keys). */
	| "key"
	/** A push button. */
	| "push"
	/** A slide switch turned on. */
	| "switchOn"
	/** A slide switch turned off. */
	| "switchOff"
	/** A plate pulled out of the rack, its tab coming back behind. */
	| "plate"
	/** One detent of something turning or sliding. */
	| "detent"
	/** The instrument turned over. */
	| "flip"
	/** The rete lifted off the plate. */
	| "separate"
	/** The rete laid back on the plate. */
	| "join";

const STORAGE_KEY = "astrolabe.sound";

function loadEnabled(): boolean {
	try {
		return localStorage.getItem(STORAGE_KEY) !== "off";
	} catch {
		// Storage can be unavailable (private mode, blocked site data).
		return true;
	}
}

let enabled = typeof window === "undefined" ? false : loadEnabled();
const listeners = new Set<() => void>();

export const isSoundOn = () => enabled;

export function setSoundOn(on: boolean): void {
	enabled = on;
	try {
		localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
	} catch {
		// Ignore: remembering the choice is only a convenience.
	}
	for (const l of listeners) l();
}

export function subscribeSound(listener: () => void): () => void {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noise: AudioBuffer | null = null;

function audio(): AudioContext | null {
	if (!enabled || typeof AudioContext === "undefined") return null;
	if (!ctx) {
		try {
			ctx = new AudioContext();
		} catch {
			return null;
		}
		master = ctx.createGain();
		master.gain.value = 0.5;
		master.connect(ctx.destination);
		// One second of white noise, reused for every burst.
		noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
		const data = noise.getChannelData(0);
		for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
	}
	if (ctx.state === "suspended") void ctx.resume();
	return ctx;
}

/** A gain envelope rising quickly to `peak` and dying away by `at + dur`. */
function envelope(c: AudioContext, at: number, peak: number, dur: number) {
	const g = c.createGain();
	g.gain.setValueAtTime(0.0001, at);
	g.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.004, dur / 4));
	g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
	g.connect(master as GainNode);
	return g;
}

interface Burst {
	/** Start, in seconds from now. */
	at?: number;
	dur: number;
	gain: number;
	/** Centre of the band-pass filter, in hertz. */
	freq: number;
	/** Where the centre has moved to by the end. */
	freqEnd?: number;
	q?: number;
	/** Seconds to swell to full loudness, for slow scrapes. */
	attack?: number;
}

/** Band-passed noise: clicks, scrapes and rustles. */
function burst(c: AudioContext, b: Burst): void {
	const at = c.currentTime + (b.at ?? 0);
	const src = c.createBufferSource();
	src.buffer = noise;
	src.loop = true;
	const f = c.createBiquadFilter();
	f.type = "bandpass";
	f.Q.value = b.q ?? 1.2;
	f.frequency.setValueAtTime(b.freq, at);
	if (b.freqEnd)
		f.frequency.exponentialRampToValueAtTime(b.freqEnd, at + b.dur);
	let out: GainNode;
	if (b.attack) {
		out = c.createGain();
		out.gain.setValueAtTime(0.0001, at);
		out.gain.exponentialRampToValueAtTime(b.gain, at + b.attack);
		out.gain.exponentialRampToValueAtTime(0.0001, at + b.dur);
		out.connect(master as GainNode);
	} else out = envelope(c, at, b.gain, b.dur);
	src.connect(f).connect(out);
	src.start(at, Math.random() * 0.5);
	src.stop(at + b.dur + 0.02);
}

interface Tone {
	at?: number;
	dur: number;
	gain: number;
	freq: number;
	freqEnd?: number;
	type?: OscillatorType;
}

/** A short pitched ping: the ring of metal parts. */
function tone(c: AudioContext, t: Tone): void {
	const at = c.currentTime + (t.at ?? 0);
	const osc = c.createOscillator();
	osc.type = t.type ?? "sine";
	osc.frequency.setValueAtTime(t.freq, at);
	if (t.freqEnd)
		osc.frequency.exponentialRampToValueAtTime(t.freqEnd, at + t.dur);
	osc.connect(envelope(c, at, t.gain, t.dur));
	osc.start(at);
	osc.stop(at + t.dur + 0.02);
}

/** A little variation, so that repeated sounds do not sound canned. */
const vary = (x: number, by = 0.06) => x * (1 + (Math.random() * 2 - 1) * by);

const SOUNDS: Record<SoundName, (c: AudioContext) => void> = {
	key: (c) => {
		burst(c, { dur: 0.018, gain: 0.5, freq: vary(3200), q: 2 });
		tone(c, { dur: 0.04, gain: 0.08, freq: vary(1650), type: "triangle" });
		burst(c, { at: 0.012, dur: 0.03, gain: 0.25, freq: 900, q: 1.5 });
	},
	push: (c) => {
		burst(c, { dur: 0.02, gain: 0.45, freq: vary(2400), q: 1.6 });
		burst(c, { at: 0.07, dur: 0.025, gain: 0.3, freq: vary(1700), q: 1.6 });
		tone(c, { dur: 0.05, gain: 0.06, freq: vary(900), type: "triangle" });
	},
	switchOn: (c) => {
		burst(c, { dur: 0.06, gain: 0.08, freq: 2600, freqEnd: 3600, q: 0.8 });
		burst(c, { at: 0.055, dur: 0.02, gain: 0.55, freq: vary(3600), q: 2.2 });
		tone(c, { at: 0.055, dur: 0.05, gain: 0.07, freq: vary(2100) });
	},
	switchOff: (c) => {
		burst(c, { dur: 0.06, gain: 0.08, freq: 3200, freqEnd: 2200, q: 0.8 });
		burst(c, { at: 0.055, dur: 0.022, gain: 0.55, freq: vary(2500), q: 2.2 });
		tone(c, { at: 0.055, dur: 0.05, gain: 0.07, freq: vary(1450) });
	},
	plate: (c) => {
		// The plate scrapes out of the rack, dropping in pitch as it falls...
		burst(c, {
			dur: 0.3,
			gain: 0.22,
			freq: 4200,
			freqEnd: 700,
			q: 1.4,
			attack: 0.03,
		});
		for (const [f, g] of [
			[2380, 0.035],
			[3910, 0.025],
			[5470, 0.015],
		])
			tone(c, { dur: 0.28, gain: g, freq: vary(f, 0.02) });
		// ...and its tab clicks back into place behind the others.
		burst(c, { at: 0.33, dur: 0.02, gain: 0.35, freq: vary(2800), q: 2 });
		tone(c, { at: 0.33, dur: 0.06, gain: 0.04, freq: vary(1900) });
	},
	detent: (c) => {
		burst(c, { dur: 0.012, gain: 0.3, freq: vary(4800, 0.1), q: 3 });
		tone(c, { dur: 0.018, gain: 0.025, freq: vary(2900, 0.05) });
	},
	flip: (c) => {
		burst(c, {
			dur: 0.36,
			gain: 0.2,
			freq: 500,
			freqEnd: 1800,
			q: 0.7,
			attack: 0.16,
		});
		burst(c, { at: 0.34, dur: 0.04, gain: 0.4, freq: vary(1200), q: 1.4 });
		tone(c, { at: 0.34, dur: 0.12, gain: 0.05, freq: vary(820) });
	},
	separate: (c) => {
		burst(c, { dur: 0.03, gain: 0.3, freq: vary(2600), q: 2 });
		burst(c, {
			at: 0.02,
			dur: 0.9,
			gain: 0.07,
			freq: 1500,
			freqEnd: 2600,
			q: 1,
			attack: 0.3,
		});
	},
	join: (c) => {
		burst(c, {
			dur: 0.95,
			gain: 0.07,
			freq: 2600,
			freqEnd: 1500,
			q: 1,
			attack: 0.3,
		});
		burst(c, { at: 1.02, dur: 0.035, gain: 0.45, freq: vary(1900), q: 1.6 });
		tone(c, { at: 1.02, dur: 0.14, gain: 0.05, freq: vary(1250) });
	},
};

/** Detents closer together than this are heard as one. */
const DETENT_GAP_S = 0.025;
let lastDetent = 0;

/** Play a sound, unless sounds are off or the browser has no audio. */
export function playSound(name: SoundName): void {
	const c = audio();
	if (!c) return;
	if (name === "detent") {
		if (c.currentTime - lastDetent < DETENT_GAP_S) return;
		lastDetent = c.currentTime;
	}
	SOUNDS[name](c);
}

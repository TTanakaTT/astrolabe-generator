export interface RegionPreset {
	id: string;
	lat: number;
	lon: number;
}

/**
 * Regions with major observatories around the world, listed from west to
 * east; each sits at one of its observatories. Display names live in the
 * locale files under `presets.<id>`.
 */
export const PRESETS: readonly RegionPreset[] = [
	{ id: "hawaii", lat: 19.82, lon: -155.47 },
	{ id: "california", lat: 33.36, lon: -116.86 },
	{ id: "atacama", lat: -24.63, lon: -70.4 },
	{ id: "canary", lat: 28.76, lon: -17.89 },
	{ id: "london", lat: 51.48, lon: 0 },
	{ id: "paris", lat: 48.84, lon: 2.34 },
	{ id: "capetown", lat: -33.93, lon: 18.48 },
	{ id: "petersburg", lat: 59.77, lon: 30.33 },
	{ id: "samarkand", lat: 39.67, lon: 66.98 },
	{ id: "nanjing", lat: 32.07, lon: 118.82 },
	{ id: "tokyo", lat: 35.68, lon: 139.54 },
	{ id: "sydney", lat: -33.87, lon: 151.21 },
];

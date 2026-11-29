export interface CityPreset {
	id: string;
	lat: number;
	lon: number;
}

/**
 * City presets spread around the world, listed from west to east. Display
 * names live in the locale files under `presets.<id>`.
 */
export const PRESETS: readonly CityPreset[] = [
	{ id: "honolulu", lat: 21.31, lon: -157.86 },
	{ id: "newyork", lat: 40.71, lon: -74.01 },
	{ id: "saopaulo", lat: -23.55, lon: -46.63 },
	{ id: "reykjavik", lat: 64.15, lon: -21.94 },
	{ id: "london", lat: 51.51, lon: -0.13 },
	{ id: "capetown", lat: -33.92, lon: 18.42 },
	{ id: "cairo", lat: 30.04, lon: 31.24 },
	{ id: "baghdad", lat: 33.31, lon: 44.37 },
	{ id: "delhi", lat: 28.61, lon: 77.21 },
	{ id: "singapore", lat: 1.35, lon: 103.82 },
	{ id: "tokyo", lat: 35.68, lon: 139.69 },
	{ id: "sydney", lat: -33.87, lon: 151.21 },
];

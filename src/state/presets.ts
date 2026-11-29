export interface CityPreset {
	id: string;
	lat: number;
	lon: number;
}

/**
 * Places with major observatories around the world, listed from west to east.
 * Display names live in the locale files under `presets.<id>`.
 */
export const PRESETS: readonly CityPreset[] = [
	{ id: "maunakea", lat: 19.82, lon: -155.47 },
	{ id: "palomar", lat: 33.36, lon: -116.86 },
	{ id: "paranal", lat: -24.63, lon: -70.4 },
	{ id: "lapalma", lat: 28.76, lon: -17.89 },
	{ id: "greenwich", lat: 51.48, lon: 0 },
	{ id: "paris", lat: 48.84, lon: 2.34 },
	{ id: "sutherland", lat: -32.38, lon: 20.81 },
	{ id: "pulkovo", lat: 59.77, lon: 30.33 },
	{ id: "samarkand", lat: 39.67, lon: 66.98 },
	{ id: "purplemountain", lat: 32.07, lon: 118.82 },
	{ id: "mitaka", lat: 35.67, lon: 139.54 },
	{ id: "parkes", lat: -33, lon: 148.26 },
];

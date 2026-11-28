export interface CityPreset {
  id: string;
  lat: number;
  lon: number;
}

/** City presets. Display names live in the locale files under `presets.<id>`. */
export const PRESETS: readonly CityPreset[] = [
  { id: 'tokyo', lat: 35.68, lon: 139.69 },
  { id: 'sapporo', lat: 43.06, lon: 141.35 },
  { id: 'osaka', lat: 34.69, lon: 135.5 },
  { id: 'fukuoka', lat: 33.59, lon: 130.4 },
  { id: 'naha', lat: 26.21, lon: 127.68 },
  { id: 'london', lat: 51.51, lon: -0.13 },
  { id: 'paris', lat: 48.86, lon: 2.35 },
  { id: 'newyork', lat: 40.71, lon: -74.01 },
  { id: 'cairo', lat: 30.04, lon: 31.24 },
  { id: 'baghdad', lat: 33.31, lon: 44.37 },
  { id: 'samarkand', lat: 39.65, lon: 66.96 },
  { id: 'sydney', lat: -33.87, lon: 151.21 },
  { id: 'equator', lat: 0, lon: 0 },
];

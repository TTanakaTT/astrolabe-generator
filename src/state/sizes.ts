/** The sizes of image the drawing is saved at, named after screens. */
export const RESOLUTIONS = ["hd", "fhd", "4k"] as const;
export type Resolution = (typeof RESOLUTIONS)[number];

/** The screen each size is named after, in pixels; the image fits on it. */
export const SCREENS: Record<Resolution, { w: number; h: number }> = {
	hd: { w: 1280, h: 720 },
	fhd: { w: 1920, h: 1080 },
	"4k": { w: 3840, h: 2160 },
};

export const isResolution = (v: unknown): v is Resolution =>
	RESOLUTIONS.includes(v as Resolution);

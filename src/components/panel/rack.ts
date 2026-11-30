/**
 * Whether the rack's top, `top` from the top of the window, has been
 * scrolled above the place it is brought back to on changing pages, `margin`
 * down (its scroll margin).
 */
export const rackTopHidden = (top: number, margin: number) =>
	top < (Number.isFinite(margin) ? margin : 0);

// Shared by the tracker's card panels (usePanel) and the Menu panel (menu-panel.ts). Its own leaf
// module, so every page can load the Menu script without the tracker's React code.

/** A panel keeps this far from the screen's edges. */
export const PANEL_EDGE = 8
/** A tap can nudge the page a few pixels; only a scroll past this closes a panel. */
export const SCROLL_SLACK = 8

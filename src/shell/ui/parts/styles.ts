/**
 * Shared class lists (spec 004 contracts/ui-parts.md): the 3D game buttons
 * of global.css plus layout. Token utilities only (spec 003 FR-019); every
 * target ≥ 44 px (FR-022).
 */
export const primaryButton = 'btn-3d btn-green';

export const secondaryButton = 'btn-3d btn-plain';

export const dangerButton = 'btn-3d btn-red';

/** Square, for an icon alone; the button carries the accessible name. */
export const iconButton = 'btn-3d btn-plain size-12 px-0';

/** Square at the 44 px minimum, where a row holds several icons (spec 010). */
export const smallIconButton = 'btn-3d btn-plain size-11 px-0';

export const textInput =
  'min-h-12 w-full min-w-0 rounded-control border-2 border-line bg-surface-raised px-3 text-lg font-semibold text-ink';

/**
 * The page frame (spec 012 FR-003): 448 px in one column, 1152 px in two.
 * Header, notices, main, and the loading frame share it, so their edges align.
 */
export const frameWidth = 'mx-auto max-w-md px-4 two-col:max-w-6xl two-col:px-6';

/**
 * A dialog's action row, always visible (spec 012 FR-009): sticky at the
 * dialog bottom, its background reaching the edges (the margins undo the
 * dialog's p-5).
 */
export const dialogActions =
  'sticky bottom-0 -mx-5 -mb-5 flex gap-3 bg-surface-raised px-5 pt-3 pb-5 shadow-[0_-1px_0_var(--color-line)]';

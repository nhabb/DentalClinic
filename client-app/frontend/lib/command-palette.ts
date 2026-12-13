/** The window event CommandPalette listens to; anything may open it without importing it. */
export const OPEN_COMMAND_PALETTE = "bs:open-command-palette";

export function openCommandPalette(): void {
  window.dispatchEvent(new Event(OPEN_COMMAND_PALETTE));
}

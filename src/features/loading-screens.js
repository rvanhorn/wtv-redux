/** What covers the wait between the click on a video and its player, by name and label. The first is the default. */
export const LOADING_SCREENS = [
  ['doors', 'Blast Doors'],
  ['classic', 'Classic'],
];

export function isLoadingScreen(value) {
  return LOADING_SCREENS.some(([name]) => name === value);
}

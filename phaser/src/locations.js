// Stable IDs also identify entries in the artwork manifest.
export const locations = Object.freeze([
  { id: 'coach-gym', title: '狗嘴訓練館' },
  { id: 'soup-lab', title: '雞湯研究所' },
  { id: 'badminton', title: '羽球館' },
  { id: 'fox-court', title: '狐狸籃球場' },
  { id: 'convenience', title: '老街便利商店' },
  { id: 'wind-lion', title: '風獅爺秘境' },
  { id: 'sea', title: '海邊存檔點' }
]);

export function locationArtwork(locationId, backgrounds = {}) {
  return backgrounds[locationId] ?? backgrounds.default ?? null;
}

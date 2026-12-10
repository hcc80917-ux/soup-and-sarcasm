// Stable IDs also identify entries in the artwork manifest.
export const locations = Object.freeze([
  { id: 'convenience', title: '便利商店' },
  { id: 'soup-lab', title: '雞湯研究所' },
  { id: 'coach-gym', title: '狗嘴訓練館' },
  { id: 'badminton', title: '羽球館' },
  { id: 'role-exchange', title: '角色交換事務所' },
  { id: 'fox-court', title: '狐狸籃球場' },
  { id: 'sea', title: '海邊' }
]);

export function locationArtwork(locationId, backgrounds = {}) {
  return backgrounds[locationId] ?? backgrounds.default ?? null;
}

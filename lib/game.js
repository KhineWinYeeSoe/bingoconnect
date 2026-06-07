export const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const generatePin = () =>
  String(Math.floor(100000 + Math.random() * 900000));

export const buildBoard = (prompts, size) => {
  const total = size * size;
  const hasFree = size === 5;
  const needed = hasFree ? total - 1 : total;
  let pool = shuffle(prompts).slice(0, needed);
  while (pool.length < needed) pool = [...pool, ...pool].slice(0, needed);
  const cells = pool.map((text, i) => ({
    id: i,
    text,
    marked: false,
    winning: false,
    free: false,
  }));
  if (hasFree) {
    const mid = Math.floor(total / 2);
    cells.splice(mid, 0, {
      id: "free",
      text: "FREE",
      marked: true,
      free: true,
      winning: false,
    });
  }
  return cells;
};

export const checkLines = (cells, size) => {
  const marked = cells.map((c) => c.marked || c.free);
  const lines = [];
  for (let r = 0; r < size; r++) {
    const row = Array.from({ length: size }, (_, c) => r * size + c);
    if (row.every((i) => marked[i])) lines.push(row);
  }
  for (let c = 0; c < size; c++) {
    const col = Array.from({ length: size }, (_, r) => r * size + c);
    if (col.every((i) => marked[i])) lines.push(col);
  }
  const diag1 = Array.from({ length: size }, (_, i) => i * size + i);
  if (diag1.every((i) => marked[i])) lines.push(diag1);
  const diag2 = Array.from({ length: size }, (_, i) => i * size + (size - 1 - i));
  if (diag2.every((i) => marked[i])) lines.push(diag2);
  return lines;
};

export const AVATAR_COLORS = [
  "#ff6b6b","#ffd93d","#6bcb77","#4d96ff",
  "#c77dff","#ff9f1c","#2ec4b6","#e71d36",
];

export const getColor = (name) =>
  AVATAR_COLORS[(name?.charCodeAt(0) ?? 0) % AVATAR_COLORS.length];

export const DEFAULT_PROMPTS = [
  "Do you have Myanmar friends?",
  "Have you tried Burmese food?",
  "Can say Mingalaba",
  "Has visited another ASEAN country",
  "Speaks more than 2 languages",
  "Has eaten mohinga",
  "Knows a Burmese word",
  "Has Myanmar classmates",
  "Loves spicy food",
  "Has been to Yangon",
  "Has tried durian",
  "Wears traditional clothing sometimes",
  "Has a pen pal abroad",
  "Has cooked a foreign dish",
  "Follows international news",
  "Has tried Thai tea",
  "Can name 5 ASEAN countries",
  "Has attended a cultural festival",
  "Listens to K-pop",
  "Has a friend from another country",
  "Has tried street food abroad",
  "Can count to 10 in another language",
  "Has celebrated a foreign holiday",
  "Has watched an anime",
  "Prefers rice over bread",
];

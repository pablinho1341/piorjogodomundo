import { PALETTE } from '../constants';

// Simple ASCII-like mapping to Palette colors
const C = PALETTE;

// Helper to create a canvas from a string pattern
// Scale is the size multiplier for the pixels
const createSprite = (pattern: string[], map: Record<string, string>, scale: number = 2): HTMLCanvasElement => {
  const rows = pattern.length;
  const cols = pattern[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = cols * scale;
  canvas.height = rows * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const char = pattern[y][x];
      if (char !== '.' && map[char]) {
        ctx.fillStyle = map[char];
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
  }
  return canvas;
};

// --- SPRITE PATTERNS ---

// 15x25 (scales to 30x50)
const PLAYER_PATTERN = [
  ".....#####.....",
  "....#BBBBB#....",
  "....#BBBBB#....",
  "....#BSSSB#....",
  "....#BSSSB#....", // Head
  "....#######....",
  "...##AAAAA##...",
  "..#AA#AAA#AA#..",
  "..#AA#AAA#AA#..", // Shoulders
  "..#AA#AAA#AA#..",
  "..#..AAAAA..#..",
  ".....AAAAA.....", // Torso
  ".....AAAAA.....",
  "....#######....",
  "....#LL#LL#....",
  "....#LL#LL#....", // Legs
  "....#LL#LL#....",
  "....#LL#LL#....",
  "....#LL#LL#....",
  "....#LL#LL#....",
  "...##LL#LL##...",
  "...#FF.#.FF#...", // Feet
  "...####.####...",
  "..............."
];

const PLAYER_MAP = {
  '#': C.outline,
  'B': C.p_dark, // Helmet
  'S': C.skin_base, // Face
  'A': C.p_base, // Armor
  'L': C.p_dark, // Pants/Legs
  'F': '#3f2e21', // Boots
};

// Sword (Horizontal) - we will rotate in code
const SWORD1_PATTERN = [
  ".......#.......",
  "......#S#......",
  ".....#SSS#.....",
  "....#SSSSS#....",
  "...#SSSSSSS#...",
  "..#SSSSSSSSS#..",
  ".#SSSSSSSSSSS#.",
  "##HHHHHHHHHHH##",
  "..#BBBBBBBBB#..",
  "...#BBBBBBB#..."
]; 
// Actually sword should be drawn pointing right for rotation math.
// Let's define a 32x10 sprite pointing right.
const SWORD_PATTERN = [
  ".....................##.......",
  "...................##LL##.....",
  ".................##LLLLLL#....",
  ".################LLLLLLLLL#...",
  "#GGGGGGGGGGGGGGGGLLLLLLLLLL#..", // Blade
  ".################LLLLLLLLL#...",
  ".................##LLLLLL#....",
  "...................##LL##.....",
  ".....................##......."
];
// Simplified swords
const SWORD_MAP_1 = { '#': C.outline, 'G': '#cbd5e1', 'L': '#94a3b8' };
const SWORD_MAP_2 = { '#': C.outline, 'G': '#93c5fd', 'L': '#60a5fa' }; // Glowing
const SWORD_MAP_3 = { '#': C.outline, 'G': '#fde047', 'L': '#eab308' }; // Gold

// Zombie 20x25 (scales to 40x50)
const ZOMBIE_PATTERN = [
  ".....######.....",
  "....#GGGGGG#....",
  "...#GGGGGGGG#...",
  "...#GRGGRGGG#...", // R=Red eye/blood
  "...#GGRGGGGG#...",
  "....#GGGGGG#....", // Head
  "....########....",
  "...#CC#CC#CC#...", // C=Cloth
  "..#CC#CCCC#CC#..",
  ".#CC#CCCCCC#CC#.",
  ".#G#CCCCCCCC#G#.", // Hands exposed
  ".#.#CCCCCCCC#.#.",
  "....CCCCCCCC....",
  "....########....",
  "....#LL#LL#.....",
  "....#LL#LL#.....",
  "....#LL#LL#.....",
  "....#LL#LL#.....",
  "....#LL#LL#.....",
  "...##LL#LL##....",
  "...####.####....",
];

const ZOMBIE_MAP = {
  '#': C.outline,
  'G': C.z_base,
  'R': '#ef4444', // Blood/Eye
  'C': '#78350f', // Brown shirt
  'L': '#451a03', // Dark pants
};

const FAST_ZOMBIE_MAP = {
  ...ZOMBIE_MAP,
  'G': C.f_base, // Purple skin
  'C': '#1e1b4b', // Dark blue shirt
};

const TANK_ZOMBIE_MAP = {
  ...ZOMBIE_MAP,
  'G': C.t_base, // Red skin
  'C': '#171717', // Black armor
};

const ARMORED_ZOMBIE_MAP = {
  ...ZOMBIE_MAP,
  'G': '#64748b', // Grey skin
  'C': '#94a3b8', // Silver armor
  'L': '#475569',
};

// Bat (Small, 16x10)
const BAT_PATTERN = [
  "................",
  ".#............#.",
  "#W#..........#W#",
  "#WW#........#WW#",
  ".#WW########WW#.",
  "..#WWWWWWWWWW#..",
  "...#BBBBBBBB#...",
  "....#BBBBBB#....",
  ".....#BBBB#.....",
  "......####......"
];

const BAT_MAP = {
  '#': C.outline,
  'W': '#7c3aed', // Purple wing
  'B': '#4c1d95', // Dark body
};

// Item: Potion (12x12 scales to ~24x24 or 30x30)
const POTION_PATTERN = [
  "....####....",
  "....#CC#....", // Cork
  "....#CC#....",
  "...##GG##...", // Glass neck
  "..#GGGGGG#..",
  ".#GLRRRRRG#.", // Liquid
  ".#GRRRRRRG#.",
  ".#GRRRRRRG#.",
  "..#GRRRRG#..",
  "...######..."
];
const POTION_MAP = {
  '#': C.outline,
  'C': '#a16207',
  'G': '#e2e8f0', // Glass
  'L': '#ffffff', // Highlight
  'R': '#ef4444', // Red liquid
};

// Item: Upgrade (Orb)
const UPGRADE_PATTERN = [
  "....####....",
  "..##GGGG##..",
  ".#GGYYYYGG#.",
  ".#GYYYYYYG#.",
  "#GYYWWWWYYG#", // W=White glint
  "#GYYYYYYYYG#",
  ".#GYYYYYYG#.",
  ".#GGYYYYGG#.",
  "..##GGGG##..",
  "....####...."
];
const UPGRADE_MAP = {
  '#': '#854d0e', // Dark Gold
  'G': '#eab308', // Gold
  'Y': '#facc15', // Yellow
  'W': '#ffffff',
};

// Environment: Grass Tile 32x32
const createGroundPattern = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if(!ctx) return canvas;

  // Base
  ctx.fillStyle = C.ground_dark;
  ctx.fillRect(0, 0, 32, 32);

  // Noise
  for(let i=0; i<40; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? '#334155' : '#0f172a';
    ctx.fillRect(Math.random()*32, Math.random()*32, 2, 2);
  }
  
  // Grass Top
  ctx.fillStyle = C.grass_dark;
  ctx.fillRect(0,0,32,6);
  ctx.fillStyle = C.grass_light;
  ctx.fillRect(0,0,32,3);
  
  return canvas;
};

// Public Accessor
export const SpriteLibrary = {
  player: createSprite(PLAYER_PATTERN, PLAYER_MAP, 2),
  sword1: createSprite(SWORD_PATTERN, SWORD_MAP_1, 2),
  sword2: createSprite(SWORD_PATTERN, SWORD_MAP_2, 2),
  sword3: createSprite(SWORD_PATTERN, SWORD_MAP_3, 2),
  zombie: createSprite(ZOMBIE_PATTERN, ZOMBIE_MAP, 2),
  fast: createSprite(ZOMBIE_PATTERN, FAST_ZOMBIE_MAP, 1.5), // Smaller scale for fast
  tank: createSprite(ZOMBIE_PATTERN, TANK_ZOMBIE_MAP, 3), // Big scale for tank
  armored: createSprite(ZOMBIE_PATTERN, ARMORED_ZOMBIE_MAP, 2),
  bat: createSprite(BAT_PATTERN, BAT_MAP, 2),
  potion: createSprite(POTION_PATTERN, POTION_MAP, 2.5),
  upgrade: createSprite(UPGRADE_PATTERN, UPGRADE_MAP, 2.5),
  ground: createGroundPattern(),
};
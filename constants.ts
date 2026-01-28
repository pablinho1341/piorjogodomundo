import { Difficulty, GameConfig, EnemyType } from './types';

export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 450;
export const GROUND_HEIGHT = 50;

export const GRAVITY = 0.6;
export const JUMP_FORCE = -12;
export const MOVE_SPEED = 3; 

export const ATTACK_DURATION = 15; 
export const ATTACK_COOLDOWN = 30; 
export const ATTACK_RANGE = 60;

export const DEFAULT_CONFIG: GameConfig = {
  music: false, 
  sfx: true,
  difficulty: Difficulty.NORMAL,
};

// Advanced Palette for Pixel Art
export const PALETTE = {
  white: '#f8fafc',
  black: '#020617',
  outline: '#0f172a',
  
  // Player Blues
  p_light: '#60a5fa',
  p_base: '#3b82f6',
  p_dark: '#1d4ed8',
  
  // Skin
  skin_light: '#fca5a5',
  skin_base: '#f87171',
  
  // Zombie Greens
  z_light: '#86efac',
  z_base: '#22c55e',
  z_dark: '#15803d',
  
  // Enemy Purples (Fast)
  f_light: '#d8b4fe',
  f_base: '#a855f7',
  f_dark: '#7e22ce',
  
  // Enemy Reds (Tank)
  t_light: '#fda4af',
  t_base: '#f43f5e',
  t_dark: '#be123c',

  // Environment
  sky_top: '#0f172a',
  sky_bot: '#1e293b',
  ground_light: '#334155',
  ground_dark: '#1e293b',
  grass_light: '#166534',
  grass_dark: '#14532d',
  wood_light: '#78350f',
  wood_dark: '#451a03',
  leaves_light: '#15803d',
  leaves_dark: '#14532d',
};

export const COLORS = {
  bg: '#0f172a',
  fog: 'rgba(15, 23, 42, 0.4)', // Deprecated in favor of dynamic cycle, but kept for fallback
  player: PALETTE.p_base,
  playerAttack: '#ef4444',
  potion: '#ef4444',
  upgrade: '#fbbf24',
  ground: PALETTE.ground_dark,
};

export const ENEMY_STATS: Record<EnemyType, { hp: number; speed: number; w: number; h: number; color: string; score: number }> = {
  zombie: { hp: 2, speed: 2, w: 40, h: 50, color: PALETTE.z_base, score: 100 }, 
  fast: { hp: 1, speed: 5, w: 30, h: 40, color: PALETTE.f_base, score: 200 },   
  tank: { hp: 8, speed: 1, w: 60, h: 80, color: PALETTE.t_base, score: 500 },
  bat: { hp: 1, speed: 3.5, w: 30, h: 20, color: '#a78bfa', score: 150 }, // Flying, low HP
  armored: { hp: 4, speed: 1.5, w: 40, h: 50, color: '#94a3b8', score: 300 }, // Slate-400, tough
};

export const POTION_SIZE = 30;
export const POTION_HEAL_AMOUNT = 1;

export const UPGRADE_SIZE = 25;

export const WEAPON_STATS: Record<number, { damage: number; range: number; cooldown: number; color: string; width: number }> = {
  1: { damage: 1, range: 60, cooldown: 30, color: '#cbd5e1', width: 40 }, // Iron/Silver
  2: { damage: 2, range: 80, cooldown: 25, color: '#60a5fa', width: 55 }, // Enchanted Blue
  3: { damage: 4, range: 100, cooldown: 15, color: '#fbbf24', width: 70 }, // Gold
};

// --- DAY / NIGHT CYCLE ---
export const CYCLE_DURATION = 10800; // 3 minutes at 60fps

export interface CyclePhase {
  percent: number;
  color: [number, number, number, number]; // RGBA
  name: string;
}

export const CYCLE_STOPS: CyclePhase[] = [
  { percent: 0.0, color: [0, 0, 0, 0], name: 'DAY' },
  { percent: 0.3, color: [0, 0, 0, 0], name: 'DAY' },
  { percent: 0.45, color: [249, 115, 22, 0.3], name: 'SUNSET' }, // Orange-500
  { percent: 0.55, color: [2, 6, 23, 0.7], name: 'NIGHT' }, // Slate-950
  { percent: 0.85, color: [2, 6, 23, 0.7], name: 'NIGHT' },
  { percent: 0.95, color: [99, 102, 241, 0.2], name: 'DAWN' }, // Indigo-500
  { percent: 1.0, color: [0, 0, 0, 0], name: 'DAY' },
];
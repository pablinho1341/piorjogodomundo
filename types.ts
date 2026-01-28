export enum ViewState {
  MENU = 'MENU',
  GAME = 'GAME',
  CONFIGS = 'CONFIGS',
  GAME_OVER = 'GAME_OVER',
}

export enum Difficulty {
  EASY = 'EASY',
  NORMAL = 'NORMAL',
  HARD = 'HARD',
}

export interface GameConfig {
  music: boolean;
  sfx: boolean;
  difficulty: Difficulty;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Entity extends Rect {
  id: string; // Unique identifier for audio/logic
  vx: number;
  vy: number;
  color: string;
  isDead: boolean;
  lastHitFrame?: number; // For debouncing hits
}

export interface Player extends Entity {
  isGrounded: boolean;
  isAttacking: boolean;
  attackTimer: number;
  hp: number;
  maxHp: number;
  invincibilityTimer: number;
  weaponLevel: number;
}

export type EnemyType = 'zombie' | 'fast' | 'tank' | 'bat' | 'armored';

export interface Enemy extends Entity {
  type: EnemyType;
  hp: number;
  maxHp: number;
  scoreValue: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

export interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  type: 'firefly' | 'mist';
  size: number;
}

export interface Potion extends Rect {
  vx: number;
  isConsumed: boolean;
  bobOffset: number;
}

export interface UpgradeItem extends Rect {
  vx: number;
  isConsumed: boolean;
  bobOffset: number;
  level: number; // The level it grants (or just generic upgrade)
}
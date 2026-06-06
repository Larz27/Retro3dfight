/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type CharacterId = 'ryuden' | 'kage' | 'ignis' | 'frost';

export type GameMode = 'AI_VS' | 'LOCAL_PVP' | 'TRAINING';

export type GameState = 'INTRO' | 'CHAR_SELECT' | 'MATCH_INTRO' | 'PLAYING' | 'ROUND_OVER' | 'MATCH_OVER';

export interface SpecialMove {
  name: string;
  keys: string[];
  description: string;
  energyCost: number;
  damage: number;
}

export interface CharacterTemplate {
  id: CharacterId;
  name: string;
  tagline: string;
  bio: string;
  colorTheme: string; // Tailwind color e.g. 'indigo'
  accentColor: string; // Hex color for canvas drawings
  secondaryColor: string; // Hex color for highlights
  glowColor: string; // Canvas glow
  stats: {
    power: number; // 1-5
    speed: number;
    range: number;
    defense: number;
  };
  moves: {
    special: SpecialMove;
    ultimate: SpecialMove;
  };
}

export interface Fighter {
  id: CharacterId;
  name: string;
  isP2: boolean;
  score: number; // rounds won
  
  // Physics and Position
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  direction: 1 | -1; // 1 = right, -1 = left
  isGrounded: boolean;
  isCrouching: boolean;
  
  // Stats
  health: number;
  maxHealth: number;
  energy: number;
  maxEnergy: number;
  
  // Combat Stance & Action Cooldowns
  actionState: 'idle' | 'walk-fwd' | 'walk-back' | 'jump' | 'punch' | 'kick' | 'special' | 'ultimate' | 'hit' | 'block' | 'ko' | 'win';
  actionTimer: number; // Frames remaining in the current state
  invincibleTimer: number; // Frames of invincibility
  freezeTimer: number; // For Ice Freeze debuff
  burnTimer: number; // For Fire Burn damage over time
  shadowDashActive: boolean; // Specially for Kage
  
  // Blocking & Guard Break
  isBlocking: boolean;
  guardGauge: number;
  maxGuardGauge: number;
  
  // Combo metrics
  comboCount: number;
  comboTimer: number;
}

export interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  owner: 'p1' | 'p2';
  color: string;
  glow: string;
  type: 'fireball' | 'shadow' | 'pillar' | 'ice';
  freezeEffect?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number; // 0 to 1
  decay: number;
  glow?: string;
  type?: 'sparks' | 'dust' | 'magic' | 'flame' | 'ice' | 'shadow';
}

export interface HitEffect {
  x: number;
  y: number;
  text: string;
  color: string;
  size: number;
  life: number; // Frames
  vx: number;
  vy: number;
}

export interface InputState {
  // P1 Keys (WASD + Action Keys: J, K, L, I)
  KeyW: boolean;
  KeyA: boolean;
  KeyS: boolean;
  KeyD: boolean;
  KeyJ: boolean; // Punch / Light Attack
  KeyK: boolean; // Kick / Heavy Attack
  KeyL: boolean; // Special Move
  KeyI: boolean; // Ultimate Move
  
  // P2 Keys (Arrow Keys + Action Keys: 1, 2, 3, 4 on numpad OR U, O, P, [ swap)
  // Let's support standard Arrow Keys + Numpad or Arrow Keys + U, I, O, P
  ArrowUp: boolean;
  ArrowLeft: boolean;
  ArrowDown: boolean;
  ArrowRight: boolean;
  KeyU: boolean; // P2 Punch
  KeyO: boolean; // P2 Kick
  KeyP: boolean; // P2 Special
  BracketLeft: boolean; // P2 Ultimate
}

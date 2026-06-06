/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CharacterTemplate } from './types';

export const CHARACTER_ROSTER: CharacterTemplate[] = [
  {
    id: 'ryuden',
    name: 'Ryuden',
    tagline: 'The Dragon Awakened',
    bio: 'A traditional martial arts student who masters the hidden fire of the Dragon Spirit. Balanced and disciplined.',
    colorTheme: 'rose', 
    accentColor: '#ef4444', // Red
    secondaryColor: '#fecdd3', // Pinkish
    glowColor: 'rgba(239, 68, 68, 0.4)',
    stats: {
      power: 4,
      speed: 3,
      range: 4,
      defense: 3
    },
    moves: {
      special: {
        name: 'Dragon Fireball (Hadouken)',
        keys: ['Q', 'or', 'Special Key [L]'],
        description: 'Launches a flame projectile straight ahead.',
        energyCost: 20,
        damage: 12
      },
      ultimate: {
        name: 'Rising Fire Storm',
        keys: ['E', 'or', 'Ultimate Key [I]'],
        description: 'A series of explosive fists generating a high-damage flame wall.',
        energyCost: 60,
        damage: 32
      }
    }
  },
  {
    id: 'kage',
    name: 'Kage',
    tagline: 'The Silent Rogue',
    bio: 'Born in the pitch black shadows, Kage moves faster than sound itself. Masters shadow dashes and close-quarter flurry strikes.',
    colorTheme: 'purple',
    accentColor: '#a855f7', // Purple
    secondaryColor: '#e9d5ff', // Lavender
    glowColor: 'rgba(168, 85, 247, 0.4)',
    stats: {
      power: 3,
      speed: 5,
      range: 2,
      defense: 2
    },
    moves: {
      special: {
        name: 'Shadow Strike Dash',
        keys: ['Q', 'or', 'Special Key [L]'],
        description: 'Dashes forward at ultra-high speed, slashing through the opponent.',
        energyCost: 15,
        damage: 10
      },
      ultimate: {
        name: 'Eclipse Void Combo',
        keys: ['E', 'or', 'Ultimate Key [I]'],
        description: 'Teleports behind the opponent and unleashes a flurry of shadow cuts.',
        energyCost: 50,
        damage: 28
      }
    }
  },
  {
    id: 'ignis',
    name: 'Ignis',
    tagline: 'Scorched Earth Vanguard',
    bio: 'An ancient pyromancer clad in molten copper armor. Slow other than her heavy fiery strikes, which command immense ranged control.',
    colorTheme: 'amber',
    accentColor: '#f59e0b', // Amber/Gold
    secondaryColor: '#fef3c7', // Cream
    glowColor: 'rgba(245, 158, 11, 0.4)',
    stats: {
      power: 5,
      speed: 2,
      range: 5,
      defense: 4
    },
    moves: {
      special: {
        name: 'Erupting Pillar',
        keys: ['Q', 'or', 'Special Key [L]'],
        description: 'Summons an erupting column of absolute magma right under the opponent.',
        energyCost: 25,
        damage: 15
      },
      ultimate: {
        name: 'Supernova Collapse',
        keys: ['E', 'or', 'Ultimate Key [I]'],
        description: 'Condenses a massive flame ball that slowly travels forward, dragging and burning the opponent.',
        energyCost: 70,
        damage: 38
      }
    }
  },
  {
    id: 'frost',
    name: 'Frost',
    tagline: 'The North Crown Guardian',
    bio: 'A cold, calculated guard from the ancient frosty peaks. Utilizes crystal-ice spears to freeze target opponents in place.',
    colorTheme: 'sky',
    accentColor: '#0ea5e9', // Sky Blue
    secondaryColor: '#e0f2fe', // Ice White
    glowColor: 'rgba(14, 165, 233, 0.4)',
    stats: {
      power: 3,
      speed: 4,
      range: 3,
      defense: 5
    },
    moves: {
      special: {
        name: 'Ice Freeze Spear',
        keys: ['Q', 'or', 'Special Key [L]'],
        description: 'Fires an icy lance. Upon impact, freezes the opponent solid for 1.2 seconds.',
        energyCost: 25,
        damage: 8
      },
      ultimate: {
        name: 'Zero Absolute Blizzard',
        keys: ['E', 'or', 'Ultimate Key [I]'],
        description: 'Shatters the ground, sending massive icy crystals across the stage to knock the opponent back.',
        energyCost: 55,
        damage: 26
      }
    }
  }
];

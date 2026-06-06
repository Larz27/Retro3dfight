/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { CharacterId, GameMode, GameState, Fighter, Projectile, Particle, InputState, HitEffect, CharacterTemplate } from '../types';
import { CHARACTER_ROSTER } from '../data';
import { SoundSynth } from '../hooks/useSoundSynth';
import { Play, RotateCcw, Volume2, VolumeX, ShieldAlert, Zap, Heart, Flame, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

interface GameCanvasProps {
  p1CharId: CharacterId;
  p2CharId: CharacterId;
  mode: GameMode;
  onBackToMenu: () => void;
  soundSynth: SoundSynth;
}

type StageId = 'tokyo' | 'temple' | 'glacier';

interface Stage {
  id: StageId;
  name: string;
  bgColor: string;
  groundColor: string;
  gridColor: string;
}

const STAGES: Stage[] = [
  { id: 'tokyo', name: 'NEON TOKYO STREETS', bgColor: '#020617', groundColor: '#0f172a', gridColor: '#38bdf8' },
  { id: 'temple', name: 'DRAGON DOJO', bgColor: '#180505', groundColor: '#2d0f0f', gridColor: '#f43f5e' },
  { id: 'glacier', name: 'CRYSTAL COLISEUM', bgColor: '#081729', groundColor: '#0c223c', gridColor: '#22d3ee' }
];

export const GameCanvas: React.FC<GameCanvasProps> = ({
  p1CharId,
  p2CharId,
  mode,
  onBackToMenu,
  soundSynth,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Sound control
  const [isMuted, setIsMuted] = useState<boolean>(soundSynth.isMuted);

  // Stage Selection
  const [currentStage, setCurrentStage] = useState<StageId>('tokyo');

  // Game Score & States
  const [gameState, setGameState] = useState<GameState>('MATCH_INTRO');
  const [p1Wins, setP1Wins] = useState<number>(0);
  const [p2Wins, setP2Wins] = useState<number>(0);
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [matchWinner, setMatchWinner] = useState<'p1' | 'p2' | null>(null);
  
  // Fight Core States displayed on modern UI
  const [p1HP, setP1HP] = useState<number>(100);
  const [p2HP, setP2HP] = useState<number>(100);
  const [p1Energy, setP1Energy] = useState<number>(0);
  const [p2Energy, setP2Energy] = useState<number>(0);
  const [fightTimer, setFightTimer] = useState<number>(99);
  const [p1Combo, setP1Combo] = useState<number>(0);
  const [p2Combo, setP2Combo] = useState<number>(0);

  // Screen shake timer
  const screenShakeRef = useRef<number>(0);

  // Setup actual reactive mutable ref-states for the 60fps canvas loop
  const p1CharacterTemplate = CHARACTER_ROSTER.find((c) => c.id === p1CharId)!;
  const p2CharacterTemplate = CHARACTER_ROSTER.find((c) => c.id === p2CharId)!;

  const defaultFighter = (id: CharacterId, isP2: boolean): Fighter => ({
    id,
    name: isP2 ? CHARACTER_ROSTER.find((c) => c.id === id)!.name : CHARACTER_ROSTER.find((c) => c.id === id)!.name,
    isP2,
    score: 0,
    x: isP2 ? 580 : 180,
    y: 350, // Ground is around 350
    vx: 0,
    vy: 0,
    width: 60,
    height: 125,
    direction: isP2 ? -1 : 1,
    isGrounded: true,
    isCrouching: false,
    health: 100,
    maxHealth: 100,
    energy: 10,
    maxEnergy: 100,
    actionState: 'idle',
    actionTimer: 0,
    invincibleTimer: 0,
    freezeTimer: 0,
    burnTimer: 0,
    shadowDashActive: false,
    isBlocking: false,
    guardGauge: 100,
    maxGuardGauge: 100,
    comboCount: 0,
    comboTimer: 0,
  });

  const p1Ref = useRef<Fighter>(defaultFighter(p1CharId, false));
  const p2Ref = useRef<Fighter>(defaultFighter(p2CharId, true));
  const aiDecisionDelayRef = useRef<number>(0);

  // Game accessories arrays
  const projectilesRef = useRef<Projectile[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const hitEffectsRef = useRef<HitEffect[]>([]);
  const keyboardStateRef = useRef<InputState>({
    KeyW: false, KeyA: false, KeyS: false, KeyD: false, KeyJ: false, KeyK: false, KeyL: false, KeyI: false,
    ArrowUp: false, ArrowLeft: false, ArrowDown: false, ArrowRight: false, KeyU: false, KeyO: false, KeyP: false, BracketLeft: false
  });

  // Timers
  const roundTimeFramesRef = useRef<number>(99 * 60); // 99 seconds in frames (60fps)
  const announcerTimerRef = useRef<number>(180); // 3 seconds intro animation
  const loopActiveRef = useRef<boolean>(true);

  // Mute toggle
  const handleMuteToggle = () => {
    soundSynth.toggleMute();
    setIsMuted(!isMuted);
  };

  // Stage Switcher
  const handleStageSwitch = (stage: StageId) => {
    setCurrentStage(stage);
    let soundIndex = Math.floor(Math.random() * 4);
    if (soundIndex === 0) soundSynth.playBlock();
    else if (soundIndex === 1) soundSynth.playFreeze();
    else soundSynth.playKick();
    
    // Spawn transition particles
    for (let i = 0; i < 40; i++) {
      particlesRef.current.push({
        x: Math.random() * 800,
        y: Math.random() * 450,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        color: '#ffffff',
        size: Math.random() * 4 + 2,
        life: 1,
        decay: 0.02 + Math.random() * 0.03,
        type: 'magic'
      });
    }
  };

  // Reset Arena for a new round
  const resetRound = (nextRound: number) => {
    const p1 = p1Ref.current;
    const p2 = p2Ref.current;

    p1.x = 180;
    p1.y = 350;
    p1.vx = 0;
    p1.vy = 0;
    p1.health = 100;
    p1.energy = Math.min(100, p1.energy + 15); // Carries over some bonus energy
    p1.actionState = 'idle';
    p1.actionTimer = 0;
    p1.freezeTimer = 0;
    p1.burnTimer = 0;
    p1.comboCount = 0;
    p1.isGrounded = true;

    p2.x = 580;
    p2.y = 350;
    p2.vx = 0;
    p2.vy = 0;
    p2.health = 100;
    p2.energy = Math.min(100, p2.energy + 15);
    p2.actionState = 'idle';
    p2.actionTimer = 0;
    p2.freezeTimer = 0;
    p2.burnTimer = 0;
    p2.comboCount = 0;
    p2.isGrounded = true;

    projectilesRef.current = [];
    particlesRef.current = [];
    hitEffectsRef.current = [];
    roundTimeFramesRef.current = 99 * 60;
    announcerTimerRef.current = 130; // ~2 seconds announcer pause

    setP1HP(100);
    setP2HP(100);
    setFightTimer(99);
    setP1Combo(0);
    setP2Combo(0);
    setRoundNumber(nextRound);
    setGameState('MATCH_INTRO');
    soundSynth.playBell();

    // Spawn burst of sparkles
    for (let i = 0; i < 30; i++) {
      particlesRef.current.push({
        x: 400 + (Math.random() - 0.5) * 100,
        y: 200 + (Math.random() - 0.5) * 100,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8,
        color: '#f59e0b',
        size: Math.random() * 4 + 2,
        life: 1,
        decay: 0.03,
        type: 'magic'
      });
    }
  };

  // Full Match Reset
  const handleRematch = () => {
    setP1Wins(0);
    setP2Wins(0);
    setMatchWinner(null);
    resetRound(1);
  };

  // Keyboard handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (code in keyboardStateRef.current) {
        // Prevent default actions for standard gaming keys to stop scroll jumps
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
          e.preventDefault();
        }
        keyboardStateRef.current[code as keyof InputState] = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code in keyboardStateRef.current) {
        keyboardStateRef.current[code as keyof InputState] = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    
    // Play round intro bell at the absolute startup
    soundSynth.playBell();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      loopActiveRef.current = false;
    };
  }, []);

  // Frame animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    loopActiveRef.current = true;

    // Standard high rendering limits
    const canvasWidth = 800;
    const canvasHeight = 450;
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    const gravity = 0.5;
    const groundY = 350;

    const p1 = p1Ref.current;
    const p2 = p2Ref.current;

    const gameLoop = () => {
      if (!loopActiveRef.current) return;

      // 1. CLEAR & SCREEN SHAKE
      ctx.save();
      if (screenShakeRef.current > 0) {
        const shakePower = screenShakeRef.current;
        const dx = (Math.random() - 0.5) * shakePower;
        const dy = (Math.random() - 0.5) * shakePower;
        ctx.translate(dx, dy);
        screenShakeRef.current *= 0.9; // decay
        if (screenShakeRef.current < 0.5) screenShakeRef.current = 0;
      }

      // Draw background
      drawBackground(ctx, canvasWidth, canvasHeight);

      // 2. TIMERS & INTRO GAMESTATE ACTIONS
      if (gameState === 'MATCH_INTRO') {
        announcerTimerRef.current -= 1;
        if (announcerTimerRef.current <= 0) {
          setGameState('PLAYING');
        }
      } else if (gameState === 'PLAYING') {
        if (roundTimeFramesRef.current > 0) {
          roundTimeFramesRef.current -= 1;
          if (roundTimeFramesRef.current % 60 === 0) {
            setFightTimer(Math.ceil(roundTimeFramesRef.current / 60));
          }
        } else {
          // Time out!
          handleRoundEnd('timeout');
        }
      }

      // Handle custom statuses
      handleCombatStatusTimers(p1);
      handleCombatStatusTimers(p2);

      // 3. APPLY PLAYER CONTROLS & PHYSICS
      if (gameState === 'PLAYING') {
        // Player 1 controls
        interpretPlayerInputs(p1, p2, 'p1');

        // Player 2 controls: AI or PvP
        if (mode === 'AI_VS') {
          triggerAIStance(p2, p1);
        } else {
          interpretPlayerInputs(p2, p1, 'p2');
        }
      } else {
        // Idle decelerations during intro/ko pauses
        p1.vx *= 0.85;
        p2.vx *= 0.85;
      }

      // Physics integration for both models
      applyEntityPhysics(p1, gravity, groundY, canvasWidth);
      applyEntityPhysics(p2, gravity, groundY, canvasWidth);

      // Force characters to automatically push against each other slightly if overlapping
      resolveFighterBoundaryOverlaps(p1, p2);

      // 4. ACTION CLIPS & HITBOX CHECKS
      if (gameState === 'PLAYING') {
        checkForHits(p1, p2, 'p1');
        checkForHits(p2, p1, 'p2');
      }

      // 5. UPDATE WEAPON PROJECTILES
      manageProjectiles(canvasWidth, p1, p2);

      // 6. DRAW ELEMENTS
      drawFighter(ctx, p1, p1CharacterTemplate);
      drawFighter(ctx, p2, p2CharacterTemplate);

      // Draw active Projectiles
      projectilesRef.current.forEach((proj) => {
        ctx.save();
        ctx.shadowBlur = 15;
        ctx.shadowColor = proj.glow;
        ctx.fillStyle = proj.color;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
        ctx.fill();

        // Distinct tail designs based on weapon type
        if (proj.type === 'fireball' || proj.type === 'pillar') {
          for (let i = 0; i < 4; i++) {
            ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#f59e0b';
            ctx.beginPath();
            ctx.arc(proj.x - proj.vx * 1.5 * i, proj.y + (Math.random() - 0.5) * 8, proj.radius * (0.8 - i * 0.15), 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (proj.type === 'ice') {
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(proj.x - proj.vx * 2, proj.y);
          ctx.lineTo(proj.x + 10, proj.y);
          ctx.stroke();
        } else {
          // Shadow tail
          ctx.fillStyle = 'rgba(168, 85, 247, 0.4)';
          ctx.beginPath();
          ctx.arc(proj.x - proj.vx * 1.2, proj.y, proj.radius * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // Update and Draw Particles
      updateAndDrawParticles(ctx);

      // Update and Draw Hit Floaters
      updateAndDrawHitFloaters(ctx);

      // 7. RENDER SCREEN OVERLAYS (Fight notifications)
      drawMatchHUDOverlays(ctx, canvasWidth, canvasHeight);

      ctx.restore();

      // Synchronize key reactive screen metrics back to React hooks
      setP1HP(p1.health);
      setP2HP(p2.health);
      setP1Energy(p1.energy);
      setP2Energy(p2.energy);
      setP1Combo(p1.comboCount);
      setP2Combo(p2.comboCount);

      // Loop invitation
      requestAnimationFrame(gameLoop);
    };

    requestAnimationFrame(gameLoop);

    return () => {
      loopActiveRef.current = false;
    };
  }, [p1CharId, p2CharId, mode, gameState, currentStage]);

  // Handle combat countdowns
  const handleCombatStatusTimers = (f: Fighter) => {
    if (f.invincibleTimer > 0) f.invincibleTimer--;
    if (f.freezeTimer > 0) f.freezeTimer--;
    if (f.burnTimer > 0) {
      f.burnTimer--;
      if (f.burnTimer % 15 === 0 && f.health > 1) {
        f.health -= 1; // tick damage
        soundSynth.playBurn();
        // spawn micro flame particle
        particlesRef.current.push({
          x: f.x + f.width / 2 + (Math.random() - 0.5) * 30,
          y: f.y + f.height / 3 + (Math.random() - 0.5) * 40,
          vx: (Math.random() - 0.5) * 2,
          vy: -2,
          color: '#f59e0b',
          size: Math.random() * 3 + 1,
          life: 1,
          decay: 0.05,
          type: 'flame'
        });
      }
    }
    if (f.actionTimer > 0) {
      f.actionTimer--;
      if (f.actionTimer <= 0) {
        f.actionState = 'idle';
        f.shadowDashActive = false;
      }
    }
    // Combo timer decay
    if (f.comboTimer > 0) {
      f.comboTimer--;
      if (f.comboTimer <= 0) {
        f.comboCount = 0;
      }
    }
  };

  // Convert inputs to combat motion actions
  const interpretPlayerInputs = (self: Fighter, opp: Fighter, side: 'p1' | 'p2') => {
    if (self.freezeTimer > 0 || self.health <= 0) {
      self.isBlocking = false;
      return; // Disabled
    }

    const state = keyboardStateRef.current;
    
    // Bindings mapping
    const isP1 = side === 'p1';
    const up = isP1 ? state.KeyW : state.ArrowUp;
    const down = isP1 ? state.KeyS : state.ArrowDown;
    const left = isP1 ? state.KeyA : state.ArrowLeft;
    const right = isP1 ? state.KeyD : state.ArrowRight;
    const punch = isP1 ? state.KeyJ : state.KeyU;
    const kick = isP1 ? state.KeyK : state.KeyO;
    const special = isP1 ? state.KeyL : state.KeyP;
    const ult = isP1 ? state.KeyI : state.BracketLeft;

    // Check Crouch
    self.isCrouching = down && self.isGrounded;

    // Horizontal Movement
    const speed = self.isCrouching ? 1 : 4.5;
    
    // AI Direction Auto-lock (always look towards opponent to match classic fighting games)
    self.direction = self.x < opp.x ? 1 : -1;

    // Normal moving actions only if not locked in attacking animations
    if (self.actionState === 'idle' || self.actionState === 'walk-fwd' || self.actionState === 'walk-back' || self.actionState === 'jump') {
      
      let moved = false;
      if (left) {
        self.vx = -speed;
        moved = true;
        self.actionState = self.direction === 1 ? 'walk-back' : 'walk-fwd';
        // Auto-block if heading away from opponent who is close
        self.isBlocking = self.direction === 1 && Math.abs(self.x - opp.x) < 260;
      } else if (right) {
        self.vx = speed;
        moved = true;
        self.actionState = self.direction === 1 ? 'walk-fwd' : 'walk-back';
        self.isBlocking = self.direction === -1 && Math.abs(self.x - opp.x) < 260;
      } else {
        self.vx = 0;
        self.isBlocking = false;
        if (self.isGrounded) self.actionState = 'idle';
      }

      // Jump
      if (up && self.isGrounded) {
        self.vy = -12;
        self.isGrounded = false;
        self.actionState = 'jump';
        soundSynth.playJump();
        // Spawn jump dust
        for (let i = 0; i < 8; i++) {
          particlesRef.current.push({
            x: self.x + self.width / 2,
            y: self.y + self.height,
            vx: (Math.random() - 0.5) * 4,
            vy: -Math.random() * 2,
            color: 'rgba(255,255,255,0.4)',
            size: Math.random() * 4 + 2,
            life: 1,
            decay: 0.04,
            type: 'dust'
          });
        }
      }

      // Attacks triggers (priority order)
      if (ult && self.energy >= 50) {
        triggerAttackAction(self, 'ultimate', 45);
      } else if (special && self.energy >= 20) {
        triggerAttackAction(self, 'special', 30);
      } else if (punch) {
        triggerAttackAction(self, 'punch', 15);
      } else if (kick) {
        triggerAttackAction(self, 'kick', 20);
      }
    }
  };

  // Helper trigger action
  const triggerAttackAction = (self: Fighter, attack: 'punch' | 'kick' | 'special' | 'ultimate', duration: number) => {
    self.actionState = attack;
    self.actionTimer = duration;
    self.vx = 0; // stop motion for standard attacks to register hits

    if (attack === 'punch') {
      soundSynth.playPunch();
    } else if (attack === 'kick') {
      soundSynth.playKick();
      self.vx = self.direction * 3; // tiny kick lunge
    } else if (attack === 'special') {
      self.energy -= 20;
      soundSynth.playFireball();
      spawnFighterProjectile(self);
    } else if (attack === 'ultimate') {
      self.energy -= 50;
      soundSynth.playUltimate();
      screenShakeRef.current = 12;
      triggerUltimateEffect(self);
    }
  };

  // Advanced Fighter Projectiles
  const spawnFighterProjectile = (self: Fighter) => {
    const isP1 = !self.isP2;
    const px = self.direction === 1 ? self.x + self.width + 10 : self.x - 20;
    const py = self.isCrouching ? self.y + 70 : self.y + 40;
    const velocity = self.direction * 7.5;

    let projType: 'fireball' | 'shadow' | 'pillar' | 'ice' = 'fireball';
    let color = '#ef4444';
    let glow = 'rgba(239, 68, 68, 0.7)';
    let size = 12;

    if (self.id === 'kage') {
      projType = 'shadow';
      color = '#a855f7';
      glow = 'rgba(168, 85, 247, 0.7)';
    } else if (self.id === 'ignis') {
      projType = 'pillar';
      color = '#f59e0b';
      glow = 'rgba(245, 158, 11, 0.8)';
      size = 15;
    } else if (self.id === 'frost') {
      projType = 'ice';
      color = '#38bdf8';
      glow = 'rgba(56, 189, 248, 0.7)';
      size = 10;
    }

    projectilesRef.current.push({
      id: Math.random().toString(),
      x: px,
      y: py,
      vx: velocity,
      vy: 0,
      radius: size,
      damage: projType === 'pillar' ? 16 : 11,
      owner: isP1 ? 'p1' : 'p2',
      color,
      glow,
      type: projType,
      freezeEffect: projType === 'ice'
    });
  };

  // Trigger massive character Ultimate strikes
  const triggerUltimateEffect = (self: Fighter) => {
    // Spawn aesthetic ring sparks
    for (let i = 0; i < 20; i++) {
      particlesRef.current.push({
        x: self.x + self.width / 2,
        y: self.y + self.height / 2,
        vx: (Math.random() - 0.5) * 12,
        vy: (Math.random() - 0.5) * 12,
        color: self.id === 'frost' ? '#38bdf8' : self.id === 'kage' ? '#a855f7' : '#f59e0b',
        size: Math.random() * 5 + 3,
        life: 1,
        decay: 0.03,
        type: 'magic'
      });
    }

    // Individual ult traits
    if (self.id === 'kage') {
      // Teleport instantly behind opponent and trigger flurry
      self.shadowDashActive = true;
    } else if (self.id === 'ignis') {
      // Create big slow lava ball moving forward
      const isP1 = !self.isP2;
      projectilesRef.current.push({
        id: Math.random().toString(),
        x: self.direction === 1 ? self.x + self.width + 10 : self.x - 40,
        y: self.y + 40,
        vx: self.direction * 2, // very slow but gigantic!
        vy: 0,
        radius: 35,
        damage: 35,
        owner: isP1 ? 'p1' : 'p2',
        color: '#f59e0b',
        glow: 'rgba(245, 158, 11, 0.9)',
        type: 'pillar'
      });
    } else if (self.id === 'frost') {
      // Ground crystal shatter launch
      const isP1 = !self.isP2;
      for (let i = 1; i <= 4; i++) {
        setTimeout(() => {
          if (self.health <= 0) return;
          const px = self.x + self.direction * 90 * i;
          projectilesRef.current.push({
            id: Math.random().toString(),
            x: px,
            y: 350 - 20, // Ground is at 350 Y-level
            vx: 0,
            vy: -1,
            radius: 24,
            damage: 10,
            owner: isP1 ? 'p1' : 'p2',
            color: '#7dd3fc',
            glow: 'rgba(56, 189, 248, 0.8)',
            type: 'ice'
          });
        }, i * 100);
      }
    } else {
      // Ryuden launches a massive Hadouken fireball
      const isP1 = !self.isP2;
      projectilesRef.current.push({
        id: Math.random().toString(),
        x: self.direction === 1 ? self.x + self.width + 15 : self.x - 30,
        y: self.y + 40,
        vx: self.direction * 11, // super fast
        radius: 26,
        damage: 32,
        owner: isP1 ? 'p1' : 'p2',
        color: '#ef4444',
        glow: 'rgb(244, 63, 94)',
        type: 'fireball',
        vy: 0
      });
    }
  };

  // State-machine dynamic AI
  const triggerAIStance = (ai: Fighter, user: Fighter) => {
    if (ai.freezeTimer > 0 || ai.health <= 0) {
      ai.isBlocking = false;
      return;
    }

    ai.direction = ai.x < user.x ? 1 : -1;
    const distance = Math.abs(ai.x - user.x);

    // Frame-based delay to simulate human reaction speed and give the player openings
    if (aiDecisionDelayRef.current > 0) {
      aiDecisionDelayRef.current--;
      
      // Gradually decelerate lateral velocity if idle to prevent non-stop slide
      if (ai.actionState === 'idle') {
        ai.vx *= 0.85;
      }
      return;
    }

    // Reset decision timer. Standard human reactions are ~200-400ms (12 to 24 frames at 60fps).
    // Restricting decision rate to 28-44 frames makes the AI feel fairer and paced beautifully.
    aiDecisionDelayRef.current = 28 + Math.floor(Math.random() * 16);

    // If currently performing an attack/hit/KO, preserve it
    if (ai.actionState !== 'idle' && ai.actionState !== 'walk-fwd' && ai.actionState !== 'walk-back') {
      return;
    }

    // Check user attacking to activate block. Reduced reaction chance so it isn't perfect.
    const userAttacking = ['punch', 'kick', 'special', 'ultimate'].includes(user.actionState);
    if (userAttacking && distance < 180 && Math.random() < 0.40) { // 40% reactionary guard chance
      ai.isCrouching = user.isCrouching || Math.random() < 0.5;
      ai.isBlocking = true;
      ai.vx = ai.direction * -1.5; // step back while guarding
      ai.actionState = 'walk-back';
      return;
    }

    ai.isBlocking = false;
    ai.isCrouching = false;

    // Spacing adjustments
    if (distance > 280) {
      // Wander closer
      ai.vx = ai.direction * 3.0; // slightly gentler walk speed
      ai.actionState = 'walk-fwd';

      // Fire special fireball once in a while if energy is high
      if (ai.energy >= 20 && Math.random() < 0.015) {
        triggerAttackAction(ai, 'special', 30);
      }
    } else if (distance < 75) {
      // Very close! Punch/kick decisions
      ai.vx = 0;
      const attackChoice = Math.random();
      if (ai.energy >= 50 && attackChoice < 0.25) {
        triggerAttackAction(ai, 'ultimate', 45);
      } else if (attackChoice < 0.65) {
        triggerAttackAction(ai, 'punch', 15);
      } else {
        triggerAttackAction(ai, 'kick', 20);
      }
    } else {
      // Mid-range: walk forward slowly, jump, block or shoot
      if (Math.random() < 0.01 && ai.energy >= 50) {
        triggerAttackAction(ai, 'ultimate', 45);
      } else if (Math.random() < 0.04) {
        // Trigger kick lunge
        triggerAttackAction(ai, 'kick', 20);
      } else if (Math.random() < 0.02 && ai.isGrounded) {
        // Jump toward user
        ai.vy = -10.5;
        ai.vx = ai.direction * 3;
        ai.isGrounded = false;
        ai.actionState = 'jump';
        soundSynth.playJump();
      } else {
        // Hover around spacing
        ai.vx = ai.direction * 1.8;
        ai.actionState = 'walk-fwd';
      }
    }
  };

  // Apply standard physics
  const applyEntityPhysics = (f: Fighter, grav: number, gY: number, cw: number) => {
    f.x += f.vx;
    f.y += f.vy;

    // Apply gravity
    if (!f.isGrounded) {
      f.vy += grav;
    }

    // Ground collar
    if (f.y + f.height >= gY) {
      f.y = gY - f.height;
      f.vy = 0;
      if (!f.isGrounded) {
        f.isGrounded = true;
        if (f.actionState === 'jump') {
          f.actionState = 'idle';
        }
        // Spawn dusty landing lines
        for (let i = 0; i < 5; i++) {
          particlesRef.current.push({
            x: f.x + f.width / 2 + (Math.random() - 0.5) * 30,
            y: gY,
            vx: (Math.random() - 0.5) * 3,
            vy: -0.5,
            color: 'rgba(255,255,255,0.35)',
            size: Math.random() * 3 + 1,
            life: 1,
            decay: 0.05,
            type: 'dust'
          });
        }
      }
    }

    // Map bounds
    if (f.x < 10) f.x = 10;
    if (f.x + f.width > cw - 10) f.x = cw - f.width - 10;
  };

  // Fighter overlapping pushing
  const resolveFighterBoundaryOverlaps = (f1: Fighter, f2: Fighter) => {
    const isOverlapping = f1.x + f1.width > f2.x && f1.x < f2.x + f2.width;
    if (isOverlapping) {
      const midPoint = (f1.x + f1.width / 2 + (f2.x + f2.width / 2)) / 2;
      const pushFactor = 3.5;
      if (f1.x < f2.x) {
        f1.x = midPoint - f1.width - pushFactor;
        f2.x = midPoint + pushFactor;
      } else {
        f1.x = midPoint + pushFactor;
        f2.x = midPoint - f2.width - pushFactor;
      }
    }
  };

  // Hitbox collision verification
  const checkForHits = (attacker: Fighter, defender: Fighter, side: 'p1' | 'p2') => {
    if (defender.health <= 0 || defender.invincibleTimer > 0) return;

    // Hit actions are checked upon frames 3 to 10 of standard strikes
    const state = attacker.actionState;
    const isAttackingFrame = attacker.actionTimer >= 5 && attacker.actionTimer <= 15;

    if (!isAttackingFrame || (state !== 'punch' && state !== 'kick' && state !== 'ultimate')) {
      return;
    }

    // Project dynamic hitboxes forward based on facing direction
    let hx = 0;
    let hy = attacker.y + (attacker.isCrouching ? 65 : 40);
    let hw = 70;
    let hh = 40;

    if (state === 'punch') {
      hx = attacker.direction === 1 ? attacker.x + attacker.width : attacker.x - hw;
    } else if (state === 'kick') {
      hx = attacker.direction === 1 ? attacker.x + attacker.width + 10 : attacker.x - hw - 10;
      hy = attacker.y + 75; // leg level sweep
      hw = 82;
      hh = 45;
    } else if (state === 'ultimate') {
      // Kage shadow-slash triggers continuous backstab hits!
      if (attacker.id === 'kage' && attacker.shadowDashActive) {
        defender.x = attacker.x - defender.width * attacker.direction; // force behind
        registerImpactHit(attacker, defender, 10, 'void-slice', side);
        attacker.shadowDashActive = false;
        return;
      }
      // General close ultimate strike
      hx = attacker.direction === 1 ? attacker.x + attacker.width : attacker.x - 90;
      hw = 95;
    }

    // Box bounds check
    const isHit = hx + hw > defender.x && hx < defender.x + defender.width &&
                  hy + hh > defender.y && hy < defender.y + defender.height;

    if (isHit) {
      let dmg = state === 'punch' ? 10 : state === 'kick' ? 15 : 22;
      registerImpactHit(attacker, defender, dmg, state, side);
      // Consume attack action so you don't hit on every consecutive frame!
      attacker.actionTimer = 0;
      attacker.actionState = 'idle';
      attacker.shadowDashActive = false;
    }
  };

  // Perform hit and spawn particles
  const registerImpactHit = (attacker: Fighter, defender: Fighter, rawDmg: number, type: string, side: 'p1' | 'p2') => {
    // Scale damage down to make fighting matches last significantly longer and feel more tactical!
    const dmg = Math.max(1, Math.round(rawDmg * 0.5));

    // Determine block direction: block is holding backward (away from assailant)
    const correctlyBlocking = defender.isBlocking;

    // Spawn sparks
    const px = attacker.direction === 1 ? defender.x + 5 : defender.x + defender.width - 5;
    const py = defender.y + (defender.isCrouching ? 70 : 45);

    if (correctlyBlocking) {
      soundSynth.playBlock();
      screenShakeRef.current = 1.5;
      
      const blockDmg = Math.max(1, Math.round(dmg * 0.12)); // 12% block pierce damage
      defender.health = Math.max(0, defender.health - blockDmg);

      // Energy gains on successful block guard
      attacker.energy = Math.min(100, attacker.energy + 4);
      defender.energy = Math.min(100, defender.energy + 8);

      hitEffectsRef.current.push({
        x: px, y: py - 20,
        text: 'GUARD!',
        color: '#38bdf8',
        size: 14,
        life: 25,
        vx: (Math.random() - 0.5) * 2,
        vy: -2
      });

      // Sparks
      for (let i = 0; i < 10; i++) {
        particlesRef.current.push({
          x: px, y: py,
          vx: attacker.direction * -3 - Math.random() * 3,
          vy: (Math.random() - 0.5) * 5,
          color: '#38bdf8',
          size: Math.random() * 3 + 1.5,
          life: 1,
          decay: 0.05,
          type: 'sparks'
        });
      }

      // Knockback on block
      defender.vx = attacker.direction * 3.5;
    } else {
      soundSynth.playHit();
      screenShakeRef.current = type === 'ultimate' ? 8 : 4.5;

      // Apply damage
      defender.health = Math.max(0, defender.health - dmg);
      
      // Hit animations state
      defender.actionState = 'hit';
      defender.actionTimer = type === 'ultimate' ? 30 : 18;

      // Update attack combo count
      attacker.comboCount += 1;
      attacker.comboTimer = 140; // 2.3 seconds combo reset

      // Energy increase
      attacker.energy = Math.min(100, attacker.energy + 10);
      defender.energy = Math.min(100, defender.energy + 6);

      // Trigger custom elemental side effects based on fighter identity
      if (attacker.id === 'frost' && type === 'special') {
        defender.freezeTimer = 75; // freeze solid for 1.25s
        soundSynth.playFreeze();
      } else if (attacker.id === 'ignis' && (type === 'special' || type === 'ultimate')) {
        defender.burnTimer = 160; // burn damage over time
        soundSynth.playBurn();
      }

      // Sparkles
      const sparkColor = attacker.id === 'frost' ? '#7dd3fc' : attacker.id === 'kage' ? '#c084fc' : '#f87171';
      for (let i = 0; i < 18; i++) {
        particlesRef.current.push({
          x: px, y: py,
          vx: attacker.direction * 4 + (Math.random() - 0.5) * 6,
          vy: -2 - Math.random() * 5,
          color: sparkColor,
          size: Math.random() * 4 + 2,
          life: 1,
          decay: 0.04,
          type: 'sparks'
        });
      }

      // Combat floating text
      hitEffectsRef.current.push({
        x: px, y: py - 25,
        text: `${dmg} HP!`,
        color: type === 'ultimate' ? '#fbbf24' : '#f87171',
        size: type === 'ultimate' ? 24 : 16,
        life: 30,
        vx: attacker.direction * 2,
        vy: -3
      });

      // Knockback
      defender.vx = attacker.direction * (type === 'ultimate' ? 10 : 6);
      if (!defender.isGrounded) {
        defender.vy = -3.5; // air juggler!
      }
    }

    // Verify round end
    if (defender.health <= 0) {
      handleRoundEnd(side);
    }
  };

  // Manage flying projectiles
  const manageProjectiles = (cw: number, p1: Fighter, p2: Fighter) => {
    projectilesRef.current = projectilesRef.current.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;

      // Projectile map boundaries check
      if (p.x < -40 || p.x > cw + 40) return false;

      // Determine who represents target base
      const target = p.owner === 'p1' ? p2 : p1;
      const attackerRef = p.owner === 'p1' ? p1 : p2;

      // Check collision
      const distY = Math.abs(p.y - (target.y + target.height / 2));
      const distX = Math.abs(p.x - (target.x + target.width / 2));

      if (distX < target.width / 2 + p.radius && distY < target.height / 2 + p.radius) {
        if (target.health > 0 && target.invincibleTimer <= 0) {
          registerImpactHit(attackerRef, target, p.damage, 'special', p.owner);
        }
        return false; // destroy projectile
      }

      return true;
    });
  };

  // Dynamic particle updater and render
  const updateAndDrawParticles = (ctx: CanvasRenderingContext2D) => {
    particlesRef.current = particlesRef.current.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;

      if (p.life <= 0) return false;

      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      // Unique shapes based on particle identities
      if (p.type === 'flame') {
        ctx.arc(p.x, p.y, p.size * (1 + (1 - p.life)), 0, Math.PI * 2);
      } else if (p.type === 'ice') {
        // Hexagonal ice crystals
        ctx.rect(p.x, p.y, p.size, p.size);
      } else {
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.restore();

      return true;
    });
  };

  // Update dynamic combat metrics floats
  const updateAndDrawHitFloaters = (ctx: CanvasRenderingContext2D) => {
    hitEffectsRef.current = hitEffectsRef.current.filter((h) => {
      h.x += h.vx;
      h.y += h.vy;
      h.vy += 0.08; // slightly fall
      h.life -= 1;

      if (h.life <= 0) return false;

      ctx.save();
      ctx.fillStyle = h.color;
      ctx.font = `black ${h.size}px monospace`;
      // High contrast outline text
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      ctx.strokeText(h.text, h.x, h.y);
      ctx.fillText(h.text, h.x, h.y);
      ctx.restore();

      return true;
    });
  };

  // Handle combat round wrap ups
  const handleRoundEnd = (victorSide: 'p1' | 'p2' | 'timeout') => {
    if (gameState !== 'PLAYING') return;

    setGameState('ROUND_OVER');
    soundSynth.playWin();

    let nextP1Wins = p1Wins;
    let nextP2Wins = p2Wins;

    if (victorSide === 'p1') {
      nextP1Wins += 1;
      setP1Wins(nextP1Wins);
      p1Ref.current.actionState = 'win';
      p1Ref.current.actionTimer = 180;
      p2Ref.current.actionState = 'ko';
      p2Ref.current.actionTimer = 180;
    } else if (victorSide === 'p2') {
      nextP2Wins += 1;
      setP2Wins(nextP2Wins);
      p2Ref.current.actionState = 'win';
      p2Ref.current.actionTimer = 180;
      p1Ref.current.actionState = 'ko';
      p1Ref.current.actionTimer = 180;
    } else {
      // Timeout tie-breaker
      if (p1Ref.current.health > p2Ref.current.health) {
        nextP1Wins += 1;
        setP1Wins(nextP1Wins);
      } else if (p2Ref.current.health > p1Ref.current.health) {
        nextP2Wins += 1;
        setP2Wins(nextP2Wins);
      }
    }

    // Check match win condition
    if (nextP1Wins >= 2) {
      setMatchWinner('p1');
    } else if (nextP2Wins >= 2) {
      setMatchWinner('p2');
    } else {
      // Load next round setup in 3 seconds
      setTimeout(() => {
        resetRound(roundNumber + 1);
      }, 3000);
    }
  };

  // Procedural background rendering
  const drawBackground = (ctx: CanvasRenderingContext2D, cw: number, ch: number) => {
    const stage = STAGES.find(s => s.id === currentStage) || STAGES[0];

    // Main wall fill
    ctx.fillStyle = stage.bgColor;
    ctx.fillRect(0, 0, cw, ch);

    if (currentStage === 'tokyo') {
      // Glowing neon grids / stars / clouds
      ctx.fillStyle = 'rgba(15,23,42,1)';
      ctx.fillRect(0, 0, cw, ch);

      // Skyline skyscrapers silhouette layers
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(50, 150, 90, 200);
      ctx.fillRect(180, 100, 120, 250);
      ctx.fillRect(360, 180, 80, 170);
      ctx.fillRect(495, 120, 110, 230);
      ctx.fillRect(660, 160, 100, 190);

      // High-tech glowing neon billboards in skyscrapers
      ctx.save();
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#38bdf8';
      ctx.fillStyle = '#1e293b';
      // Billboards
      ctx.fillRect(200, 140, 40, 60);
      ctx.fillRect(510, 160, 65, 40);

      // Lit windows
      ctx.shadowColor = '#fbbf24';
      ctx.fillStyle = '#fef08a';
      for (let w = 0; w < 4; w++) {
        ctx.fillRect(70, 180 + w * 30, 15, 10);
        ctx.fillRect(690, 210 + w * 25, 12, 10);
      }
      ctx.restore();
    } else if (currentStage === 'temple') {
      // Traditional Dojo wood beams and big crimson sun silhouette in back
      ctx.fillStyle = '#1e0707';
      ctx.fillRect(0, 0, cw, ch);

      // Huge crimson sun
      ctx.save();
      ctx.fillStyle = '#450a0a';
      ctx.beginPath();
      ctx.arc(cw / 2, 180, 100, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Dojo temple pillar supports
      ctx.fillStyle = '#1c0c0c';
      ctx.fillRect(0, 0, 45, ch);
      ctx.fillRect(cw - 45, 0, 45, ch);

      // Slanted roof lines
      ctx.fillStyle = '#2d0f0f';
      ctx.beginPath();
      ctx.moveTo(350, 0);
      ctx.lineTo(450, 0);
      ctx.lineTo(550, 45);
      ctx.lineTo(250, 45);
      ctx.closePath();
      ctx.fill();
    } else {
      // Glacier mountains crystals
      ctx.fillStyle = '#031224';
      ctx.fillRect(0, 0, cw, ch);

      // Huge crystal rocks
      ctx.fillStyle = '#0b2e4f';
      ctx.beginPath();
      ctx.moveTo(80, ch);
      ctx.lineTo(160, ch);
      ctx.lineTo(120, 180);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(600, ch);
      ctx.lineTo(720, ch);
      ctx.lineTo(660, 120);
      ctx.closePath();
      ctx.fill();
    }

    // Grid Floor Perspective Lines
    ctx.strokeStyle = stage.gridColor;
    ctx.lineWidth = 1;

    // Floor outline line
    ctx.fillStyle = stage.groundColor;
    ctx.fillRect(0, 350, cw, ch - 350);

    // Dynamic grid horizontal dividers
    for (let line = 350; line <= ch; line += 20) {
      const depthCoeff = (line - 350) / (ch - 350);
      ctx.strokeStyle = `rgba(${currentStage === 'temple' ? '244,63,94' : currentStage === 'glacier' ? '34,211,238' : '56,189,248'}, ${0.1 + depthCoeff * 0.4})`;
      ctx.beginPath();
      ctx.moveTo(0, line);
      ctx.lineTo(cw, line);
      ctx.stroke();
    }

    // Vertical street/arena bounds grid lines radiating outwards
    for (let x = -100; x <= cw + 100; x += 100) {
      ctx.strokeStyle = `rgba(${currentStage === 'temple' ? '244,63,94' : currentStage === 'glacier' ? '34,211,238' : '56,189,248'}, 0.2)`;
      ctx.beginPath();
      ctx.moveTo(x, 350);
      ctx.lineTo(x + (x - cw/2) * 0.8, ch);
      ctx.stroke();
    }

    // Draw arena baseline bar
    ctx.strokeStyle = stage.gridColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 350);
    ctx.lineTo(cw, 350);
    ctx.stroke();
  };

  // Humanoid Procedural Vector Character Drawer
  const drawFighter = (ctx: CanvasRenderingContext2D, f: Fighter, t: CharacterTemplate) => {
    if (f.health <= 0 && f.actionState !== 'ko') {
      f.actionState = 'ko';
    }

    ctx.save();
    ctx.translate(f.x + f.width / 2, f.y + f.height / 2);
    ctx.scale(f.direction, 1);

    // Apply knockdown rotation if dead
    if (f.actionState === 'ko') {
      ctx.rotate(Math.PI / 2);
    }

    // Aura elements if charging special/ultimate action
    if (f.actionState === 'special' || f.actionState === 'ultimate') {
      ctx.save();
      ctx.shadowBlur = 25;
      ctx.shadowColor = t.accentColor;
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.beginPath();
      ctx.arc(0, 0, f.width * 1.1, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();
    }

    // Freeze frame overlay color
    if (f.freezeTimer > 0) {
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#38bdf8';
    }

    // DRAW SHADOW ON GROUND
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    // Shadow scales down if off ground (jumping)
    const scaleY = f.isGrounded ? 1.0 :Math.max(0.3, 1.0 - (350 - f.y - f.height) / 180);
    ctx.ellipse(0, f.height / 2 - 3, 28 * scaleY, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Procedural joints angles calculation based on Stance/State
    let headY = -f.height / 2 + 18;
    let headX = 0;
    let torsoY = -f.height / 2 + 50;

    let lHandX = -20;
    let lHandY = -12;
    let rHandX = 25;
    let rHandY = -5;

    let lFootX = -18;
    let lFootY = f.height / 2;
    let rFootX = 18;
    let rFootY = f.height / 2;

    // Bounce idle wave animation
    const idleBounce = Math.sin(Date.now() / 150) * 2;
    if (f.actionState === 'idle' && f.isGrounded) {
      headY += idleBounce;
      torsoY += idleBounce * 0.7;
      lHandY += idleBounce * 1.5;
      rHandY -= idleBounce * 0.5;
      rHandX = 18;
    }

    // Crouching adjustments
    if (f.isCrouching) {
      headY += 28;
      torsoY += 24;
      lHandY += 22;
      rHandY += 24;
      lFootX -= 8;
      rFootX += 8;
    }

    // Walking animation cycle
    if ((f.actionState === 'walk-fwd' || f.actionState === 'walk-back') && f.isGrounded) {
      const cycle = Math.sin(Date.now() / 100);
      lFootX += cycle * 12;
      rFootX -= cycle * 12;
      lHandX += cycle * 6;
      rHandX -= cycle * 6;
    }

    // Jump positioning
    if (!f.isGrounded) {
      headY = -f.height / 2 + 14;
      torsoY = -f.height / 2 + 45;
      lFootY -= 15;
      rFootY -= 15;
    }

    // Active Strike extensions
    if (f.actionState === 'punch') {
      rHandX = 55; // PUNCH FORWARD
      rHandY = -22;
      headX = 5;
    } else if (f.actionState === 'kick') {
      rFootX = 65; // KICK FORWARD
      rFootY = -5;
      lFootX = -12;
      lFootY = f.height / 2 - 8;
    } else if (f.actionState === 'hit') {
      // recoil back
      headX = -12;
      rHandX = -15;
      lHandX = -32;
    } else if (f.actionState === 'win') {
      // hands up high
      rHandY = -65;
      lHandY = -65;
      rHandX = 15;
      lHandX = -15;
      headY += idleBounce;
    } else if (f.actionState === 'block') {
      // hands crossed in guard
      rHandX = 14;
      rHandY = -12;
      lHandX = 8;
      lHandY = -14;
    }

    // Apply color modifications for Freeze vs Burn status overlays
    let strokeCol = '#ffffff';
    let fillCol = t.accentColor;
    let pantsCol = '#0f172a';
    let hairCol = t.secondaryColor;

    if (f.freezeTimer > 0) {
      fillCol = '#0ea5e9';
      hairCol = '#bae6fd';
      pantsCol = '#0284c7';
    } else if (f.burnTimer > 0) {
      // flashing amber
      if (Math.ceil(Date.now() / 100) % 2 === 0) {
        fillCol = '#f97316';
        hairCol = '#fbbf24';
      }
    }

    // Render components
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';

    // 1. BACK LIMBS (Shadow Side)
    ctx.strokeStyle = f.freezeTimer > 0 ? '#0369a1' : 'rgba(0,0,0,0.4)';
    // Left arm
    ctx.beginPath();
    ctx.moveTo(0, torsoY);
    ctx.lineTo(lHandX, lHandY);
    ctx.stroke();

    // Left leg
    ctx.beginPath();
    ctx.moveTo(0, torsoY + 25);
    ctx.lineTo(-10 + lFootX / 2, f.isCrouching ? torsoY + 45 : torsoY + 50);
    ctx.lineTo(lFootX, lFootY);
    ctx.stroke();

    // 2. MAIN RETRO FIGHTER BODY TORSO
    ctx.strokeStyle = strokeCol;
    ctx.fillStyle = pantsCol; // Gi pants
    ctx.beginPath();
    ctx.ellipse(0, torsoY + 15, 14, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Chest/vest of the fighter gi uniform
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.ellipse(0, torsoY - 5, 15, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Red sash/belt
    ctx.fillStyle = t.accentColor;
    ctx.fillRect(-14, torsoY + 12, 28, 6);

    // 3. FOREGROUND LIMBS
    ctx.strokeStyle = strokeCol;
    // Right arm
    ctx.beginPath();
    ctx.moveTo(0, torsoY - 5);
    ctx.lineTo(rHandX / 2, rHandY - 12);
    ctx.lineTo(rHandX, rHandY);
    ctx.stroke();

    // Right leg
    ctx.beginPath();
    ctx.moveTo(0, torsoY + 20);
    ctx.lineTo(10 + rFootX / 2, f.isCrouching ? torsoY + 45 : torsoY + 50);
    ctx.lineTo(rFootX, rFootY);
    ctx.stroke();

    // Draw little boxing gloves / fists
    ctx.fillStyle = t.accentColor;
    ctx.beginPath();
    ctx.arc(rHandX, rHandY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4. THE CUSTOM HEAD & HAIR STYLING
    ctx.fillStyle = '#fbcfe8'; // Skin tone glow
    ctx.beginPath();
    ctx.arc(headX, headY, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Face eyes direction dot
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(headX + 7, headY - 1, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Eye bandana / highlights
    ctx.fillStyle = t.accentColor;
    ctx.fillRect(headX - 10, headY - 4, 21, 4.5);

    // Wavy Spiky Hair
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.moveTo(headX - 15, headY - 5);
    ctx.lineTo(headX - 18, headY - 16);
    ctx.lineTo(headX - 8, headY - 12);
    ctx.lineTo(headX - 5, headY - 22);
    ctx.lineTo(headX + 5, headY - 12);
    ctx.lineTo(headX + 12, headY - 18);
    ctx.lineTo(headX + 13, headY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  };

  // Modern Overlays HUD rendering (Round countdown announcements)
  const drawMatchHUDOverlays = (ctx: CanvasRenderingContext2D, cw: number, ch: number) => {
    
    // 1. INTRO GRAPHIC ANNOUNCEMENTS
    if (gameState === 'MATCH_INTRO') {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, cw, ch);
      
      ctx.font = "italic 900 68px 'Arial Black', Impact, sans-serif";
      ctx.textAlign = 'center';
      
      const bounceText = Math.sin(Date.now() / 150) * 5;
      
      if (announcerTimerRef.current > 60) {
        // Red and blue split outline shadow effect
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 4;
        ctx.shadowOffsetY = 4;
        
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 5;
        const textStr = `ROUND ${roundNumber}`;
        ctx.strokeText(textStr, cw / 2, ch / 2 - 20 + bounceText);
        ctx.fillText(textStr, cw / 2, ch / 2 - 20 + bounceText);

        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        ctx.font = 'bold 15px monospace';
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText('AUTO SPAWN FIGHTERS • GET READY', cw / 2, ch / 2 + 25);
      } else {
        // FIGHT! Announcement
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetX = 6;
        ctx.shadowOffsetY = 6;
        
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#3b82f6';
        ctx.lineWidth = 6;
        ctx.strokeText('FIGHT!', cw / 2, ch / 2 - 10);
        ctx.fillText('FIGHT!', cw / 2, ch / 2 - 10);
      }
      ctx.restore();
    }

    // 2. ROUND OVER OVERLAYS
    if (gameState === 'ROUND_OVER') {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, 0, cw, ch);

      ctx.font = "italic 900 56px 'Arial Black', Impact, sans-serif";
      ctx.textAlign = 'center';

      // Determine who won this round
      let resultText = 'K.O.';
      if (p1Ref.current.health <= 0 && p2Ref.current.health <= 0) {
        resultText = 'DOUBLE K.O.';
      } else {
        const roundWinner = p1Ref.current.health > p2Ref.current.health ? p1CharacterTemplate.name : p2CharacterTemplate.name;
        resultText = `${roundWinner.toUpperCase()} WINS!`;
      }

      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetX = 4;
      ctx.shadowOffsetY = 4;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 6;
      ctx.fillStyle = '#f43f5e';
      ctx.strokeText('ROUND OVER', cw / 2, ch / 2 - 40);
      ctx.fillText('ROUND OVER', cw / 2, ch / 2 - 40);

      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      ctx.font = "italic 800 28px 'Arial Black', sans-serif";
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeText(resultText, cw / 2, ch / 2 + 15);
      ctx.fillText(resultText, cw / 2, ch / 2 + 15);
      ctx.restore();
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-slate-100 p-3 select-none bg-slate-950 font-sans relative overflow-hidden" ref={containerRef}>
      
      {/* Immersive Floor Light & Perspectives decoration */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute bottom-0 left-0 right-0 w-full h-[400px] bg-[radial-gradient(ellipse_at_50%_100%,rgba(59,130,246,0.15)_0%,transparent_70%)] animate-pulse" />
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          transform: 'perspective(400px) rotateX(60deg) translateY(60px)',
          transformOrigin: 'bottom',
        }} />
      </div>

      {/* HUD HEADER PANEL - REAL TIME DAMAGE CONTROL & SCORES */}
      <div className="w-full max-w-4xl bg-slate-900/95 border-2 border-slate-700/80 rounded-xl p-4 mb-4 shadow-2xl flex flex-col gap-2 relative z-10 backdrop-blur-sm">
        
        <div className="flex items-center justify-between relative px-2 gap-3 md:gap-4">
          
          {/* P1 HP / Score */}
          <div className="w-5/12 flex flex-col gap-1.5 items-start">
            <div className="flex gap-2 items-center">
              <span className="text-base md:text-xl font-black uppercase text-rose-400 font-sans tracking-wider text-shadow-main">
                {p1CharacterTemplate.name}
              </span>
              <div className="flex gap-1">
                {[1, 2].map((round) => (
                  <div 
                    key={round} 
                    className={`w-4 h-4 rounded border border-rose-500 flex items-center justify-center font-bold text-[9px] ${
                      p1Wins >= round ? 'bg-gradient-to-r from-amber-400 to-rose-500 text-slate-950 scale-110 shadow-[0_0_8px_rgba(251,191,36,0.5)]' : 'bg-slate-950 text-slate-600'
                    }`}
                  >
                     W
                  </div>
                ))}
              </div>
            </div>
            
            {/* HP Bar - SKEWED */}
            <div className="w-full bg-slate-800 border-2 border-slate-700 h-7 overflow-hidden relative shadow-lg transform -skew-x-12">
              <motion.div 
                className="h-full bg-gradient-to-r from-amber-400 to-rose-600 health-glow-amber origin-left"
                animate={{ width: `${p1HP}%` }}
                transition={{ duration: 0.1 }}
                style={{ boxShadow: '0 0 12px rgba(251, 191, 36, 0.5)' }}
              />
              <span className="absolute inset-0 flex items-center justify-start pl-3 text-[10px] font-black font-mono text-slate-100 drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.9)] transform skew-x-12">
                <Heart className="w-3.5 h-3.5 text-rose-400 inline mr-1 fill-rose-500" /> HP: {Math.round(p1HP)}/100
              </span>
            </div>

            {/* Special Move Segmented Meter - SKEWED */}
            <div className="w-full flex flex-col mt-0.5">
              <div className="text-[9px] uppercase text-slate-400 font-bold tracking-widest mb-0.5 flex items-center gap-1">
                <Zap className="w-2.5 h-2.5 text-cyan-400 fill-cyan-400" /> Gauge Power ({p1Energy}%) {p1Energy >= 50 ? ' [ULTIMATE READY]' : ''}
              </div>
              <div className="super-meter w-full h-3 border border-slate-700 bg-slate-900 p-0.5 flex gap-1 transform -skew-x-12">
                {[1, 2, 3, 4].map((seg) => {
                  const isActive = p1Energy >= (seg * 25);
                  return (
                    <div 
                      key={seg} 
                      className={`flex-1 h-full transition-all duration-300 ${
                        isActive ? 'bg-gradient-to-b from-cyan-400 to-blue-600 opacity-100' : 'bg-slate-800 opacity-25'
                      }`}
                      style={{
                        boxShadow: isActive ? '0 0 8px rgba(56, 189, 248, 0.7)' : 'none'
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* VS TIMER BOX */}
          <div className="w-2/12 flex flex-col items-center justify-center">
            <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest text-center mb-1">
              FIGHT
            </div>
            <div className="w-16 h-16 bg-slate-950 border-4 border-slate-700 flex items-center justify-center font-mono text-3xl md:text-4xl font-extrabold text-amber-400 rounded shadow-[0_0_15px_rgba(0,0,0,0.8)]">
              {fightTimer}
            </div>
          </div>

          {/* P2 HP / Score */}
          <div className="w-5/12 flex flex-col gap-1.5 items-end">
            <div className="flex gap-2 items-center flex-row-reverse">
              <span className="text-base md:text-xl font-black uppercase text-indigo-400 font-sans tracking-wide text-shadow-main">
                {p2CharacterTemplate.name}
              </span>
              <div className="flex gap-1">
                {[1, 2].map((round) => (
                  <div 
                    key={round} 
                    className={`w-4 h-4 rounded border border-indigo-500 flex items-center justify-center font-bold text-[9px] ${
                      p2Wins >= round ? 'bg-gradient-to-r from-amber-400 to-indigo-500 text-slate-950 scale-110 shadow-[0_0_8px_rgba(251,191,36,0.5)]' : 'bg-slate-950 text-slate-600'
                    }`}
                  >
                    W
                  </div>
                ))}
              </div>
            </div>

            {/* HP Bar - SKEWED */}
            <div className="w-full bg-slate-800 border-2 border-slate-700 h-7 overflow-hidden relative shadow-lg transform skew-x-12">
              <motion.div 
                className="h-full bg-gradient-to-l from-indigo-500 to-rose-600 rounded-sm ml-auto origin-right"
                animate={{ width: `${p2HP}%` }}
                transition={{ duration: 0.1 }}
                style={{ boxShadow: '0 0 12px rgba(99, 102, 241, 0.5)' }}
              />
              <span className="absolute inset-0 flex items-center justify-end pr-3 text-[10px] font-black font-mono text-slate-100 drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.9)] transform -skew-x-12">
                HP: {Math.round(p2HP)}/100 <Heart className="w-3.5 h-3.5 text-indigo-400 inline ml-1 fill-indigo-500" />
              </span>
            </div>

            {/* Special Move Segmented Meter - SKEWED */}
            <div className="w-full flex flex-col mt-0.5 items-end">
              <div className="text-[9px] uppercase text-slate-400 font-bold tracking-widest mb-0.5 flex items-center gap-1 flex-row-reverse">
                <Zap className="w-2.5 h-2.5 text-indigo-400 fill-indigo-400" /> Gauge Power ({p2Energy}%) {p2Energy >= 50 ? '[ULTIMATE READY] ' : ''}
              </div>
              <div className="super-meter w-full h-3 border border-slate-700 bg-slate-900 p-0.5 flex gap-1 transform skew-x-12 justify-end">
                {[1, 2, 3, 4].map((seg) => {
                  const isActive = p2Energy >= (seg * 25);
                  return (
                    <div 
                      key={seg} 
                      className={`flex-1 h-full transition-all duration-300 ${
                        isActive ? 'bg-gradient-to-b from-indigo-400 to-purple-600 opacity-100' : 'bg-slate-800 opacity-25'
                      }`}
                      style={{
                        boxShadow: isActive ? '0 0 8px rgba(99, 102, 241, 0.7)' : 'none'
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

        </div>

        {/* COMBO & ELEM ALERT LAYOUT */}
        <div className="grid grid-cols-2 gap-4 h-11 relative px-2 mt-1">
          {/* P1 Combo Counter */}
          <div className="flex items-center gap-1.5 justify-start">
            {p1Combo > 1 && (
              <motion.div 
                className="bg-rose-500/10 px-3 py-1 rounded border border-rose-500/30 flex items-center gap-1.5 shadow-lg"
                initial={{ scale: 0.8 }}
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 0.2 }}
                id="p1-combo-alert"
              >
                <Flame className="w-4 h-4 text-rose-500 animate-bounce" />
                <span className="font-sans text-xs font-black text-rose-400 uppercase tracking-widest text-shadow-retro">
                  {p1Combo} HITS COMBO!
                </span>
              </motion.div>
            )}
            {p1Ref.current.burnTimer > 0 && (
              <span className="text-[10px] font-mono text-amber-500 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-550 uppercase tracking-widest animate-pulse">
                🔥🔥 BURNED
              </span>
            )}
            {p1Ref.current.freezeTimer > 0 && (
              <span className="text-[10px] font-mono text-sky-400 px-2 py-0.5 rounded bg-sky-500/20 border border-sky-450 uppercase tracking-widest animate-pulse">
                ❄️ FROZEN
              </span>
            )}
          </div>

          {/* P2 Combo Counter */}
          <div className="flex items-center gap-1.5 justify-end">
            {p2Ref.current.burnTimer > 0 && (
              <span className="text-[10px] font-mono text-amber-500 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-550 uppercase tracking-widest animate-pulse">
                🔥🔥 BURNED
              </span>
            )}
            {p2Ref.current.freezeTimer > 0 && (
              <span className="text-[10px] font-mono text-sky-400 px-2 py-0.5 rounded bg-sky-500/20 border border-sky-450 uppercase tracking-widest animate-pulse">
                ❄️ FROZEN
              </span>
            )}
            {p2Combo > 1 && (
              <motion.div 
                className="bg-indigo-500/10 px-3 py-1 rounded border border-indigo-500/30 flex items-center gap-1.5 shadow-lg"
                initial={{ scale: 0.8 }}
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 0.2 }}
                id="p2-combo-alert"
              >
                <span className="font-sans text-xs font-black text-indigo-400 uppercase tracking-widest text-shadow-retro">
                  {p2Combo} HITS COMBO!
                </span>
                <Flame className="w-4 h-4 text-indigo-500 animate-bounce" />
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* CORE FIGHTING CANVAS PANEL CONTAINER */}
      <div className="relative border-4 border-slate-700 rounded-xl overflow-hidden shadow-[0_0_30px_rgba(30,27,75,0.6)] bg-black flex items-center justify-center z-10">
        
        {/* Actual WebGL/Canvas game */}
        <canvas 
          ref={canvasRef} 
          className="block max-w-full h-auto cursor-crosshair"
          style={{ width: '800px', height: '450px' }}
        />

        {/* OVERLAY PANEL IF GAME CONCLUDES */}
        {matchWinner && (
          <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center z-50">
            <motion.h2 
              className="text-3xl md:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-rose-600 uppercase tracking-wider italic font-mono mb-2"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 100 }}
              id="match-winner-title"
              style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.5)' }}
            >
              {matchWinner === 'p1' ? `${p1CharacterTemplate.name} SECTOR TOTAL WINNER!` : `${p2CharacterTemplate.name} SECTOR TOTAL WINNER!`}
            </motion.h2>
            
            <p className="text-slate-400 max-w-md font-mono text-xs md:text-sm mt-2">
              The sector tournament has completed! {matchWinner === 'p1' ? p1CharacterTemplate.name : p2CharacterTemplate.name} has claimed supreme victory. Press below to restart or choose new fighters.
            </p>

            <div className="flex gap-4 mt-6 z-55">
              <button
                onClick={handleRematch}
                className="py-3 px-6 rounded-lg text-slate-50 font-black tracking-wider uppercase font-mono bg-gradient-to-r from-rose-600 to-amber-500 hover:brightness-110 active:scale-95 transition-all flex items-center gap-2 cursor-pointer shadow-[0_0_15px_rgba(239,68,68,0.4)]"
                id="rematch-btn"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Instant Rematch</span>
              </button>
              <button
                onClick={onBackToMenu}
                className="py-3 px-6 rounded-lg text-slate-400 hover:text-slate-200 border-2 border-slate-700 font-bold uppercase font-mono hover:bg-slate-900 transition-all cursor-pointer"
                id="back-menu-btn"
              >
                Character Menu
              </button>
            </div>
          </div>
        )}
      </div>

      {/* QUICK REAL-TIME ARENA SETTINGS */}
      <div className="w-full max-w-4xl flex flex-col sm:flex-row items-center justify-between mt-4 font-mono text-xs text-slate-400 bg-slate-900/90 border-2 border-slate-700 rounded-lg p-3 gap-3 z-10 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-bold">STAGE SELECT:</span>
            <div className="flex gap-1.5">
              {STAGES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleStageSwitch(s.id)}
                  className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition-all transform ${
                    currentStage === s.id
                      ? 'bg-slate-950 text-amber-400 border border-amber-500/50 scale-105 shadow-[0_0_8px_rgba(245,158,11,0.3)]'
                      : 'bg-slate-950/40 text-slate-500 border border-slate-900 hover:text-slate-300'
                  }`}
                  id={`stage-tab-${s.id}`}
                >
                  {s.id}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleMuteToggle}
            className="flex items-center gap-1.5 text-slate-400 hover:text-slate-200 bg-slate-950 px-3 py-1 rounded border border-slate-800 transition-all cursor-pointer transform hover:scale-102"
            id="sound-toggle-btn"
          >
            {isMuted ? (
              <>
                <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                <span>UNMUTE REVERB</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>MUTE SYNTH</span>
              </>
            )}
          </button>
          
          <button
            onClick={onBackToMenu}
            className="text-amber-400 hover:text-amber-300 bg-slate-950 px-4 py-1.5 rounded border-2 border-slate-700 transition-all cursor-pointer transform hover:scale-102 font-bold uppercase"
            id="panel-back-btn"
          >
            CHARACTER SELECT
          </button>
        </div>
      </div>

    </div>
  );
};


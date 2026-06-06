/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CHARACTER_ROSTER } from '../data';
import { CharacterId, GameMode } from '../types';
import { Swords, Zap, Move, Shield, Cpu, Users, Award, Play } from 'lucide-react';
import { motion } from 'motion/react';

interface CharacterSelectionProps {
  onSelected: (p1Char: CharacterId, p2Char: CharacterId, mode: GameMode) => void;
  playWinSound: () => void;
  playHitSound: () => void;
}

export const CharacterSelection: React.FC<CharacterSelectionProps> = ({
  onSelected,
  playWinSound,
  playHitSound,
}) => {
  const [selectedP1, setSelectedP1] = useState<CharacterId>('ryuden');
  const [selectedP2, setSelectedP2] = useState<CharacterId>('kage');
  const [mode, setMode] = useState<GameMode>('AI_VS');
  const [currentSelecting, setCurrentSelecting] = useState<'P1' | 'P2'>('P1');

  const p1Character = CHARACTER_ROSTER.find((c) => c.id === selectedP1)!;
  const p2Character = CHARACTER_ROSTER.find((c) => c.id === selectedP2)!;

  const handleSelectChar = (id: CharacterId) => {
    playHitSound();
    if (currentSelecting === 'P1') {
      setSelectedP1(id);
      if (mode === 'AI_VS' || mode === 'TRAINING') {
        // Auto-select a different character for P2 occasionally or keep default
        if (id === selectedP2) {
          const remaining = CHARACTER_ROSTER.filter((c) => c.id !== id);
          setSelectedP2(remaining[Math.floor(Math.random() * remaining.length)].id);
        }
      } else {
        // Local PVP, let choice shift to P2
        setCurrentSelecting('P2');
      }
    } else {
      setSelectedP2(id);
      setCurrentSelecting('P1');
    }
  };

  const handleStartGame = () => {
    playWinSound();
    onSelected(selectedP1, selectedP2, mode);
  };

  return (
    <div className="flex flex-col items-center justify-between min-h-screen text-slate-100 p-4 md:p-8 select-none bg-slate-950 font-sans relative overflow-hidden">
      
      {/* Immersive Floor Light & Perspectives decoration */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute bottom-0 left-0 right-0 w-full h-[350px] bg-[radial-gradient(ellipse_at_50%_100%,rgba(59,130,246,0.18)_0%,transparent_70%)] animate-pulse" />
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          transform: 'perspective(400px) rotateX(60deg) translateY(60px)',
          transformOrigin: 'bottom',
        }} />
      </div>

      {/* HEADER ARCADE OVERLAY */}
      <div className="text-center mt-2 max-w-lg relative z-10">
        <motion.h1 
          className="text-4xl md:text-5xl font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 uppercase font-mono italic filter drop-shadow-md text-center text-shadow-retro"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          id="selection-title"
        >
          ARCADE ARENA
        </motion.h1>
        <p className="text-slate-400 text-xs md:text-sm mt-1 uppercase tracking-widest font-mono">
          Select Fighter & Battle Arena
        </p>
      </div>

      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6 mt-4 items-stretch relative z-10">
        
        {/* PLAYER 1 PANEL */}
        <div className="lg:col-span-3 bg-slate-900/95 border-2 border-rose-500 rounded-xl p-4 flex flex-col justify-between backdrop-blur-sm shadow-2xl shadow-rose-950/20 relative overflow-hidden">

          <div className="absolute top-0 right-0 bg-rose-600 text-slate-50 text-[10px] font-bold px-3 py-1 uppercase rounded-bl-lg font-mono tracking-wider animate-pulse">
            Player 1
          </div>
          
          <div>
            <div className="h-40 flex items-center justify-center relative overflow-hidden">
              <div 
                className="absolute inset-0 rounded-full w-28 h-28 mx-auto self-center opacity-25 blur-xl"
                style={{ backgroundColor: p1Character.accentColor }}
              />
              {/* Character Procedural SVG Avatar */}
              <svg viewBox="0 0 100 100" className="w-28 h-28 relative z-10 drop-shadow-[0_0_8px_rgba(255,255,255,0.2)]">
                <circle cx="50" cy="30" r="14" fill={p1Character.accentColor} />
                <path d="M50,44 L50,75 M50,50 L30,55 M50,50 L70,55 M50,75 L35,95 M50,75 L65,95" stroke={p1Character.accentColor} strokeWidth="6" strokeLinecap="round" />
                <circle cx="46" cy="27" r="2.5" fill="#ffffff" />
                <circle cx="54" cy="27" r="2.5" fill="#ffffff" />
                {/* Special accent decoration */}
                <path d="M40,15 Q50,7 60,15" stroke={p1Character.secondaryColor} strokeWidth="3" fill="none" strokeLinecap="round" />
              </svg>
            </div>
            
            <div className="text-center mt-3">
              <h2 className="text-2xl font-black tracking-wide uppercase text-rose-400 font-mono italic">
                {p1Character.name}
              </h2>
              <p className="text-rose-200/70 text-xs italic mt-0.5">{p1Character.tagline}</p>
            </div>

            {/* Stats */}
            <div className="mt-4 space-y-2.5 font-mono text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5"><Swords className="w-3.5 h-3.5 text-rose-400" /> POWER</span>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map((s) => (
                    <div key={s} className={`w-3 h-2.5 rounded-sm ${s <= p1Character.stats.power ? 'bg-rose-500' : 'bg-slate-800'}`} />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5"><Move className="w-3.5 h-3.5 text-rose-400" /> SPEED</span>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map((s) => (
                    <div key={s} className={`w-3 h-2.5 rounded-sm ${s <= p1Character.stats.speed ? 'bg-rose-500' : 'bg-slate-800'}`} />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-rose-400" /> RANGE</span>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map((s) => (
                    <div key={s} className={`w-3 h-2.5 rounded-sm ${s <= p1Character.stats.range ? 'bg-rose-500' : 'bg-slate-800'}`} />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-rose-400" /> DEFENSE</span>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map((s) => (
                    <div key={s} className={`w-3 h-2.5 rounded-sm ${s <= p1Character.stats.defense ? 'bg-rose-500' : 'bg-slate-800'}`} />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 font-mono text-[11px] space-y-1 bg-slate-950/50 p-2.5 rounded-lg">
            <span className="text-amber-400 text-[10px] font-bold block uppercase tracking-wider">P1 Special Abilities:</span>
            <div className="text-slate-300">
              <strong className="text-slate-50">{p1Character.moves.special.name}:</strong> Key [L] or [Q]
            </div>
            <div className="text-slate-300">
              <strong className="text-slate-50">{p1Character.moves.ultimate.name}:</strong> Key [I] or [E]
            </div>
          </div>
        </div>

        {/* MIDDLE CONTROL & SELECTOR PANEL */}
        <div className="lg:col-span-6 flex flex-col justify-between bg-slate-900/95 border-2 border-slate-700/80 rounded-xl p-5 shadow-2xl relative backdrop-blur-sm">
          
          {/* Game Mode Picker */}
          <div>
            <div className="text-slate-400 text-xs text-center font-mono uppercase tracking-widest mb-3">
              Select Game Mode
            </div>
            <div className="grid grid-cols-3 gap-2 bg-slate-950 p-1.5 rounded-lg border border-slate-800/80">
              <button
                onClick={() => {
                  setMode('AI_VS');
                  setCurrentSelecting('P1');
                  playHitSound();
                }}
                className={`flex flex-col items-center gap-1 py-2 px-1 text-xs font-bold rounded-md font-mono transition-all ${
                  mode === 'AI_VS'
                    ? 'bg-gradient-to-r from-rose-600 to-indigo-600 text-slate-50 shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
                id="mode-ai"
              >
                <Cpu className="w-4 h-4" />
                <span>VS AI</span>
              </button>
              <button
                onClick={() => {
                  setMode('LOCAL_PVP');
                  playHitSound();
                }}
                className={`flex flex-col items-center gap-1 py-2 px-1 text-xs font-bold rounded-md font-mono transition-all ${
                  mode === 'LOCAL_PVP'
                    ? 'bg-gradient-to-r from-rose-600 to-indigo-600 text-slate-50 shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
                id="mode-pvp"
              >
                <Users className="w-4 h-4" />
                <span>LOCAL PVP</span>
              </button>
              <button
                onClick={() => {
                  setMode('TRAINING');
                  playHitSound();
                }}
                className={`flex flex-col items-center gap-1 py-2 px-1 text-xs font-bold rounded-md font-mono transition-all ${
                  mode === 'TRAINING'
                    ? 'bg-gradient-to-r from-rose-600 to-indigo-600 text-slate-50 shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
                id="mode-training"
              >
                <Award className="w-4 h-4" />
                <span>SANDBOX</span>
              </button>
            </div>
          </div>

          {/* Fighter Selection Grid */}
          <div className="my-6">
            <div className="text-slate-400 text-xs text-center font-mono uppercase tracking-widest mb-3.5 flex justify-center items-center gap-2">
              {mode === 'LOCAL_PVP' ? (
                <>
                  <span className={`px-2 py-0.5 rounded ${currentSelecting === 'P1' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/50' : 'text-slate-500'}`}>P1 Selection</span>
                  <span className="text-slate-600">•</span>
                  <span className={`px-2 py-0.5 rounded ${currentSelecting === 'P2' ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/50' : 'text-slate-500'}`}>P2 Selection</span>
                </>
              ) : (
                <span>Choose Your Fighter</span>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              {CHARACTER_ROSTER.map((char) => {
                const isSelectedP1 = selectedP1 === char.id;
                const isSelectedP2 = selectedP2 === char.id;
                return (
                  <button
                    key={char.id}
                    onClick={() => handleSelectChar(char.id)}
                    className={`relative p-3 rounded-lg border-2 text-left overflow-hidden transition-all duration-200 h-24 flex flex-col justify-between ${
                      isSelectedP1 && isSelectedP2
                        ? 'bg-slate-800/80 border-purple-500 shadow-md scale-102'
                        : isSelectedP1
                        ? 'bg-rose-950/20 border-rose-500 shadow-lg scale-102'
                        : isSelectedP2
                        ? 'bg-indigo-950/20 border-indigo-500 shadow-lg scale-102'
                        : 'bg-slate-950/40 border-slate-800 hover:bg-slate-950/80 hover:border-slate-700'
                    }`}
                    id={`char-card-${char.id}`}
                  >
                    {/* Background glow strip */}
                    <div 
                      className="absolute inset-y-0 right-0 w-2 opacity-30" 
                      style={{ backgroundColor: char.accentColor }}
                    />
                    
                    <span className="font-mono text-[10px] text-slate-500 font-bold block uppercase">
                      Class: {char.id === 'ryuden' ? 'BALANCED' : char.id === 'kage' ? 'SPEED' : char.id === 'ignis' ? 'FIREPOWER' : 'GUARDIAN'}
                    </span>
                    
                    <span className="text-xl font-black uppercase text-slate-200 font-mono tracking-wide">
                      {char.name}
                    </span>

                    {/* Quick mini indicators */}
                    <div className="flex gap-1.5 items-center mt-1 z-10">
                      {isSelectedP1 && (
                        <span className="bg-rose-500 text-slate-50 text-[9px] font-black px-1.5 py-0.5 rounded font-mono">
                          P1
                        </span>
                      )}
                      {isSelectedP2 && (
                        <span className="bg-indigo-500 text-slate-50 text-[9px] font-black px-1.5 py-0.5 rounded font-mono">
                          {mode === 'AI_VS' ? 'AI' : 'P2'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Trigger Buttons */}
          <div className="mt-2 text-center pb-1">
            <button
              onClick={handleStartGame}
              className="w-full py-4 px-6 rounded-lg text-slate-50 font-black tracking-widest uppercase md:text-lg bg-gradient-to-r from-amber-500 via-rose-500 to-indigo-600 hover:brightness-110 active:scale-98 transition-all flex items-center justify-center gap-2.5 shadow-[0_0_20px_rgba(244,63,94,0.45)] cursor-pointer transform hover:scale-[1.01]"
              id="start-match-btn"
            >
              <Play className="w-5 h-5 fill-slate-50 text-slate-50" />
              <span>ROUND {mode === 'TRAINING' ? 'SANDBOX' : '1'} START</span>
            </button>
            <p className="text-[10px] text-slate-500 font-mono uppercase mt-2">
              Ready to rumble • Best of 3 Rounds • Zero Lag WebGL Engine
            </p>
          </div>

        </div>

        {/* PLAYER 2 / AI PANEL */}
        <div className="lg:col-span-3 bg-slate-900/95 border-2 border-indigo-500 rounded-xl p-4 flex flex-col justify-between backdrop-blur-sm shadow-2xl shadow-indigo-950/20 relative overflow-hidden">
          <div className="absolute top-0 right-0 bg-indigo-600 text-slate-50 text-[10px] font-bold px-3 py-1 uppercase rounded-bl-lg font-mono tracking-wider">
            {mode === 'AI_VS' ? 'AI Opponent' : 'Player 2'}
          </div>
          
          <div>
            <div className="h-40 flex items-center justify-center relative overflow-hidden">
              <div 
                className="absolute inset-0 rounded-full w-28 h-28 mx-auto self-center opacity-25 blur-xl"
                style={{ backgroundColor: p2Character.accentColor }}
              />
              {/* Character Procedural SVG Avatar for P2 */}
              <svg viewBox="0 0 100 100" className="w-28 h-28 scale-x-[-1] relative z-10 drop-shadow-[0_0_8px_rgba(255,255,255,0.2)]">
                <circle cx="50" cy="30" r="14" fill={p2Character.accentColor} />
                <path d="M50,44 L50,75 M50,50 L30,55 M50,50 L70,55 M50,75 L35,95 M50,75 L65,95" stroke={p2Character.accentColor} strokeWidth="6" strokeLinecap="round" />
                <circle cx="46" cy="27" r="2.5" fill="#ffffff" />
                <circle cx="54" cy="27" r="2.5" fill="#ffffff" />
                <path d="M40,15 Q50,7 60,15" stroke={p2Character.secondaryColor} strokeWidth="3" fill="none" strokeLinecap="round" />
              </svg>
            </div>
            
            <div className="text-center mt-3">
              <h2 className="text-2xl font-black tracking-wide uppercase text-indigo-400 font-mono italic">
                {p2Character.name}
              </h2>
              <p className="text-indigo-200/70 text-xs italic mt-0.5">{p2Character.tagline}</p>
            </div>

            {/* Stats */}
            <div className="mt-4 space-y-2.5 font-mono text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5"><Swords className="w-3.5 h-3.5 text-indigo-400" /> POWER</span>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map((s) => (
                    <div key={s} className={`w-3 h-2.5 rounded-sm ${s <= p2Character.stats.power ? 'bg-indigo-500' : 'bg-slate-800'}`} />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5"><Move className="w-3.5 h-3.5 text-indigo-400" /> SPEED</span>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map((s) => (
                    <div key={s} className={`w-3 h-2.5 rounded-sm ${s <= p2Character.stats.speed ? 'bg-indigo-500' : 'bg-slate-800'}`} />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-indigo-400" /> RANGE</span>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map((s) => (
                    <div key={s} className={`w-3 h-2.5 rounded-sm ${s <= p2Character.stats.range ? 'bg-indigo-500' : 'bg-slate-800'}`} />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5"><Shield className="w-3.5 h-3.5 text-indigo-400" /> DEFENSE</span>
                <div className="flex gap-1">
                  {[1,2,3,4,5].map((s) => (
                    <div key={s} className={`w-3 h-2.5 rounded-sm ${s <= p2Character.stats.defense ? 'bg-indigo-500' : 'bg-slate-800'}`} />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 font-mono text-[11px] space-y-1 bg-slate-950/50 p-2.5 rounded-lg">
            <span className="text-indigo-400 text-[10px] font-bold block uppercase tracking-wider">
              {mode === 'AI_VS' ? 'AI Auto Combat Style:' : 'P2 Special Abilities:'}
            </span>
            {mode === 'AI_VS' ? (
              <div className="text-slate-400 text-xs italic">
                Advanced state machine AI uses blocks, fireballs, combos & spacing adjustments dynamically based on P1 movements.
              </div>
            ) : (
              <>
                <div className="text-slate-300">
                  <strong className="text-slate-50">{p2Character.moves.special.name}:</strong> Key [P]
                </div>
                <div className="text-slate-300">
                  <strong className="text-slate-50">{p2Character.moves.ultimate.name}:</strong> Key [ [ ]
                </div>
              </>
            )}
          </div>
        </div>

      </div>

      {/* QUICK FOOTER CONTROLS CHEATSHEET */}
      <div className="w-full max-w-6xl mt-4 bg-slate-900/95 border-2 border-slate-700/80 rounded-lg p-3 grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs text-slate-400 relative z-10 backdrop-blur-sm shadow-2xl">
        <div className="border-r border-slate-800/80 pr-2">
          <div className="text-rose-400 font-bold uppercase tracking-widest text-[10px] mb-1">
            PLAYER 1 KEYBOARD BINDINGS:
          </div>
          <div className="grid grid-cols-2 gap-y-1 text-slate-300">
            <div><span className="bg-slate-950 text-amber-400 px-1 py-0.5 rounded font-bold">W / A / S / D</span> Move / Crouch</div>
            <div><span className="bg-slate-950 text-rose-400 px-1 py-0.5 rounded font-bold">J</span> Light Punch (10 Dmg)</div>
            <div><span className="bg-slate-950 text-rose-400 px-1 py-0.5 rounded font-bold">K</span> Heavy Kick (16 Dmg)</div>
            <div><span className="bg-slate-950 text-rose-400 px-1 py-0.5 rounded font-bold">L / Q</span> SPECIAL (Uses 20% Fire)</div>
            <div><span className="bg-slate-950 text-rose-400 px-1 py-0.5 rounded font-bold">I / E</span> ULTIMATE (Uses 50% Ult)</div>
          </div>
        </div>
        <div className="pl-0 md:pl-2">
          <div className="text-indigo-400 font-bold uppercase tracking-widest text-[10px] mb-1">
            {mode === 'AI_VS' ? 'AI OPPONENT DIFFICULTY NOTES:' : 'PLAYER 2 KEYBOARD BINDINGS:'}
          </div>
          {mode === 'AI_VS' ? (
            <div className="text-slate-400">
              The AI calculates distance in real-time. It blocks when you punch, executes fireballs at mid-range, jumps over projectiles, and unleashes its ultimate once the energy bar is full.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-y-1 text-slate-300">
              <div><span className="bg-slate-950 text-amber-400 px-1.5 py-0.5 rounded font-bold">▲ / ◄ / ▼ / ►</span> Move / Crouch</div>
              <div><span className="bg-slate-950 text-indigo-400 px-1.5 py-0.5 rounded font-bold">U</span> Light Punch (10 Dmg)</div>
              <div><span className="bg-slate-950 text-indigo-400 px-1.5 py-0.5 rounded font-bold">O</span> Heavy Kick (16 Dmg)</div>
              <div><span className="bg-slate-950 text-indigo-400 px-1.5 py-0.5 rounded font-bold">P</span> SPECIAL (Uses 20% Fire)</div>
              <div><span className="bg-slate-950 text-indigo-400 px-1.5 py-0.5 rounded font-bold">[</span> ULTIMATE (Uses 50% Ult)</div>
            </div>
          )}
        </div>
      </div>
      
    </div>
  );
};

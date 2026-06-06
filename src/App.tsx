/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { CharacterId, GameMode } from './types';
import { CharacterSelection } from './components/CharacterSelection';
import { GameCanvas } from './components/GameCanvas';
import { useSoundSynth } from './hooks/useSoundSynth';
import { Swords, Play, HelpCircle, Gamepad2, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { motion } from 'motion/react';

export default function App() {
  const [screen, setScreen] = useState<'INTRO' | 'CHAR_SELECT' | 'PLAYING'>('INTRO');
  
  // High fidelity state definitions
  const [selectedP1, setSelectedP1] = useState<CharacterId>('ryuden');
  const [selectedP2, setSelectedP2] = useState<CharacterId>('kage');
  const [gameMode, setGameMode] = useState<GameMode>('AI_VS');

  // Custom synth sounds hook
  const soundSynth = useSoundSynth();
  const [isMuted, setIsMuted] = useState<boolean>(soundSynth.isMuted);

  const handleMuteToggle = () => {
    soundSynth.toggleMute();
    setIsMuted(!isMuted);
    soundSynth.playPunch();
  };

  const startSelecting = () => {
    soundSynth.playWin();
    setScreen('CHAR_SELECT');
  };

  const handleFightersSelected = (p1: CharacterId, p2: CharacterId, mode: GameMode) => {
    setSelectedP1(p1);
    setSelectedP2(p2);
    setGameMode(mode);
    setScreen('PLAYING');
  };

  const handleBackToMenu = () => {
    soundSynth.playBell();
    setScreen('CHAR_SELECT');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans overflow-x-hidden selection:bg-rose-500/30 selection:text-slate-50">
      
      {/* 1. INTRO SCREEN */}
      {screen === 'INTRO' && (
        <div className="flex-1 flex flex-col items-center justify-center p-4 relative py-12">
          
          {/* Decorative neon ambient gradients */}
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-rose-600/10 blur-[120px] rounded-full pointing-none -z-10 animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-600/10 blur-[120px] rounded-full pointing-none -z-10 animate-pulse" />
          
          <div className="w-full max-w-2xl text-center flex flex-col items-center">
            
            {/* Tiny retro pill */}
            <motion.div 
              className="bg-slate-900 border border-slate-800 rounded-full px-4 py-1.5 text-xs text-amber-400 font-mono tracking-widest uppercase mb-6 flex items-center gap-1.5 shadow-md shadow-slate-950/40"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5 }}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" />
              <span>ARCADE SPEC v2.4 ACTIVATED</span>
            </motion.div>

            {/* Glowing Retro Title */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.6 }}
              className="relative mb-4"
            >
              <h1 className="text-6xl sm:text-7xl md:text-8xl font-black tracking-tighter uppercase font-mono italic text-transparent bg-clip-text bg-gradient-to-br from-amber-400 via-rose-500 to-indigo-500 line-clamp-2 leading-none" id="main-brand">
                ARCADE<br />RUMBLE
              </h1>
              
              {/* Retro title shadow border effect */}
              <div className="absolute -inset-1 bg-gradient-to-r from-amber-500 via-rose-500 to-indigo-600 rounded-xl blur opacity-30 -z-10 animate-pulse" />
            </motion.div>

            <motion.p 
              className="text-slate-400 text-sm md:text-base font-mono max-w-md mt-2 uppercase tracking-wide"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              Retro 60FPS Fighting Engine with Custom Special Attack Moves, Wave Shading, & Intelligent Bot AI.
            </motion.p>

            {/* Simulated Arcade Screen Teaser Canvas */}
            <motion.div 
              className="w-full max-w-md bg-slate-900/80 border-4 border-slate-800 rounded-xl p-6 mt-8 shadow-2xl relative overflow-hidden"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              {/* Screen CRT Scanlines scan block effect */}
              <div className="absolute inset-x-0 h-[1.5px] bg-sky-500/10 top-0 animate-[scan_6s_linear_infinite]" />
              <div className="absolute inset-0 bg-slate-950/20 pointer-events-none" />

              <div className="flex justify-around items-center h-28 relative">
                <div className="flex flex-col items-center">
                  <svg viewBox="0 0 100 100" className="w-16 h-16 text-rose-500 filter drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]">
                    <circle cx="50" cy="30" r="14" fill="#ef4444" />
                    <path d="M50,44 L50,75 M50,50 L30,58 M50,50 L65,48 M50,75 L35,95 M50,75 L62,95" stroke="#ef4444" strokeWidth="6.5" strokeLinecap="round" />
                  </svg>
                  <span className="text-[10px] text-rose-400 font-mono font-bold mt-1 uppercase">P1 SELECT</span>
                </div>
                
                <div className="text-slate-600 text-lg font-black font-mono italic">VS</div>
                
                <div className="flex flex-col items-center">
                  <svg viewBox="0 0 100 100" className="w-16 h-16 text-indigo-500 scale-x-[-1] filter drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]">
                    <circle cx="50" cy="30" r="14" fill="#6366f1" />
                    <path d="M50,44 L50,75 M50,50 L30,55 M50,50 L70,55 M50,75 L35,95 M50,75 L65,95" stroke="#6366f1" strokeWidth="6.5" strokeLinecap="round" />
                  </svg>
                  <span className="text-[10px] text-indigo-400 font-mono font-bold mt-1 uppercase">CPU / P2</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-500">
                <span>STAGE: MULTIPLE</span>
                <span>RENDERER: HTML5 CANVAS</span>
              </div>
            </motion.div>

            {/* Launch Game Button */}
            <motion.div 
              className="mt-8 flex flex-col sm:flex-row gap-4 w-full justify-center"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              <button
                onClick={startSelecting}
                className="py-4 px-10 rounded-xl text-slate-950 font-black tracking-widest uppercase md:text-lg bg-gradient-to-r from-amber-400 via-rose-400 to-indigo-400 hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2.5 shadow-xl shadow-rose-950/20 cursor-pointer"
                id="enter-arena-btn"
              >
                <Play className="w-5 h-5 fill-slate-950 text-slate-950" />
                <span>INSERT COIN / START</span>
              </button>
              
              <button
                onClick={handleMuteToggle}
                className="py-4 px-6 rounded-xl border border-slate-800 hover:bg-slate-900 font-bold uppercase text-slate-300 font-mono transition-all flex items-center justify-center gap-2 text-sm md:text-base cursor-pointer"
                id="main-sound-toggle"
              >
                {isMuted ? (
                  <>
                    <VolumeX className="w-4 h-4 text-rose-500" />
                    <span>MUTED EFFECTS</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 text-emerald-400" />
                    <span>SYNTH SOUNDS READY</span>
                  </>
                )}
              </button>
            </motion.div>

            {/* Setup Controls Cheatsheet Helper */}
            <div className="mt-8 bg-slate-900/40 p-4 border border-slate-800/70 rounded-lg max-w-md w-full font-mono text-[11px] text-slate-500 text-left space-y-1">
              <span className="text-slate-300 font-bold block uppercase mb-1.5 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-amber-400" /> Quick Keyboard Key Guide:
              </span>
              <div>• <strong>P1 Movements:</strong> WASD keys (W to Jump, S to Crouch).</div>
              <div>• <strong>P1 Actions:</strong> J (Punch), K (Kick), L / Q (Special), I / E (Ultimate).</div>
              <div>• <strong>P2 Movements:</strong> Arrow Keys (Up to Jump, Down to Crouch).</div>
              <div>• <strong>P2 Actions:</strong> U (Punch), O (Kick), P (Special), [ Bracket (Ultimate).</div>
            </div>

          </div>
        </div>
      )}

      {/* 2. CHARACTER SELECTION SCREEN */}
      {screen === 'CHAR_SELECT' && (
        <CharacterSelection
          onSelected={handleFightersSelected}
          playWinSound={soundSynth.playWin}
          playHitSound={soundSynth.playHit}
        />
      )}

      {/* 3. Dueling Arena */}
      {screen === 'PLAYING' && (
        <GameCanvas
          p1CharId={selectedP1}
          p2CharId={selectedP2}
          mode={gameMode}
          onBackToMenu={handleBackToMenu}
          soundSynth={soundSynth}
        />
      )}

      {/* COIN / ARCADE FOOTER */}
      <footer className="py-4 text-center text-[10px] font-mono text-slate-600 border-t border-slate-900 mt-auto">
        RETRO ARCADE CABINET SYSTEM v1.0.2 • IN CONGRESS WITH GOOGLE AI STUDIO CHIPS • ALL DATA STORED LOCAL SESSIONS SECURELY
      </footer>

    </div>
  );
}

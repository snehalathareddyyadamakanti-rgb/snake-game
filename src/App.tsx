/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect, useCallback, ChangeEvent } from 'react';
import { SnakeGame } from './components/SnakeGame';
import { motion, AnimatePresence } from 'motion/react';
import { TRACKS } from './types';
import { Play, Pause, SkipBack, SkipForward } from 'lucide-react';

export default function App() {
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const currentTrack = TRACKS[currentTrackIndex];

  const skipForward = useCallback(() => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  }, []);

  const skipBackward = useCallback(() => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Playback failed", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const updateProgress = () => {
      setProgress((audio.currentTime / audio.duration) * 100);
    };

    const handleEnded = () => {
      skipForward();
    };

    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateProgress);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [currentTrackIndex, skipForward]);

  const togglePlay = () => setIsPlaying(!isPlaying);

  const handleProgressChange = (e: ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const newTime = (parseFloat(e.target.value) / 100) * audio.duration;
    audio.currentTime = newTime;
    setProgress(parseFloat(e.target.value));
  };

  return (
    <div id="main-app-container" className="h-screen w-full bg-bg text-text-main font-sans grid grid-rows-[60px_1fr_100px] grid-cols-[280px_1fr_280px] gap-px overflow-hidden border-cyan-500/10">
      <audio ref={audioRef} src={currentTrack.url} />

      {/* Header */}
      <header id="app-header" className="col-span-3 bg-panel border-b-2 border-accent-cyan flex items-center justify-between px-6 shadow-[0_0_20px_rgba(0,242,255,0.2)] z-30">
        <div id="app-logo" className="text-2xl font-black tracking-[4px] text-accent-cyan uppercase italic">NEON ARENA // v2.0.4</div>
        <div id="system-status" className="bg-accent-cyan text-black px-2 py-0.5 rounded-sm font-bold text-[10px] uppercase tracking-wider">System Stable</div>
      </header>

      {/* Sidebar Left: Neural Audio Feed */}
      <aside id="sidebar-left" className="bg-panel border-r border-[#333] p-5 flex flex-col gap-5 z-20">
        <div className="font-mono text-[10px] text-accent-pink uppercase pb-1 border-b border-[#333] tracking-[0.2em]">Neural Audio Feed</div>
        <div id="playlist-container" className="flex-grow overflow-y-auto space-y-2 pr-2 custom-scrollbar">
          {TRACKS.map((track, index) => (
            <div
              key={track.id}
              onClick={() => {
                setCurrentTrackIndex(index);
                setIsPlaying(true);
              }}
              className={`p-3 rounded-sm cursor-pointer border transition-all ${
                currentTrackIndex === index 
                  ? 'border-accent-lime bg-[#222]' 
                  : 'border-transparent bg-[#1a1a1a] hover:bg-[#252525]'
              }`}
            >
              <span className="block text-sm font-semibold truncate uppercase tracking-tight">{track.title}</span>
              <span className="block text-[11px] opacity-60 font-mono italic">AI_GEN_{track.id}</span>
            </div>
          ))}
        </div>
        
        <div className="mt-auto space-y-3">
          <div className="font-mono text-[10px] text-accent-cyan uppercase tracking-[0.2em]">Volume Control</div>
          <div id="volume-indicator" className="h-1 bg-[#333] relative rounded-sm">
            <div className="absolute top-0 left-0 h-full bg-accent-cyan shadow-[0_0_10px_#00f2ff]" style={{ width: '80%' }} />
          </div>
        </div>
      </aside>

      {/* Main Stage */}
      <main id="game-stage" className="bg-black/50 relative flex items-center justify-center overflow-hidden z-10 p-4">
        <SnakeGame 
          onScoreChange={setScore} 
          onHighScoreChange={setHighScore}
          currentScore={score}
          currentHighScore={highScore}
        />
      </main>

      {/* Sidebar Right: Metrics */}
      <aside id="sidebar-right" className="bg-panel border-l border-[#333] p-5 flex flex-col gap-8 z-20">
        <div id="metrics-panel" className="space-y-4">
          <div className="font-mono text-[10px] text-accent-pink uppercase pb-1 border-b border-[#333] tracking-[0.2em]">Game Metrics</div>
          <div className="space-y-2">
            <div className="flex justify-between font-mono text-sm leading-none">
              <span className="opacity-60 text-[11px]">SCORE</span>
              <span id="stat-score" className="text-accent-cyan font-bold tracking-widest">{score.toString().padStart(5, '0')}</span>
            </div>
            <div className="flex justify-between font-mono text-sm leading-none">
              <span className="opacity-60 text-[11px]">HI-SCORE</span>
              <span id="stat-highscore" className="text-accent-cyan font-bold tracking-widest">{highScore.toString().padStart(5, '0')}</span>
            </div>
            <div className="flex justify-between font-mono text-sm leading-none">
              <span className="opacity-60 text-[11px]">MULTIPLIER</span>
              <span className="text-accent-cyan font-bold tracking-widest">2.5X</span>
            </div>
          </div>
        </div>

        <div id="leaderboard-panel" className="space-y-4">
          <div className="font-mono text-[10px] text-accent-pink uppercase pb-1 border-b border-[#333] tracking-[0.2em]">Global Rankings</div>
          <div className="space-y-1">
            {[
              { name: 'USER_77', score: '2,450' },
              { name: 'BIT_CRUSHER', score: '1,900' },
              { name: 'NEON_GHOST', score: '1,820' },
              { name: 'VOID_WALKER', score: '1,240' }
            ].map((entry, i) => (
              <div key={entry.name} className="flex justify-between font-mono text-xs border-b border-[#222] py-2">
                <span className="opacity-80 truncate uppercase tracking-tighter">0{i+1}. {entry.name}</span>
                <span className="text-accent-cyan">{entry.score}</span>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Footer: Player Controls */}
      <footer id="app-footer" className="col-span-3 bg-panel border-t-2 border-accent-pink flex items-center px-8 gap-10 shadow-[0_0_20px_rgba(255,0,127,0.1)] z-30">
        <div id="current-track-info" className="w-[200px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTrack.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
            >
              <div className="text-sm font-bold uppercase truncate">{currentTrack.title}</div>
              <div className="text-[11px] opacity-60 font-mono italic truncate">{currentTrack.artist}</div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div id="playback-controls" className="flex items-center gap-6">
          <button onClick={skipBackward} className="text-white hover:text-accent-cyan transition-colors" aria-label="Skip Backward">
            <SkipBack size={20} fill="currentColor" />
          </button>
          <button 
            id="play-pause-button"
            onClick={togglePlay}
            className="w-10 h-10 border border-accent-cyan text-accent-cyan flex items-center justify-center rounded-sm hover:bg-accent-cyan hover:text-black transition-all shadow-[0_0_10px_rgba(0,242,255,0.2)]"
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5" />}
          </button>
          <button onClick={skipForward} className="text-white hover:text-accent-cyan transition-colors" aria-label="Skip Forward">
            <SkipForward size={20} fill="currentColor" />
          </button>
        </div>

        <div id="progress-container" className="flex-grow flex items-center gap-4">
          <div className="flex-grow h-1 bg-[#333] relative rounded-sm group cursor-pointer">
             <input
              type="range"
              min="0"
              max="100"
              value={progress || 0}
              onChange={handleProgressChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              aria-label="Track progress"
            />
            <div id="progress-fill" className="absolute top-0 left-0 h-full bg-accent-pink shadow-[0_0_10px_#ff007f]" style={{ width: `${progress}%` }} />
          </div>
          <div id="time-display" className="font-mono text-xs text-white/50 w-24">
            {Math.floor(audioRef.current?.currentTime || 0).toString().padStart(2, '0')}:{Math.floor((audioRef.current?.currentTime || 0) % 60).toString().padStart(2, '0')} / {Math.floor(currentTrack.duration / 60)}:{(currentTrack.duration % 60).toString().padStart(2, '0')}
          </div>
        </div>
      </footer>
    </div>
  );
}




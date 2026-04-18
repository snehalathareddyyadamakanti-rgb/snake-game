import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { GameStatus, Point, GRID_SIZE, INITIAL_SPEED, SPEED_INCREMENT, MIN_SPEED } from '../types';

export function SnakeGame({ 
  onScoreChange, 
  onHighScoreChange,
  currentScore,
  currentHighScore 
}: { 
  onScoreChange: (s: number) => void,
  onHighScoreChange: (s: number) => void,
  currentScore: number,
  currentHighScore: number
}) {
  const [status, setStatus] = useState<GameStatus>(GameStatus.IDLE);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  // Game State Refs (using refs for the game loop to avoid stale closures and unnecessary re-renders)
  const snakeRef = useRef<Point[]>([{ x: 10, y: 10 }]);
  const foodRef = useRef<Point>({ x: 15, y: 15 });
  const directionRef = useRef<Point>({ x: 0, y: -1 });
  const nextDirectionRef = useRef<Point>({ x: 0, y: -1 });
  const speedRef = useRef(INITIAL_SPEED);
  const lastMoveTimeRef = useRef(0);
  const requestRef = useRef<number>(0);

  const generateFood = (currentSnake: Point[]) => {
    let newFood: Point;
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
    } while (currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
    return newFood;
  };

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    const size = ctx.canvas.width / GRID_SIZE;
    
    // Clear
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    // Draw Food
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ff007f';
    ctx.fillStyle = '#ff007f';
    ctx.beginPath();
    ctx.arc(
      foodRef.current.x * size + size / 2,
      foodRef.current.y * size + size / 2,
      size / 2.5,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Draw Snake
    snakeRef.current.forEach((segment, i) => {
      ctx.shadowBlur = i === 0 ? 12 : 8;
      ctx.shadowColor = i === 0 ? '#ffffff' : '#39ff14';
      ctx.fillStyle = i === 0 ? '#ffffff' : '#39ff14';
      
      const padding = 1;
      ctx.fillRect(
        segment.x * size + padding,
        segment.y * size + padding,
        size - padding * 2,
        size - padding * 2
      );
    });
    
    ctx.shadowBlur = 0;
  }, []);

  const moveSnake = useCallback(() => {
    directionRef.current = nextDirectionRef.current;
    const currentSnake = [...snakeRef.current];
    const head = currentSnake[0];
    
    const newHead = {
      x: (head.x + directionRef.current.x + GRID_SIZE) % GRID_SIZE,
      y: (head.y + directionRef.current.y + GRID_SIZE) % GRID_SIZE,
    };

    // Collision with self
    if (currentSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
      setStatus(GameStatus.GAME_OVER);
      if (currentScore > currentHighScore) onHighScoreChange(currentScore);
      return;
    }

    const newSnake = [newHead, ...currentSnake];

    // Collision with food
    if (newHead.x === foodRef.current.x && newHead.y === foodRef.current.y) {
      onScoreChange(currentScore + 10);
      foodRef.current = generateFood(newSnake);
      speedRef.current = Math.max(MIN_SPEED, speedRef.current - SPEED_INCREMENT);
    } else {
      newSnake.pop();
    }

    snakeRef.current = newSnake;
  }, [currentScore, currentHighScore, onScoreChange, onHighScoreChange]);

  const animate = useCallback((time: number) => {
    if (status === GameStatus.PLAYING) {
      if (time - lastMoveTimeRef.current > speedRef.current) {
        moveSnake();
        lastMoveTimeRef.current = time;
      }
    }

    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) draw(ctx);

    requestRef.current = requestAnimationFrame(animate);
  }, [status, draw, moveSnake]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [animate]);

  const resetGame = () => {
    snakeRef.current = [{ x: 10, y: 10 }];
    foodRef.current = { x: 15, y: 15 };
    directionRef.current = { x: 0, y: -1 };
    nextDirectionRef.current = { x: 0, y: -1 };
    speedRef.current = INITIAL_SPEED;
    onScoreChange(0);
    setStatus(GameStatus.PLAYING);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
          if (directionRef.current.y === 0) nextDirectionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
          if (directionRef.current.y === 0) nextDirectionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
          if (directionRef.current.x === 0) nextDirectionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
          if (directionRef.current.x === 0) nextDirectionRef.current = { x: 1, y: 0 };
          break;
        case 'Enter':
          if (status !== GameStatus.PLAYING) resetGame();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status]);

  return (
    <div id="snake-game-wrapper" className="flex flex-col items-center">
      {/* Game Board */}
      <div 
        id="snake-board-container"
        className="relative w-[400px] h-[400px] bg-black border-4 border-accent-cyan shadow-[0_0_40px_rgba(0,242,255,0.1)] overflow-hidden"
      >
        {/* Grid Background Overlay */}
        <div className="absolute inset-0 grid grid-cols-20 grid-rows-20 pointer-events-none opacity-5">
          {Array.from({ length: 400 }).map((_, i) => (
            <div key={i} className="border-[0.1px] border-white" />
          ))}
        </div>

        <canvas
          id="snake-canvas"
          ref={canvasRef}
          width={400}
          height={400}
          className="relative z-10"
        />

        {/* Overlays */}
        <AnimatePresence>
          {status !== GameStatus.PLAYING && (
            <motion.div
              id="game-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-20 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center"
            >
              {status === GameStatus.IDLE && (
                <div id="start-screen">
                  <h2 className="text-4xl font-black text-accent-cyan mb-4 tracking-[4px] uppercase italic">ARENA READY</h2>
                  <p className="text-accent-cyan/60 mb-8 font-mono text-xs uppercase tracking-widest animate-pulse">PRESS ENTER TO INITIALIZE</p>
                </div>
              )}
              {status === GameStatus.GAME_OVER && (
                <div id="end-screen">
                  <h2 className="text-5xl font-black text-accent-pink mb-2 tracking-tighter uppercase italic drop-shadow-[0_0_10px_rgba(255,0,127,0.8)]">SYSTEM FAILURE</h2>
                  <p className="text-accent-cyan/60 mb-8 font-mono text-sm uppercase">Score: {currentScore}</p>
                  <button
                    id="restart-button"
                    onClick={resetGame}
                    className="px-8 py-3 bg-accent-cyan hover:bg-white text-black font-bold uppercase tracking-widest transition-all rounded"
                  >
                    Restart
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div id="control-info" className="mt-4 flex gap-4 text-[10px] text-accent-cyan/40 font-mono uppercase tracking-widest">
        <span>[ Arrows ] Navigate</span>
        <span>•</span>
        <span>[ Enter ] Start</span>
      </div>
    </div>
  );
}



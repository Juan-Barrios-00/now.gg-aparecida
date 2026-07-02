import { useEffect, useRef, useState, useCallback } from 'react';

type Dir = 'U' | 'D' | 'L' | 'R';
type Pt = { x: number; y: number };
type GS = 'wait' | 'play' | 'dead';

const W = 500, H = 400;
const COLS = 25, ROWS = 20;
const CW = W / COLS, CH = H / ROWS;
const BASE_MS = 140;
const OPP: Record<Dir, Dir> = { U: 'D', D: 'U', L: 'R', R: 'L' };

function rnd(n: number) { return Math.floor(Math.random() * n); }
function newFood(snake: Pt[]): Pt {
  let pt: Pt;
  do { pt = { x: rnd(COLS), y: rnd(ROWS) }; }
  while (snake.some(s => s.x === pt.x && s.y === pt.y));
  return pt;
}

export default function SnakeGame({ onQuit }: { onQuit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gsRef = useRef<GS>('wait');
  const snakeRef = useRef<Pt[]>([{ x: 12, y: 10 }, { x: 11, y: 10 }, { x: 10, y: 10 }]);
  const dirRef = useRef<Dir>('R');
  const nextDirRef = useRef<Dir>('R');
  const foodRef = useRef<Pt>({ x: 18, y: 10 });
  const scoreRef = useRef(0);
  const intervalRef = useRef(BASE_MS);
  const elapsedRef = useRef(0);
  const lastTsRef = useRef(0);
  const rafRef = useRef(0);

  const [displayScore, setDisplayScore] = useState(0);
  const [gameState, setGameState] = useState<GS>('wait');

  const changeDir = useCallback((nd: Dir) => {
    if (nd !== OPP[dirRef.current]) nextDirRef.current = nd;
  }, []);

  const reset = useCallback(() => {
    snakeRef.current = [{ x: 12, y: 10 }, { x: 11, y: 10 }, { x: 10, y: 10 }];
    dirRef.current = 'R'; nextDirRef.current = 'R';
    foodRef.current = newFood(snakeRef.current);
    scoreRef.current = 0; intervalRef.current = BASE_MS; elapsedRef.current = 0;
    gsRef.current = 'play';
    setDisplayScore(0); setGameState('play');
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    function draw() {
      ctx.fillStyle = '#07072b';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 0.5;
      for (let x = 0; x <= COLS; x++) { ctx.beginPath(); ctx.moveTo(x * CW, 0); ctx.lineTo(x * CW, H); ctx.stroke(); }
      for (let y = 0; y <= ROWS; y++) { ctx.beginPath(); ctx.moveTo(0, y * CH); ctx.lineTo(W, y * CH); ctx.stroke(); }

      // food
      ctx.fillStyle = '#ff4444'; ctx.shadowBlur = 14; ctx.shadowColor = '#ff0000';
      ctx.beginPath();
      ctx.arc(foodRef.current.x * CW + CW / 2, foodRef.current.y * CH + CH / 2, Math.min(CW, CH) * 0.38, 0, Math.PI * 2);
      ctx.fill(); ctx.shadowBlur = 0;

      // snake
      snakeRef.current.forEach((seg, i) => {
        ctx.fillStyle = i === 0 ? '#00ff66' : `hsl(${140 - i * 3},100%,${Math.max(32, 55 - i * 1.2)}%)`;
        if (i === 0) { ctx.shadowBlur = 12; ctx.shadowColor = '#00ff66'; }
        const p = i === 0 ? 1 : 2;
        ctx.fillRect(seg.x * CW + p, seg.y * CH + p, CW - p * 2, CH - p * 2);
        ctx.shadowBlur = 0;
      });
    }

    function tick() {
      if (gsRef.current !== 'play') return;
      dirRef.current = nextDirRef.current;
      const head = snakeRef.current[0];
      const next: Pt = {
        x: (head.x + (dirRef.current === 'R' ? 1 : dirRef.current === 'L' ? -1 : 0) + COLS) % COLS,
        y: (head.y + (dirRef.current === 'D' ? 1 : dirRef.current === 'U' ? -1 : 0) + ROWS) % ROWS,
      };
      if (snakeRef.current.some(s => s.x === next.x && s.y === next.y)) {
        gsRef.current = 'dead'; setGameState('dead'); return;
      }
      snakeRef.current = [next, ...snakeRef.current];
      if (next.x === foodRef.current.x && next.y === foodRef.current.y) {
        scoreRef.current += 10; setDisplayScore(scoreRef.current);
        foodRef.current = newFood(snakeRef.current);
        intervalRef.current = Math.max(55, intervalRef.current - 2);
      } else {
        snakeRef.current.pop();
      }
    }

    function loop(ts: number) {
      const dt = ts - lastTsRef.current; lastTsRef.current = ts;
      elapsedRef.current += dt;
      if (elapsedRef.current >= intervalRef.current) { elapsedRef.current = 0; tick(); }
      draw();
      rafRef.current = requestAnimationFrame(loop);
    }
    draw();
    rafRef.current = requestAnimationFrame(loop);

    const onKey = (e: KeyboardEvent) => {
      if (gsRef.current === 'wait') { reset(); return; }
      if (gsRef.current === 'dead') return;
      const map: Record<string, Dir> = {
        ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R',
        w: 'U', s: 'D', a: 'L', d: 'R', W: 'U', S: 'D', A: 'L', D: 'R',
      };
      const nd = map[e.key];
      if (nd) { e.preventDefault(); changeDir(nd); }
    };
    window.addEventListener('keydown', onKey);
    return () => { cancelAnimationFrame(rafRef.current); window.removeEventListener('keydown', onKey); };
  }, [reset, changeDir]);

  // touch swipe
  const tp = useRef<Pt | null>(null);
  const onTS = (e: React.TouchEvent) => { tp.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTE = (e: React.TouchEvent) => {
    if (!tp.current) return;
    const dx = e.changedTouches[0].clientX - tp.current.x;
    const dy = e.changedTouches[0].clientY - tp.current.y;
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
    if (gsRef.current === 'wait') { reset(); return; }
    changeDir(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
    tp.current = null;
  };

  return (
    <div className="game-play-wrap">
      <div className="game-topbar">
        <button className="game-quit-btn" onClick={onQuit}>← Sair</button>
        <span className="game-score-display">🍎 {displayScore}</span>
      </div>
      <div className="game-canvas-wrap">
        <canvas ref={canvasRef} className="game-canvas" onTouchStart={onTS} onTouchEnd={onTE} />
        {gameState === 'wait' && (
          <div className="game-overlay">
            <div className="game-overlay-title">🐍 SNAKE</div>
            <p className="game-overlay-hint">Setas / WASD ou deslize a tela</p>
            <button className="game-start-btn" onClick={reset}>▶ JOGAR</button>
          </div>
        )}
        {gameState === 'dead' && (
          <div className="game-overlay">
            <div className="game-overlay-title">GAME OVER</div>
            <div className="game-overlay-score">{displayScore} pts</div>
            <button className="game-start-btn" onClick={reset}>↺ RECOMEÇAR</button>
          </div>
        )}
      </div>
      <div className="dpad">
        <div className="dpad-row"><button className="dpad-btn" onPointerDown={() => changeDir('U')}>▲</button></div>
        <div className="dpad-row">
          <button className="dpad-btn" onPointerDown={() => changeDir('L')}>◀</button>
          <div className="dpad-center" />
          <button className="dpad-btn" onPointerDown={() => changeDir('R')}>▶</button>
        </div>
        <div className="dpad-row"><button className="dpad-btn" onPointerDown={() => changeDir('D')}>▼</button></div>
      </div>
    </div>
  );
}

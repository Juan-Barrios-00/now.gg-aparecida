import { useEffect, useRef, useState, useCallback } from 'react';

const W = 480, H = 520;
const COLS = 10, ROWS = 7;
const BW = 44, BH = 16, BGAP = 2;
const BOFF_X = (W - COLS * (BW + BGAP) + BGAP) / 2;
const BOFF_Y = 40;
const BALL_R = 7;
const PAD_W = 70, PAD_H = 12;
const PAD_Y = H - 30;
const COLORS = ['#ff1744','#ff6d00','#ffd600','#00e676','#00b0ff','#d500f9','#ff4081'];

type GS = 'wait' | 'play' | 'won' | 'dead';

interface Brick { alive: boolean; row: number; }

function makeBricks(): Brick[][] {
  return Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, () => ({ alive: true, row: r }))
  );
}

export default function BreakoutGame({ onQuit }: { onQuit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gsRef = useRef<GS>('wait');
  const bricksRef = useRef<Brick[][]>(makeBricks());
  const ballRef = useRef({ x: W / 2, y: PAD_Y - 30, vx: 3.5, vy: -4 });
  const padRef = useRef({ x: W / 2 - PAD_W / 2 });
  const livesRef = useRef(3);
  const scoreRef = useRef(0);
  const keysRef = useRef({ left: false, right: false });
  const rafRef = useRef(0);

  const [displayScore, setDisplayScore] = useState(0);
  const [displayLives, setDisplayLives] = useState(3);
  const [gameState, setGameState] = useState<GS>('wait');

  const launchBall = () => {
    ballRef.current = { x: padRef.current.x + PAD_W / 2, y: PAD_Y - BALL_R - 2, vx: 3.5 + Math.random() * 1.5, vy: -4.5 };
  };

  const reset = useCallback(() => {
    bricksRef.current = makeBricks();
    padRef.current.x = W / 2 - PAD_W / 2;
    livesRef.current = 3; scoreRef.current = 0;
    gsRef.current = 'play';
    setDisplayScore(0); setDisplayLives(3); setGameState('play');
    launchBall();
  }, []);

  // mouse / touch control
  const onMouseMove = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (W / rect.width);
    padRef.current.x = Math.max(0, Math.min(W - PAD_W, mx - PAD_W / 2));
  };
  const onTouchMove = (e: React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.touches[0].clientX - rect.left) * (W / rect.width);
    padRef.current.x = Math.max(0, Math.min(W - PAD_W, mx - PAD_W / 2));
  };

  useEffect(() => {
    const canvas = canvasRef.current!;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    function draw() {
      ctx.fillStyle = '#07072b'; ctx.fillRect(0, 0, W, H);

      // bricks
      bricksRef.current.forEach((row, r) => {
        row.forEach((b, c) => {
          if (!b.alive) return;
          const x = BOFF_X + c * (BW + BGAP);
          const y = BOFF_Y + r * (BH + BGAP);
          ctx.shadowBlur = 6; ctx.shadowColor = COLORS[r % COLORS.length];
          ctx.fillStyle = COLORS[r % COLORS.length];
          ctx.beginPath(); ctx.roundRect(x, y, BW, BH, 3); ctx.fill();
          ctx.shadowBlur = 0;
          // shine
          ctx.fillStyle = 'rgba(255,255,255,0.25)';
          ctx.fillRect(x + 2, y + 2, BW - 4, 4);
        });
      });

      // ball
      const b = ballRef.current;
      ctx.shadowBlur = 14; ctx.shadowColor = '#fff';
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;

      // paddle
      ctx.shadowBlur = 12; ctx.shadowColor = '#00d4f5';
      ctx.fillStyle = '#00d4f5';
      ctx.beginPath(); ctx.roundRect(padRef.current.x, PAD_Y, PAD_W, PAD_H, 6); ctx.fill();
      ctx.shadowBlur = 0;

      // HUD
      ctx.font = `bold ${Math.round(H * 0.035)}px monospace`;
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillText(`❤ ${livesRef.current}`, 8, 24);
      ctx.textAlign = 'right';
      ctx.fillText(`${scoreRef.current}pts`, W - 8, 24);
      ctx.textAlign = 'left';
    }

    function update() {
      if (gsRef.current !== 'play') return;
      const b = ballRef.current;
      const PAD_SPD = 6;

      if (keysRef.current.left) padRef.current.x = Math.max(0, padRef.current.x - PAD_SPD);
      if (keysRef.current.right) padRef.current.x = Math.min(W - PAD_W, padRef.current.x + PAD_SPD);

      b.x += b.vx; b.y += b.vy;

      // walls
      if (b.x - BALL_R < 0) { b.x = BALL_R; b.vx = Math.abs(b.vx); }
      if (b.x + BALL_R > W) { b.x = W - BALL_R; b.vx = -Math.abs(b.vx); }
      if (b.y - BALL_R < 0) { b.y = BALL_R; b.vy = Math.abs(b.vy); }

      // paddle
      if (b.y + BALL_R >= PAD_Y && b.y + BALL_R <= PAD_Y + PAD_H + 2 && b.x >= padRef.current.x - BALL_R && b.x <= padRef.current.x + PAD_W + BALL_R) {
        const relX = (b.x - padRef.current.x) / PAD_W - 0.5; // -0.5 to 0.5
        const spd = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        const ang = relX * 1.2;
        b.vx = spd * Math.sin(ang);
        b.vy = -Math.abs(spd * Math.cos(ang));
        b.y = PAD_Y - BALL_R - 1;
      }

      // out of bounds
      if (b.y - BALL_R > H) {
        livesRef.current--;
        setDisplayLives(livesRef.current);
        if (livesRef.current <= 0) { gsRef.current = 'dead'; setGameState('dead'); return; }
        launchBall();
        return;
      }

      // bricks
      let allDead = true;
      outer: for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const brick = bricksRef.current[r][c];
          if (!brick.alive) continue;
          allDead = false;
          const bx = BOFF_X + c * (BW + BGAP);
          const by = BOFF_Y + r * (BH + BGAP);
          if (b.x + BALL_R > bx && b.x - BALL_R < bx + BW && b.y + BALL_R > by && b.y - BALL_R < by + BH) {
            brick.alive = false;
            scoreRef.current += (ROWS - r) * 10;
            setDisplayScore(scoreRef.current);
            const overlapL = (b.x + BALL_R) - bx;
            const overlapR = (bx + BW) - (b.x - BALL_R);
            const overlapT = (b.y + BALL_R) - by;
            const overlapB = (by + BH) - (b.y - BALL_R);
            const minH = Math.min(overlapL, overlapR);
            const minV = Math.min(overlapT, overlapB);
            if (minH < minV) b.vx = -b.vx; else b.vy = -b.vy;
            break outer;
          }
        }
      }
      if (allDead) { gsRef.current = 'won'; setGameState('won'); }
    }

    function loop() {
      update(); draw();
      rafRef.current = requestAnimationFrame(loop);
    }
    draw();
    rafRef.current = requestAnimationFrame(loop);

    const onKey = (e: KeyboardEvent) => {
      if (gsRef.current === 'wait') { reset(); return; }
      const d = e.type === 'keydown';
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keysRef.current.left = d; }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keysRef.current.right = d; }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
    };
  }, [reset]);

  return (
    <div className="game-play-wrap">
      <div className="game-topbar">
        <button className="game-quit-btn" onClick={onQuit}>← Sair</button>
        <span className="game-score-display">❤ {displayLives} &nbsp; 🧱 {displayScore}</span>
      </div>
      <div className="game-canvas-wrap" onMouseMove={onMouseMove} onTouchMove={onTouchMove} style={{ touchAction: 'none' }}>
        <canvas ref={canvasRef} className="game-canvas" />
        {gameState === 'wait' && (
          <div className="game-overlay">
            <div className="game-overlay-title">🧱 BREAKOUT</div>
            <p className="game-overlay-hint">Mouse ou toque para mover o remo<br />Setas ◀▶ também funcionam</p>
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
        {gameState === 'won' && (
          <div className="game-overlay">
            <div className="game-overlay-title">🏆 PARABÉNS!</div>
            <div className="game-overlay-score">{displayScore} pts</div>
            <button className="game-start-btn" onClick={reset}>↺ JOGAR DE NOVO</button>
          </div>
        )}
      </div>
      <div className="action-btns">
        <button className="action-btn"
          onPointerDown={() => { keysRef.current.left = true; }}
          onPointerUp={() => { keysRef.current.left = false; }}
          onPointerLeave={() => { keysRef.current.left = false; }}>◀</button>
        <button className="action-btn"
          onPointerDown={() => { keysRef.current.right = true; }}
          onPointerUp={() => { keysRef.current.right = false; }}
          onPointerLeave={() => { keysRef.current.right = false; }}>▶</button>
      </div>
    </div>
  );
}

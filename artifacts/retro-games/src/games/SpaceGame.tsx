import { useEffect, useRef, useState, useCallback } from 'react';

const W = 560, H = 520;
const ALIEN_COLS = 10, ALIEN_ROWS = 4;
const AW = 36, AH = 24, AGAP_X = 14, AGAP_Y = 14;
const AOFF_X = (W - ALIEN_COLS * (AW + AGAP_X) + AGAP_X) / 2;
const AOFF_Y = 60;
const SHIP_W = 36, SHIP_H = 22;
const BULLET_W = 3, BULLET_H = 10;
const ALIEN_COLORS = ['#ff4444', '#ff9900', '#ffdd00', '#44ff88'];
type GS = 'wait' | 'play' | 'won' | 'dead';

interface Alien { alive: boolean; row: number; col: number; }
interface Bullet { x: number; y: number; fromPlayer: boolean; }

export default function SpaceGame({ onQuit }: { onQuit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gsRef = useRef<GS>('wait');
  const aliensRef = useRef<Alien[][]>([]);
  const shipRef = useRef({ x: W / 2 - SHIP_W / 2 });
  const bulletsRef = useRef<Bullet[]>([]);
  const alienDirRef = useRef(1);
  const alienOffRef = useRef({ x: 0, y: 0 });
  const alienTickRef = useRef(0);
  const alienIntervalRef = useRef(800);
  const lastAlienShot = useRef(0);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const keysRef = useRef({ left: false, right: false, fire: false });
  const lastFireRef = useRef(0);
  const rafRef = useRef(0);

  const [displayScore, setDisplayScore] = useState(0);
  const [displayLives, setDisplayLives] = useState(3);
  const [gameState, setGameState] = useState<GS>('wait');

  const makeAliens = () =>
    Array.from({ length: ALIEN_ROWS }, (_, r) =>
      Array.from({ length: ALIEN_COLS }, (_, c) => ({ alive: true, row: r, col: c }))
    );

  const reset = useCallback(() => {
    aliensRef.current = makeAliens();
    shipRef.current.x = W / 2 - SHIP_W / 2;
    bulletsRef.current = [];
    alienDirRef.current = 1;
    alienOffRef.current = { x: 0, y: 0 };
    alienIntervalRef.current = 800;
    scoreRef.current = 0; livesRef.current = 3;
    gsRef.current = 'play';
    setDisplayScore(0); setDisplayLives(3); setGameState('play');
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    function drawAlien(x: number, y: number, row: number) {
      const c = ALIEN_COLORS[row] || '#fff';
      ctx.fillStyle = c; ctx.shadowBlur = 8; ctx.shadowColor = c;
      // body
      ctx.fillRect(x + 6, y + 6, AW - 12, AH - 8);
      // eyes
      ctx.fillStyle = '#000';
      ctx.fillRect(x + 9, y + 9, 5, 5);
      ctx.fillRect(x + AW - 14, y + 9, 5, 5);
      // antennas
      ctx.fillStyle = c;
      ctx.fillRect(x + 4, y + 2, 4, 6);
      ctx.fillRect(x + AW - 8, y + 2, 4, 6);
      // legs
      ctx.fillRect(x + 4, y + AH - 6, 6, 6);
      ctx.fillRect(x + AW - 10, y + AH - 6, 6, 6);
      ctx.shadowBlur = 0;
    }

    function drawShip() {
      const sx = shipRef.current.x;
      ctx.fillStyle = '#00d4f5'; ctx.shadowBlur = 12; ctx.shadowColor = '#00d4f5';
      // hull
      ctx.beginPath();
      ctx.moveTo(sx + SHIP_W / 2, H - 60 - SHIP_H);
      ctx.lineTo(sx + SHIP_W, H - 60);
      ctx.lineTo(sx, H - 60);
      ctx.closePath(); ctx.fill();
      // cannon
      ctx.fillRect(sx + SHIP_W / 2 - 3, H - 60 - SHIP_H - 8, 6, 10);
      ctx.shadowBlur = 0;
    }

    function draw() {
      ctx.fillStyle = '#07072b'; ctx.fillRect(0, 0, W, H);

      // stars
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      for (let i = 0; i < 60; i++) {
        const sx = ((i * 97 + 13) % W);
        const sy = ((i * 61 + 7) % H);
        ctx.fillRect(sx, sy, 1, 1);
      }

      // ground line
      ctx.fillStyle = '#1e1160'; ctx.fillRect(0, H - 55, W, 2);

      // aliens
      aliensRef.current.forEach(row => row.forEach(alien => {
        if (!alien.alive) return;
        const x = AOFF_X + alien.col * (AW + AGAP_X) + alienOffRef.current.x;
        const y = AOFF_Y + alien.row * (AH + AGAP_Y) + alienOffRef.current.y;
        drawAlien(x, y, alien.row);
      }));

      // bullets
      bulletsRef.current.forEach(b => {
        ctx.fillStyle = b.fromPlayer ? '#ffdd00' : '#ff4444';
        ctx.shadowBlur = 8; ctx.shadowColor = ctx.fillStyle;
        ctx.fillRect(b.x - BULLET_W / 2, b.y - BULLET_H / 2, BULLET_W, BULLET_H);
        ctx.shadowBlur = 0;
      });

      drawShip();

      // HUD
      ctx.font = `bold ${Math.round(H * 0.035)}px monospace`;
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillText(`❤ ${livesRef.current}`, 8, 28);
      ctx.textAlign = 'right';
      ctx.fillText(`${scoreRef.current}`, W - 8, 28);
      ctx.textAlign = 'left';
    }

    function update(ts: number) {
      if (gsRef.current !== 'play') return;
      const SPD = 4;

      if (keysRef.current.left) shipRef.current.x = Math.max(0, shipRef.current.x - SPD);
      if (keysRef.current.right) shipRef.current.x = Math.min(W - SHIP_W, shipRef.current.x + SPD);

      // shoot
      if (keysRef.current.fire && ts - lastFireRef.current > 350) {
        lastFireRef.current = ts;
        bulletsRef.current.push({ x: shipRef.current.x + SHIP_W / 2, y: H - 60 - SHIP_H, fromPlayer: true });
      }

      // move bullets
      bulletsRef.current = bulletsRef.current.filter(b => {
        b.y += b.fromPlayer ? -7 : 4;
        return b.y > -20 && b.y < H + 20;
      });

      // alien march
      alienTickRef.current += 16;
      if (alienTickRef.current >= alienIntervalRef.current) {
        alienTickRef.current = 0;
        // check if need to turn
        let minX = Infinity, maxX = -Infinity;
        aliensRef.current.forEach(row => row.forEach(a => {
          if (!a.alive) return;
          const x = AOFF_X + a.col * (AW + AGAP_X) + alienOffRef.current.x;
          minX = Math.min(minX, x);
          maxX = Math.max(maxX, x + AW);
        }));
        if (maxX >= W - 4 && alienDirRef.current > 0) {
          alienDirRef.current = -1; alienOffRef.current.y += 20;
        } else if (minX <= 4 && alienDirRef.current < 0) {
          alienDirRef.current = 1; alienOffRef.current.y += 20;
        }
        alienOffRef.current.x += alienDirRef.current * 20;
      }

      // alien shoot
      if (ts - lastAlienShot.current > 1200) {
        lastAlienShot.current = ts;
        const alive = aliensRef.current.flatMap(row => row.filter(a => a.alive));
        if (alive.length > 0) {
          const a = alive[Math.floor(Math.random() * alive.length)];
          const ax = AOFF_X + a.col * (AW + AGAP_X) + alienOffRef.current.x + AW / 2;
          const ay = AOFF_Y + a.row * (AH + AGAP_Y) + alienOffRef.current.y + AH;
          bulletsRef.current.push({ x: ax, y: ay, fromPlayer: false });
        }
      }

      // bullet-alien collision
      bulletsRef.current = bulletsRef.current.filter(b => {
        if (!b.fromPlayer) return true;
        let hit = false;
        aliensRef.current.forEach(row => row.forEach(alien => {
          if (!alien.alive || hit) return;
          const ax = AOFF_X + alien.col * (AW + AGAP_X) + alienOffRef.current.x;
          const ay = AOFF_Y + alien.row * (AH + AGAP_Y) + alienOffRef.current.y;
          if (b.x > ax && b.x < ax + AW && b.y > ay && b.y < ay + AH) {
            alien.alive = false; hit = true;
            scoreRef.current += (ALIEN_ROWS - alien.row) * 10;
            setDisplayScore(scoreRef.current);
            alienIntervalRef.current = Math.max(150, alienIntervalRef.current - 15);
          }
        }));
        return !hit;
      });

      // bullet-ship collision
      const shipY = H - 60 - SHIP_H;
      bulletsRef.current = bulletsRef.current.filter(b => {
        if (b.fromPlayer) return true;
        const hit = b.x > shipRef.current.x && b.x < shipRef.current.x + SHIP_W && b.y > shipY && b.y < shipY + SHIP_H;
        if (hit) {
          livesRef.current--; setDisplayLives(livesRef.current);
          if (livesRef.current <= 0) { gsRef.current = 'dead'; setGameState('dead'); }
        }
        return !hit;
      });

      // aliens reach bottom
      aliensRef.current.forEach(row => row.forEach(a => {
        if (!a.alive) return;
        const ay = AOFF_Y + a.row * (AH + AGAP_Y) + alienOffRef.current.y + AH;
        if (ay >= H - 58) { gsRef.current = 'dead'; setGameState('dead'); }
      }));

      // all aliens dead
      if (aliensRef.current.every(row => row.every(a => !a.alive))) {
        gsRef.current = 'won'; setGameState('won');
      }
    }

    let lastTs = 0;
    function loop(ts: number) {
      if (ts - lastTs >= 16) { update(ts); lastTs = ts; }
      draw();
      rafRef.current = requestAnimationFrame(loop);
    }
    draw();
    rafRef.current = requestAnimationFrame(loop);

    const onKey = (e: KeyboardEvent) => {
      if (gsRef.current === 'wait') { reset(); return; }
      const d = e.type === 'keydown';
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keysRef.current.left = d; }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keysRef.current.right = d; }
      if ((e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') && d) { e.preventDefault(); keysRef.current.fire = d; }
      if (!d && (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W')) keysRef.current.fire = false;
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
        <span className="game-score-display">❤ {displayLives} &nbsp; 👾 {displayScore}</span>
      </div>
      <div className="game-canvas-wrap">
        <canvas ref={canvasRef} className="game-canvas" />
        {gameState === 'wait' && (
          <div className="game-overlay">
            <div className="game-overlay-title">👾 SPACE INVADERS</div>
            <p className="game-overlay-hint">◀▶ mover &nbsp; Espaço / ▲ atirar</p>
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
            <div className="game-overlay-title">🏆 VITÓRIA!</div>
            <div className="game-overlay-score">{displayScore} pts</div>
            <button className="game-start-btn" onClick={reset}>↺ JOGAR DE NOVO</button>
          </div>
        )}
      </div>
      <div className="action-btns space-btns">
        <button className="action-btn"
          onPointerDown={() => { keysRef.current.left = true; }}
          onPointerUp={() => { keysRef.current.left = false; }}
          onPointerLeave={() => { keysRef.current.left = false; }}>◀</button>
        <button className="action-btn fire-btn"
          onPointerDown={() => { keysRef.current.fire = true; }}
          onPointerUp={() => { keysRef.current.fire = false; }}
          onPointerLeave={() => { keysRef.current.fire = false; }}>🔥</button>
        <button className="action-btn"
          onPointerDown={() => { keysRef.current.right = true; }}
          onPointerUp={() => { keysRef.current.right = false; }}
          onPointerLeave={() => { keysRef.current.right = false; }}>▶</button>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState, useCallback } from 'react';

const W = 600, H = 400;
const PAD_W = 12, PAD_H = 70, PAD_SPEED = 5;
const BALL_R = 8;
const WIN_SCORE = 7;

type GS = 'wait' | 'play' | 'won';

export default function PongGame({ onQuit }: { onQuit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gsRef = useRef<GS>('wait');
  const ballRef = useRef({ x: W / 2, y: H / 2, vx: 4.5, vy: 3 });
  const p1Ref = useRef({ y: H / 2 - PAD_H / 2 }); // left (player)
  const p2Ref = useRef({ y: H / 2 - PAD_H / 2 }); // right (cpu)
  const scoreRef = useRef({ p1: 0, p2: 0 });
  const keysRef = useRef({ up: false, down: false });
  const rafRef = useRef(0);
  const winnerRef = useRef('');

  const [displayScore, setDisplayScore] = useState({ p1: 0, p2: 0 });
  const [gameState, setGameState] = useState<GS>('wait');
  const [winner, setWinner] = useState('');

  const resetBall = useCallback((dir = 1) => {
    const ang = (Math.random() * 0.8 - 0.4);
    const spd = 4.5 + scoreRef.current.p1 * 0.1 + scoreRef.current.p2 * 0.1;
    ballRef.current = { x: W / 2, y: H / 2, vx: dir * spd * Math.cos(ang), vy: spd * Math.sin(ang) };
  }, []);

  const reset = useCallback(() => {
    p1Ref.current.y = H / 2 - PAD_H / 2;
    p2Ref.current.y = H / 2 - PAD_H / 2;
    scoreRef.current = { p1: 0, p2: 0 };
    winnerRef.current = '';
    gsRef.current = 'play';
    setDisplayScore({ p1: 0, p2: 0 });
    setGameState('play');
    setWinner('');
    resetBall(1);
  }, [resetBall]);

  // touch drag for player paddle
  const lastTouchY = useRef<number | null>(null);
  const onTouchMove = (e: React.TouchEvent) => {
    if (lastTouchY.current !== null) {
      const dy = e.touches[0].clientY - lastTouchY.current;
      const canvas = canvasRef.current;
      if (canvas) {
        const scale = H / canvas.offsetHeight;
        p1Ref.current.y = Math.max(0, Math.min(H - PAD_H, p1Ref.current.y + dy * scale));
      }
    }
    lastTouchY.current = e.touches[0].clientY;
  };
  const onTouchEnd = () => { lastTouchY.current = null; };

  useEffect(() => {
    const canvas = canvasRef.current!;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    function drawDashed() {
      ctx.setLineDash([10, 10]);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
      ctx.setLineDash([]);
    }

    function drawPad(x: number, y: number, glow: string) {
      ctx.shadowBlur = 12; ctx.shadowColor = glow;
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.roundRect(x, y, PAD_W, PAD_H, 4);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    function drawBall() {
      const b = ballRef.current;
      ctx.shadowBlur = 16; ctx.shadowColor = '#fff';
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }

    function draw() {
      ctx.fillStyle = '#07072b'; ctx.fillRect(0, 0, W, H);
      drawDashed();
      drawPad(20, p1Ref.current.y, '#00d4f5');
      drawPad(W - 20 - PAD_W, p2Ref.current.y, '#d63af9');
      drawBall();
      // score
      ctx.font = `bold ${Math.round(H * 0.1)}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillText(String(scoreRef.current.p1), W * 0.25, H * 0.12);
      ctx.fillText(String(scoreRef.current.p2), W * 0.75, H * 0.12);
      ctx.textAlign = 'left';
    }

    function update() {
      if (gsRef.current !== 'play') return;
      const b = ballRef.current;

      // player keyboard
      if (keysRef.current.up) p1Ref.current.y = Math.max(0, p1Ref.current.y - PAD_SPEED);
      if (keysRef.current.down) p1Ref.current.y = Math.min(H - PAD_H, p1Ref.current.y + PAD_SPEED);

      // cpu AI
      const cpuCenter = p2Ref.current.y + PAD_H / 2;
      const diff = b.y - cpuCenter;
      const cpuSpd = Math.min(Math.abs(diff), PAD_SPEED * 0.85);
      p2Ref.current.y = Math.max(0, Math.min(H - PAD_H, p2Ref.current.y + Math.sign(diff) * cpuSpd));

      // move ball
      b.x += b.vx; b.y += b.vy;

      // top/bottom bounce
      if (b.y - BALL_R < 0) { b.y = BALL_R; b.vy = Math.abs(b.vy); }
      if (b.y + BALL_R > H) { b.y = H - BALL_R; b.vy = -Math.abs(b.vy); }

      // player paddle collision
      if (b.x - BALL_R < 20 + PAD_W && b.x - BALL_R > 20 && b.y > p1Ref.current.y && b.y < p1Ref.current.y + PAD_H) {
        const relY = (b.y - p1Ref.current.y) / PAD_H - 0.5;
        const spd = Math.sqrt(b.vx * b.vx + b.vy * b.vy) * 1.05;
        const ang = relY * 1.1;
        b.vx = Math.abs(spd * Math.cos(ang));
        b.vy = spd * Math.sin(ang);
        b.x = 20 + PAD_W + BALL_R;
      }

      // cpu paddle collision
      const cpuX = W - 20 - PAD_W;
      if (b.x + BALL_R > cpuX && b.x + BALL_R < cpuX + PAD_W + 10 && b.y > p2Ref.current.y && b.y < p2Ref.current.y + PAD_H) {
        const relY = (b.y - p2Ref.current.y) / PAD_H - 0.5;
        const spd = Math.sqrt(b.vx * b.vx + b.vy * b.vy) * 1.05;
        const ang = relY * 1.1;
        b.vx = -Math.abs(spd * Math.cos(ang));
        b.vy = spd * Math.sin(ang);
        b.x = cpuX - BALL_R;
      }

      // score
      if (b.x + BALL_R < 0) {
        scoreRef.current.p2++;
        const ns = { ...scoreRef.current };
        setDisplayScore({ ...ns });
        if (ns.p2 >= WIN_SCORE) { gsRef.current = 'won'; winnerRef.current = 'CPU'; setWinner('CPU'); setGameState('won'); return; }
        resetBall(1);
      }
      if (b.x - BALL_R > W) {
        scoreRef.current.p1++;
        const ns = { ...scoreRef.current };
        setDisplayScore({ ...ns });
        if (ns.p1 >= WIN_SCORE) { gsRef.current = 'won'; winnerRef.current = 'VOCÊ'; setWinner('VOCÊ'); setGameState('won'); return; }
        resetBall(-1);
      }
    }

    function loop() {
      update(); draw();
      rafRef.current = requestAnimationFrame(loop);
    }
    draw();
    rafRef.current = requestAnimationFrame(loop);

    const onKey = (e: KeyboardEvent) => {
      if (gsRef.current === 'wait') { reset(); return; }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); keysRef.current.up = e.type === 'keydown'; }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); keysRef.current.down = e.type === 'keydown'; }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
    };
  }, [reset, resetBall]);

  return (
    <div className="game-play-wrap">
      <div className="game-topbar">
        <button className="game-quit-btn" onClick={onQuit}>← Sair</button>
        <span className="game-score-display" style={{ color: '#00d4f5' }}>VOCÊ {displayScore.p1}</span>
        <span className="game-score-display" style={{ color: '#d63af9' }}>{displayScore.p2} CPU</span>
      </div>
      <div className="game-canvas-wrap"
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        style={{ touchAction: 'none' }}
      >
        <canvas ref={canvasRef} className="game-canvas" />
        {gameState === 'wait' && (
          <div className="game-overlay">
            <div className="game-overlay-title">🏓 PONG</div>
            <p className="game-overlay-hint">Setas / W·S para mover<br />Arraste na tela no celular<br />Primeiro a {WIN_SCORE} pontos vence!</p>
            <button className="game-start-btn" onClick={reset}>▶ JOGAR</button>
          </div>
        )}
        {gameState === 'won' && (
          <div className="game-overlay">
            <div className="game-overlay-title">{winner === 'VOCÊ' ? '🏆 VITÓRIA!' : '💀 DERROTA'}</div>
            <div className="game-overlay-score">{winner} ganhou!</div>
            <button className="game-start-btn" onClick={reset}>↺ RECOMEÇAR</button>
          </div>
        )}
      </div>
      <div className="action-btns">
        <button className="action-btn" onPointerDown={() => { keysRef.current.up = true; }} onPointerUp={() => { keysRef.current.up = false; }} onPointerLeave={() => { keysRef.current.up = false; }}>▲</button>
        <button className="action-btn" onPointerDown={() => { keysRef.current.down = true; }} onPointerUp={() => { keysRef.current.down = false; }} onPointerLeave={() => { keysRef.current.down = false; }}>▼</button>
      </div>
    </div>
  );
}

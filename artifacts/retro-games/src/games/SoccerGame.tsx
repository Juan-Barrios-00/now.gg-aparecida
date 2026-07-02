import { useEffect, useRef, useState, useCallback } from 'react';

const W = 480, H = 440;
const GOAL_W = 200, GOAL_H = 70;
const GOAL_X = (W - GOAL_W) / 2;
const GOAL_Y = 30;
const GK_W = 50, GK_H = 16;
const BALL_R = 12;
const KICK_X = W / 2, KICK_Y = H - 80;
type GS = 'wait' | 'aiming' | 'flying' | 'result';
type Result = '' | 'GOOOL! 🎉' | 'DEFENDIDO! 🧤' | 'FORA! ❌';

export default function SoccerGame({ onQuit }: { onQuit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gsRef = useRef<GS>('wait');
  const aimRef = useRef({ x: W / 2, y: GOAL_Y + GOAL_H / 2 });
  const ballRef = useRef({ x: KICK_X, y: KICK_Y });
  const gkRef = useRef({ x: W / 2 - GK_W / 2, dir: 1, speed: 2.2 });
  const velRef = useRef({ vx: 0, vy: 0 });
  const scoreRef = useRef({ goals: 0, shots: 0 });
  const resultRef = useRef<Result>('');
  const rafRef = useRef(0);

  const [displayScore, setDisplayScore] = useState({ goals: 0, shots: 0 });
  const [gameState, setGameState] = useState<GS>('wait');
  const [result, setResult] = useState<Result>('');

  const roundTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const startRound = useCallback(() => {
    if (roundTimerRef.current !== undefined) {
      clearTimeout(roundTimerRef.current);
      roundTimerRef.current = undefined;
    }
    ballRef.current = { x: KICK_X, y: KICK_Y };
    aimRef.current = { x: W / 2, y: GOAL_Y + GOAL_H / 2 };
    resultRef.current = '';
    gsRef.current = 'aiming';
    setGameState('aiming');
    setResult('');
  }, []);

  const reset = useCallback(() => {
    scoreRef.current = { goals: 0, shots: 0 };
    setDisplayScore({ goals: 0, shots: 0 });
    startRound();
  }, [startRound]);

  const shoot = useCallback(() => {
    if (gsRef.current !== 'aiming') return;
    const ax = aimRef.current.x, ay = aimRef.current.y;
    const dx = ax - KICK_X, dy = ay - KICK_Y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const speed = 14;
    velRef.current = { vx: (dx / dist) * speed, vy: (dy / dist) * speed };
    scoreRef.current.shots++;
    setDisplayScore({ ...scoreRef.current });
    gsRef.current = 'flying';
    setGameState('flying');
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    function drawField() {
      // grass
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#2e7d32'); grad.addColorStop(1, '#1b5e20');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
      // stripes
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      for (let i = 0; i < 8; i++) ctx.fillRect(i * 60, 0, 30, H);
      // center circle area
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
      ctx.strokeRect(W * 0.1, H * 0.4, W * 0.8, H * 0.5);
      // penalty spot
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath(); ctx.arc(KICK_X, KICK_Y, 4, 0, Math.PI * 2); ctx.fill();
    }

    function drawGoal() {
      // net shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(GOAL_X - 4, GOAL_Y - 4, GOAL_W + 8, GOAL_H + 8);
      // net grid
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1;
      for (let x = GOAL_X; x <= GOAL_X + GOAL_W; x += 20) {
        ctx.beginPath(); ctx.moveTo(x, GOAL_Y); ctx.lineTo(x, GOAL_Y + GOAL_H); ctx.stroke();
      }
      for (let y = GOAL_Y; y <= GOAL_Y + GOAL_H; y += 15) {
        ctx.beginPath(); ctx.moveTo(GOAL_X, y); ctx.lineTo(GOAL_X + GOAL_W, y); ctx.stroke();
      }
      // posts
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
      ctx.strokeRect(GOAL_X, GOAL_Y, GOAL_W, GOAL_H);
    }

    function drawGK() {
      const gx = gkRef.current.x, gy = GOAL_Y + GOAL_H - GK_H - 2;
      ctx.fillStyle = '#ffd600'; ctx.shadowBlur = 8; ctx.shadowColor = '#ffd600';
      ctx.beginPath(); ctx.roundRect(gx, gy, GK_W, GK_H, 4); ctx.fill();
      ctx.shadowBlur = 0;
      // face
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(gx + GK_W / 2, gy - 8, 8, 0, Math.PI * 2); ctx.fill();
    }

    function drawBall() {
      const { x, y } = ballRef.current;
      ctx.shadowBlur = 12; ctx.shadowColor = '#fff';
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, BALL_R, 0, Math.PI * 2); ctx.fill();
      // pentagon patches
      ctx.fillStyle = '#222';
      [[0, -5], [4, 3], [-4, 3]].forEach(([dx, dy]) => {
        ctx.beginPath(); ctx.arc(x + dx, y + dy, 2.5, 0, Math.PI * 2); ctx.fill();
      });
      ctx.shadowBlur = 0;
    }

    function drawAim() {
      if (gsRef.current !== 'aiming') return;
      const { x, y } = aimRef.current;
      // trajectory line
      ctx.setLineDash([8, 6]); ctx.strokeStyle = 'rgba(255,255,0,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(KICK_X, KICK_Y); ctx.lineTo(x, y); ctx.stroke();
      ctx.setLineDash([]);
      // aim crosshair
      ctx.strokeStyle = '#ffdd00'; ctx.lineWidth = 2; ctx.shadowBlur = 8; ctx.shadowColor = '#ffdd00';
      ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 20, y); ctx.lineTo(x + 20, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x, y + 20); ctx.stroke();
      ctx.shadowBlur = 0;
    }

    function draw() {
      drawField(); drawGoal(); drawGK(); drawAim(); drawBall();

      // result text
      if (resultRef.current) {
        ctx.font = `bold ${Math.round(H * 0.1)}px monospace`;
        ctx.textAlign = 'center'; ctx.shadowBlur = 20;
        const isGoal = resultRef.current.includes('GOOOL');
        ctx.shadowColor = isGoal ? '#ffdd00' : '#fff';
        ctx.fillStyle = isGoal ? '#ffdd00' : '#fff';
        ctx.fillText(resultRef.current, W / 2, H / 2);
        ctx.shadowBlur = 0; ctx.textAlign = 'left';
      }

      // HUD
      ctx.font = `bold ${Math.round(H * 0.035)}px monospace`;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.textAlign = 'center';
      ctx.fillText(`⚽ ${scoreRef.current.goals} / ${scoreRef.current.shots} chutes`, W / 2, H - 12);
      ctx.textAlign = 'left';
    }

    function update() {
      // goalkeeper oscillates
      const gk = gkRef.current;
      gk.x += gk.dir * gk.speed;
      if (gk.x <= GOAL_X + 2 || gk.x + GK_W >= GOAL_X + GOAL_W - 2) gk.dir *= -1;

      if (gsRef.current === 'flying') {
        ballRef.current.x += velRef.current.vx;
        ballRef.current.y += velRef.current.vy;

        // check if ball reached goal area
        if (ballRef.current.y < GOAL_Y + GOAL_H + 10) {
          const bx = ballRef.current.x, by = ballRef.current.y;
          let res: Result;
          // out of goal frame
          if (bx < GOAL_X + BALL_R || bx > GOAL_X + GOAL_W - BALL_R || by < GOAL_Y) {
            res = 'FORA! ❌';
          }
          // goalkeeper save
          else if (
            bx > gk.x - 4 && bx < gk.x + GK_W + 4 &&
            by > GOAL_Y + GOAL_H - GK_H - 16 && by < GOAL_Y + GOAL_H + 8
          ) {
            res = 'DEFENDIDO! 🧤';
          } else {
            res = 'GOOOL! 🎉';
            scoreRef.current.goals++;
            setDisplayScore({ ...scoreRef.current });
          }
          resultRef.current = res;
          setResult(res);
          gsRef.current = 'result';
          setGameState('result');
          roundTimerRef.current = setTimeout(() => { roundTimerRef.current = undefined; startRound(); }, 2000);
        }
      }
    }

    function loop() {
      update(); draw();
      rafRef.current = requestAnimationFrame(loop);
    }
    draw();
    rafRef.current = requestAnimationFrame(loop);

    const onKey = (e: KeyboardEvent) => {
      if (e.type !== 'keydown') return;
      if (gsRef.current === 'wait') { reset(); return; }
      if (gsRef.current !== 'aiming') return;
      const step = 12;
      if (e.key === 'ArrowLeft') { e.preventDefault(); aimRef.current.x = Math.max(GOAL_X + 10, aimRef.current.x - step); }
      if (e.key === 'ArrowRight') { e.preventDefault(); aimRef.current.x = Math.min(GOAL_X + GOAL_W - 10, aimRef.current.x + step); }
      if (e.key === 'ArrowUp') { e.preventDefault(); aimRef.current.y = Math.max(GOAL_Y + 8, aimRef.current.y - step); }
      if (e.key === 'ArrowDown') { e.preventDefault(); aimRef.current.y = Math.min(GOAL_Y + GOAL_H - 8, aimRef.current.y + step); }
      if (e.key === ' ' || e.key === 'Enter') shoot();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('keydown', onKey);
      if (roundTimerRef.current !== undefined) clearTimeout(roundTimerRef.current);
    };
  }, [reset, startRound, shoot]);

  const onCanvasClick = (e: React.MouseEvent | React.TouchEvent) => {
    if (gsRef.current === 'wait') { reset(); return; }
    if (gsRef.current !== 'aiming') return;
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    let cx: number, cy: number;
    if ('touches' in e) {
      cx = e.touches[0].clientX - rect.left;
      cy = e.touches[0].clientY - rect.top;
    } else {
      cx = e.clientX - rect.left;
      cy = e.clientY - rect.top;
    }
    const scaleX = W / rect.width, scaleY = H / rect.height;
    const tx = cx * scaleX, ty = cy * scaleY;
    // aim within goal area (clamp)
    aimRef.current.x = Math.max(GOAL_X + 10, Math.min(GOAL_X + GOAL_W - 10, tx));
    aimRef.current.y = Math.max(GOAL_Y + 8, Math.min(GOAL_Y + GOAL_H - 8, ty < GOAL_Y + GOAL_H ? ty : GOAL_Y + GOAL_H / 2));
    shoot();
  };

  return (
    <div className="game-play-wrap">
      <div className="game-topbar">
        <button className="game-quit-btn" onClick={onQuit}>← Sair</button>
        <span className="game-score-display">⚽ {displayScore.goals} gols / {displayScore.shots} chutes</span>
      </div>
      <div className="game-canvas-wrap" onClick={onCanvasClick} onTouchStart={onCanvasClick} style={{ cursor: 'crosshair' }}>
        <canvas ref={canvasRef} className="game-canvas" />
        {gameState === 'wait' && (
          <div className="game-overlay" onClick={e => e.stopPropagation()}>
            <div className="game-overlay-title">⚽ PÊNALTI</div>
            <p className="game-overlay-hint">Clique/toque no gol para mirar e chutar<br />Ou use as setas + Espaço</p>
            <button className="game-start-btn" onClick={e => { e.stopPropagation(); reset(); }}>▶ JOGAR</button>
          </div>
        )}
      </div>
      <div className="action-btns soccer-btns">
        <button className="action-btn" onClick={() => { aimRef.current.x = Math.max(GOAL_X + 10, aimRef.current.x - 20); }}>◀</button>
        <button className="action-btn fire-btn" onClick={shoot}>⚽</button>
        <button className="action-btn" onClick={() => { aimRef.current.x = Math.min(GOAL_X + GOAL_W - 10, aimRef.current.x + 20); }}>▶</button>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState, useCallback } from 'react';

const W = 360, H = 580;
const LANES = [90, 180, 270]; // x centers
const CAR_W = 40, CAR_H = 64;
const OBS_W = 40, OBS_H = 60;
type GS = 'wait' | 'play' | 'dead';

interface Car { x: number; y: number; color: string; lane: number; }

const OBS_COLORS = ['#ef5350', '#ab47bc', '#42a5f5', '#26c6da', '#ffca28'];

export default function RacingGame({ onQuit }: { onQuit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gsRef = useRef<GS>('wait');
  const playerLane = useRef(1);
  const playerY = useRef(H - 100);
  const obstacles = useRef<Car[]>([]);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const speedRef = useRef(3.5);
  const spawnTimer = useRef(0);
  const spawnInterval = useRef(90);
  const roadOffset = useRef(0);
  const rafRef = useRef(0);
  const keysRef = useRef({ left: false, right: false });
  const frameRef = useRef(0);

  const [displayScore, setDisplayScore] = useState(0);
  const [displayLives, setDisplayLives] = useState(3);
  const [gameState, setGameState] = useState<GS>('wait');

  const reset = useCallback(() => {
    playerLane.current = 1;
    obstacles.current = [];
    scoreRef.current = 0; livesRef.current = 3;
    speedRef.current = 3.5; spawnTimer.current = 0;
    spawnInterval.current = 90; frameRef.current = 0;
    gsRef.current = 'play';
    setDisplayScore(0); setDisplayLives(3); setGameState('play');
  }, []);

  const changeLeft = useCallback(() => {
    if (playerLane.current > 0) playerLane.current--;
  }, []);
  const changeRight = useCallback(() => {
    if (playerLane.current < 2) playerLane.current++;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current!;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    function drawRoad() {
      // sky
      const sky = ctx.createLinearGradient(0, 0, 0, H * 0.15);
      sky.addColorStop(0, '#07072b'); sky.addColorStop(1, '#1a1a5a');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H * 0.15);

      // road
      ctx.fillStyle = '#2d2d2d'; ctx.fillRect(50, H * 0.15, 260, H * 0.85);

      // grass
      ctx.fillStyle = '#1b5e20'; ctx.fillRect(0, H * 0.15, 50, H * 0.85);
      ctx.fillRect(310, H * 0.15, W - 310, H * 0.85);
      // grass stripes
      ctx.fillStyle = '#2e7d32';
      for (let i = 0; i < 6; i++) {
        const yy = H * 0.15 + ((roadOffset.current * 0.5 + i * 60) % (H * 0.85));
        ctx.fillRect(0, yy, 50, 28);
        ctx.fillRect(310, yy, W - 310, 28);
      }

      // lane markings
      ctx.setLineDash([30, 20]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
      const dashOffset = -(roadOffset.current % 50);
      ctx.lineDashOffset = dashOffset;
      ctx.beginPath(); ctx.moveTo(140, H * 0.15); ctx.lineTo(140, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(220, H * 0.15); ctx.lineTo(220, H); ctx.stroke();
      ctx.setLineDash([]); ctx.lineDashOffset = 0;

      // edge lines
      ctx.strokeStyle = '#e53935'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(50, H * 0.15); ctx.lineTo(50, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(310, H * 0.15); ctx.lineTo(310, H); ctx.stroke();
    }

    function drawCar(x: number, y: number, color: string, isPlayer = false) {
      const w = isPlayer ? CAR_W : OBS_W;
      const h = isPlayer ? CAR_H : OBS_H;
      const cx = x - w / 2;

      // body
      ctx.fillStyle = color; ctx.shadowBlur = isPlayer ? 16 : 6; ctx.shadowColor = color;
      ctx.beginPath(); ctx.roundRect(cx + 4, y + 10, w - 8, h - 20, 4); ctx.fill();
      ctx.shadowBlur = 0;

      // roof
      ctx.fillStyle = isPlayer ? '#b2ebf2' : '#fff';
      ctx.beginPath(); ctx.roundRect(cx + 8, y + 18, w - 16, h * 0.35, 3); ctx.fill();

      // headlights
      ctx.fillStyle = isPlayer ? '#ffe082' : '#ef9a9a';
      const ly = isPlayer ? y + h - 14 : y + 6;
      ctx.fillRect(cx + 4, ly, 8, 5);
      ctx.fillRect(cx + w - 12, ly, 8, 5);

      // wheels
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.ellipse(cx + 3, y + 16, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + w - 3, y + 16, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 3, y + h - 16, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + w - 3, y + h - 16, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
    }

    function draw() {
      drawRoad();

      obstacles.current.forEach(o => drawCar(o.x, o.y, o.color));
      drawCar(LANES[playerLane.current], playerY.current, '#00d4f5', true);

      // HUD
      ctx.font = `bold ${Math.round(H * 0.032)}px monospace`;
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillText(`❤ ${livesRef.current}`, 8, 22);
      ctx.textAlign = 'right';
      ctx.fillText(`${scoreRef.current}m`, W - 8, 22);
      ctx.textAlign = 'left';
    }

    function update() {
      if (gsRef.current !== 'play') return;
      frameRef.current++;
      roadOffset.current += speedRef.current;

      // score
      if (frameRef.current % 6 === 0) {
        scoreRef.current++;
        if (frameRef.current % 60 === 0) setDisplayScore(scoreRef.current);
      }
      // speed up
      if (frameRef.current % 300 === 0) {
        speedRef.current = Math.min(10, speedRef.current + 0.3);
        spawnInterval.current = Math.max(40, spawnInterval.current - 5);
      }

      // keyboard lane change (held = move, but we want per-press)
      // handled by event

      // spawn obstacles
      spawnTimer.current++;
      if (spawnTimer.current >= spawnInterval.current) {
        spawnTimer.current = 0;
        const lane = Math.floor(Math.random() * 3);
        // avoid same lane as player if too close
        const lastInLane = obstacles.current.filter(o => o.lane === lane).sort((a, b) => b.y - a.y)[0];
        if (!lastInLane || lastInLane.y > OBS_H + 20) {
          obstacles.current.push({
            x: LANES[lane], y: -OBS_H,
            color: OBS_COLORS[Math.floor(Math.random() * OBS_COLORS.length)],
            lane,
          });
        }
      }

      // move obstacles
      obstacles.current.forEach(o => { o.y += speedRef.current; });
      obstacles.current = obstacles.current.filter(o => o.y < H + 80);

      // collision
      const px = LANES[playerLane.current];
      const py = playerY.current;
      for (const o of obstacles.current) {
        if (
          Math.abs(o.x - px) < (CAR_W + OBS_W) / 2 - 6 &&
          Math.abs((o.y + OBS_H / 2) - (py + CAR_H / 2)) < (CAR_H + OBS_H) / 2 - 8
        ) {
          livesRef.current--; setDisplayLives(livesRef.current);
          // remove the hitting obstacle
          obstacles.current = obstacles.current.filter(ob => ob !== o);
          if (livesRef.current <= 0) {
            setDisplayScore(scoreRef.current);
            gsRef.current = 'dead'; setGameState('dead');
          }
          break;
        }
      }
    }

    function loop() {
      update(); draw();
      rafRef.current = requestAnimationFrame(loop);
    }
    draw();
    rafRef.current = requestAnimationFrame(loop);

    let leftCooldown = false, rightCooldown = false;
    const cooldownTimers: ReturnType<typeof setTimeout>[] = [];
    const onKey = (e: KeyboardEvent) => {
      if (e.type !== 'keydown') return;
      if (gsRef.current === 'wait') { reset(); return; }
      if (gsRef.current === 'dead') return;
      if ((e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') && !leftCooldown) {
        e.preventDefault(); leftCooldown = true;
        changeLeft();
        cooldownTimers.push(setTimeout(() => { leftCooldown = false; }, 180));
      }
      if ((e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') && !rightCooldown) {
        e.preventDefault(); rightCooldown = true;
        changeRight();
        cooldownTimers.push(setTimeout(() => { rightCooldown = false; }, 180));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('keydown', onKey);
      cooldownTimers.forEach(clearTimeout);
    };
  }, [reset, changeLeft, changeRight]);

  // swipe
  const tp = useRef<{ x: number; y: number } | null>(null);
  const onTS = (e: React.TouchEvent) => { tp.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTE = (e: React.TouchEvent) => {
    if (!tp.current) return;
    const dx = e.changedTouches[0].clientX - tp.current.x;
    if (gsRef.current === 'wait') { reset(); return; }
    if (Math.abs(dx) > 25) { dx > 0 ? changeRight() : changeLeft(); }
    tp.current = null;
  };

  return (
    <div className="game-play-wrap portrait">
      <div className="game-topbar">
        <button className="game-quit-btn" onClick={onQuit}>← Sair</button>
        <span className="game-score-display">❤ {displayLives} &nbsp; 🚗 {displayScore}m</span>
      </div>
      <div className="game-canvas-wrap" onTouchStart={onTS} onTouchEnd={onTE} style={{ touchAction: 'none' }}>
        <canvas ref={canvasRef} className="game-canvas portrait-canvas" />
        {gameState === 'wait' && (
          <div className="game-overlay">
            <div className="game-overlay-title">🚗 RACING</div>
            <p className="game-overlay-hint">◀▶ trocar de faixa<br />Deslize para mudar de pista</p>
            <button className="game-start-btn" onClick={reset}>▶ JOGAR</button>
          </div>
        )}
        {gameState === 'dead' && (
          <div className="game-overlay">
            <div className="game-overlay-title">CRASH! 💥</div>
            <div className="game-overlay-score">{displayScore} metros</div>
            <button className="game-start-btn" onClick={reset}>↺ RECOMEÇAR</button>
          </div>
        )}
      </div>
      <div className="action-btns">
        <button className="action-btn big-btn" onClick={changeLeft}>◀</button>
        <button className="action-btn big-btn" onClick={changeRight}>▶</button>
      </div>
    </div>
  );
}

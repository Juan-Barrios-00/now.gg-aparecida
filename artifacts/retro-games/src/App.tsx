import { useState, useEffect, useRef, useCallback } from 'react';
import './index.css';
import SnakeGame from './games/SnakeGame';
import PongGame from './games/PongGame';
import BreakoutGame from './games/BreakoutGame';
import SpaceGame from './games/SpaceGame';
import RacingGame from './games/RacingGame';
import SoccerGame from './games/SoccerGame';

type ScreenId = 'splash' | 'cadastro' | 'login' | 'catalog' | 'detail' | 'play';
const DARK_SCREENS = new Set<ScreenId>(['splash', 'cadastro', 'login']);

interface Shape {
  t: string; x: number; y: number; vx: number; vy: number;
  sz: number; c: string; r: number; rv: number; a: number;
}

interface GameInfo {
  id: string;
  title: string;
  glowWord: string;
  emoji: string;
  badge: string;
  about: string;
  strategy: string;
  controls: string[];
  drawThumb: (id: string) => void;
}

// ── Thumbnail painters ──────────────────────────────────────────────────────

function drawSnakeThumb(id: string) {
  const c = document.getElementById(id) as HTMLCanvasElement | null;
  if (!c) return;
  c.width = c.offsetWidth || 340; c.height = c.offsetHeight || 192;
  const ctx = c.getContext('2d')!; const w = c.width, h = c.height;
  ctx.fillStyle = '#07072b'; ctx.fillRect(0, 0, w, h);
  const cols = 20, rows = 12;
  const cw = w / cols, ch = h / rows;
  ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 0.5;
  for (let x = 0; x <= cols; x++) { ctx.beginPath(); ctx.moveTo(x * cw, 0); ctx.lineTo(x * cw, h); ctx.stroke(); }
  for (let y = 0; y <= rows; y++) { ctx.beginPath(); ctx.moveTo(0, y * ch); ctx.lineTo(w, y * ch); ctx.stroke(); }
  const snake = [{ x: 12, y: 6 }, { x: 11, y: 6 }, { x: 10, y: 6 }, { x: 9, y: 6 }, { x: 9, y: 5 }, { x: 9, y: 4 }, { x: 10, y: 4 }, { x: 11, y: 4 }];
  snake.forEach((seg, i) => {
    ctx.fillStyle = i === 0 ? '#00ff66' : `hsl(${140 - i * 10},100%,${Math.max(30, 55 - i * 3)}%)`;
    if (i === 0) { ctx.shadowBlur = 8; ctx.shadowColor = '#00ff66'; }
    ctx.fillRect(seg.x * cw + 1, seg.y * ch + 1, cw - 2, ch - 2); ctx.shadowBlur = 0;
  });
  ctx.fillStyle = '#ff4444'; ctx.shadowBlur = 8; ctx.shadowColor = '#ff0000';
  ctx.beginPath(); ctx.arc(15 * cw + cw / 2, 6 * ch + ch / 2, Math.min(cw, ch) * 0.38, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h * 0.22);
  ctx.font = `bold ${Math.round(h * 0.14)}px monospace`; ctx.fillStyle = '#00ff66';
  ctx.fillText('SNAKE', w * 0.04, h * 0.18);
}

function drawPongThumb(id: string) {
  const c = document.getElementById(id) as HTMLCanvasElement | null;
  if (!c) return;
  c.width = c.offsetWidth || 340; c.height = c.offsetHeight || 192;
  const ctx = c.getContext('2d')!; const w = c.width, h = c.height;
  ctx.fillStyle = '#07072b'; ctx.fillRect(0, 0, w, h);
  ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke(); ctx.setLineDash([]);
  // paddles
  ctx.fillStyle = '#00d4f5'; ctx.shadowBlur = 10; ctx.shadowColor = '#00d4f5';
  ctx.beginPath(); ctx.roundRect(w * 0.06, h * 0.3, w * 0.03, h * 0.4, 3); ctx.fill();
  ctx.fillStyle = '#d63af9'; ctx.shadowColor = '#d63af9';
  ctx.beginPath(); ctx.roundRect(w * 0.91, h * 0.28, w * 0.03, h * 0.4, 3); ctx.fill();
  ctx.shadowBlur = 0;
  // ball
  ctx.fillStyle = '#fff'; ctx.shadowBlur = 10; ctx.shadowColor = '#fff';
  ctx.beginPath(); ctx.arc(w * 0.42, h * 0.38, h * 0.06, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  // scores
  ctx.font = `bold ${Math.round(h * 0.22)}px monospace`;
  ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.textAlign = 'center';
  ctx.fillText('3', w * 0.3, h * 0.55); ctx.fillText('5', w * 0.7, h * 0.55);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h * 0.22);
  ctx.font = `bold ${Math.round(h * 0.14)}px monospace`; ctx.fillStyle = '#00d4f5';
  ctx.fillText('PONG', w * 0.04, h * 0.18);
}

function drawBreakoutThumb(id: string) {
  const c = document.getElementById(id) as HTMLCanvasElement | null;
  if (!c) return;
  c.width = c.offsetWidth || 340; c.height = c.offsetHeight || 192;
  const ctx = c.getContext('2d')!; const w = c.width, h = c.height;
  ctx.fillStyle = '#07072b'; ctx.fillRect(0, 0, w, h);
  const cols = 8, rows = 5, bw = (w - 20) / cols, bh = h * 0.1;
  const colors = ['#ff1744', '#ff6d00', '#ffd600', '#00e676', '#00b0ff'];
  for (let r = 0; r < rows; r++) {
    for (let col2 = 0; col2 < cols; col2++) {
      const x = 10 + col2 * bw + 2, y = h * 0.08 + r * (bh + 3) + 2;
      ctx.fillStyle = colors[r]; ctx.shadowBlur = 5; ctx.shadowColor = colors[r];
      ctx.beginPath(); ctx.roundRect(x, y, bw - 4, bh - 4, 3); ctx.fill();
      ctx.shadowBlur = 0;
    }
  }
  // ball
  ctx.fillStyle = '#fff'; ctx.shadowBlur = 8; ctx.shadowColor = '#fff';
  ctx.beginPath(); ctx.arc(w * 0.55, h * 0.7, h * 0.05, 0, Math.PI * 2); ctx.fill();
  // paddle
  ctx.fillStyle = '#00d4f5'; ctx.shadowColor = '#00d4f5';
  ctx.beginPath(); ctx.roundRect(w * 0.35, h * 0.88, w * 0.3, h * 0.06, 4); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h * 0.22);
  ctx.font = `bold ${Math.round(h * 0.14)}px monospace`; ctx.fillStyle = '#ffd600';
  ctx.fillText('BREAKOUT', w * 0.04, h * 0.18);
}

function drawSpaceThumb(id: string) {
  const c = document.getElementById(id) as HTMLCanvasElement | null;
  if (!c) return;
  c.width = c.offsetWidth || 340; c.height = c.offsetHeight || 192;
  const ctx = c.getContext('2d')!; const w = c.width, h = c.height;
  ctx.fillStyle = '#07072b'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  for (let i = 0; i < 50; i++) ctx.fillRect((i * 83) % w, (i * 57) % (h * 0.8), 1, 1);
  const colors2 = ['#ff4444', '#ff9900', '#ffdd00'];
  for (let r = 0; r < 3; r++) {
    for (let col = 0; col < 6; col++) {
      const ax = w * 0.1 + col * (w * 0.135);
      const ay = h * 0.12 + r * (h * 0.14);
      ctx.fillStyle = colors2[r]; ctx.shadowBlur = 5; ctx.shadowColor = colors2[r];
      ctx.fillRect(ax + 4, ay + 4, w * 0.08, h * 0.08);
      ctx.fillRect(ax + 2, ay + 2, 5, 4);
      ctx.fillRect(ax + w * 0.06, ay + 2, 5, 4);
      ctx.shadowBlur = 0;
    }
  }
  // ship
  ctx.fillStyle = '#00d4f5'; ctx.shadowBlur = 10; ctx.shadowColor = '#00d4f5';
  ctx.beginPath(); ctx.moveTo(w / 2, h * 0.82); ctx.lineTo(w / 2 + w * 0.07, h * 0.95); ctx.lineTo(w / 2 - w * 0.07, h * 0.95); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h * 0.22);
  ctx.font = `bold ${Math.round(h * 0.11)}px monospace`; ctx.fillStyle = '#ff4444';
  ctx.fillText('SPACE INV.', w * 0.04, h * 0.18);
}

function drawRacingThumb(id: string) {
  const c = document.getElementById(id) as HTMLCanvasElement | null;
  if (!c) return;
  c.width = c.offsetWidth || 340; c.height = c.offsetHeight || 192;
  const ctx = c.getContext('2d')!; const w = c.width, h = c.height;
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.42);
  sky.addColorStop(0, '#1565c0'); sky.addColorStop(1, '#90caf9');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h * 0.42);
  ctx.fillStyle = '#2e7d32'; ctx.fillRect(0, h * 0.36, w, h * 0.08);
  ctx.fillStyle = '#616161'; ctx.fillRect(0, h * 0.42, w, h * 0.58);
  ctx.fillStyle = '#e53935'; ctx.fillRect(0, h * 0.42, 10, h * 0.58); ctx.fillRect(w - 10, h * 0.42, 10, h * 0.58);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.setLineDash([22, 16]);
  ctx.beginPath(); ctx.moveTo(w / 2, h * 0.42); ctx.lineTo(w / 2, h); ctx.stroke(); ctx.setLineDash([]);
  // car
  ctx.fillStyle = '#00d4f5'; ctx.shadowBlur = 8; ctx.shadowColor = '#00d4f5';
  ctx.beginPath(); ctx.roundRect(w * 0.38, h * 0.72, w * 0.24, h * 0.22, 4); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h * 0.22);
  ctx.font = `bold ${Math.round(h * 0.14)}px monospace`; ctx.fillStyle = '#ff9500';
  ctx.fillText('RACING', w * 0.04, h * 0.18);
}

function drawSoccerThumb(id: string) {
  const c = document.getElementById(id) as HTMLCanvasElement | null;
  if (!c) return;
  c.width = c.offsetWidth || 340; c.height = c.offsetHeight || 192;
  const ctx = c.getContext('2d')!; const w = c.width, h = c.height;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#2e7d32'); grad.addColorStop(1, '#1b5e20');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 6; i++) ctx.fillRect(i * (w / 3), 0, w / 6, h);
  // goal
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(w * 0.2, h * 0.05, w * 0.6, h * 0.35);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(w * 0.2, h * 0.05, w * 0.6, h * 0.35);
  // ball
  ctx.fillStyle = '#fff'; ctx.shadowBlur = 10; ctx.shadowColor = '#fff';
  ctx.beginPath(); ctx.arc(w / 2, h * 0.78, h * 0.08, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#222'; [[-3, 0], [3, 3], [-3, 3]].forEach(([dx, dy]) => {
    ctx.beginPath(); ctx.arc(w / 2 + dx, h * 0.78 + dy, 2, 0, Math.PI * 2); ctx.fill();
  }); ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, w, h * 0.22);
  ctx.font = `bold ${Math.round(h * 0.14)}px monospace`; ctx.fillStyle = '#69f0ae';
  ctx.fillText('PÊNALTI', w * 0.04, h * 0.18);
}

// ── Games data ───────────────────────────────────────────────────────────────

const GAMES: GameInfo[] = [
  {
    id: 'snake', title: 'Snake', glowWord: 'Snake', emoji: '🐍', badge: 'CLÁSSICO',
    about: 'O eterno jogo da cobrinha! Colete a comida para crescer, mas nunca bata em si mesmo. Quanto mais você come, mais rápida e longa fica a cobra. Você consegue zerar?',
    strategy: 'Planeje seu caminho com antecedência. Evite se encurralar em cantos — as bordas têm passagem! A velocidade aumenta com cada ponto.',
    controls: ['Setas ou WASD — mover', 'Deslize na tela — celular', 'D-Pad — botões na tela'],
    drawThumb: drawSnakeThumb,
  },
  {
    id: 'pong', title: 'Pong', glowWord: 'Pong', emoji: '🏓', badge: 'CLÁSSICO',
    about: 'O avô dos videogames! Enfrente a CPU numa disputa de tênis de mesa eletrônico. Primeiro a marcar 7 pontos vence. A bola acelera a cada rebatida!',
    strategy: 'Mire nas bordas do remo para ângulos extremos. Quanto mais na ponta você bate, maior o ângulo da bola e mais difícil de defender.',
    controls: ['Setas ▲▼ ou W·S — mover remo', 'Arrastar na tela — celular', 'Botões ▲▼ — tela'],
    drawThumb: drawPongThumb,
  },
  {
    id: 'breakout', title: 'Breakout', glowWord: 'Breakout', emoji: '🧱', badge: 'AÇÃO',
    about: 'Destrua todos os tijolos com a bola! Você tem 3 vidas. Tijolos nas linhas superiores valem mais pontos. Não deixe a bola cair!',
    strategy: 'Direcione a bola pelas bordas para criar ângulos difíceis. Quanto mais na ponta do remo você bater, maior o ângulo.',
    controls: ['Mouse / toque — mover remo', 'Setas ◀▶ ou A·D — teclado', 'Botões ◀▶ — tela'],
    drawThumb: drawBreakoutThumb,
  },
  {
    id: 'space', title: 'Space Invaders', glowWord: 'Space', emoji: '👾', badge: 'AÇÃO',
    about: 'Os alienígenas invadiram! Destrua todas as ondas antes que desçam até você. Eles ficam mais rápidos conforme você elimina. Cuidado com os tiros!',
    strategy: 'Elimine primeiro os alienígenas das fileiras mais baixas. Atire em rajadas rápidas e sempre se mova para evitar os tiros inimigos.',
    controls: ['Setas ◀▶ — mover', 'Espaço / ▲ — atirar', 'Botões na tela — celular'],
    drawThumb: drawSpaceThumb,
  },
  {
    id: 'racing', title: 'Top Gear Racing', glowWord: 'Gear', emoji: '🚗', badge: 'CORRIDA',
    about: 'Desvie dos carros numa rodovia sem fim! A velocidade aumenta sem parar. Você tem 3 vidas — cada colisão perde uma. Até onde você consegue chegar?',
    strategy: 'Observe o fluxo dos carros e mude de faixa com antecedência. Fique sempre no centro quando possível para ter mais opções de escape.',
    controls: ['Setas ◀▶ ou A·D — trocar faixa', 'Deslize na tela — celular', 'Botões ◀▶ — tela'],
    drawThumb: drawRacingThumb,
  },
  {
    id: 'soccer', title: 'ZuzunZa Soccer', glowWord: 'ZuzunZa', emoji: '⚽', badge: 'ESPORTES',
    about: 'Hora do pênalti! Mire no gol e chute. O goleiro se move aleatoriamente — você precisa ser preciso e rápido. Quantos gols você consegue fazer?',
    strategy: 'Observe para onde o goleiro se move e mire no canto oposto. A mira fica visível — toque onde quer que a bola vá.',
    controls: ['Clique/toque no gol — mirar e chutar', 'Setas — mover mira', 'Espaço/Enter — chutar'],
    drawThumb: drawSoccerThumb,
  },
];

const GAME_MAP: Record<string, React.ComponentType<{ onQuit: () => void }>> = {
  snake: SnakeGame,
  pong: PongGame,
  breakout: BreakoutGame,
  space: SpaceGame,
  racing: RacingGame,
  soccer: SoccerGame,
};

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('splash');
  const [activeCat, setActiveCat] = useState(0);
  const [currentGameId, setCurrentGameId] = useState<string>('snake');
  const bgRef = useRef<HTMLCanvasElement>(null);
  const screenRef = useRef<ScreenId>('splash');
  const trackRef = useRef<HTMLDivElement>(null);
  const scrollXRef = useRef(0);

  useEffect(() => { screenRef.current = screen; }, [screen]);

  const go = useCallback((id: ScreenId, gameId?: string) => {
    setScreen(id);
    if (gameId) setCurrentGameId(gameId);
    window.scrollTo(0, 0);
  }, []);

  // Draw thumbnails when catalog appears or detail screen opens
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (screen === 'catalog') {
      timer = setTimeout(() => {
        GAMES.forEach(g => g.drawThumb(`thumb-${g.id}`));
      }, 200);
    } else if (screen === 'detail') {
      timer = setTimeout(() => {
        const game = GAMES.find(g => g.id === currentGameId);
        if (game) game.drawThumb(`detail-thumb-${currentGameId}`);
      }, 80);
    }
    return () => { if (timer !== undefined) clearTimeout(timer); };
  }, [screen, currentGameId]);

  // Redraw on resize
  useEffect(() => {
    const onResize = () => {
      if (screenRef.current === 'catalog') {
        GAMES.forEach(g => g.drawThumb(`thumb-${g.id}`));
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Background animation
  useEffect(() => {
    const bgEl = bgRef.current;
    if (!bgEl) return;
    const bgCtx = bgEl.getContext('2d')!;
    const types = ['tri', 'circ', 'cross', 'dash', 'sq', 'plus'];
    const colors = ['#d63af9', '#00d4f5', '#7c4dff', 'rgba(255,255,255,0.8)', '#ff9500', '#ff4081'];
    let shapes: Shape[] = [];

    function resize() { bgEl!.width = window.innerWidth; bgEl!.height = window.innerHeight; }
    function initShapes() {
      resize();
      shapes = Array.from({ length: 32 }, () => ({
        t: types[Math.floor(Math.random() * types.length)],
        x: Math.random() * bgEl!.width, y: Math.random() * bgEl!.height,
        vx: (Math.random() - 0.5) * 0.45, vy: (Math.random() - 0.5) * 0.45,
        sz: 7 + Math.random() * 20, c: colors[Math.floor(Math.random() * colors.length)],
        r: Math.random() * Math.PI * 2, rv: (Math.random() - 0.5) * 0.018,
        a: 0.25 + Math.random() * 0.45,
      }));
    }
    function drawShape(ctx: CanvasRenderingContext2D, s: Shape) {
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.r);
      ctx.strokeStyle = s.c; ctx.lineWidth = 2.2; ctx.globalAlpha = s.a;
      const z = s.sz;
      if (s.t === 'tri') { ctx.beginPath(); ctx.moveTo(0, -z); ctx.lineTo(z * .87, z * .5); ctx.lineTo(-z * .87, z * .5); ctx.closePath(); ctx.stroke(); }
      else if (s.t === 'circ') { ctx.beginPath(); ctx.arc(0, 0, z, 0, Math.PI * 2); ctx.stroke(); }
      else if (s.t === 'cross' || s.t === 'plus') { ctx.beginPath(); ctx.moveTo(-z, 0); ctx.lineTo(z, 0); ctx.moveTo(0, -z); ctx.lineTo(0, z); ctx.stroke(); }
      else if (s.t === 'dash') { ctx.beginPath(); ctx.moveTo(-z, 0); ctx.lineTo(z, 0); ctx.stroke(); }
      else if (s.t === 'sq') { ctx.strokeRect(-z / 2, -z / 2, z, z); }
      ctx.restore();
    }
    let rafId: number;
    function animate() {
      bgCtx.clearRect(0, 0, bgEl!.width, bgEl!.height);
      if (DARK_SCREENS.has(screenRef.current)) {
        shapes.forEach(s => {
          s.x += s.vx; s.y += s.vy; s.r += s.rv;
          if (s.x < -50) s.x = bgEl!.width + 50;
          if (s.x > bgEl!.width + 50) s.x = -50;
          if (s.y < -50) s.y = bgEl!.height + 50;
          if (s.y > bgEl!.height + 50) s.y = -50;
          drawShape(bgCtx, s);
        });
      }
      rafId = requestAnimationFrame(animate);
    }
    initShapes(); animate();
    window.addEventListener('resize', initShapes);
    return () => { cancelAnimationFrame(rafId); window.removeEventListener('resize', initShapes); };
  }, []);

  const slide = (dir: number) => {
    const t = trackRef.current;
    if (!t) return;
    scrollXRef.current = Math.max(0, Math.min(scrollXRef.current + dir * 300, t.scrollWidth - t.clientWidth));
    t.scrollTo({ left: scrollXRef.current, behavior: 'smooth' });
  };

  const cats = ['🏃 Ação', '🚗 Corrida', '🧩 Clássicos', '⚽ Esportes', '🎮 Todos'];
  const is = (id: ScreenId) => screen === id;
  const currentGame = GAMES.find(g => g.id === currentGameId) ?? GAMES[0];
  const GameComp = GAME_MAP[currentGameId];

  const Header = ({ back }: { back?: boolean }) => (
    <header className="site-header">
      <div className="logo-wrap" onClick={() => back && go('catalog')}>
        <div className="logo-text">
          {back && <span className="logo-back">←</span>}
          <span className="logo-retro">RETRO</span>
          <span className="logo-games">games</span>
        </div>
        <div className="logo-sub">os melhores jogos nostálgicos</div>
      </div>
      <div className="header-right">
        <div className="header-btns">
          <button className="h-btn" onClick={() => go('cadastro')}>👤 <span className="h-label">cadastro</span></button>
          <button className="h-btn" onClick={() => go('login')}>🔐 <span className="h-label">login</span></button>
        </div>
        <div className="search-wrap">
          <span style={{ color: '#8b6daa' }}>🔍</span>
          <input type="text" placeholder="buscar jogos..." />
        </div>
      </div>
    </header>
  );

  return (
    <>
      <canvas ref={bgRef} id="bgC" />
      <div className="scanlines" />

      {/* ── SPLASH ── */}
      <div className={`screen${is('splash') ? ' active' : ''}`} id="splash">
        <div className="splash-inner">
          <div className="go-wrap">
            <span className="go-line" data-t="GAME">GAME</span>
            <span className="go-line" data-t="OVER" style={{ animationDelay: '.5s' }}>OVER</span>
          </div>
          <div className="splash-btns">
            <button className="btn-magenta" onClick={() => go('login')}>🎮 LOGIN</button>
            <button className="btn-pink" onClick={() => go('cadastro')}>✨ CADASTRO</button>
          </div>
          <p className="splash-tagline">os melhores jogos nostálgicos</p>
        </div>
      </div>

      {/* ── CADASTRO ── */}
      <div className={`screen${is('cadastro') ? ' active' : ''}`} id="cadastro">
        <button className="back-btn" onClick={() => go('splash')} title="Voltar">↩</button>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, padding: '2rem 1rem', zIndex: 2, position: 'relative' }}>
          <div className="auth-card">
            <div className="auth-title">✦ Criar conta ✦</div>
            <div className="auth-label">Usuário</div>
            <input className="auth-input" type="text" placeholder="Como te chamam?" />
            <div className="auth-label">Gmail</div>
            <input className="auth-input" type="email" placeholder="seu@gmail.com" />
            <div className="auth-label">Senha</div>
            <input className="auth-input" type="password" placeholder="Crie uma senha segura" />
            <button className="btn-magenta" style={{ marginTop: '0.4rem', fontSize: '0.72rem' }} onClick={() => go('catalog')}>Criar minha conta →</button>
            <div className="auth-divider" />
            <span className="auth-link" onClick={() => go('login')}>Já tem conta? Faça seu login aqui</span>
          </div>
        </div>
      </div>

      {/* ── LOGIN ── */}
      <div className={`screen${is('login') ? ' active' : ''}`} id="login">
        <button className="back-btn" onClick={() => go('splash')} title="Voltar">↩</button>
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, padding: '2rem 1rem', zIndex: 2, position: 'relative' }}>
          <div className="auth-card">
            <div className="auth-title">⚡ Bem-vindo de volta ⚡</div>
            <div className="auth-label">Gmail</div>
            <input className="auth-input" type="email" placeholder="seu@gmail.com" />
            <div className="auth-label">Senha</div>
            <input className="auth-input" type="password" placeholder="Sua senha" />
            <button className="btn-blue" onClick={() => go('catalog')} style={{ marginTop: '0.4rem' }}>Entrar no jogo →</button>
            <div className="auth-divider" />
            <span className="auth-link" onClick={() => go('cadastro')}>Não tem conta? Cadastre-se grátis</span>
          </div>
        </div>
      </div>

      {/* ── CATALOG ── */}
      <div className={`screen${is('catalog') ? ' active' : ''}`} id="catalog">
        <Header />
        <div className="cat-bar">
          {cats.map((cat, i) => (
            <button key={i} className={`cat-btn${activeCat === i ? ' active' : ''}`} onClick={() => setActiveCat(i)}>{cat}</button>
          ))}
        </div>
        <div className="catalog-body">
          <div className="sec-title">🕹 JOGOS EM DESTAQUE</div>
          <div className="carousel-wrap">
            <button className="arr-btn" onClick={() => slide(-1)}>←</button>
            <div className="carousel-track" ref={trackRef}>
              {GAMES.map(g => (
                <div key={g.id} className="game-card" onClick={() => go('detail', g.id)}>
                  <canvas id={`thumb-${g.id}`} />
                  <div className="game-card-label">
                    {g.emoji} {g.title} <span className="badge">{g.badge}</span>
                  </div>
                </div>
              ))}
            </div>
            <button className="arr-btn" onClick={() => slide(1)}>→</button>
          </div>
        </div>
      </div>

      {/* ── DETAIL ── */}
      <div className={`screen${is('detail') ? ' active' : ''}`} id="detail">
        <Header back />
        <div className="detail-wrap">
          <div className="game-title-big">
            {currentGame.emoji} <span className="glow">{currentGame.glowWord}</span>{' '}
            {currentGame.title.replace(currentGame.glowWord, '').trim()}
          </div>
          <div className="detail-grid">
            <div>
              <div className="game-frame">
                <canvas id={`detail-thumb-${currentGame.id}`} style={{ display: 'block', width: '100%', aspectRatio: '16/9', height: 'auto' }} />
              </div>
              <div className="act-row">
                <button className="act-btn play" onClick={() => go('play', currentGame.id)}>▶ Jogar</button>
                <button className="act-btn">♥ Favoritar</button>
                <button className="act-btn">↗ Compartilhar</button>
              </div>
            </div>
            <div className="info-stack">
              <div className="info-card">
                <div className="info-card-head">📖 Sobre o jogo</div>
                {currentGame.about}
              </div>
              <div className="info-card">
                <div className="info-card-head">💡 Estratégia</div>
                {currentGame.strategy}
              </div>
              <div className="info-card">
                <div className="info-card-head">🎮 Controles</div>
                <ul className="ctrl-list">
                  {currentGame.controls.map((ctrl, i) => <li key={i}>{ctrl}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── PLAY ── */}
      <div className={`screen${is('play') ? ' active' : ''}`} id="play">
        {is('play') && GameComp && (
          <GameComp onQuit={() => go('detail', currentGameId)} />
        )}
      </div>
    </>
  );
}

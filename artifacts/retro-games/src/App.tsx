import { useState, useEffect, useRef, useCallback } from 'react';
import './index.css';

type ScreenId = 'splash' | 'cadastro' | 'login' | 'catalog' | 'game-racing' | 'game-soccer';
const DARK_SCREENS = new Set<ScreenId>(['splash', 'cadastro', 'login']);

interface Shape {
  t: string; x: number; y: number; vx: number; vy: number;
  sz: number; c: string; r: number; rv: number; a: number;
}

function drawSoccer(id: string) {
  const c = document.getElementById(id) as HTMLCanvasElement | null;
  if (!c) return;
  c.width = c.offsetWidth || 360;
  c.height = c.offsetHeight || 202;
  const ctx = c.getContext('2d')!;
  const w = c.width, h = c.height;

  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2e7d32' : '#388e3c';
    ctx.fillRect(i * (w / 8), 0, w / 8, h * 0.8);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2; ctx.setLineDash([16, 12]);
  ctx.beginPath(); ctx.moveTo(w / 2, h * .04); ctx.lineTo(w / 2, h * .76); ctx.stroke();
  ctx.setLineDash([]);

  const cx = w / 2, cy = h * .38, cr = h * .15;
  ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.stroke();

  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.strokeRect(w * .33, h * .04, w * .34, h * .28);
  ctx.beginPath();
  ctx.moveTo(w * .33, h * .04); ctx.lineTo(w * .33, 0);
  ctx.moveTo(w * .67, h * .04); ctx.lineTo(w * .67, 0);
  ctx.stroke();

  ctx.fillStyle = '#ffe082';
  ctx.beginPath(); ctx.arc(w * .47, h * .55, 9, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(w * .26, h * .5, 8, 0, Math.PI * 2); ctx.fill();
  [[-2, 0], [3, 3], [-3, 3], [2, -3]].forEach(([dx, dy]) => {
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(w * .26 + dx, h * .5 + dy, 1.8, 0, Math.PI * 2); ctx.fill();
  });

  ctx.fillStyle = '#ef5350'; ctx.fillRect(w * .44, h * .37, 11, 16);
  ctx.fillStyle = '#fff'; ctx.fillRect(w * .44, h * .53, 11, 8);
  ctx.fillStyle = '#ffcc80';
  ctx.beginPath(); ctx.arc(w * .495, h * .34, 5, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#1a237e'; ctx.fillRect(0, h * .8, w, h * .2);
  ctx.font = `bold ${Math.round(h * .085)}px monospace`;
  ctx.fillStyle = '#69f0ae'; ctx.fillText('LEVEL 01', w * .02, h * .92);
  ctx.fillStyle = '#40c4ff'; ctx.fillText('MISSION 00/02', w * .33, h * .92);
  ctx.fillStyle = '#ff6e40'; ctx.fillText('SCORE 00000', w * .7, h * .92);

  ctx.fillStyle = '#fdd835'; ctx.fillRect(0, 0, w, h * .055);
  ctx.fillStyle = '#1a1a1a'; ctx.font = `bold ${Math.round(h * .04)}px monospace`;
  ['ZuzunZa', 'ZuzunZa', 'ZuzunZa', 'ZuzunZa'].forEach((t, i) => ctx.fillText(t, i * (w / 4) + 4, h * .044));
}

function drawRacing(id: string) {
  const c = document.getElementById(id) as HTMLCanvasElement | null;
  if (!c) return;
  c.width = c.offsetWidth || 360;
  c.height = c.offsetHeight || 202;
  const ctx = c.getContext('2d')!;
  const w = c.width, h = c.height;

  const sky = ctx.createLinearGradient(0, 0, 0, h * .42);
  sky.addColorStop(0, '#1565c0'); sky.addColorStop(1, '#90caf9');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h * .42);

  ctx.fillStyle = '#2e7d32'; ctx.fillRect(0, h * .36, w, h * .08);

  for (let i = 0; i < 6; i++) {
    const tx = i * (w / 5.5);
    const ty = h * (.1 + (i % 2) * .05);
    ctx.fillStyle = '#1b5e20'; ctx.fillRect(tx, ty, 14, h * .28);
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath();
    ctx.moveTo(tx + 7, ty - h * .07); ctx.lineTo(tx + 20, ty + h * .1); ctx.lineTo(tx - 6, ty + h * .1);
    ctx.fill();
  }

  ctx.fillStyle = '#616161'; ctx.fillRect(0, h * .42, w, h * .58);
  ctx.fillStyle = '#e53935';
  ctx.fillRect(0, h * .42, 10, h * .58);
  ctx.fillRect(w - 10, h * .42, 10, h * .58);

  ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.setLineDash([22, 16]);
  ctx.beginPath(); ctx.moveTo(w / 2, h * .42); ctx.lineTo(w / 2, h); ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(w * .3, h * .42); ctx.lineTo(w * .1, h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w * .7, h * .42); ctx.lineTo(w * .9, h); ctx.stroke();

  ctx.fillStyle = '#eceff1';
  ctx.beginPath();
  ctx.moveTo(w * .35, h * .85); ctx.lineTo(w * .65, h * .85);
  ctx.lineTo(w * .68, h * .96); ctx.lineTo(w * .32, h * .96);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#546e7a'; ctx.fillRect(w * .38, h * .76, w * .24, h * .1);
  ctx.fillStyle = '#90caf9'; ctx.fillRect(w * .4, h * .77, w * .2, h * .07);
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(w * .38, h * .96, h * .04, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(w * .62, h * .96, h * .04, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(w * .08, h * .04, w * .84, h * .3);
  ctx.font = `bold ${Math.round(h * .12)}px monospace`;
  ctx.fillStyle = '#ff7043'; ctx.fillText('TOP', w * .15, h * .18);
  ctx.fillStyle = '#f48fb1';
  ctx.font = `bold ${Math.round(h * .16)}px monospace`;
  ctx.fillText('GEAR', w * .15, h * .32);
  ctx.fillStyle = '#ffd740';
  ctx.font = `${Math.round(h * .12)}px monospace`;
  ctx.fillText('★★', w * .65, h * .2);
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.font = `bold ${Math.round(h * .065)}px monospace`;
  ctx.fillText('HOLLYWOOD', w * .38, h * .1);
}

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('splash');
  const [activeCat, setActiveCat] = useState(0);
  const bgRef = useRef<HTMLCanvasElement>(null);
  const screenRef = useRef<ScreenId>('splash');
  const trackRef = useRef<HTMLDivElement>(null);
  const scrollXRef = useRef(0);

  // Keep screenRef in sync for animation loop (avoids stale closure)
  useEffect(() => { screenRef.current = screen; }, [screen]);

  const go = useCallback((id: ScreenId) => {
    setScreen(id);
    window.scrollTo(0, 0);
  }, []);

  // Draw canvases when screen changes
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (screen === 'catalog') {
      timer = setTimeout(() => { drawSoccer('c-soc'); drawRacing('c-rac'); }, 300);
    } else if (screen === 'game-racing') {
      timer = setTimeout(() => drawRacing('d-rac'), 80);
    } else if (screen === 'game-soccer') {
      timer = setTimeout(() => drawSoccer('d-soc'), 80);
    }
    return () => { if (timer !== undefined) clearTimeout(timer); };
  }, [screen]);

  // Redraw canvases on resize
  useEffect(() => {
    const onResize = () => {
      if (screenRef.current === 'catalog') { drawSoccer('c-soc'); drawRacing('c-rac'); }
      if (screenRef.current === 'game-racing') drawRacing('d-rac');
      if (screenRef.current === 'game-soccer') drawSoccer('d-soc');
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

    function resize() {
      bgEl!.width = window.innerWidth;
      bgEl!.height = window.innerHeight;
    }
    function initShapes() {
      resize();
      shapes = Array.from({ length: 32 }, () => ({
        t: types[Math.floor(Math.random() * types.length)],
        x: Math.random() * bgEl!.width,
        y: Math.random() * bgEl!.height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        sz: 7 + Math.random() * 20,
        c: colors[Math.floor(Math.random() * colors.length)],
        r: Math.random() * Math.PI * 2,
        rv: (Math.random() - 0.5) * 0.018,
        a: 0.25 + Math.random() * 0.45,
      }));
    }
    function drawShape(ctx: CanvasRenderingContext2D, s: Shape) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.r);
      ctx.strokeStyle = s.c;
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = s.a;
      const z = s.sz;
      if (s.t === 'tri') {
        ctx.beginPath(); ctx.moveTo(0, -z); ctx.lineTo(z * .87, z * .5); ctx.lineTo(-z * .87, z * .5); ctx.closePath(); ctx.stroke();
      } else if (s.t === 'circ') {
        ctx.beginPath(); ctx.arc(0, 0, z, 0, Math.PI * 2); ctx.stroke();
      } else if (s.t === 'cross' || s.t === 'plus') {
        ctx.beginPath(); ctx.moveTo(-z, 0); ctx.lineTo(z, 0); ctx.moveTo(0, -z); ctx.lineTo(0, z); ctx.stroke();
      } else if (s.t === 'dash') {
        ctx.beginPath(); ctx.moveTo(-z, 0); ctx.lineTo(z, 0); ctx.stroke();
      } else if (s.t === 'sq') {
        ctx.strokeRect(-z / 2, -z / 2, z, z);
      }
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

    initShapes();
    animate();
    window.addEventListener('resize', initShapes);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', initShapes);
    };
  }, []);

  const slide = (dir: number) => {
    const t = trackRef.current;
    if (!t) return;
    scrollXRef.current = Math.max(0, Math.min(scrollXRef.current + dir * 300, t.scrollWidth - t.clientWidth));
    t.scrollTo({ left: scrollXRef.current, behavior: 'smooth' });
  };

  const cats = ['🏃 Ação', '🚗 Corrida', '🧩 Quebra-cabeça', '👥 Multiplayer', '⚽ Esportes', '🎮 Todos'];

  const is = (id: ScreenId) => screen === id;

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
          <button className="h-btn" onClick={() => go('cadastro')}>
            👤 <span className="h-label">cadastro</span>
          </button>
          <button className="h-btn" onClick={() => go('login')}>
            🔐 <span className="h-label">login</span>
          </button>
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
            <button className="btn-magenta" style={{ marginTop: '0.4rem', fontSize: '0.72rem' }} onClick={() => go('catalog')}>
              Criar minha conta →
            </button>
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
            <button className="btn-blue" onClick={() => go('catalog')} style={{ marginTop: '0.4rem' }}>
              Entrar no jogo →
            </button>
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
            <button key={i} className={`cat-btn${activeCat === i ? ' active' : ''}`} onClick={() => setActiveCat(i)}>
              {cat}
            </button>
          ))}
        </div>
        <div className="catalog-body">
          <div className="sec-title">🕹 JOGOS EM DESTAQUES</div>
          <div className="carousel-wrap">
            <button className="arr-btn" onClick={() => slide(-1)}>←</button>
            <div className="carousel-track" ref={trackRef} id="track">
              <div className="game-card" onClick={() => go('game-soccer')}>
                <canvas id="c-soc" />
                <div className="game-card-label">⚽ ZuzunZa Soccer <span className="badge">ESPORTES</span></div>
              </div>
              <div className="game-card" onClick={() => go('game-racing')}>
                <canvas id="c-rac" />
                <div className="game-card-label">🚗 Top Gear Racing <span className="badge">CORRIDA</span></div>
              </div>
            </div>
            <button className="arr-btn" onClick={() => slide(1)}>→</button>
          </div>
        </div>
      </div>

      {/* ── GAME DETAIL: RACING ── */}
      <div className={`screen${is('game-racing') ? ' active' : ''}`} id="game-racing">
        <Header back />
        <div className="detail-wrap">
          <div className="game-title-big">🚗 <span className="glow">Top Gear</span> Racing</div>
          <div className="detail-grid">
            <div>
              <div className="game-frame"><canvas id="d-rac" /></div>
              <div className="act-row">
                <button className="act-btn play">▶ Jogar</button>
                <button className="act-btn">♥ Favoritar</button>
                <button className="act-btn">↗ Compartilhar</button>
              </div>
            </div>
            <div className="info-stack">
              <div className="info-card">
                <div className="info-card-head">📖 Sobre o jogo</div>
                Um jogo de corrida que te coloca no comando de carros velozes em pistas emocionantes. Cada curva e ultrapassagem são desafios cheios de adrenalina. Gráficos incríveis e física realista garantem a diversão. Preparado para pisar fundo? 🚗💨
              </div>
              <div className="info-card">
                <div className="info-card-head">💡 Estratégia</div>
                Observe o traçado da pista, antecipe as curvas e administre bem sua velocidade para evitar sair da pista nos momentos críticos.
              </div>
              <div className="info-card">
                <div className="info-card-head">🎮 Controles</div>
                <ul className="ctrl-list">
                  <li>Aceleração / Freio — Gatilhos ou pedais</li>
                  <li>Direção — Volante ou analógico</li>
                  <li>Drift / Nitro — Turbo para ganhar vantagem</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── GAME DETAIL: SOCCER ── */}
      <div className={`screen${is('game-soccer') ? ' active' : ''}`} id="game-soccer">
        <Header back />
        <div className="detail-wrap">
          <div className="game-title-big">⚽ <span className="glow">ZuzunZa</span> Soccer</div>
          <div className="detail-grid">
            <div>
              <div className="game-frame"><canvas id="d-soc" /></div>
              <div className="act-row">
                <button className="act-btn play">▶ Jogar</button>
                <button className="act-btn">♥ Favoritar</button>
                <button className="act-btn">↗ Compartilhar</button>
              </div>
            </div>
            <div className="info-stack">
              <div className="info-card">
                <div className="info-card-head">📖 Sobre o jogo</div>
                Controle um time em busca da vitória! Drible adversários, faça passes precisos e chute para o gol. Gráficos incríveis e jogabilidade fluida tornam cada partida emocionante. Está pronto para entrar em campo? ⚽🔥
              </div>
              <div className="info-card">
                <div className="info-card-head">💡 Estratégia</div>
                Use tabelas rápidas para romper a defesa adversária. Cruzamentos e chutes de fora da área podem surpreender o goleiro.
              </div>
              <div className="info-card">
                <div className="info-card-head">🎮 Controles</div>
                <ul className="ctrl-list">
                  <li>Movimento — Analógico esquerdo ou setas direcionais</li>
                  <li>Passe — Botão X ou A</li>
                  <li>Chute — Botão Quadrado ou B</li>
                  <li>Cruzar — Botão Círculo ou X</li>
                  <li>Sprint — Botão R2 ou RT</li>
                  <li>Marcação — Botão L2 ou LT</li>
                  <li>Carrinho — Botão Quadrado ou X</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

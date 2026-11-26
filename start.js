(function () {
  'use strict';

  /* ================= 元素引用 ================= */
  const screen    = document.getElementById('startScreen');
  const bg        = document.getElementById('startBg');
  const rings     = document.querySelector('.rune-rings');
  const vortex    = document.querySelector('.vortex');
  const btn       = document.getElementById('startBtn');
  const flash     = document.getElementById('flash');
  const btnMute   = document.getElementById('btnMute');
  const volSlider = document.getElementById('volumeSlider');
  const glow      = document.getElementById('cursorGlow');
  const canvas    = document.getElementById('fx');
  const ctx       = canvas.getContext('2d');

  /* ================= 音效设定 ================= */
  let muted  = localStorage.getItem('game_muted') === 'true';
  let volume = parseFloat(localStorage.getItem('game_volume') ?? '0.5');

  function refreshSound() {
    if (btnMute) {
      btnMute.textContent = muted ? '🔇' : '🔊';
      btnMute.classList.toggle('off', muted);
    }
    if (volSlider) volSlider.value = muted ? 0 : volume;
  }
  refreshSound();

  if (btnMute) {
    btnMute.addEventListener('click', () => {
      muted = !muted;
      localStorage.setItem('game_muted', String(muted));
      refreshSound();
    });
  }

  if (volSlider) {
    volSlider.addEventListener('input', (e) => {
      volume = parseFloat(e.target.value);
      muted = volume === 0;
      localStorage.setItem('game_volume', String(volume));
      localStorage.setItem('game_muted', String(muted));
      refreshSound();
    });
  }

  /* ================= Canvas 尺寸 ================= */
  let W = 0, H = 0, DPR = 1;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  resize();

  /* ================= 精灵预渲染 ================= */
  function makeSprite(hue) {
    const s = 64;
    const c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grd.addColorStop(0,    `hsla(${hue},100%,85%,1)`);
    grd.addColorStop(0.35, `hsla(${hue},100%,65%,.55)`);
    grd.addColorStop(1,    `hsla(${hue},100%,55%,0)`);
    g.fillStyle = grd;
    g.fillRect(0, 0, s, s);
    return c;
  }
  const SPR = [makeSprite(45), makeSprite(28), makeSprite(275), makeSprite(200)];

  /* ================= 三层粒子 ================= */
  const stars = [], embers = [], sparks = [];

  function initStars() {
    stars.length = 0;
    const n = Math.round(Math.min(180, Math.max(80, (W * H) / 10000)));
    for (let i = 0; i < n; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 0.4 + Math.random() * 1.2,
        vy: -(0.05 + Math.random() * 0.15),
        vx: (Math.random() - 0.5) * 0.1,
        tw: Math.random() * Math.PI * 2,
        twSpeed: 0.01 + Math.random() * 0.03,
        alpha: 0.2 + Math.random() * 0.5
      });
    }
  }

  function newEmber(init) {
    return {
      x: Math.random() * W,
      y: init ? Math.random() * H : H + 20 + Math.random() * 60,
      r: 1.0 + Math.random() * 2.0,
      vy: -(0.3 + Math.random() * 0.7),
      vx: (Math.random() - 0.5) * 0.35,
      life: 0,
      maxLife: 600 + Math.random() * 600,
      tw: Math.random() * Math.PI * 2,
      twSpeed: 0.02 + Math.random() * 0.04,
      sprite: SPR[Math.random() < 0.5 ? 0 : 1]
    };
  }
  function initEmbers() {
    embers.length = 0;
    const n = Math.round(Math.min(90, Math.max(30, (W * H) / 20000)));
    for (let i = 0; i < n; i++) embers.push(newEmber(false));
  }

  function newSpark(init) {
    return {
      x: Math.random() * W,
      y: init ? Math.random() * H : H + 40 + Math.random() * 100,
      r: 2.5 + Math.random() * 4,
      vy: -(1.2 + Math.random() * 2.2),
      vx: (Math.random() - 0.5) * 1.0,
      life: 0,
      maxLife: 200 + Math.random() * 300,
      tw: Math.random() * Math.PI * 2,
      twSpeed: 0.05 + Math.random() * 0.1,
      sprite: SPR[Math.random() < 0.6 ? 2 : 3]
    };
  }
  function initSparks() {
    sparks.length = 0;
    const n = Math.round(Math.min(30, Math.max(12, (W * H) / 60000)));
    for (let i = 0; i < n; i++) sparks.push(newSpark(false));
  }

  initStars();
  initEmbers();
  initSparks();

  /* ================= 点击爆发 ================= */
  const bursts = [];

  function emitBurst(x, y) {
    for (let i = 0; i < 56; i++) {
      const a = (Math.PI * 2 * i) / 56 + Math.random() * 0.5;
      const sp = 2 + Math.random() * 8;
      bursts.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1,
        life: 0,
        maxLife: 50 + Math.random() * 50,
        r: 1.8 + Math.random() * 3.5,
        sprite: SPR[Math.random() < 0.6 ? 0 : (Math.random() < 0.5 ? 2 : 3)]
      });
    }
  }

  /* ================= 闪电 ================= */
  let bolt = null;

  function scheduleLightning() {
    setTimeout(() => {
      const startX = Math.random() * W * 0.6 + W * 0.2;
      const segments = [];
      let x = startX, y = -10;
      while (y < H * 0.55) {
        segments.push({ x, y });
        x += (Math.random() - 0.5) * 70;
        y += 20 + Math.random() * 40;
      }
      segments.push({ x, y });
      bolt = { segments, life: 0, maxLife: 22 };
      scheduleLightning();
    }, 8000 + Math.random() * 12000);
  }
  scheduleLightning();

  /* ================= 鼠标 / 触摸 ================= */
  let mx = W / 2, my = H / 2;
  let tx = W / 2, ty = H / 2;

  window.addEventListener('mousemove', (e) => { tx = e.clientX; ty = e.clientY; });
  window.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (t) { tx = t.clientX; ty = t.clientY; }
  }, { passive: true });

  /* ================= 主循环 ================= */
  function tick() {
    mx += (tx - mx) * 0.08;
    my += (ty - my) * 0.08;

    const dx = mx / W - 0.5;
    const dy = my / H - 0.5;

    if (bg)     bg.style.transform     = `translate3d(${dx * -22}px, ${dy * -22}px, 0) scale(1.09)`;
    if (rings)  rings.style.transform  = `translate3d(${dx *  18}px, ${dy *  18}px, 0)`;
    if (vortex) vortex.style.transform = `translate3d(${dx *  -8}px, ${dy *  -8}px, 0)`;
    if (glow)   glow.style.transform   = `translate3d(${mx - 170}px, ${my - 170}px, 0)`;

    ctx.clearRect(0, 0, W, H);

    /* 远景星尘 */
    for (let i = 0; i < stars.length; i++) {
      const p = stars[i];
      p.tw += p.twSpeed;
      p.x += p.vx;
      p.y += p.vy;
      if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
      if (p.x < -10) p.x = W + 10;
      if (p.x > W + 10) p.x = -10;
      const flick = 0.6 + 0.4 * Math.sin(p.tw);
      ctx.globalAlpha = p.alpha * flick;
      ctx.fillStyle = '#fff3c0';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    /* 中景余烬 */
    for (let i = 0; i < embers.length; i++) {
      const p = embers[i];
      p.life++;
      p.tw += p.twSpeed;
      p.x += p.vx + Math.sin(p.life * 0.015 + p.tw) * 0.35;
      p.y += p.vy;

      const dxm = p.x - mx, dym = p.y - my;
      const d2 = dxm * dxm + dym * dym;
      if (d2 < 18000) {
        const f = (18000 - d2) / 18000;
        const len = Math.sqrt(d2) + 0.001;
        p.x += (dxm / len) * f * 1.5;
        p.y += (dym / len) * f * 1.5;
      }

      if (p.y < -40 || p.life > p.maxLife) embers[i] = newEmber(false);

      const flick = 0.55 + 0.45 * Math.sin(p.tw);
      const sz = p.r * 8;
      ctx.globalAlpha = flick * 0.85;
      ctx.drawImage(p.sprite, p.x - sz / 2, p.y - sz / 2, sz, sz);
    }

    /* 近景火花 */
    for (let i = 0; i < sparks.length; i++) {
      const p = sparks[i];
      p.life++;
      p.tw += p.twSpeed;
      p.x += p.vx + Math.sin(p.life * 0.02 + p.tw) * 0.8;
      p.y += p.vy;

      if (p.y < -60 || p.life > p.maxLife) sparks[i] = newSpark(false);

      const flick = 0.5 + 0.5 * Math.sin(p.tw * 1.5);
      const sz = p.r * 8;
      ctx.globalAlpha = flick;
      ctx.drawImage(p.sprite, p.x - sz / 2, p.y - sz / 2, sz, sz);
    }

    /* 闪电 */
    if (bolt) {
      bolt.life++;
      const t = 1 - bolt.life / bolt.maxLife;
      if (t <= 0) {
        bolt = null;
      } else {
        ctx.save();
        ctx.globalAlpha = t * 0.9;
        ctx.shadowColor = 'rgba(200,220,255,1)';
        ctx.shadowBlur = 22;
        ctx.strokeStyle = '#e8f0ff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i < bolt.segments.length; i++) {
          const pt = bolt.segments[i];
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.shadowBlur = 8;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();
      }
    }

    /* 点击爆发粒子 */
    for (let i = bursts.length - 1; i >= 0; i--) {
      const p = bursts[i];
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.vx *= 0.985;
      p.vy *= 0.985;
      const t = 1 - p.life / p.maxLife;
      if (t <= 0) {
        bursts.splice(i, 1);
        continue;
      }
      const sz = p.r * 8 * (0.5 + t * 0.9);
      ctx.globalAlpha = t;
      ctx.drawImage(p.sprite, p.x - sz / 2, p.y - sz / 2, sz, sz);
    }

    ctx.globalAlpha = 1;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  window.addEventListener('resize', () => {
    resize();
    initStars();
    initEmbers();
    initSparks();
  });

  /* ================= 存檔檢查 ================= */
 function hasValidSave() {
    try {
        const raw = localStorage.getItem('abyss_rune_final');
        if (!raw) return false;
        const data = JSON.parse(raw);
        // ⭐ 只有走过 setup 流程的存档才算有效
        return !!(data && data.setupCompleted === true);
    } catch (e) {
        return false;
    }
}

  /* ================= 跳轉邏輯 ================= */
  let leaving = false;

  function goToGame() {
    if (leaving) return;
    leaving = true;

    /* 按钮中心爆发 */
    if (btn) {
      const r = btn.getBoundingClientRect();
      emitBurst(r.left + r.width / 2, r.top + r.height / 2);
    }

    /* 尝试解锁音乐自动播放 */
    try {
      const a = new Audio('menu.mp3');
      a.volume = muted ? 0 : volume;
      a.play().catch(() => {});
    } catch (e) {}

    /* ⭐ 有存檔 → 主遊戲；沒存檔 → 設定頁 */
// ⭐ 强制进 setup 的 URL 参数：index.html?new=1
const forceSetup = new URLSearchParams(location.search).get('new') === '1';
const hasSave = hasValidSave() && !forceSetup;
const target  = hasSave ? 'game.html?autoload=true' : 'setup.html';

    if (hasSave) {
      try { sessionStorage.setItem('abyss_transition', '1'); } catch (e) {}
    }

    /* 全屏闪光 */
    if (flash) {
      flash.classList.remove('on');
      void flash.offsetWidth;
      flash.classList.add('on');
    }

    /* 画面离场 */
    if (screen) screen.classList.add('leaving');

    /* 深褐色遮罩沉入深淵 */
    const blackout = document.createElement('div');
    blackout.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:300', 'pointer-events:none',
      'opacity:0', 'transition:opacity .7s ease',
      'background:radial-gradient(circle at 50% 50%, #1a0e06 0%, #050302 70%)'
    ].join(';');
    document.body.appendChild(blackout);
    requestAnimationFrame(() => { blackout.style.opacity = '1'; });

    setTimeout(() => {
      window.location.href = target;
    }, 1150);
  }

  if (btn) btn.addEventListener('click', goToGame);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      goToGame();
    }
  });

})();
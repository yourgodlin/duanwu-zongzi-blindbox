// =============================================
// 端午粽子盲盒 — 游戏逻辑
// =============================================

const state = {
  camp:      null,   // '咸党' | '甜党' | '异端'
  zodiac:    null,   // '白羊座' ...
  rollCount: 0,      // 连续非SSR计数（软保底）
  result:    null,
};

// ---- 屏幕切换 ----
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => {
    if (s.id === 'screen-' + id) {
      s.classList.remove('exit');
      s.classList.add('active');
    } else if (s.classList.contains('active')) {
      s.classList.add('exit');
      setTimeout(() => {
        s.classList.remove('active', 'exit');
      }, 350);
    }
  });
}

// ---- 抽签逻辑 ----
function draw() {
  state.rollCount++;
  const forceSSR = state.rollCount >= 4;
  const naturalSSR = Math.random() < 0.33;

  if (forceSSR || naturalSSR) {
    state.rollCount = 0;
    return drawSSR();
  }
  return drawSR();
}

function drawSSR() {
  const ssr = randomFrom(SSR_POOL);
  const zodiac = ZODIAC_ROLES.find(z => z.sign === state.zodiac);
  return {
    rarity: 'SSR',
    id: ssr.id,
    name: ssr.name,
    title: ssr.title,
    fortune: ssr.fortune,
    poem: ssr.poem,
    poem_author: ssr.poem_author,
    fullSignText: zodiac.opening_line + ssr.sign_text,
    fullName: zodiac.role_title + '·' + ssr.name,
    yi: ssr.yi,
    ji: ssr.ji,
    themeColor: ssr.themeColor,
  };
}

function drawSR() {
  const theme = randomFrom(THEMES);
  const poem = randomFrom(POEM_POOL[theme]);
  const sign = randomFrom(SIGN_POOL[theme]);
  const zodiac = ZODIAC_ROLES.find(z => z.sign === state.zodiac);
  const campInfo = CAMP_DATA[state.camp];
  const filling = randomFrom(campInfo.fillings);
  const yi = randomFrom(YI_POOL);
  const ji = randomFrom(JI_POOL);

  return {
    rarity: 'SR',
    theme,
    poem: poem.text,
    poem_author: poem.author,
    fullSignText: zodiac.opening_line + sign,
    fullName: zodiac.role_title + '·' + state.camp + filling + '粽',
    yi,
    ji,
  };
}

// ---- 开盒序列 ----
function startOpening() {
  showScreen('opening');

  const container = document.getElementById('zongzi-container');
  const hint      = document.getElementById('opening-hint');
  const glowRing  = document.getElementById('glow-ring');
  const gxyOpener = document.getElementById('gxy-opener');

  // 重置粽子
  container.classList.remove('shaking', 'peeling', 'revealed');
  glowRing.classList.remove('sr-glow', 'ssr-glow');
  hint.textContent = '点击粽子，让观小猿来剥！';
  hint.classList.remove('hide');

  // 重置观小猿
  if (gxyOpener) {
    gxyOpener.classList.remove('peeling', 'celebrating');
    gxyOpener.src = 'assets/gxy-hold.png';
  }

  // 重建花瓣（清除上一轮）
  document.querySelectorAll('.petal').forEach(p => p.remove());

  container.addEventListener('click', handleZongziClick, { once: true });
}

function handleZongziClick() {
  const container = document.getElementById('zongzi-container');
  const hint      = document.getElementById('opening-hint');
  const glowRing  = document.getElementById('glow-ring');
  const gxyOpener = document.getElementById('gxy-opener');

  hint.classList.add('hide');

  // 1. 观小猿 + 粽子 同步晃动
  container.classList.add('shaking');
  if (gxyOpener) gxyOpener.classList.add('peeling');

  setTimeout(() => {
    container.classList.remove('shaking');

    // 2. 剥叶
    container.classList.add('peeling');

    // 3. 决定结果 + 身体发光
    setTimeout(() => {
      const result = draw();
      state.result = result;

      container.classList.add('revealed');
      glowRing.classList.add(result.rarity === 'SSR' ? 'ssr-glow' : 'sr-glow');

      // 观小猿切换欢呼形象
      if (gxyOpener) {
        gxyOpener.classList.remove('peeling');
        gxyOpener.src = 'assets/gxy-excited.png';
        gxyOpener.classList.add('celebrating');
      }

      // 4. 展示效果
      setTimeout(() => {
        if (result.rarity === 'SSR') {
          playSSREffect(result);
        } else {
          playSREffect();
          setTimeout(() => showCard(result), 300);
        }
      }, 450);

    }, 900); // 叶子动画总时长
  }, 450);
}

// ---- SR 效果 ----
function playSREffect() {
  const screen = document.getElementById('screen-opening');
  for (let i = 0; i < 24; i++) {
    const petal = document.createElement('div');
    petal.className = 'petal';
    const size = 8 + Math.random() * 14;
    const hue  = Math.random() < 0.5 ? 40 : 340; // 金色或粉色
    petal.style.cssText = `
      left: ${10 + Math.random() * 80}%;
      width: ${size}px;
      height: ${size}px;
      background: hsl(${hue}, 90%, 68%);
      --dur: ${0.9 + Math.random() * 0.7}s;
      --delay: ${Math.random() * 0.4}s;
      --drift: ${(Math.random() - 0.5) * 120}px;
    `;
    screen.appendChild(petal);
    setTimeout(() => petal.remove(), 2000);
  }
}

// ---- SSR 效果 ----
function playSSREffect(result) {
  // 闪白
  const flash = document.getElementById('flash-overlay');
  flash.style.display = 'block';
  flash.classList.add('active');

  // 粒子
  setTimeout(() => launchParticles(result), 180);

  // 显示卡片
  setTimeout(() => {
    flash.classList.remove('active');
    flash.style.display = 'none';
    showCard(result);
  }, 820);
}

// ---- Canvas 粒子系统 ----
function launchParticles(result) {
  const canvas = document.getElementById('particle-canvas');
  const ctx    = canvas.getContext('2d');
  canvas.width  = window.innerWidth;
  canvas.height = window.innerHeight;
  canvas.style.display  = 'block';
  canvas.style.opacity  = '1';

  const colors = SSR_PARTICLE_COLORS[result.id] || ['#FFD700', '#FFA500', '#FFFFFF'];
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const particles = [];

  // 爆发粒子
  for (let i = 0; i < 200; i++) {
    const angle = (i / 200) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
    const speed = 2.5 + Math.random() * 14;
    particles.push({
      x: cx, y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (Math.random() * 3),
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 2.5 + Math.random() * 6,
      alpha: 1,
      decay: 0.012 + Math.random() * 0.016,
      isStar: Math.random() < 0.28,
      gravity: 0.12 + Math.random() * 0.1,
      drag: 0.97 + Math.random() * 0.02,
    });
  }

  // 扩散光晕粒子
  for (let i = 0; i < 40; i++) {
    const angle  = Math.random() * Math.PI * 2;
    const radius = 10 + Math.random() * 60;
    particles.push({
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
      vx: (Math.random() - 0.5) * 2,
      vy: -(1 + Math.random() * 3.5),
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 1.5 + Math.random() * 3,
      alpha: 0.9,
      decay: 0.008 + Math.random() * 0.014,
      isStar: false,
      gravity: 0.04,
      drag: 0.99,
    });
  }

  function drawStar(x, y, r, color, alpha) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle   = color;
    ctx.shadowBlur  = 12;
    ctx.shadowColor = color;
    ctx.translate(x, y);
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a     = (i * 4 * Math.PI) / 5 - Math.PI / 2;
      const aIn   = a + Math.PI / 5;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else         ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(aIn) * r * 0.42, Math.sin(aIn) * r * 0.42);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  let frame = 0;
  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;

    particles.forEach(p => {
      if (p.alpha <= 0) return;
      alive = true;
      p.vx *= p.drag;
      p.vy += p.gravity;
      p.x  += p.vx;
      p.y  += p.vy;
      p.alpha -= p.decay;

      if (p.isStar) {
        drawStar(p.x, p.y, p.size * 1.8, p.color, p.alpha);
      } else {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle   = p.color;
        ctx.shadowBlur  = 10;
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });

    frame++;
    if (alive && frame < 240) {
      requestAnimationFrame(animate);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.style.opacity = '0';
      setTimeout(() => { canvas.style.display = 'none'; }, 400);
    }
  }
  animate();
}

// ---- 显示签卡 ----
function showCard(result) {
  showScreen('card');
  const card = document.getElementById('result-card');
  card.className = 'card ' + result.rarity.toLowerCase();

  if (result.rarity === 'SSR') {
    card.innerHTML = buildSSRCardHTML(result);
  } else {
    card.innerHTML = buildSRCardHTML(result);
  }

  requestAnimationFrame(() => {
    requestAnimationFrame(() => card.classList.add('revealed'));
  });
}

function buildSRCardHTML(r) {
  return `
    <div class="card-header">
      <span class="rarity-badge sr">SR · 好运粽</span>
      <span class="card-theme-tag">${r.theme}</span>
    </div>
    <div class="card-name">${r.fullName}</div>
    <div class="card-divider"></div>
    <div class="card-poem-box">
      <p class="poem-text">${r.poem}</p>
      <p class="poem-author">— ${r.poem_author}</p>
    </div>
    <div class="card-sign"><p>${r.fullSignText}</p></div>
    <div class="card-yi-ji">
      <div class="yi-box"><span class="yi-label">宜</span><span class="yi-value">${r.yi}</span></div>
      <div class="ji-box"><span class="ji-label">忌</span><span class="ji-value">${r.ji}</span></div>
    </div>
    <div class="card-footer">
      <span>🐒 观小猿 · 端午特供</span>
      <span class="vote-cta">投我一粽 🎋</span>
    </div>
  `;
}

function buildSSRCardHTML(r) {
  return `
    <div class="card-header">
      <span class="rarity-badge ssr">✦ SSR · 限定 ✦</span>
      <span class="card-fortune-tag">${r.fortune}</span>
    </div>
    <div class="card-name ssr">${r.fullName}</div>
    <div class="card-title">${r.title}</div>
    <div class="card-divider ssr"></div>
    <div class="card-poem-box ssr">
      <p class="poem-text">${r.poem}</p>
      <p class="poem-author">— ${r.poem_author}</p>
    </div>
    <div class="card-sign ssr"><p>${r.fullSignText}</p></div>
    <div class="card-yi-ji">
      <div class="yi-box"><span class="yi-label">宜</span><span class="yi-value">${r.yi}</span></div>
      <div class="ji-box"><span class="ji-label">忌</span><span class="ji-value">${r.ji}</span></div>
    </div>
    <div class="card-footer ssr-footer">
      <span>🐒 观小猿亲制 · 端午限定</span>
      <span class="vote-cta">投我一粽 ✦</span>
    </div>
  `;
}

// ---- 截图分享 ----
function handleShare() {
  const card = document.getElementById('result-card');

  function doCapture() {
    html2canvas(card, {
      backgroundColor: null,
      scale: 2.5,
      useCORS: true,
      logging: false,
    }).then(canvas => {
      const link = document.createElement('a');
      link.download = '我的端午粽签.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    }).catch(() => alert('截图失败，请手动截图分享 📸'));
  }

  if (typeof html2canvas === 'undefined') {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
    s.onload = doCapture;
    s.onerror = () => alert('截图库加载失败，请手动截图 📸');
    document.head.appendChild(s);
  } else {
    doCapture();
  }
}

// =============================================
// 初始化
// =============================================
document.addEventListener('DOMContentLoaded', () => {

  // ---- 首页飘粒子 ----
  const home = document.getElementById('screen-home');
  for (let i = 0; i < 22; i++) {
    const p = document.createElement('div');
    p.className = 'bg-particle';
    const size = 2 + Math.random() * 5;
    p.style.cssText = `
      width:${size}px; height:${size}px;
      left:${Math.random() * 100}%;
      bottom:${Math.random() * 30}%;
      --dur:${6 + Math.random() * 10}s;
      --delay:${Math.random() * 8}s;
      opacity:0;
    `;
    home.appendChild(p);
  }

  // ---- 首页 → 选择 ----
  document.getElementById('btn-start').addEventListener('click', () => {
    showScreen('select');
    initSelect();
  });

  // ---- 选择：阵营按钮 ----
  document.querySelectorAll('.camp-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.camp-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      state.camp = btn.dataset.camp;
      renderProvinceChips(state.camp);
      updatePreview();
    });
  });

  // ---- 选择：星座按钮（JS 渲染）----
  const zodiacGrid = document.getElementById('zodiac-grid');
  ZODIAC_ROLES.forEach(z => {
    const btn = document.createElement('button');
    btn.className = 'zodiac-btn';
    btn.dataset.sign = z.sign;
    btn.innerHTML = `
      <span class="zodiac-emoji">${z.emoji}</span>
      <span class="zodiac-name">${z.sign}</span>
      <span class="zodiac-dates">${z.dates}</span>
    `;
    btn.addEventListener('click', () => {
      document.querySelectorAll('.zodiac-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      state.zodiac = z.sign;
      updatePreview();
    });
    zodiacGrid.appendChild(btn);
  });

  // ---- 开始开粽按钮 ----
  document.getElementById('btn-open').addEventListener('click', () => {
    if (!state.camp || !state.zodiac) return;
    startOpening();
  });

  // ---- 再抽一次 ----
  document.getElementById('btn-again').addEventListener('click', startOpening);

  // ---- 截图 ----
  document.getElementById('btn-share').addEventListener('click', handleShare);
});

function initSelect() {
  // 保留已选状态，仅在第一次进入时无需重置
  updatePreview();
}

function renderProvinceChips(camp) {
  const row    = document.getElementById('province-row');
  const chips  = document.getElementById('province-chips');
  const data   = CAMP_DATA[camp];
  chips.innerHTML = '';

  data.provinces.forEach(p => {
    const chip = document.createElement('span');
    chip.className = 'province-chip';
    chip.textContent = p;
    chips.appendChild(chip);
  });

  row.style.display = 'flex';
}

function updatePreview() {
  const el  = document.getElementById('selection-preview');
  const btn = document.getElementById('btn-open');

  if (state.camp && state.zodiac) {
    const z = ZODIAC_ROLES.find(r => r.sign === state.zodiac);
    el.textContent = `${CAMP_DATA[state.camp].emoji} ${state.camp} · ${z.emoji} ${state.zodiac}`;
    el.classList.add('ready');
    btn.disabled = false;
  } else if (state.camp) {
    el.textContent = `${CAMP_DATA[state.camp].emoji} ${state.camp} · 还差星座 ↓`;
    el.classList.remove('ready');
    btn.disabled = true;
  } else if (state.zodiac) {
    const z = ZODIAC_ROLES.find(r => r.sign === state.zodiac);
    el.textContent = `${z.emoji} ${state.zodiac} · 还差阵营 ↑`;
    el.classList.remove('ready');
    btn.disabled = true;
  } else {
    el.textContent = '请先选择家乡阵营和星座';
    el.classList.remove('ready');
    btn.disabled = true;
  }
}

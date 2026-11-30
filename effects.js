/* Interactive visual effects, pure-JS QR generator, avatar compressor, and HTML exporter */
(function (global) {
  'use strict';

  const PREFS_KEY = 'folio_prefs';
  function getPrefs() {
    try {
      return Object.assign({ particles: true, motion: 'full' }, JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'));
    } catch {
      return { particles: true, motion: 'full' };
    }
  }
  function setPrefs(next) {
    const merged = Object.assign(getPrefs(), next);
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(merged)); } catch { /* ignore */ }
    applyPrefs(merged);
    return merged;
  }
  function applyPrefs(prefs) {
    const p = prefs || getPrefs();
    document.documentElement.dataset.motion = p.motion === 'reduced' ? 'reduced' : 'full';
    document.documentElement.dataset.particles = p.particles ? 'on' : 'off';
  }
  applyPrefs();

  /* ==================== 1. AMBIENT CONSTELLATION CANVAS ==================== */
  function initParticles(canvas) {
    if (!canvas || !canvas.getContext) return () => {};
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, raf = 0;
    const mouse = { x: -9999, y: -9999, active: false };
    const nodes = [];

    const reducedMotion = () =>
      document.documentElement.dataset.motion === 'reduced' ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const isEnabled = () =>
      document.documentElement.dataset.particles !== 'off' && !reducedMotion();

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.max(22, Math.min(58, Math.floor((w * h) / 28000)));
      while (nodes.length < targetCount) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.42,
          vy: (Math.random() - 0.5) * 0.42,
          r: 1.4 + Math.random() * 2.1,
          phase: Math.random() * Math.PI * 2
        });
      }
      if (nodes.length > targetCount) nodes.length = targetCount;
    }

    function tick(now) {
      raf = 0;
      if (!isEnabled() || document.hidden) {
        ctx.clearRect(0, 0, w, h);
        return;
      }
      const dark = document.documentElement.getAttribute('data-mode') === 'dark';
      const dotRgb = dark ? '129, 214, 140' : '46, 125, 50';
      const linkAlphaBase = dark ? 0.17 : 0.12;
      const maxDist = 135;

      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < -20) n.x = w + 20;
        if (n.x > w + 20) n.x = -20;
        if (n.y < -20) n.y = h + 20;
        if (n.y > h + 20) n.y = -20;

        if (mouse.active) {
          const dx = mouse.x - n.x;
          const dy = mouse.y - n.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > 1 && d2 < 26000) {
            const dist = Math.sqrt(d2);
            const push = (160 - dist) / 160;
            n.x -= (dx / dist) * push * 0.55;
            n.y -= (dy / dist) * push * 0.55;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = `rgba(${dotRgb}, ${(push * (dark ? 0.28 : 0.22)).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dx = n.x - m.x;
          const dy = n.y - m.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < maxDist * maxDist) {
            const alpha = (1 - Math.sqrt(d2) / maxDist) * linkAlphaBase;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.strokeStyle = `rgba(${dotRgb}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }

        const pulse = 0.65 + 0.35 * Math.sin(now * 0.0018 + n.phase);
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${dotRgb}, ${(pulse * (dark ? 0.45 : 0.32)).toFixed(3)})`;
        ctx.fill();
      }

      raf = requestAnimationFrame(tick);
    }

    function ensureLoop() {
      if (isEnabled() && !document.hidden && !raf) raf = requestAnimationFrame(tick);
      else if (!isEnabled()) ctx.clearRect(0, 0, w, h);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', e => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    }, { passive: true });
    window.addEventListener('pointerleave', () => { mouse.active = false; });
    document.addEventListener('visibilitychange', ensureLoop);

    resize();
    ensureLoop();
    return ensureLoop;
  }

  /* ==================== 2. CONFETTI / SPARKLE BURST ==================== */
  function confetti(anchorEl, accent) {
    if (document.documentElement.dataset.motion === 'reduced') return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = anchorEl && anchorEl.getBoundingClientRect
      ? anchorEl.getBoundingClientRect()
      : { left: window.innerWidth / 2, top: window.innerHeight / 3, width: 0, height: 0 };
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const layer = document.createElement('div');
    layer.className = 'fx-confetti-layer';
    document.body.appendChild(layer);

    const palette = [accent || '#2e7d32', '#66bb6a', '#f5b301', '#26a69a', '#ffffff'];
    const count = 26;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'fx-confetti';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const dist = 55 + Math.random() * 95;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist - 24;
      p.style.left = cx + 'px';
      p.style.top = cy + 'px';
      p.style.background = palette[i % palette.length];
      p.style.setProperty('--dx', dx.toFixed(1) + 'px');
      p.style.setProperty('--dy', dy.toFixed(1) + 'px');
      p.style.setProperty('--rot', ((Math.random() - 0.5) * 520).toFixed(0) + 'deg');
      p.style.animationDelay = (Math.random() * 90).toFixed(0) + 'ms';
      layer.appendChild(p);
    }
    setTimeout(() => layer.remove(), 1100);
  }

  /* ==================== 3. AVATAR IMAGE COMPRESSOR ==================== */
  function compressAvatar(file, size = 256) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        reject(new Error('Please select a valid image file.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read image file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Unsupported image format.'));
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const side = Math.min(img.width, img.height);
          const sx = (img.width - side) / 2;
          const sy = (img.height - side) / 2;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ==================== 4. PURE-JS QR CODE ENCODER (ISO 18004, EC-L, V1-V12) ==================== */
  const QR = (() => {
    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

    const gfMul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

    function rsGenPoly(ecLen) {
      let poly = [1];
      for (let i = 0; i < ecLen; i++) {
        const next = new Array(poly.length + 1).fill(0);
        const factor = EXP[i];
        for (let j = 0; j < poly.length; j++) {
          next[j] ^= poly[j];
          next[j + 1] ^= gfMul(poly[j], factor);
        }
        poly = next;
      }
      return poly;
    }

    function rsEncode(data, ecLen) {
      const gen = rsGenPoly(ecLen);
      const res = new Uint8Array(data.length + ecLen);
      res.set(data);
      for (let i = 0; i < data.length; i++) {
        const coef = res[i];
        if (coef !== 0) {
          for (let j = 0; j < gen.length; j++) {
            res[i + j] ^= gfMul(gen[j], coef);
          }
        }
      }
      return res.slice(data.length);
    }

    // Level L tables for Versions 1..12: [totalDataCodewords, ecPerBlock, blocksSpec: [[count, dataLen], ...]]
    const VERSIONS = [
      null,
      [19, 7, [[1, 19]]],
      [34, 10, [[1, 34]]],
      [55, 15, [[1, 55]]],
      [80, 20, [[1, 80]]],
      [108, 26, [[1, 108]]],
      [136, 18, [[2, 68]]],
      [156, 20, [[2, 78]]],
      [194, 24, [[2, 97]]],
      [232, 30, [[2, 116]]],
      [274, 18, [[2, 68], [2, 69]]],
      [324, 20, [[4, 81]]],
      [370, 24, [[2, 92], [2, 93]]]
    ];

    const ALIGN = [
      [], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
      [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58]
    ];

    function utf8Bytes(str) {
      if (typeof TextEncoder !== 'undefined') return Array.from(new TextEncoder().encode(str));
      const out = [];
      for (let i = 0; i < str.length; i++) {
        let c = str.charCodeAt(i);
        if (c < 128) out.push(c);
        else if (c < 2048) out.push(192 | (c >> 6), 128 | (c & 63));
        else out.push(224 | (c >> 12), 128 | ((c >> 6) & 63), 128 | (c & 63));
      }
      return out;
    }

    function encodeBits(bytes) {
      let ver = 0;
      for (let v = 1; v < VERSIONS.length; v++) {
        const lenBits = v < 10 ? 8 : 16;
        const availBytes = Math.floor((VERSIONS[v][0] * 8 - 4 - lenBits) / 8);
        if (bytes.length <= availBytes) { ver = v; break; }
      }
      if (!ver) throw new Error('QR payload too long (max 367 bytes).');

      const [totalData, ecPerBlock, spec] = VERSIONS[ver];
      const bits = [];
      const pushBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };

      pushBits(0b0100, 4); // Byte mode
      pushBits(bytes.length, ver < 10 ? 8 : 16);
      for (const b of bytes) pushBits(b, 8);

      const capBits = totalData * 8;
      const term = Math.min(4, capBits - bits.length);
      for (let i = 0; i < term; i++) bits.push(0);
      while (bits.length % 8 !== 0) bits.push(0);

      const dataBytes = [];
      for (let i = 0; i < bits.length; i += 8) {
        let v = 0;
        for (let b = 0; b < 8; b++) v = (v << 1) | bits[i + b];
        dataBytes.push(v);
      }
      let padIdx = 0;
      while (dataBytes.length < totalData) {
        dataBytes.push(padIdx % 2 === 0 ? 0xec : 0x11);
        padIdx++;
      }

      const dataBlocks = [];
      const ecBlocks = [];
      let offset = 0;
      for (const [count, len] of spec) {
        for (let c = 0; c < count; c++) {
          const block = Uint8Array.from(dataBytes.slice(offset, offset + len));
          offset += len;
          dataBlocks.push(block);
          ecBlocks.push(rsEncode(block, ecPerBlock));
        }
      }

      const finalBits = [];
      const pushByte = b => { for (let i = 7; i >= 0; i--) finalBits.push((b >> i) & 1); };
      const maxDataLen = Math.max(...dataBlocks.map(b => b.length));
      for (let i = 0; i < maxDataLen; i++) {
        for (const blk of dataBlocks) if (i < blk.length) pushByte(blk[i]);
      }
      for (let i = 0; i < ecPerBlock; i++) {
        for (const blk of ecBlocks) pushByte(blk[i]);
      }
      return { ver, bits: finalBits };
    }

    function bchFormat(val5) {
      let d = val5 << 10;
      const poly = 0x537;
      for (let i = 14; i >= 10; i--) {
        if ((d >> i) & 1) d ^= poly << (i - 10);
      }
      return ((val5 << 10) | d) ^ 0x5412;
    }

    function bchVersion(ver) {
      let d = ver << 12;
      const poly = 0x1f25;
      for (let i = 17; i >= 12; i--) {
        if ((d >> i) & 1) d ^= poly << (i - 12);
      }
      return (ver << 12) | d;
    }

    function buildMatrix(text) {
      const { ver, bits } = encodeBits(utf8Bytes(text));
      const size = ver * 4 + 17;
      const grid = Array.from({ length: size }, () => new Int8Array(size));
      const fixed = Array.from({ length: size }, () => new Uint8Array(size));

      const setFixed = (r, c, val) => {
        if (r >= 0 && r < size && c >= 0 && c < size) {
          grid[r][c] = val ? 1 : 0;
          fixed[r][c] = 1;
        }
      };

      const drawFinder = (r0, c0) => {
        for (let r = -1; r <= 7; r++) {
          for (let c = -1; c <= 7; c++) {
            const rr = r0 + r, cc = c0 + c;
            if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
            const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
            const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
            const inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
            setFixed(rr, cc, inBox && (onBorder || inCenter));
          }
        }
      };
      drawFinder(0, 0);
      drawFinder(0, size - 7);
      drawFinder(size - 7, 0);

      for (let i = 8; i < size - 8; i++) {
        setFixed(6, i, i % 2 === 0);
        setFixed(i, 6, i % 2 === 0);
      }
      setFixed(size - 8, 8, 1);

      const pos = ALIGN[ver];
      for (const r of pos) {
        for (const c of pos) {
          if (fixed[r][c]) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              setFixed(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
            }
          }
        }
      }

      // Reserve format info cells
      for (let i = 0; i < 9; i++) {
        if (i !== 6) { setFixed(8, i, 0); setFixed(i, 8, 0); }
      }
      for (let i = 0; i < 8; i++) {
        setFixed(8, size - 1 - i, 0);
        if (i < 7) setFixed(size - 1 - i, 8, 0);
      }

      if (ver >= 7) {
        const vBits = bchVersion(ver);
        for (let i = 0; i < 18; i++) {
          const bit = (vBits >> i) & 1;
          const a = Math.floor(i / 3), b = i % 3;
          setFixed(a, size - 11 + b, bit);
          setFixed(size - 11 + b, a, bit);
        }
      }

      // Place data bits in zig-zag
      let idx = 0, dir = -1;
      for (let col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        for (let step = 0; step < size; step++) {
          const r = dir === -1 ? size - 1 - step : step;
          for (const c of [col, col - 1]) {
            if (!fixed[r][c]) {
              grid[r][c] = idx < bits.length ? bits[idx++] : 0;
            }
          }
        }
        dir *= -1;
      }

      const MASKS = [
        (r, c) => (r + c) % 2 === 0,
        (r) => r % 2 === 0,
        (_, c) => c % 3 === 0,
        (r, c) => (r + c) % 3 === 0,
        (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
        (r, c) => ((r * c) % 2 + (r * c) % 3) === 0,
        (r, c) => (((r * c) % 2 + (r * c) % 3) % 2) === 0,
        (r, c) => (((r + c) % 2 + (r * c) % 3) % 2) === 0
      ];

      function applyMaskAndFormat(maskId) {
        const m = grid.map(row => Int8Array.from(row));
        const fn = MASKS[maskId];
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (!fixed[r][c] && fn(r, c)) m[r][c] ^= 1;
          }
        }
        const fmt = bchFormat((0b01 << 3) | maskId); // EC Level L = 01
        // Copy 1 (MSB=bit14 .. LSB=bit0):
        // bit 14..9 -> (8,0..5), bit 8 -> (8,7), bit 7 -> (8,8), bit 6 -> (7,8), bit 5..0 -> (5..0,8)
        for (let i = 0; i <= 5; i++) {
          m[8][i] = (fmt >> (14 - i)) & 1;
          m[5 - i][8] = (fmt >> (5 - i)) & 1;
        }
        m[8][7] = (fmt >> 8) & 1;
        m[8][8] = (fmt >> 7) & 1;
        m[7][8] = (fmt >> 6) & 1;
        // Copy 2:
        // bit 0..6 -> (size-1..size-7, 8); bit 7..14 -> (8, size-8..size-1)
        for (let i = 0; i <= 6; i++) m[size - 1 - i][8] = (fmt >> i) & 1;
        for (let i = 0; i <= 7; i++) m[8][size - 8 + i] = (fmt >> (7 + i)) & 1;
        return m;
      }

      function penalty(m) {
        let score = 0, dark = 0;
        for (let r = 0; r < size; r++) {
          let runR = 1, runC = 1;
          for (let c = 0; c < size; c++) {
            dark += m[r][c];
            if (c > 0) {
              if (m[r][c] === m[r][c - 1]) runR++;
              else { if (runR >= 5) score += 3 + (runR - 5); runR = 1; }
              if (m[c][r] === m[c - 1][r]) runC++;
              else { if (runC >= 5) score += 3 + (runC - 5); runC = 1; }
            }
          }
          if (runR >= 5) score += 3 + (runR - 5);
          if (runC >= 5) score += 3 + (runC - 5);
        }
        for (let r = 0; r < size - 1; r++) {
          for (let c = 0; c < size - 1; c++) {
            const sum = m[r][c] + m[r][c + 1] + m[r + 1][c] + m[r + 1][c + 1];
            if (sum === 0 || sum === 4) score += 3;
          }
        }
        const pct = Math.abs((dark * 100) / (size * size) - 50);
        score += Math.floor(pct / 5) * 10;
        return score;
      }

      let best = null, bestScore = Infinity;
      for (let mask = 0; mask < 8; mask++) {
        const cand = applyMaskAndFormat(mask);
        const s = penalty(cand);
        if (s < bestScore) { bestScore = s; best = cand; }
      }
      return best;
    }

    function toCanvas(canvas, text, opts = {}) {
      const m = buildMatrix(text);
      const size = m.length;
      const margin = opts.margin ?? 4;
      const scale = opts.scale ?? 6;
      const dim = (size + margin * 2) * scale;
      canvas.width = dim;
      canvas.height = dim;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = opts.light || '#ffffff';
      ctx.fillRect(0, 0, dim, dim);
      ctx.fillStyle = opts.dark || '#111c14';
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (m[r][c]) {
            ctx.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale);
          }
        }
      }
      return m;
    }

    return { buildMatrix, toCanvas };
  })();

  /* ==================== 5. STANDALONE HTML EXPORTER ==================== */
  function buildStandaloneHtml(data, tplId, portfolioHtml) {
    const p = data.personal || {};
    const theme = data.theme || 'classic';
    const accent = /^#[0-9a-f]{6}$/i.test(data.accent) ? data.accent : '#2e7d32';
    const safeTitle = (p.name ? p.name + ' — Portfolio' : 'CvSU Student Portfolio').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
    const css = `
*{box-sizing:border-box}
body{margin:0;padding:32px 16px;background:#eef2ee;color:#1c2a22;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;line-height:1.55}
.wrap{max-width:920px;margin:0 auto}
.portfolio{--p-bg:#fff;--p-text:#1c2a22;--p-muted:#5d6b63;--p-accent:${accent};--p-line:#dfe6e1;--p-soft:#f3f7f4;background:var(--p-bg);color:var(--p-text);border:1px solid var(--p-line);border-radius:16px;box-shadow:0 16px 48px rgba(0,0,0,.1);overflow:hidden}
.portfolio[data-theme="dark"]{--p-bg:#12181c;--p-text:#e8eef0;--p-muted:#9fb0b6;--p-line:#25323a;--p-soft:#1a2329}
.portfolio[data-theme="warm"]{--p-bg:#fffaf3;--p-text:#2b2118;--p-muted:#7a6a5a;--p-line:#eadcc8;--p-soft:#fbf1e1}
.portfolio[data-theme="modern"]{--p-bg:#fff;--p-soft:#f5f6ff;--p-line:#e2e4f5}
.pf-head{padding:34px 32px;background:var(--p-accent);color:#fff;display:flex;flex-wrap:wrap;align-items:center;gap:20px}
.portfolio[data-theme="modern"] .pf-head{background:linear-gradient(120deg,var(--p-accent),#111)}
.pf-avatar{width:88px;height:88px;border-radius:50%;object-fit:cover;border:3px solid rgba(255,255,255,.8);flex:none}
.pf-head-info{flex:1;min-width:220px}
.pf-head h2{font-size:clamp(1.7rem,5vw,2.4rem);margin:0}
.pf-title{margin:4px 0 10px;font-size:1.05rem;opacity:.92}
.pf-badge{display:inline-block;padding:4px 11px;border-radius:999px;background:rgba(255,255,255,.2);font-size:.8rem;font-weight:700;margin-bottom:10px}
.pf-contact{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:.9rem}
.pf-contact a{color:#fff}
.pf-body{padding:10px 32px 32px}
.pf-sec{padding-top:22px}
.pf-sec h3{font-size:.85rem;text-transform:uppercase;letter-spacing:.1em;color:var(--p-accent);border-bottom:2px solid var(--p-line);padding-bottom:6px;margin:0 0 12px}
.pf-sec p{margin:0;white-space:pre-line}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{background:var(--p-soft);border:1px solid var(--p-line);padding:4px 12px;border-radius:999px;font-size:.88rem}
.pf-item{margin-bottom:14px;break-inside:avoid}
.pf-item h4{margin:0;font-size:1rem}
.pf-meta{color:var(--p-muted);font-size:.86rem}
.pf-item p{margin-top:4px}
.pf-item a{color:var(--p-accent)}
.portfolio[data-tpl="minimal"]{font-family:Georgia,"Times New Roman",serif}
.portfolio[data-tpl="minimal"] .pf-head{background:transparent;color:var(--p-text);border-bottom:4px solid var(--p-accent)}
.portfolio[data-tpl="minimal"] .pf-contact a{color:var(--p-accent)}
.portfolio[data-tpl="minimal"] .pf-badge{background:var(--p-soft);color:var(--p-accent);border:1px solid var(--p-line)}
.portfolio[data-tpl="columns"] .pf-body{column-count:2;column-gap:40px}
.portfolio[data-tpl="columns"] .pf-sec{break-inside:avoid}
.portfolio[data-tpl="executive"]{font-family:Georgia,"Times New Roman",serif}
.portfolio[data-tpl="executive"] .pf-head{flex-direction:column;text-align:center;background:#1c2530;color:#fff;border-bottom:5px solid var(--p-accent)}
.portfolio[data-tpl="executive"] .pf-contact{justify-content:center}
.portfolio[data-tpl="executive"] .pf-sec h3{color:var(--p-text);letter-spacing:.18em;border-bottom:1px solid var(--p-text)}
.portfolio[data-tpl="bold"] .pf-head{padding:46px 32px;background:linear-gradient(120deg,var(--p-accent),#111)}
.portfolio[data-tpl="bold"] .pf-head h2{font-size:clamp(2.2rem,6vw,3.3rem);font-weight:800}
.portfolio[data-tpl="bold"] .pf-sec h3{display:inline-block;padding:4px 14px;border:0;border-radius:999px;background:var(--p-accent);color:#fff}
.portfolio[data-tpl="bold"] .chip{background:var(--p-accent);border-color:var(--p-accent);color:#fff}
.portfolio[data-tpl="bento"] .pf-body{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;padding-top:24px}
.portfolio[data-tpl="bento"] .pf-sec{background:var(--p-soft);border:1px solid var(--p-line);border-radius:14px;padding:18px}
.portfolio[data-tpl="bento"] .pf-sec.is-wide{grid-column:1/-1}
.portfolio[data-tpl="terminal"]{font-family:ui-monospace,"Cascadia Code",Consolas,monospace}
.portfolio[data-tpl="terminal"] .pf-head{background:#0b1410;color:#d6f5dc;border-bottom:3px solid var(--p-accent)}
.portfolio[data-tpl="terminal"] .pf-sec h3::before{content:"> ";color:var(--p-accent)}
.portfolio[data-tpl="terminal"] .pf-item{border-left:2px solid var(--p-accent);padding-left:12px}
@media (max-width:700px){.portfolio[data-tpl="columns"] .pf-body{column-count:1}}
@media print{body{background:#fff;padding:0}.portfolio{border:0;box-shadow:none;border-radius:0}.portfolio,.pf-head,.chip{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
`;
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${safeTitle}</title>
<style>${css}</style>
</head>
<body>
<div class="wrap">
  <div class="portfolio" data-theme="${theme}" data-tpl="${tplId}" style="--p-accent:${accent}">
    ${portfolioHtml}
  </div>
</div>
</body>
</html>`;
  }

  global.FolioFX = {
    getPrefs,
    setPrefs,
    applyPrefs,
    initParticles,
    confetti,
    compressAvatar,
    QR,
    buildStandaloneHtml
  };
})(typeof window !== 'undefined' ? window : globalThis);

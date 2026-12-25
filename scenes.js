// Tiap adegan hanya bergantung pada t (detik), jadi video demo bisa digeser ke waktu mana pun.
const SCENES = (() => {
  const TAU = Math.PI * 2, W = 960, H = 540;
  const rnd = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const mod = (a, b) => ((a % b) + b) % b;
  const mix = (a, b, k) => a + (b - a) * k;
  const rgb = (a, b, k) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], k))).join()})`;
  const bg = (c, a, b) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, H); };
  const dot = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); };
  const line = (c, x1, y1, x2, y2, s, w) => { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  const text = (c, s, x, y, size, f) => { c.fillStyle = f; c.font = `700 ${size}px "Segoe UI",system-ui,sans-serif`; c.textAlign = 'center'; c.fillText(s, x, y); };

  // Langkah bubble sort dihitung sekali
  const steps = (() => {
    const a = [...Array(18).keys()].map(i => i + 1).sort((x, y) => rnd(x) - rnd(y)), out = [{ a: [...a], i: -1 }];
    for (let n = a.length; n > 1; n--) for (let i = 0; i < n - 1; i++) {
      if (a[i] > a[i + 1]) [a[i], a[i + 1]] = [a[i + 1], a[i]];
      out.push({ a: [...a], i });
    }
    return out;
  })();

  const all = {
    hujan(c, t) {
      bg(c, '#160d2e', '#3b2160');
      for (let i = 0; i < 38; i++) { c.globalAlpha = .16 + .3 * rnd(i + 5) * (.8 + .2 * Math.sin(t * .5 + i)); dot(c, rnd(i) * W, 210 + rnd(i + 90) * 330, 14 + rnd(i + 40) * 36, ['#ffb86b', '#c58bff', '#7cc7ff', '#ff7ea8'][i % 4]); }
      c.globalAlpha = 1;
      for (let i = 0; i < 90; i++) { const y = mod(rnd(i) * H + t * (120 + rnd(i + 3) * 260), H + 80) - 40, x = rnd(i + 200) * W; line(c, x, y, x - 2, y + 16 + rnd(i) * 26, 'rgba(225,215,255,.45)', 2); }
      c.fillStyle = '#0c0719'; c.fillRect(W / 2 - 8, 0, 16, H); c.fillRect(0, H - 26, W, 26);
    },
    bandul(c, t) {
      bg(c, '#f3ecff', '#d9c7fb'); c.fillStyle = '#3a1a78'; c.fillRect(120, 50, 720, 12);
      for (let i = 0; i < 15; i++) { const x0 = 165 + i * 45, L = 370 - i * 13, a = .3 * Math.cos(TAU * (25 + i) / 60 * t), x = x0 + Math.sin(a) * L, y = 62 + Math.cos(a) * L; line(c, x0, 62, x, y, '#8a6cc4', 2); dot(c, x, y, 17, `hsl(${255 + i * 5} 70% ${38 + i * 1.8}%)`); }
    },
    fajar(c, t) {
      const k = Math.min(1, (t % 180) / 150);
      bg(c, rgb([24, 14, 58], [150, 185, 245], k), rgb([92, 40, 110], [255, 214, 170], k));
      dot(c, 620, mix(470, 130, k), 54, rgb([255, 120, 90], [255, 240, 190], k));
      for (let r = 0; r < 7; r++) { c.fillStyle = rgb([70 - r * 9, 38 - r * 4, 104 - r * 11], [150 - r * 17, 125 - r * 13, 190 - r * 17], k); c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 16) c.lineTo(x, 250 + r * 42 + Math.sin(x * .006 * (1 + r * .13) + r * 2.1) * 34 + Math.sin(x * .017 + r * 5) * 11); c.lineTo(W, H); c.fill(); }
    },
    urut(c, t) {
      bg(c, '#1b1035', '#1b1035'); const s = steps[Math.min(steps.length - 1, Math.floor((t % 90) * 2))], done = s === steps[steps.length - 1];
      s.a.forEach((v, i) => { const h = v * 22, on = !done && (i === s.i || i === s.i + 1); c.fillStyle = done ? '#7ce0b3' : on ? '#ffc861' : '#9366f0'; c.fillRect(78 + i * 45, 480 - h, 35, h); });
    },
    kereta(c, t) {
      bg(c, '#1d1240', '#7a3f8f'); dot(c, 760, 100, 38, '#ffe9bd');
      for (let i = 0; i < 16; i++) { const h = 130 + rnd(i) * 190, x = i * 62 - 10; c.fillStyle = '#24154a'; c.fillRect(x, 420 - h, 56, h); for (let a = 0; a < 3; a++) for (let b = 0; b < h / 30 - 1; b++) if (rnd(i * 50 + a * 7 + b) > .5) { c.fillStyle = '#ffcf7a'; c.fillRect(x + 8 + a * 15, 432 - h + b * 28, 8, 12); } }
      c.fillStyle = '#120a28'; c.fillRect(0, 420, W, 120); c.fillStyle = '#4c3380'; c.fillRect(0, 440, W, 7);
      const x0 = mod(t * 170, 2300) - 1150;
      for (let i = 0; i < 5; i++) { const x = x0 + i * 222; c.fillStyle = '#e9ddff'; c.beginPath(); c.roundRect(x, 340, 214, 92, 14); c.fill(); c.fillStyle = '#7c3aed'; c.fillRect(x, 402, 214, 12); c.fillStyle = '#ffc861'; for (let j = 0; j < 4; j++) c.fillRect(x + 18 + j * 48, 358, 34, 28); }
    },
    napas(c, t) {
      bg(c, '#efe6ff', '#cdb5fa'); const p = Math.floor(t / 4) % 4, f = (t % 4) / 4, e = f * f * (3 - 2 * f);
      dot(c, W / 2, H / 2, 70 + 75 * [e, 1, 1 - e, 0][p], '#a27bf0');
      const L = 420, x = W / 2 - L / 2, y = H / 2 - L / 2; c.strokeStyle = '#5b21b6'; c.lineWidth = 6; c.strokeRect(x, y, L, L);
      const q = [[x, y + L - f * L], [x + f * L, y], [x + L, y + f * L], [x + L - f * L, y + L]][p]; dot(c, q[0], q[1], 17, '#ff8a4c');
      text(c, ['Tarik', 'Tahan', 'Buang', 'Tahan'][p], W / 2, H / 2 + 2, 38, '#26104f'); text(c, String(4 - Math.floor(t % 4)), W / 2, H / 2 + 42, 30, '#26104f');
    },
    orbit(c, t) {
      bg(c, '#0e0820', '#1d1040'); for (let i = 0; i < 90; i++) dot(c, rnd(i) * W, rnd(i + 300) * H, rnd(i + 9) * 1.8, '#cbb8ff');
      dot(c, W / 2, H / 2, 36, '#ffc861');
      [[80, 8, '#ff9b7a'], [130, 13, '#c79bff'], [185, 16, '#7cc7ff'], [245, 11, '#7ce0b3']].forEach(([r, s, f], i) => { c.strokeStyle = '#4c3a7d'; c.lineWidth = 1.5; c.beginPath(); c.arc(W / 2, H / 2, r, 0, TAU); c.stroke(); const a = i * 1.7 + t * 1.6 * Math.pow(80 / r, 1.5); dot(c, W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r, s, f); });
    },
    ombak(c, t) {
      bg(c, '#5b2a86', '#ffb27d'); dot(c, 330, 250, 66, '#ffe3b0');
      for (let r = 0; r < 6; r++) { c.fillStyle = ['#9a62c9', '#8250bb', '#6a3fab', '#533097', '#3d2280', '#291662'][r]; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 12) c.lineTo(x, 275 + r * 45 + Math.sin(x * .011 + t * (.5 + r * .12) + r) * (8 + r * 3) + Math.sin(x * .023 - t * .4) * 5); c.lineTo(W, H); c.fill(); }
    },
    fourier(c, t) {
      bg(c, '#f8f4ff', '#e6d9ff'); const f = (a) => { let x = 240, y = 270; const pts = [[x, y]]; for (let n = 1; n < 10; n += 2) { x += Math.cos(n * a) * 130 / n; y += Math.sin(n * a) * 130 / n; pts.push([x, y]); } return pts; };
      const w = 1.4, p = f(t * w); p.slice(0, -1).forEach(([x, y], i) => { c.strokeStyle = '#b89af0'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 130 / (i * 2 + 1), 0, TAU); c.stroke(); line(c, x, y, p[i + 1][0], p[i + 1][1], '#5b21b6', 3); });
      const e = p[p.length - 1]; line(c, e[0], e[1], 460, e[1], '#ff8a4c', 2); c.strokeStyle = '#5b21b6'; c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); for (let x = 0; x < 440; x += 2) { const q = f((t - x / 70) * w)[5]; c.lineTo(460 + x, q[1]); } c.stroke(); dot(c, e[0], e[1], 8, '#ff8a4c');
    },
    api(c, t) {
      bg(c, '#0f0a24', '#35194f'); for (let i = 0; i < 70; i++) { c.globalAlpha = .5 + .5 * Math.sin(t + i); dot(c, rnd(i) * W, rnd(i + 60) * 260, 1.5, '#fff'); } c.globalAlpha = 1;
      c.fillStyle = '#150c2b'; for (let i = 0; i < 15; i++) { const x = i * 70 - 10, h = 120 + rnd(i) * 130; c.beginPath(); c.moveTo(x, 430); c.lineTo(x + 45, 430 - h); c.lineTo(x + 90, 430); c.fill(); } c.fillRect(0, 428, W, 112);
      c.globalAlpha = .13; dot(c, W / 2, 400, 210 + Math.sin(t * 5) * 8, '#ff9b4a'); c.globalAlpha = 1;
      [['#ff6b3d', 1], ['#ffa63d', .7], ['#ffe08a', .4]].forEach(([f, s], j) => { c.fillStyle = f; c.beginPath(); c.moveTo(W / 2 - 80 * s, 450); c.quadraticCurveTo(W / 2 - 95 * s, 350, W / 2 + Math.sin(t * 4 + j) * 22, 450 - (225 + Math.sin(t * 7 + j) * 20) * s); c.quadraticCurveTo(W / 2 + 95 * s, 350, W / 2 + 80 * s, 450); c.fill(); });
      c.lineCap = 'round'; line(c, 380, 470, 580, 440, '#6b4030', 24); line(c, 380, 440, 580, 470, '#7d4c38', 24); c.lineCap = 'butt';
      for (let i = 0; i < 16; i++) { const k = mod(t * .35 + rnd(i), 1); c.globalAlpha = 1 - k; dot(c, W / 2 + (rnd(i + 20) - .5) * 200 * k, 380 - k * 320, 3, '#ffc861'); } c.globalAlpha = 1;
    },
    ikan(c, t) {
      bg(c, '#6fc3d9', '#3a5fae'); c.fillStyle = '#e8d3a2'; c.fillRect(0, 485, W, 55); c.lineCap = 'round';
      for (let i = 0; i < 13; i++) { const x = 30 + i * 76, h = 80 + rnd(i) * 150; c.strokeStyle = i % 2 ? '#2f8f73' : '#46ab7c'; c.lineWidth = 12; c.beginPath(); c.moveTo(x, 495); c.quadraticCurveTo(x + Math.sin(t + i) * 26, 495 - h / 2, x + Math.sin(t * .8 + i) * 38, 495 - h); c.stroke(); } c.lineCap = 'butt';
      for (let i = 0; i < 8; i++) { const d = i % 2 ? 1 : -1, x = mod(rnd(i) * 1100 + d * t * (32 + rnd(i + 4) * 42), 1100) - 70, y = 80 + i * 46 + Math.sin(t + i) * 14, s = 26 + rnd(i + 8) * 18, f = ['#ff8a4c', '#8b4df0', '#ffd15c', '#f7f2ff'][i % 4]; c.fillStyle = f; c.beginPath(); c.ellipse(x, y, s, s * .58, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - d * s * .8, y); c.lineTo(x - d * s * 1.6, y - s * .5 + Math.sin(t * 8 + i) * 4); c.lineTo(x - d * s * 1.6, y + s * .5); c.fill(); dot(c, x + d * s * .55, y - 4, 3.5, '#1b1035'); }
      for (let i = 0; i < 18; i++) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.arc(rnd(i) * W + Math.sin(t + i) * 8, mod(-t * (30 + rnd(i) * 40) + rnd(i + 2) * H, H), 4 + rnd(i + 5) * 8, 0, TAU); c.stroke(); }
    },
    kopi(c, t) {
      bg(c, '#ffd9b8', '#e8b7dd'); c.fillStyle = '#6b3f8f'; c.fillRect(0, 420, W, 120);
      for (let i = 0; i < 5; i++) { c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 13; c.lineCap = 'round'; c.beginPath(); for (let y = 0; y < 150; y += 6) c.lineTo(400 + i * 36 + Math.sin(y * .035 - t * 1.5 + i) * (4 + y * .12), 235 - y); c.stroke(); } c.lineCap = 'butt';
      c.strokeStyle = '#f8f4ff'; c.lineWidth = 22; c.beginPath(); c.arc(595, 330, 46, 0, TAU); c.stroke(); c.fillStyle = '#f8f4ff'; c.beginPath(); c.roundRect(350, 250, 245, 185, [8, 8, 80, 80]); c.fill(); c.fillStyle = '#4a2730'; c.beginPath(); c.ellipse(472, 254, 112, 13, 0, 0, TAU); c.fill(); c.fillStyle = '#d9c7fb'; c.beginPath(); c.ellipse(472, 440, 180, 15, 0, 0, TAU); c.fill();
    }
  };
  return { draw(cv, name, t) { const c = cv.getContext('2d'); c.save(); c.scale(cv.width / W, cv.height / H); all[name](c, t); c.restore(); } };
})();

// Pemutar tunggal untuk video unggahan (<video>) dan animasi demo (<canvas>).
const fmt = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), d = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${d}` : `${m}:${d}`; };

function createPlayer(box, v, { start = 0, bab = [], onTime, onEnd }) {
  box.innerHTML = `<div class="layar"></div><div class="kontrol">
    <button data-p="main" class="pmain">Putar</button>
    <div class="geser"><input type="range" min="0" step="0.1" value="0" aria-label="Posisi video"><div class="tanda"></div></div>
    <span class="waktu"></span>
    ${v.scene ? '' : '<button data-p="suara">Bisukan</button>'}
    <select aria-label="Kecepatan putar">${[.5, 1, 1.25, 1.5, 2].map(r => `<option value="${r}"${r === 1 ? ' selected' : ''}>${r}x</option>`).join('')}</select>
    <button data-p="penuh">Layar penuh</button></div>`;
  const layar = box.querySelector('.layar'), bar = box.querySelector('input'), wkt = box.querySelector('.waktu'), main = box.querySelector('.pmain');
  const babAt = t => bab.findLast(b => b[0] <= t + .05);
  const tanda = () => { box.querySelector('.tanda').innerHTML = dur ? bab.filter(b => b[0] > 0 && b[0] < dur).map(b => `<i style="left:${b[0] / dur * 100}%"></i>`).join('') : ''; };
  let dur = v.dur, raf = 0, dead = false, url, m;

  if (v.scene) {
    const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', v.title); layar.append(cv);
    let t = 0, on = false, last = 0;
    const paint = () => SCENES.draw(cv, v.scene, t);
    const loop = now => { if (!on || dead) return; t = Math.min(dur, t + Math.min(.25, (now - last) / 1000) * m.playbackRate); last = now; paint(); sync(); if (t >= dur) { on = false; sync(); onEnd(); } else raf = requestAnimationFrame(loop); };
    m = { playbackRate: 1, get currentTime() { return t; }, set currentTime(x) { t = x; paint(); }, get paused() { return !on; },
      play() { if (on) return; if (t >= dur) t = 0; on = true; last = performance.now(); raf = requestAnimationFrame(loop); sync(); }, pause() { on = false; cancelAnimationFrame(raf); sync(); } };
  } else {
    m = document.createElement('video'); m.playsInline = true; url = URL.createObjectURL(v.blob); m.src = url; layar.append(m);
    m.onloadedmetadata = () => { if (isFinite(m.duration)) dur = m.duration; tanda(); seek(start); };
    m.ontimeupdate = m.onplay = m.onpause = () => sync();
    m.onended = () => onEnd();
    m.onerror = () => { if (!dead) layar.innerHTML = '<p class="gagal">Browser ini tidak bisa memutar format videonya.</p>'; };
  }
  function sync() {
    if (dead) return;
    bar.max = dur || 1; bar.value = m.currentTime; bar.style.setProperty('--p', (dur ? m.currentTime / dur * 100 : 0) + '%');
    const b = babAt(m.currentTime); bar.setAttribute('aria-valuetext', fmt(m.currentTime) + (b ? `, ${b[1]}` : '')); wkt.textContent = `${fmt(m.currentTime)} / ${fmt(dur)}`;
    main.textContent = m.paused ? 'Putar' : 'Jeda'; box.classList.toggle('jalan', !m.paused); onTime(m.currentTime);
  }
  const seek = x => { m.currentTime = Math.min(dur || 0, Math.max(0, x)); sync(); };
  const play = () => { const p = m.play(); if (p) p.catch(() => sync()); };
  const toggle = () => m.paused ? play() : m.pause();
  const penuh = () => document.fullscreenElement ? document.exitFullscreen() : box.requestFullscreen?.();
  layar.onclick = toggle; main.onclick = toggle; bar.oninput = () => seek(+bar.value);
  box.querySelector('select').onchange = e => { m.playbackRate = +e.target.value; };
  box.querySelector('[data-p=penuh]').onclick = penuh;
  const su = box.querySelector('[data-p=suara]'); if (su) su.onclick = () => { m.muted = !m.muted; su.textContent = m.muted ? 'Bunyikan' : 'Bisukan'; };
  tanda(); seek(start);
  return { setBab(b) { bab = b; tanda(); sync(); }, play, seek, toggle, penuh, pause: () => m.pause(), get time() { return m.currentTime; }, destroy() { m.pause(); dead = true; cancelAnimationFrame(raf); if (url) { m.removeAttribute('src'); m.load(); URL.revokeObjectURL(url); } } };
}

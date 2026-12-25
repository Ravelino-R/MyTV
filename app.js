const $ = s => document.querySelector(s), isi = $('#isi');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Kunci penyimpanan memakai nama lama proyek. Jangan diganti: data pengguna yang sudah ada tersimpan di sana.
const KUNCI = 'mytube-v1', K_KOM = 'mytube-komentar';

/* ---------- Data ---------- */
const S = { theme: '' }, kunciS = () => AK.aktif ? `${KUNCI}:${AK.aktif}` : KUNCI; // tamu memakai kunci tanpa akhiran
function muat() {
  const t = S.theme; Object.assign(S, { liked: [], later: [], subs: [], hist: [], notes: {}, comments: {}, lists: [], bab: {} });
  try { Object.assign(S, JSON.parse(localStorage.getItem(kunciS())) || {}); } catch { /* data rusak: mulai dari kosong */ }
  if (t) S.theme = t;
}
muat();
// Komentar dipakai bersama oleh semua akun di browser ini. u = id akun penulis.
let KOM = {};
const bacaKom = () => { try { KOM = JSON.parse(localStorage.getItem(K_KOM)) || {}; } catch { KOM = {}; } };
const ubahKom = fn => { bacaKom(); fn(KOM); try { localStorage.setItem(K_KOM, JSON.stringify(KOM)); } catch { toast('Penyimpanan browser penuh. Komentar tidak tersimpan.'); } };
bacaKom();
const save = () => { try { localStorage.setItem(kunciS(), JSON.stringify(S)); } catch { toast('Penyimpanan browser penuh. Perubahan terakhir tidak tersimpan.'); } };
const flip = (arr, x) => { const i = arr.indexOf(x); if (i < 0) arr.unshift(x); else arr.splice(i, 1); save(); return i < 0; };

const buka = new Promise((ok, no) => { const r = indexedDB.open('mytube', 1); r.onupgradeneeded = () => r.result.createObjectStore('video', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
buka.catch(() => {});
const db = async (mode, fn) => { const tx = (await buka).transaction('video', mode), r = fn(tx.objectStore('video')); return new Promise((ok, no) => { tx.oncomplete = () => ok(r.result); tx.onabort = tx.onerror = () => no(tx.error); }); };

let saya = [], kategori = 'Semua', antrean = [], antreanNama = '', player = null, kini = null, fokus = false;
const milikku = () => saya.filter(v => v.owner && v.owner === AK.aktif), punyaku = v => !v.scene && !!v.owner && v.owner === AK.aktif;
const semua = () => [...saya, ...VIDEO_DEMO];
const cari = id => semua().find(v => v.id === id);
const angka = n => new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
const tgl = d => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const meta = v => v.scene ? `${angka(v.views)} tontonan, ${tgl(v.date)}` : `Diunggah ${tgl(v.date)}`;
const linkKanal = ch => `<a href="#/kanal/${encodeURIComponent(ch)}">${esc(ch)}</a>`;

function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3200); }

/* ---------- Komponen ---------- */
const thumb = v => v.scene ? `<canvas width="480" height="270" data-scene="${v.scene}" data-at="${v.dur * .37}"></canvas>` : `<img src="${v.thumb}" alt="">`;
function kartu(v) {
  const h = S.hist.find(x => x.id === v.id), p = h && v.dur ? Math.min(100, h.pos / v.dur * 100) : 0, nanti = S.later.includes(v.id);
  return `<article class="kartu"><a class="gbr" href="#/tonton/${v.id}" tabindex="-1" aria-hidden="true">${thumb(v)}<b>${fmt(v.dur)}</b>${p ? `<i style="width:${p}%"></i>` : ''}</a>
    <h3><a href="#/tonton/${v.id}">${esc(v.title)}</a></h3>
    <p>${linkKanal(v.ch)}</p><p class="muted">${meta(v)}</p>
    <button class="teks" data-act="nanti" data-id="${v.id}" aria-pressed="${nanti}">${nanti ? 'Tersimpan' : 'Tonton nanti'}</button><button class="teks" data-act="kePl" data-id="${v.id}">Playlist</button></article>`;
}
const gerbang = (j, s) => { isi.innerHTML = `<div class="kosong"><h2>${j}</h2><p>${s}</p><button class="solid" data-act="masuk">Masuk atau buat akun</button></div>`; };
const grid = a => `<div class="grid">${a.map(kartu).join('')}</div>`;
const kosong = (j, s) => `<div class="kosong"><h2>${j}</h2><p>${s}</p><a class="solid" href="#/">Jelajahi video</a></div>`;
const gambar = () => isi.querySelectorAll('canvas[data-scene]').forEach(c => SCENES.draw(c, c.dataset.scene, +c.dataset.at));

// Pratinjau bergerak saat kartu disorot
let prev = 0;
const tenang = matchMedia('(prefers-reduced-motion: reduce)');
isi.addEventListener('pointerover', e => {
  const a = e.target.closest('.gbr'), c = a?.querySelector('canvas'); if (!c || tenang.matches || a.contains(e.relatedTarget)) return;
  cancelAnimationFrame(prev); const t0 = performance.now(), go = n => { if (!c.isConnected || !a.matches(':hover')) return; SCENES.draw(c, c.dataset.scene, +c.dataset.at + (n - t0) / 1000); prev = requestAnimationFrame(go); }; prev = requestAnimationFrame(go);
});

/* ---------- Playlist ---------- */
const isiPl = l => l.ids.map(cari).filter(Boolean);
const total = a => fmt(a.reduce((s, v) => s + v.dur, 0));
const buatPl = (nama, ids = []) => { const l = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), nama, ids }; S.lists.unshift(l); save(); return l; };
function halPlaylist() {
  isi.innerHTML = `<div class="judul"><h1>Playlist</h1><form id="fPl" class="baris"><label class="sr" for="nPl">Nama playlist baru</label><input id="nPl" maxlength="60" placeholder="Nama playlist baru" required><button class="solid">Buat</button></form></div>` +
    (S.lists.length ? `<div class="grid">${S.lists.map(l => { const a = isiPl(l); return `<article class="kartu tumpuk"><a class="gbr" href="#/playlist/${l.id}" tabindex="-1" aria-hidden="true">${a[0] ? thumb(a[0]) : ''}<b>${a.length} video</b></a><h3><a href="#/playlist/${l.id}">${esc(l.nama)}</a></h3><p class="muted">${a.length ? `Total ${total(a)}` : 'Masih kosong'}</p></article>`; }).join('')}</div>` : '<div class="kosong"><h2>Belum ada playlist</h2><p>Beri nama di atas, atau tekan Playlist pada video mana pun.</p></div>');
  $('#fPl').onsubmit = e => { e.preventDefault(); const n = $('#nPl').value.trim(); if (n) location.hash = `#/playlist/${buatPl(n).id}`; };
}
function detailPl(id) {
  const l = S.lists.find(x => x.id === id); if (!l) { isi.innerHTML = kosong('Playlist tidak ditemukan', 'Mungkin playlist ini sudah dihapus.'); return; }
  const a = isiPl(l);
  isi.innerHTML = `<div class="judul"><div><h1>${esc(l.nama)}</h1><p class="muted">${a.length} video${a.length ? `, total ${total(a)}` : ''}</p></div>
    <div class="row">${a.length ? `<button class="solid" data-act="putarPl" data-l="${id}">Putar semua</button>` : ''}<button class="ghost" data-act="hapusPl" data-l="${id}">Hapus playlist</button></div></div>
    <details class="ubah"><summary>Ganti nama</summary><form id="fNama" class="baris"><label class="sr" for="nBaru">Nama playlist</label><input id="nBaru" maxlength="60" value="${esc(l.nama)}" required><button class="solid">Simpan</button></form></details>
    ${a.length ? `<ol class="urutan">${a.map((v, i) => `<li><a class="gbr" href="#/tonton/${v.id}" data-act="putarPl" data-l="${id}" data-id="${v.id}" tabindex="-1" aria-hidden="true">${thumb(v)}<b>${fmt(v.dur)}</b></a>
      <div><a href="#/tonton/${v.id}" data-act="putarPl" data-l="${id}" data-id="${v.id}"><strong>${esc(v.title)}</strong></a><p class="muted">${linkKanal(v.ch)}</p>
      <div class="row"><button class="teks" data-act="geserPl" data-l="${id}" data-id="${v.id}" data-d="-1"${i ? '' : ' disabled'}>Naik</button><button class="teks" data-act="geserPl" data-l="${id}" data-id="${v.id}" data-d="1"${i < a.length - 1 ? '' : ' disabled'}>Turun</button><button class="teks" data-act="keluarPl" data-l="${id}" data-id="${v.id}">Keluarkan</button></div></div></li>`).join('')}</ol>` : '<div class="kosong"><h2>Playlist ini masih kosong</h2><p>Tekan Playlist pada video yang ingin kamu masukkan.</p><a class="solid" href="#/">Jelajahi video</a></div>'}`;
  $('#fNama').onsubmit = e => { e.preventDefault(); const n = $('#nBaru').value.trim(); if (n) { l.nama = n; save(); rute(); } };
  return l.nama;
}
let plId = null;
function pilihan() {
  $('#plPilih').innerHTML = S.lists.map(l => `<label class="cek"><input type="checkbox" value="${l.id}"${l.ids.includes(plId) ? ' checked' : ''}><span>${esc(l.nama)}</span></label>`).join('') || '<p>Belum ada playlist. Buat yang pertama di bawah.</p>';
}
$('#plPilih').onchange = e => { const l = S.lists.find(x => x.id === e.target.value); l.ids = l.ids.filter(x => x !== plId); if (e.target.checked) l.ids.push(plId); save(); };
$('#fPlBaru').onsubmit = e => { e.preventDefault(); const n = e.target.nama.value.trim(); if (!n) return; buatPl(n, [plId]); e.target.reset(); pilihan(); };
$('#dlgPl').onclose = () => { if (location.hash.startsWith('#/playlist')) { const y = scrollY; rute(); scrollTo(0, y); } };

/* ---------- Bab ---------- */
const babDari = v => v.bab || [];
function bacaBab(teks, dur) { // tiap baris: "1:30 Judul bab"
  const a = teks.split('\n').map(s => s.trim()).filter(Boolean).map(s => {
    const m = s.match(/^(?:(\d+):)?(\d{1,2}):([0-5]\d)\s+(.+)$/); if (!m) throw new Error(`Baris “${s}” belum sesuai. Contoh yang benar: 1:30 Bagian kedua`);
    return [(+m[1] || 0) * 3600 + +m[2] * 60 + +m[3], m[4].slice(0, 80)];
  }).sort((x, y) => x[0] - y[0]);
  if (a.length && a[0][0] !== 0) throw new Error('Bab pertama harus mulai di 0:00.');
  if (a.some((b, i) => i && b[0] === a[i - 1][0])) throw new Error('Ada dua bab dengan waktu yang sama.');
  if (dur && a.some(b => b[0] >= dur)) throw new Error(`Ada bab yang melewati akhir video (${fmt(dur)}).`);
  return a;
}
let babKe = -1;
function gambarBab() {
  const a = babDari(kini); babKe = -1;
  $('#bab').innerHTML = (a.length ? `<h2>Bab</h2><ol>${a.map(b => `<li><button data-act="loncat" data-t="${b[0]}"><b>${fmt(b[0])}</b><span>${esc(b[1])}</span></button></li>`).join('')}</ol>` : '') +
    (!punyaku(kini) ? '' : `<details class="ubah"><summary>${a.length ? 'Ubah bab' : 'Tambah bab'}</summary><form id="fBab"><label for="tBab">Satu bab per baris, mulai dari 0:00</label><textarea id="tBab" rows="4" placeholder="0:00 Pembuka&#10;1:30 Bagian kedua">${esc(a.map(b => `${fmt(b[0])} ${b[1]}`).join('\n'))}</textarea><p class="err" role="alert"></p><button class="solid">Simpan bab</button></form></details>`);
  const f = $('#fBab'); if (f) f.onsubmit = async e => { e.preventDefault(); const v = kini, lama = v.bab; let b; try { b = bacaBab($('#tBab').value, kini.dur); } catch (x) { f.querySelector('.err').textContent = x.message; return; } v.bab = b; try { await db('readwrite', s => s.put(v)); } catch { v.bab = lama; toast('Bab gagal disimpan. Coba lagi.'); return; } if (kini !== v) return; gambarBab(); player.setBab(b); toast('Bab tersimpan.'); };
}
function sorotBab(t) {
  const n = babDari(kini).findLastIndex(b => b[0] <= t + .05); if (n === babKe) return; babKe = n;
  $('#bab').querySelectorAll('li button').forEach((b, i) => i === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
}

/* ---------- Halaman ---------- */
function beranda() {
  const list = semua().filter(v => kategori === 'Semua' || v.cat === kategori);
  isi.innerHTML = `<h1 class="sr">Beranda</h1><section class="atas" aria-label="Pilihan">${['bandul', 'fajar', 'api'].map(cari).map(u => `<a class="utama gbr" href="#/tonton/${u.id}">${thumb(u).replace('480', '960').replace('270', '540')}<span><strong>${esc(u.title)}</strong>${esc(u.ch)}, ${fmt(u.dur)}</span></a>`).join('')}</section>
    <div class="chips" role="group" aria-label="Kategori">${['Semua', ...KATEGORI].map(k => `<button data-act="kat" data-k="${k}" aria-pressed="${k === kategori}">${k}</button>`).join('')}</div>${grid(list)}`;
}
function daftar(judul, a, j, s, extra = '') { isi.innerHTML = a.length ? `<div class="judul"><h1>${judul}</h1>${extra}</div>${grid(a)}` : kosong(j, s); }

function tonton(id) {
  const v = cari(id); if (!v) return isi.innerHTML = kosong('Video tidak ditemukan', 'Mungkin video ini sudah dihapus dari browser.');
  if (antrean.length && !antrean.includes(id)) antrean = [];
  kini = v; const h = S.hist.find(x => x.id === id), pos = h && h.pos < v.dur - 3 ? h.pos : 0;
  const i = antrean.indexOf(id), lanjut = i >= 0 ? antrean.slice(i + 1).map(cari).filter(Boolean) : semua().filter(x => x !== v).sort((a, b) => (b.cat === v.cat) - (a.cat === v.cat) || (b.ch === v.ch) - (a.ch === v.ch)).slice(0, 6);
  isi.innerHTML = `<div class="nonton${fokus ? ' fokus' : ''}"><div class="kiri"><div class="pemutar" id="pem"></div>
    <h1>${esc(v.title)}</h1>
    <div class="aksi"><div><b>${linkKanal(v.ch)}</b><span class="muted">${meta(v)}</span></div>
      ${punyaku(v) ? '<button class="ghost" data-act="hapus">Hapus video</button>' : '<button class="solid" data-act="ikut"></button>'}
      <button class="ghost" data-act="suka"></button><button class="ghost" data-act="nanti" data-id="${v.id}"></button><button class="ghost" data-act="kePl" data-id="${v.id}">Playlist</button><button class="ghost" data-act="fokus"></button></div>
    <p class="desc">${esc(v.desc || 'Tanpa deskripsi.')}</p><section class="bab" id="bab"></section>
    <section class="komentar"><h2>Komentar</h2>${aku() ? '<form id="fKom"><label class="sr" for="kom">Tulis komentar</label><input id="kom" maxlength="500" placeholder="Tulis komentar" required><button class="solid">Kirim</button></form>' : '<button class="ghost ajak" data-act="masuk">Masuk untuk berkomentar</button>'}<ul id="lKom"></ul></section></div>
    <aside><section class="catatan"><h2>Catatan</h2><p>Tersimpan bersama detik videonya. Klik waktunya untuk kembali ke sana.</p>${aku() ? '<form id="fCat"><label class="sr" for="cat">Tulis catatan</label><input id="cat" maxlength="300" placeholder="Catat momen ini" required><button class="solid">Catat</button></form>' : '<button class="solid ajak" data-act="masuk">Masuk untuk mencatat</button>'}<ul id="lCat"></ul></section>
    <section class="lanjut"><h2>${i >= 0 ? esc(antreanNama) : 'Tonton berikutnya'}</h2>${lanjut.map(x => `<a href="#/tonton/${x.id}"><span class="gbr">${thumb(x)}<b>${fmt(x.dur)}</b></span><span><strong>${esc(x.title)}</strong><small>${esc(x.ch)}</small></span></a>`).join('') || '<p>Ini video terakhir di antrean.</p>'}</section></aside></div>`;
  let simpan = 0; gambarBab();
  const catat = t => { const r = { id, pos: t, at: Date.now() }; S.hist = [r, ...S.hist.filter(x => x.id !== id)].slice(0, 200); save(); };
  player = createPlayer($('#pem'), v, { start: pos, bab: babDari(v),
    onTime: t => { if (kini === v) sorotBab(t); if (player && Math.abs(t - simpan) > 2) { simpan = t; catat(t); } },
    onEnd: () => { catat(v.dur); const n = antrean[antrean.indexOf(id) + 1]; if (antrean.includes(id) && n) location.hash = `#/tonton/${n}`; else toast('Video selesai.'); } });
  catat(pos); player.play(); tombol(); komentar(); catatan();
  if (!aku()) return;
  $('#fKom').onsubmit = e => { e.preventDefault(); const s = $('#kom').value.trim(); if (!s) return; ubahKom(k => (k[id] ||= []).unshift({ s, at: Date.now(), u: AK.aktif })); e.target.reset(); komentar(); };
  $('#cat').onfocus = () => { $('#cat').dataset.t = player.time; };
  $('#fCat').onsubmit = e => { e.preventDefault(); const c = $('#cat'), s = c.value.trim(); if (!s) return; (S.notes[id] ||= []).push({ s, t: +(c.dataset.t || player.time) }); S.notes[id].sort((a, b) => a.t - b.t); save(); e.target.reset(); c.blur(); catatan(); };
}
function tombol() {
  const set = (a, on, x, y) => { const b = isi.querySelector(`.aksi [data-act=${a}]`); if (b) { b.textContent = on ? x : y; b.setAttribute('aria-pressed', on); } };
  set('ikut', S.subs.includes(kini.ch), 'Berlangganan', 'Langganan'); set('suka', S.liked.includes(kini.id), 'Disukai', 'Suka'); set('nanti', S.later.includes(kini.id), 'Tersimpan', 'Tonton nanti'); set('fokus', fokus, 'Keluar dari mode fokus', 'Mode fokus');
}
const komentar = () => { $('#lKom').innerHTML = (KOM[kini.id] || []).map(k => { const o = orang(k.u), ku = k.u && k.u === AK.aktif; return `<li>${avatar(o)}<div><b>${esc(o?.nama || 'Tamu')}</b> <small class="muted">${ku ? 'Kamu, ' : ''}${tgl(k.at)}</small><p>${esc(k.s)}</p>${ku ? `<button class="teks" data-act="hKom" data-at="${k.at}">Hapus</button>` : ''}</div></li>`; }).join('') || '<li class="muted">Belum ada komentar.</li>'; };
const catatan = () => { $('#lCat').innerHTML = (S.notes[kini.id] || []).map((k, i) => `<li><button class="cap" data-act="loncat" data-t="${k.t}">${fmt(k.t)}</button><span>${esc(k.s)}</span><button class="teks" data-act="hCat" data-i="${i}" aria-label="Hapus catatan ${fmt(k.t)}">Hapus</button></li>`).join(''); };

/* ---------- Navigasi ---------- */
const MENU = [['', 'Beranda'], ['langganan', 'Langganan'], ['riwayat', 'Riwayat'], ['nanti', 'Tonton nanti'], ['suka', 'Disukai'], ['playlist', 'Playlist'], ['saya', 'Video saya']];
function rute() {
  player?.destroy(); player = null; kini = null;
  const [, r = '', raw = ''] = location.hash.split('/'); let arg = raw; try { arg = decodeURIComponent(raw); } catch { /* alamat rusak: pakai apa adanya */ }
  if (r !== 'tonton') antrean = [];
  if (r !== 'cari') $('#q').value = '';
  $('#tabs').innerHTML = MENU.map(([k, n]) => `<a href="#/${k}"${k === r ? ' aria-current="page"' : ''}>${n}</a>`).join('');
  const pilih = ids => ids.map(cari).filter(Boolean); let j = MENU.find(m => m[0] === r)?.[1];
  const pintu = { langganan: 'mengumpulkan kanal favoritmu', nanti: 'menyimpan video untuk ditonton nanti', suka: 'mengumpulkan video yang kamu sukai', playlist: 'membuat playlist', saya: 'mengunggah dan mengelola videomu' }[r];
  if (pintu && !aku()) gerbang(j, `Masuk untuk ${pintu}.`);
  else if (r === 'akun') { halAkun(); j = 'Akun'; }
  else if (r === 'tonton') { tonton(arg); j = kini?.title; }
  else if (r === 'langganan') daftar('Langganan', semua().filter(v => S.subs.includes(v.ch)), 'Belum berlangganan', 'Tekan Langganan di bawah video untuk mengumpulkan kanalnya di sini.');
  else if (r === 'riwayat') daftar('Riwayat', pilih(S.hist.map(h => h.id)), 'Riwayat masih kosong', 'Video yang kamu tonton akan muncul di sini, lengkap dengan posisi terakhirnya.', '<button class="ghost" data-act="bersih">Hapus riwayat</button>');
  else if (r === 'nanti') daftar('Tonton nanti', pilih(S.later), 'Belum ada yang disimpan', 'Tekan Tonton nanti pada video mana pun.');
  else if (r === 'suka') daftar('Disukai', pilih(S.liked), 'Belum ada yang disukai', 'Video yang kamu sukai akan terkumpul di sini.');
  else if (r === 'playlist') { if (arg) j = detailPl(arg) || j; else halPlaylist(); }
  else if (r === 'saya') daftar('Video saya', milikku(), 'Belum ada video', 'Tekan Unggah di atas untuk menambahkan video pertamamu.');
  else if (r === 'kanal') { daftar(esc(arg), semua().filter(v => v.ch === arg), 'Kanal tidak ditemukan', 'Kanal ini belum punya video.'); j = arg; }
  else if (r === 'cari') { const q = arg.toLowerCase(); daftar(`Hasil untuk “${esc(arg)}”`, semua().filter(v => `${v.title} ${v.ch} ${v.cat} ${v.desc}`.toLowerCase().includes(q)), 'Tidak ada hasil', `Tidak ada video yang cocok dengan “${esc(arg)}”. Coba kata yang lebih pendek.`); $('#q').value = arg; j = arg; }
  else beranda();
  document.title = j && j !== 'Beranda' ? `${j} | MyTV` : 'MyTV'; gambar(); scrollTo(0, 0);
}
function tema(x) { S.theme = x; document.documentElement.dataset.theme = x; const n = x === 'gelap' ? 'Mode terang' : 'Mode gelap', b = $('#tema'); b.title = n; b.setAttribute('aria-label', n); b.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${x === 'gelap' ? '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>' : '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" stroke-linejoin="round"/>'}</svg>`; }

// Aksi yang hanya untuk pengguna yang sudah masuk
const PERLU = { unggah: 'Masuk untuk mengunggah video.', nanti: 'Masuk untuk menyimpan video.', suka: 'Masuk untuk menyukai video.', ikut: 'Masuk untuk berlangganan.', kePl: 'Masuk untuk memakai playlist.' };
const AKSI = {
  masuk() { mintaMasuk(); }, tukar() { modeDaftar = !modeDaftar; aturMode(); }, tutupAkun() { $('#dlgAkun').close(); },
  keluar() { location.hash = '#/'; ganti(''); toast('Kamu sudah keluar.'); },
  tema() { tema(S.theme === 'gelap' ? 'terang' : 'gelap'); save(); },
  unggah() { $('#formUnggah').reset(); $('#errUnggah').textContent = ''; player?.pause(); $('#dlg').showModal(); },
  tutup() { $('#dlg').close(); },
  kat(b) { kategori = b.dataset.k; isi.querySelectorAll('.chips button').forEach(x => x.setAttribute('aria-pressed', x === b)); isi.querySelector('.grid').outerHTML = grid(semua().filter(v => kategori === 'Semua' || v.cat === kategori)); gambar(); },
  nanti(b) { const on = flip(S.later, b.dataset.id); b.textContent = on ? 'Tersimpan' : 'Tonton nanti'; b.setAttribute('aria-pressed', on); },
  kePl(b) { plId = b.dataset.id; $('#plVideo').textContent = cari(plId).title; $('#fPlBaru').reset(); pilihan(); $('#dlgPl').showModal(); }, tutupPl() { $('#dlgPl').close(); },
  putarPl(b) { const l = S.lists.find(x => x.id === b.dataset.l); antrean = isiPl(l).map(v => v.id); antreanNama = l.nama; location.hash = `#/tonton/${b.dataset.id || antrean[0]}`; },
  geserPl(b) { // tukar dengan tetangga yang terlihat
    const l = S.lists.find(x => x.id === b.dataset.l), a = isiPl(l).map(v => v.id), i = a.indexOf(b.dataset.id), n = i + +b.dataset.d; [a[i], a[n]] = [a[n], a[i]]; l.ids = a; save(); const y = scrollY; rute(); scrollTo(0, y);
    const q = d => isi.querySelector(`[data-act=geserPl][data-id="${b.dataset.id}"][data-d="${d}"]:not(:disabled)`); (q(b.dataset.d) || q(-b.dataset.d))?.focus({ preventScroll: true }); },
  keluarPl(b) { const l = S.lists.find(x => x.id === b.dataset.l); l.ids = l.ids.filter(x => x !== b.dataset.id); save(); const y = scrollY; rute(); scrollTo(0, y); },
  hapusPl(b) { const l = S.lists.find(x => x.id === b.dataset.l); if (confirm(`Hapus playlist “${l.nama}”? Videonya tetap ada.`)) { S.lists = S.lists.filter(x => x !== l); save(); location.hash = '#/playlist'; } },
  suka() { flip(S.liked, kini.id); tombol(); }, ikut() { flip(S.subs, kini.ch); tombol(); },
  fokus() { fokus = !fokus; isi.querySelector('.nonton').classList.toggle('fokus', fokus); tombol(); },
  loncat(b) { player.seek(+b.dataset.t); player.play(); },
  hCat(b) { S.notes[kini.id].splice(+b.dataset.i, 1); save(); catatan(); }, hKom(b) { const id = kini.id; ubahKom(k => { k[id] = (k[id] || []).filter(x => !(x.u === AK.aktif && x.at === +b.dataset.at)); }); komentar(); },
  bersih() { if (confirm('Hapus seluruh riwayat tontonan?')) { S.hist = []; save(); rute(); } },
  async hapus() { const v = kini; if (!confirm(`Hapus “${v.title}” dari browser ini? Tindakan ini tidak bisa dibatalkan.`)) return;
    try { await db('readwrite', s => s.delete(v.id)); } catch { return toast('Video gagal dihapus. Coba lagi.'); }
    saya = saya.filter(x => x !== v); S.liked = S.liked.filter(x => x !== v.id); S.later = S.later.filter(x => x !== v.id); location.hash = '#/saya';
    player?.destroy(); player = null; S.hist = S.hist.filter(x => x.id !== v.id); delete S.notes[v.id]; ubahKom(k => { delete k[v.id]; }); S.lists.forEach(l => { l.ids = l.ids.filter(x => x !== v.id); }); save(); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
  if (PERLU[a] && !aku()) mintaMasuk(PERLU[a], a === 'unggah' || a === 'kePl' ? () => AKSI[a](b) : null); else AKSI[a](b); });
$('#cari').onsubmit = e => { e.preventDefault(); const q = $('#q').value.trim(); if (q) location.hash = `#/cari/${encodeURIComponent(q)}`; };
document.addEventListener('keydown', e => {
  if (!player || e.ctrlKey || e.metaKey || e.altKey || $('dialog[open]') || e.target.closest('input,textarea,select,button,a')) return;
  const f = { ' ': player.toggle, ArrowLeft: () => player.seek(player.time - 5), ArrowRight: () => player.seek(player.time + 5), f: player.penuh }[e.key]; if (f) { e.preventDefault(); f(); }
});

/* ---------- Unggah ---------- */
$('#formUnggah [name=cat]').innerHTML = KATEGORI.map(k => `<option>${k}</option>`).join('');
$('#formUnggah [name=file]').onchange = e => { const t = $('#formUnggah [name=title]'), f = e.target.files[0]; if (f && !t.value) t.value = f.name.replace(/\.[^.]+$/, '').slice(0, 100); };
function baca(file) { // ambil durasi dan satu gambar sampul
  return new Promise((ok, no) => {
    const v = document.createElement('video'), u = URL.createObjectURL(file), end = (f, x) => { clearTimeout(tm); URL.revokeObjectURL(u); f(x); }, tm = setTimeout(() => end(no), 15000);
    v.muted = true; v.preload = 'auto'; v.onerror = () => end(no);
    v.onloadeddata = () => { v.currentTime = isFinite(v.duration) ? Math.min(1, v.duration / 3) : .1; };
    v.onseeked = () => { const c = document.createElement('canvas'); c.width = 480; c.height = 270; const k = Math.max(480 / v.videoWidth, 270 / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k; c.getContext('2d').drawImage(v, (480 - w) / 2, (270 - h) / 2, w, h); end(ok, { dur: isFinite(v.duration) ? v.duration : 0, thumb: c.toDataURL('image/jpeg', .8) }); };
    v.src = u;
  });
}
$('#formUnggah').onsubmit = async e => {
  e.preventDefault(); const d = new FormData(e.target), file = d.get('file'), err = $('#errUnggah'), b = $('#simpan'), title = d.get('title').trim(); err.textContent = '';
  if (!title) return err.textContent = 'Judul belum diisi.';
  b.disabled = true; b.textContent = 'Menyimpan';
  try {
    let info; try { info = await baca(file); } catch { throw new Error('File ini tidak bisa dibaca sebagai video. Coba format MP4 atau WebM.'); }
    const v = { id: 'u' + Date.now().toString(36), title, desc: d.get('desc').trim(), cat: d.get('cat'), ch: aku().nama, owner: AK.aktif, date: new Date().toISOString(), blob: file, ...info };
    try { await db('readwrite', s => s.add(v)); } catch { throw new Error('Video gagal disimpan. Ruang penyimpanan browser mungkin tidak cukup.'); }
    saya.unshift(v); $('#dlg').close(); location.hash = `#/tonton/${v.id}`;
  } catch (x) { err.textContent = x.message; } finally { b.disabled = false; b.textContent = 'Simpan video'; }
};

/* ---------- Mulai ---------- */
// Versi lama menyimpan komentar dan bab di data pribadi. Pindahkan sekali saja.
if (Object.keys(S.comments).length) { ubahKom(k => { for (const id in S.comments) k[id] = [...S.comments[id].map(x => ({ ...x, u: AK.aktif })), ...(k[id] || [])]; }); S.comments = {}; save(); }
siapAkun();
tema(S.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang'));
addEventListener('hashchange', rute);
db('readonly', s => s.getAll()).then(a => { saya = a.sort((x, y) => y.date.localeCompare(x.date)); namaKanal(); const lama = saya.filter(v => !v.bab && S.bab[v.id]); lama.forEach(v => { v.bab = S.bab[v.id]; }); if (lama.length) return db('readwrite', s => { lama.forEach(v => s.put(v)); return {}; }); }).catch(() => toast('Video unggahan tidak bisa dibuka di mode browser ini.')).finally(rute);

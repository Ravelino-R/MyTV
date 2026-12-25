// Akun lokal: memisahkan data antar pengguna di satu browser, bukan pengaman sungguhan.
// Siapa pun yang bisa membuka alat pengembang browser ini tetap bisa membaca datanya.
const K_AKUN = 'mytube-akun', WARNA = ['#6d28d9', '#a21caf', '#be185d', '#b45309', '#047857', '#1d4ed8'];
const AK = { users: [], aktif: '' };
try { Object.assign(AK, JSON.parse(localStorage.getItem(K_AKUN)) || {}); } catch { /* data rusak: mulai sebagai tamu */ }
const simpanAkun = () => localStorage.setItem(K_AKUN, JSON.stringify(AK));
const orang = id => AK.users.find(u => u.id === id);
const aku = () => orang(AK.aktif);
const avatar = u => `<span class="ava" style="background:${WARNA[u?.warna] || '#665980'}" aria-hidden="true">${esc((u?.nama || 'T')[0].toUpperCase())}</span>`;

async function acak(sandi, garam) {
  const kunci = await crypto.subtle.importKey('raw', new TextEncoder().encode(sandi), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(garam), iterations: 210000 }, kunci, 256);
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const cocok = async (u, sandi) => await acak(sandi, u.garam) === u.hash;
async function sandiBaru(u, sandi) { const g = crypto.randomUUID(); u.hash = await acak(sandi, g); u.garam = g; }
function cekNama(nama, id) {
  if (nama.length < 2) throw new Error('Nama kanal minimal 2 huruf.');
  const n = nama.toLowerCase();
  if (AK.users.some(u => u.id !== id && u.nama.toLowerCase() === n) || VIDEO_DEMO.some(v => v.ch.toLowerCase() === n)) throw new Error('Nama kanal itu sudah dipakai.');
}

// Pindah akun tanpa kehilangan posisi video yang sedang ditonton
function ganti(id) {
  const t = player?.time, v = kini?.id; player?.destroy(); player = null;
  AK.aktif = id; simpanAkun(); muat(); namaKanal(); kepala(); rute();
  if (v && kini?.id === v && t) player.seek(t);
}
const namaKanal = () => saya.forEach(v => { const o = orang(v.owner); if (o) v.ch = o.nama; });
function kepala() { const u = aku(); $('#akun').innerHTML = u ? `<a class="keAkun" href="#/akun" aria-label="Akun ${esc(u.nama)}">${avatar(u)}</a>` : '<button class="ghost" data-act="masuk">Masuk</button>'; }

let modeDaftar = false, setelah = null;
function mintaMasuk(pesan = '', lanjut = null, daftar = !AK.users.length) {
  player?.pause(); setelah = lanjut; modeDaftar = daftar; $('#fMasuk').reset(); $('#pesanMasuk').textContent = pesan; aturMode(); if (!$('#dlgAkun').open) $('#dlgAkun').showModal(); $('#fMasuk').user.focus();
}
function aturMode() {
  const f = $('#fMasuk'), d = modeDaftar; $('#errMasuk').textContent = '';
  $('#dlgAkunT').textContent = d ? 'Buat akun' : 'Masuk'; $('#kirimMasuk').textContent = d ? 'Buat akun' : 'Masuk'; $('#tukar').textContent = d ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Buat akun';
  f.nama.closest('label').hidden = !d; f.nama.required = d; $('#infoDaftar').hidden = !d; f.sandi.autocomplete = d ? 'new-password' : 'current-password'; if (d) f.sandi.minLength = 8; else f.sandi.removeAttribute('minlength');
}
async function buatAkun(user, nama, sandi) {
  if (!/^[a-z0-9_.]{3,20}$/.test(user)) throw new Error('Nama pengguna harus 3 sampai 20 karakter: huruf, angka, titik, atau garis bawah.');
  if (AK.users.some(u => u.user === user)) throw new Error('Nama pengguna itu sudah dipakai.');
  cekNama(nama); if (sandi.length < 8) throw new Error('Kata sandi minimal 8 karakter.');
  const u = { id: 'a' + Date.now().toString(36), user, nama, warna: AK.users.length % WARNA.length }; await sandiBaru(u, sandi);
  if (!AK.users.length) { // akun pertama mewarisi data yang dibuat sebelum ada akun
    localStorage.setItem(`${KUNCI}:${u.id}`, JSON.stringify(S));
    const milik = saya.filter(v => !v.owner); milik.forEach(v => { v.owner = u.id; });
    if (milik.length) await db('readwrite', s => { milik.forEach(v => s.put(v)); return {}; });
    ubahKom(k => Object.values(k).flat().forEach(x => { x.u ||= u.id; }));
    localStorage.setItem(KUNCI, JSON.stringify({ theme: S.theme }));
  }
  AK.users.push(u); return u;
}
function halAkun() {
  const u = aku(); if (!u) return gerbang('Masuk ke akunmu', 'Kelola profil, kanal, dan kata sandimu di sini.');
  const n = (a, s) => `<li><b>${a}</b> ${s}</li>`;
  isi.innerHTML = `<div class="profil"><header>${avatar(u)}<div><h1>${esc(u.nama)}</h1><p class="muted">@${esc(u.user)}</p></div><button class="ghost" data-act="keluar">Keluar</button></header>
    <ul class="angka">${n(milikku().length, 'video')}${n(S.lists.length, 'playlist')}${n(S.subs.length, 'langganan')}${n(S.liked.length, 'disukai')}</ul>
    <form id="fProfil"><h2>Profil</h2><label>Nama kanal<input name="nama" maxlength="40" value="${esc(u.nama)}" required></label>
      <fieldset><legend>Warna avatar</legend>${WARNA.map((w, i) => `<label class="warna"><input type="radio" name="warna" value="${i}"${i === u.warna ? ' checked' : ''} aria-label="Warna ${i + 1}"><span style="background:${w}"></span></label>`).join('')}</fieldset>
      <p class="err" role="alert"></p><button class="solid">Simpan profil</button></form>
    <form id="fSandi"><h2>Ganti kata sandi</h2><input type="text" autocomplete="username" value="${esc(u.user)}" hidden><label>Kata sandi sekarang<input type="password" name="lama" autocomplete="current-password" required></label><label>Kata sandi baru<input type="password" name="baru" minlength="8" autocomplete="new-password" required></label><p class="err" role="alert"></p><button class="solid">Ganti kata sandi</button></form>
    <details class="ubah"><summary>Hapus akun</summary><form id="fHapus"><p>Profil, video unggahan, komentar, playlist, dan riwayat akun ini akan dihapus permanen.</p><label>Kata sandi<input type="password" name="sandi" autocomplete="current-password" required></label><p class="err" role="alert"></p><button class="ghost">Hapus akun ini</button></form></details></div>`;
  kirim('#fProfil', f => {
    const nama = f.nama.value.trim(), lama = u.nama; cekNama(nama, u.id); u.nama = nama; u.warna = +f.warna.value; simpanAkun();
    if (nama !== lama) { // langganan disimpan menurut nama kanal, jadi ikut diperbarui
      for (const o of AK.users) { const k = `${KUNCI}:${o.id}`; let d; try { d = JSON.parse(localStorage.getItem(k)); } catch { continue; } if (d?.subs?.includes(lama)) { d.subs = d.subs.map(x => x === lama ? nama : x); localStorage.setItem(k, JSON.stringify(d)); } }
      muat();
    }
    namaKanal(); kepala(); rute(); toast('Profil tersimpan.');
  });
  kirim('#fSandi', async f => { if (!await cocok(u, f.lama.value)) throw new Error('Kata sandi sekarang salah.'); await sandiBaru(u, f.baru.value); simpanAkun(); f.reset(); toast('Kata sandi sudah diganti.'); });
  kirim('#fHapus', async f => {
    if (!await cocok(u, f.sandi.value)) throw new Error('Kata sandi salah.');
    if (!confirm(`Hapus akun “${u.nama}” beserta semua datanya? Tindakan ini tidak bisa dibatalkan.`)) return;
    const m = milikku(); if (m.length) await db('readwrite', s => { m.forEach(v => s.delete(v.id)); return {}; });
    saya = saya.filter(v => v.owner !== u.id);
    ubahKom(k => { for (const id in k) k[id] = k[id].filter(x => x.u !== u.id); m.forEach(v => delete k[v.id]); });
    localStorage.removeItem(`${KUNCI}:${u.id}`); AK.users = AK.users.filter(x => x !== u); location.hash = '#/'; ganti(''); toast('Akun sudah dihapus.');
  });
}
// Pasang penangan formulir: tombol nonaktif selama proses, kesalahan tampil di dalam formulir
function kirim(sel, fn) {
  const f = $(sel), err = f.querySelector('.err'), b = f.querySelector('button.solid, button.ghost');
  f.onsubmit = async e => { e.preventDefault(); if (b.disabled) return; err.textContent = ''; b.disabled = true; try { await fn(f); } catch (x) { err.textContent = x.name === 'QuotaExceededError' ? 'Penyimpanan browser penuh.' : x.message; } finally { b.disabled = false; } };
}
function siapAkun() {
  kirim('#fMasuk', async f => {
    const user = f.user.value.trim().toLowerCase(), sandi = f.sandi.value; let u;
    if (modeDaftar) u = await buatAkun(user, f.nama.value.trim(), sandi);
    else { u = AK.users.find(x => x.user === user); if (!u || !await cocok(u, sandi)) throw new Error('Nama pengguna atau kata sandi salah.'); }
    const next = setelah; $('#dlgAkun').close(); f.reset(); ganti(u.id); toast(`Halo, ${u.nama}.`); next?.();
  });
  $('#dlgAkun').onclose = () => { setelah = null; };
  // Tab lain masuk atau keluar: samakan akun di tab ini
  addEventListener('storage', e => { if (e.key !== K_AKUN) return; let a = ''; try { a = JSON.parse(e.newValue)?.aktif || ''; } catch { /* anggap tamu */ } if (a !== AK.aktif) location.reload(); });
  kepala();
}

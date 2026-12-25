# MyTube

Situs berbagi video bertema ungu. HTML, CSS, dan JavaScript biasa, tanpa instalasi.

Jalankan dari folder ini, lalu buka http://localhost:4178:

    python -m http.server 4178 --bind 127.0.0.1

- `data.js`: daftar video bawaan
- `scenes.js`: animasi untuk video bawaan (tanpa suara)
- `player.js`: pemutar
- `akun.js`: akun lokal dan halaman profil
- `app.js`: halaman, penyimpanan, unggahan

Bab video bawaan diatur lewat `bab` di `data.js`. Bab video unggahan ditulis di halaman videonya, satu per baris (`1:30 Judul`), mulai dari `0:00`.

Akun: tamu bisa menonton dan punya riwayat. Fitur lain perlu masuk. Akun pertama mewarisi data yang dibuat sebelum ada akun. Kata sandi disimpan sebagai hash PBKDF2, tetapi akun ini hanya memisahkan data di satu browser dan bukan pengaman sungguhan.

Batasan: belum ada server. Unggahan, komentar, catatan, playlist, bab, dan riwayat hanya tersimpan di browser yang dipakai. Kanal dan jumlah tontonan bawaan adalah contoh.

# <img src="logo.svg" alt="" width="36"> MyTV

Situs berbagi video bertema ungu dengan desain dan video contoh buatan sendiri. HTML, CSS, dan JavaScript biasa, tanpa instalasi.

![Beranda MyTV dalam mode gelap](docs/gambar/beranda.png)

## Fitur

- Pemutar dengan bab, pengatur kecepatan, layar penuh, dan posisi terakhir yang diingat
- Playlist yang bisa diurutkan dan diputar berurutan
- Catatan yang tersimpan bersama detik videonya
- Unggah video dari komputer, tersimpan di browser
- Akun lokal dengan kanal, avatar, dan data terpisah
- Mode fokus, mode terang dan gelap, serta tampilan HP

![Halaman tonton dengan bab dalam mode terang](docs/gambar/tonton.png)

![Beranda dan halaman tonton di HP](docs/gambar/hp.png)

## Menjalankan

Jalankan dari folder ini, lalu buka http://localhost:4178:

    python -m http.server 4178 --bind 127.0.0.1

## Isi folder

- `data.js`: daftar video bawaan
- `scenes.js`: animasi untuk video bawaan (tanpa suara)
- `player.js`: pemutar
- `akun.js`: akun lokal dan halaman profil
- `app.js`: halaman, penyimpanan, unggahan

Bab video bawaan diatur lewat `bab` di `data.js`. Bab video unggahan ditulis di halaman videonya, satu per baris (`1:30 Judul`), mulai dari `0:00`.

Akun: tamu bisa menonton dan punya riwayat. Fitur lain perlu masuk. Akun pertama mewarisi data yang dibuat sebelum ada akun. Kata sandi disimpan sebagai hash PBKDF2, tetapi akun ini hanya memisahkan data di satu browser dan bukan pengaman sungguhan.

Batasan: belum ada server. Unggahan, komentar, catatan, playlist, bab, dan riwayat hanya tersimpan di browser yang dipakai. Kanal dan jumlah tontonan bawaan adalah contoh.

Made by [Ravelino Radissey](https://github.com/Ravelino-R)

TOMIZ REKBER PRO v2.2

FITUR PENGGUNA
- Menu tombol interaktif
- Buat permintaan transaksi dengan ID unik
- Lihat transaksi sendiri dan detail transaksi
- Permintaan pembatalan
- Kirim bukti foto dengan caption: bukti #ID
- Ajukan komplain
- Rating dan ulasan setelah transaksi selesai
- Komentar publik: /addcomment teks (alias /comment teks) dan /comments
- Lihat komentar sendiri: /mycomments
- Hapus komentar sendiri: /delcomment ID
- Admin dapat menyembunyikan/menerbitkan komentar: /hidecomment ID dan /showcomment ID
- Menu komentar tersedia dari tombol utama
- Profil, aturan, info pembayaran, biaya, kontak admin

FITUR ADMIN
- Panel admin berbasis tombol
- Notifikasi permintaan transaksi baru
- Ubah status transaksi dan notifikasi ke pembeli
- Selesaikan transaksi: /Donerekber ID (khusus admin; hanya setelah status pembayaran diverifikasi admin)
- Atur pesan selesai: /Setdonerekber teks; placeholder tersedia: {nama}, {id}, {barang}, {nominal}
- Daftar transaksi terbaru
- Statistik pengguna/transaksi/komplain/rating
- Atur info pembayaran, biaya, aturan, dan kontak
- Broadcast pengumuman kepada pengguna yang pernah membuka bot
- Log aktivitas admin

PERSIAPAN (NODE.JS)
1. Ekstrak ZIP.
2. Salin .env.example menjadi .env.
3. Isi BOT_TOKEN dari BotFather.
4. Isi ADMIN_IDS dengan ID Telegram admin (angka; pisahkan beberapa ID dengan koma).
5. Buka terminal pada folder ini lalu jalankan: npm install
6. Jalankan: npm start

PERINTAH PENGGUNA
/start, /help, /rekber, /mytrx, /trx ID, /canceltrx ID,
/komplain ID | pesan, /rating ID | 5 | ulasan, /addcomment teks, /comment teks, /comments, /mycomments, /delcomment ID, /rules, /pay, /fee, /contact, /profile

PERINTAH ADMIN
/panel, /stats, /daftartrx, /status ID STATUS,
/setpay teks, /setfee teks, /setrules teks, /setcontact teks, /Setdonerekber teks, /Donerekber ID, /hidecomment ID, /showcomment ID, /broadcast pesan

CONTOH TRANSAKSI
/rekber Nama barang | 150000 | @username_penjual

KIRIM BUKTI
Kirim foto dengan caption: bukti #1

PENYELESAIAN TRANSAKSI
1. Admin verifikasi pembayaran secara manual.
2. Admin ubah status menjadi DIBAYAR_TERVERIFIKASI_ADMIN atau DIPROSES.
3. Admin jalankan /Donerekber ID untuk menandai SELESAI dan mengirim ucapan terima kasih.

STATUS YANG DAPAT DIATUR ADMIN
MENUNGGU_BUKTI, DIBAYAR_TERVERIFIKASI_ADMIN, DIPROSES, SELESAI, DIBATALKAN, SENGKETA

PENTING
- Ini adalah alat pencatatan dan komunikasi, bukan layanan escrow berizin atau dompet digital.
- Bukti transfer hanya diteruskan untuk pemeriksaan manual. Jangan menandai pembayaran valid hanya dari screenshot.
- Bot tidak menyimpan, memegang, atau memindahkan dana.
- Jangan meminta atau menyimpan PIN, OTP, password, nomor kartu lengkap, atau kode login.
- Broadcast hanya untuk pemberitahuan layanan yang relevan; hormati pengguna yang tidak ingin menerima pesan.
- Data disimpan lokal dalam data/database.json. Buat cadangan berkala dan batasi akses server.
- Gunakan penyedia pembayaran resmi dan patuhi aturan yang berlaku untuk transaksi sungguhan.

const fs = require('fs');
const path = require('path');
const { Telegraf, Markup } = require('telegraf');
const cfg = require('./settings');

if (!cfg.token) {
  console.error('BOT_TOKEN belum diisi. Salin .env.example menjadi .env lalu isi token bot.');
  process.exit(1);
}
if (!cfg.adminIds.length) {
  console.error('ADMIN_IDS belum diisi dengan ID Telegram admin.');
  process.exit(1);
}

const bot = new Telegraf(cfg.token);
const dataDir = path.join(__dirname, 'data');
const dbFile = path.join(dataDir, 'database.json');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
const defaults = {
  rules: '1. Baca aturan sebelum transaksi.\n2. Pastikan identitas pembeli dan penjual benar.\n3. Sepakati barang, nominal, biaya, dan ketentuan pembatalan sebelum lanjut.\n4. Admin memeriksa bukti secara manual.\n5. Jangan pernah memberikan PIN, OTP, password, atau kode login.',
  paymentInfo: 'Informasi pembayaran belum diatur admin.',
  feeInfo: 'Biaya layanan disepakati dan dikonfirmasi sebelum transaksi.',
  contactInfo: 'Hubungi admin melalui akun yang tercantum di grup resmi.',
  transactions: [], users: [], complaints: [], reviews: [], comments: [], logs: [],
  nextTransactionId: 1,
  nextCommentId: 1,
  doneMessage: '🎉 TERIMA KASIH SUDAH REKBER DI TOMIZ!\n\nTerima kasih telah mempercayakan transaksi kamu kepada TOMIZ REKBER. Semoga pelayanan kami memuaskan. Jangan lupa berikan komentar atau ulasan kamu!\n\n⚓ TOMIZ REKBER'
};
function loadDb() {
  try { return { ...defaults, ...JSON.parse(fs.readFileSync(dbFile, 'utf8')) }; }
  catch { return { ...defaults }; }
}
let db = loadDb();
function save() { fs.writeFileSync(dbFile, JSON.stringify(db, null, 2)); }
function isAdmin(ctx) { return cfg.adminIds.includes(Number(ctx.from?.id)); }
function clean(v, max = 500) { return String(v || '').trim().slice(0, max); }
function money(n) { return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n); }
function userLabel(u) { return [u.first_name, u.last_name].filter(Boolean).join(' ') || 'Pengguna'; }
function touchUser(ctx) {
  if (!ctx.from) return;
  let u = db.users.find(x => x.id === ctx.from.id);
  if (!u) { u = { id: ctx.from.id, name: userLabel(ctx.from), username: ctx.from.username || '', joinedAt: new Date().toISOString() }; db.users.push(u); }
  else { u.name = userLabel(ctx.from); u.username = ctx.from.username || ''; u.lastSeen = new Date().toISOString(); }
  save();
}
function log(action, ctx, detail = '') {
  db.logs.push({ action, userId: ctx.from?.id, detail: clean(detail, 300), at: new Date().toISOString() });
  if (db.logs.length > 500) db.logs = db.logs.slice(-500);
  save();
}
function getTx(id) { return db.transactions.find(t => t.id === Number(id)); }
function mainMenu(admin = false) {
  const rows = [
    [Markup.button.callback('➕ Buat Transaksi', 'newtx'), Markup.button.callback('📦 Transaksi Saya', 'mytx')],
    [Markup.button.callback('📜 Peraturan', 'rules'), Markup.button.callback('💳 Pembayaran', 'pay')],
    [Markup.button.callback('💰 Biaya', 'fee'), Markup.button.callback('🆘 Bantuan', 'help')],
    [Markup.button.callback('👤 Profil', 'profile'), Markup.button.callback('☎️ Hubungi Admin', 'contact')],
    [Markup.button.callback('💬 Komentar', 'comments')]
  ];
  if (admin) rows.push([Markup.button.callback('🛠 Panel Admin', 'admin')]);
  return Markup.inlineKeyboard(rows);
}
function helpText() {
  return `🤝 ${cfg.botName}\n\n/start — Menu utama\n/rekber Barang | nominal | @penjual — Buat transaksi\n/mytrx — Transaksi saya\n/trx ID — Detail transaksi\n/komplain ID | pesan — Ajukan komplain\n/rating ID | 1-5 | ulasan — Beri ulasan\n/addcomment teks — Tulis komentar publik (alias /comment)
/comment teks — Tulis komentar publik\n/comments — Lihat komentar\n/mycomments — Komentar saya\n/delcomment ID — Hapus komentar sendiri\n/rules — Peraturan\n/pay — Info pembayaran\n/fee — Biaya layanan\n/profile — Profil\n\nAdmin: /panel, /stats, /daftartrx, /status, /setpay, /setfee, /setrules, /setcontact, /setdonerekber, /donerekber ID, /broadcast.\n\nCatatan: bot mencatat transaksi dan bukti untuk diperiksa admin. Bot tidak memverifikasi transfer atau menyimpan dana secara otomatis.`;
}
async function showHome(ctx) {
  touchUser(ctx);
  const text = `⚓ Selamat datang di *${cfg.botName}*\n\nLayanan pencatatan dan bantuan transaksi REKBER. Pilih menu di bawah ini.`;
  return ctx.reply(text, { parse_mode: 'Markdown', ...mainMenu(isAdmin(ctx)) });
}

bot.start(showHome);
bot.command('help', ctx => { touchUser(ctx); return ctx.reply(helpText()); });
bot.command('panel', ctx => { if (!isAdmin(ctx)) return ctx.reply('Khusus admin.'); return ctx.reply('🛠 PANEL ADMIN', Markup.inlineKeyboard([
  [Markup.button.callback('📊 Statistik', 'stats'), Markup.button.callback('📋 Daftar Transaksi', 'adminlist')],
  [Markup.button.callback('💳 Info Pembayaran', 'pay'), Markup.button.callback('⚙️ Pengaturan', 'settings')],
  [Markup.button.callback('📣 Broadcast', 'broadcasthelp'), Markup.button.callback('🧾 Log Aktivitas', 'logs')],
  [Markup.button.callback('💬 Moderasi Komentar', 'commentadmin')],
  [Markup.button.callback('🏠 Menu Utama', 'home')]
])); });
bot.command('rules', ctx => ctx.reply(`📜 PERATURAN\n\n${db.rules}`));
bot.command('pay', ctx => ctx.reply(`💳 INFORMASI PEMBAYARAN\n\n${db.paymentInfo}\n\nJangan pernah membagikan PIN atau OTP.`));
bot.command('fee', ctx => ctx.reply(`💰 BIAYA LAYANAN\n\n${db.feeInfo}`));
bot.command('contact', ctx => ctx.reply(`☎️ HUBUNGI ADMIN\n\n${db.contactInfo}`));
bot.command('profile', ctx => {
  touchUser(ctx);
  const count = db.transactions.filter(t => t.buyerId === ctx.from.id).length;
  return ctx.reply(`👤 PROFIL\nNama: ${userLabel(ctx.from)}\nUsername: ${ctx.from.username ? '@' + ctx.from.username : '-'}\nID Telegram: ${ctx.from.id}\nJumlah permintaan transaksi: ${count}`);
});

bot.command('rekber', async ctx => {
  touchUser(ctx);
  const raw = clean(ctx.message.text.replace(/^\/rekber(@\w+)?\s*/i, ''), 700);
  const p = raw.split('|').map(x => x.trim());
  if (p.length !== 3 || !p[0] || !/^\d+$/.test(p[1]) || !p[2]) return ctx.reply('Format:\n/rekber Nama barang | 150000 | @username_penjual');
  const amount = Number(p[1]);
  if (!Number.isSafeInteger(amount) || amount < 1000 || amount > 1000000000) return ctx.reply('Nominal harus Rp1.000 sampai Rp1.000.000.000.');
  const tx = { id: db.nextTransactionId++, item: clean(p[0], 100), amount, seller: clean(p[2], 80), buyerId: ctx.from.id, buyerName: userLabel(ctx.from), buyerUsername: ctx.from.username ? '@' + ctx.from.username : '-', status: 'MENUNGGU_ADMIN', createdAt: new Date().toISOString(), proofFileId: null, notes: [] };
  db.transactions.push(tx); save(); log('BUAT_TRANSAKSI', ctx, `#${tx.id}`);
  await ctx.reply(`✅ Permintaan tercatat\nID: #${tx.id}\nBarang: ${tx.item}\nNominal: ${money(amount)}\nPenjual: ${tx.seller}\nStatus: ${tx.status}\n\nTunggu admin mengonfirmasi detail. Jangan transfer sebelum biaya dan ketentuan disepakati.`);
  for (const a of cfg.adminIds) { try { await ctx.telegram.sendMessage(a, `🔔 TRANSAKSI BARU #${tx.id}\nBarang: ${tx.item}\nNominal: ${money(amount)}\nPembeli: ${tx.buyerName} (${tx.buyerUsername})\nID: ${tx.buyerId}\nPenjual: ${tx.seller}\n\n/status ${tx.id} MENUNGGU_BUKTI`); } catch (e) { console.error(e.message); } }
});
bot.command('mytrx', ctx => {
  const arr = db.transactions.filter(t => t.buyerId === ctx.from.id).slice(-15).reverse();
  if (!arr.length) return ctx.reply('Kamu belum memiliki transaksi.');
  return ctx.reply('📦 TRANSAKSI SAYA\n' + arr.map(t => `#${t.id} • ${t.item} • ${money(t.amount)} • ${t.status}`).join('\n'));
});
bot.command('trx', ctx => {
  const id = Number(clean(ctx.message.text.replace(/^\/trx\s*/i, ''), 20));
  const t = getTx(id);
  if (!t || (t.buyerId !== ctx.from.id && !isAdmin(ctx))) return ctx.reply('Transaksi tidak ditemukan atau bukan milikmu.');
  return ctx.reply(`📦 DETAIL #${t.id}\nBarang: ${t.item}\nNominal: ${money(t.amount)}\nPenjual: ${t.seller}\nStatus: ${t.status}\nDibuat: ${t.createdAt}\nBukti: ${t.proofFileId ? 'Sudah dikirim untuk diperiksa' : 'Belum ada'}`);
});
bot.command('canceltrx', ctx => {
  const id = Number(clean(ctx.message.text.replace(/^\/canceltrx\s*/i, ''), 20));
  const t = getTx(id);
  if (!t || t.buyerId !== ctx.from.id) return ctx.reply('Transaksi tidak ditemukan.');
  if (!['MENUNGGU_ADMIN', 'MENUNGGU_BUKTI'].includes(t.status)) return ctx.reply('Transaksi ini tidak bisa dibatalkan melalui bot. Hubungi admin.');
  t.status = 'MENUNGGU_PEMBATALAN'; t.updatedAt = new Date().toISOString(); save();
  for (const a of cfg.adminIds) bot.telegram.sendMessage(a, `Permintaan pembatalan #${id} dari ${ctx.from.id}. Periksa dan tindak lanjuti.`).catch(()=>{});
  return ctx.reply(`Permintaan pembatalan #${id} dikirim ke admin.`);
});
bot.command('komplain', async ctx => {
  const raw = clean(ctx.message.text.replace(/^\/komplain\s*/i, ''), 700); const p = raw.split('|').map(x => x.trim());
  const t = getTx(Number(p[0]));
  if (!t || (t.buyerId !== ctx.from.id && !isAdmin(ctx))) return ctx.reply('Transaksi tidak ditemukan atau bukan milikmu.');
  if (!p[1]) return ctx.reply('Format: /komplain ID | Jelaskan kendala');
  const c = { id: db.complaints.length + 1, txId: t.id, userId: ctx.from.id, message: clean(p.slice(1).join('|'), 500), status: 'BARU', createdAt: new Date().toISOString() };
  db.complaints.push(c); save(); log('KOMPLAIN', ctx, `#${t.id}`);
  await ctx.reply(`🆘 Komplain untuk transaksi #${t.id} sudah dikirim ke admin.`);
  for (const a of cfg.adminIds) bot.telegram.sendMessage(a, `🆘 KOMPLAIN BARU #${c.id}\nTransaksi: #${t.id}\nUser: ${ctx.from.id}\nPesan: ${c.message}`).catch(()=>{});
});
const addComment = ctx => {
  touchUser(ctx);
  const message = clean(ctx.message.text.replace(/^\/comment(@\w+)?\s*/i, ''), 500);
  if (message.length < 2) return ctx.reply('Tulis komentar minimal 2 karakter.\nContoh: /comment Pelayanan admin ramah dan cepat.');
  const now = Date.now();
  const last = db.comments.filter(c => c.userId === ctx.from.id).slice(-1)[0];
  if (last && now - new Date(last.at).getTime() < 30000) return ctx.reply('Tunggu 30 detik sebelum mengirim komentar lagi.');
  const c = { id: (db.nextCommentId || 1), userId: ctx.from.id, userName: userLabel(ctx.from), username: ctx.from.username || '', text: message, status: 'TERBIT', at: new Date().toISOString() };
  db.nextCommentId = c.id + 1;
  db.comments.push(c); save(); log('TAMBAH_KOMENTAR', ctx, `#${c.id}`);
  return ctx.reply(`✅ Komentarmu berhasil diterbitkan.\nID komentar: #${c.id}\n\nGunakan /mycomments untuk melihat komentarmu atau /delcomment ${c.id} untuk menghapusnya.`);
};
bot.command('comment', addComment);
bot.command('addcomment', addComment);
bot.command('comments', ctx => {
  const arr = db.comments.filter(c => c.status === 'TERBIT').slice(-15).reverse();
  if (!arr.length) return ctx.reply('Belum ada komentar. Jadilah yang pertama dengan /comment pesan kamu.');
  return ctx.reply('💬 KOMENTAR PENGGUNA\n\n' + arr.map(c => `#${c.id} • ${clean(c.userName, 50)}\n${c.text}`).join('\n\n'));
});
bot.command('mycomments', ctx => {
  const arr = db.comments.filter(c => c.userId === ctx.from.id).slice(-15).reverse();
  if (!arr.length) return ctx.reply('Kamu belum menulis komentar. Gunakan /comment pesan kamu.');
  return ctx.reply('💬 KOMENTAR SAYA\n\n' + arr.map(c => `#${c.id} [${c.status}]\n${c.text}`).join('\n\n'));
});
bot.command('delcomment', ctx => {
  const id = Number(clean(ctx.message.text.replace(/^\/delcomment\s*/i, ''), 20));
  const c = db.comments.find(x => x.id === id);
  if (!c || (c.userId !== ctx.from.id && !isAdmin(ctx))) return ctx.reply('Komentar tidak ditemukan atau bukan milikmu.');
  db.comments = db.comments.filter(x => x.id !== id); save(); log('HAPUS_KOMENTAR', ctx, `#${id}`);
  return ctx.reply(`Komentar #${id} berhasil dihapus.`);
});
bot.command('hidecomment', ctx => {
  if (!isAdmin(ctx)) return ctx.reply('Khusus admin.');
  const id = Number(clean(ctx.message.text.replace(/^\/hidecomment\s*/i, ''), 20));
  const c = db.comments.find(x => x.id === id);
  if (!c) return ctx.reply('Komentar tidak ditemukan.');
  c.status = 'DISEMBUNYIKAN'; save(); log('SEMBUNYIKAN_KOMENTAR', ctx, `#${id}`);
  return ctx.reply(`Komentar #${id} disembunyikan dari daftar publik.`);
});
bot.command('showcomment', ctx => {
  if (!isAdmin(ctx)) return ctx.reply('Khusus admin.');
  const id = Number(clean(ctx.message.text.replace(/^\/showcomment\s*/i, ''), 20));
  const c = db.comments.find(x => x.id === id);
  if (!c) return ctx.reply('Komentar tidak ditemukan.');
  c.status = 'TERBIT'; save(); log('TERBITKAN_KOMENTAR', ctx, `#${id}`);
  return ctx.reply(`Komentar #${id} diterbitkan kembali.`);
});

bot.command('rating', ctx => {
  const raw = clean(ctx.message.text.replace(/^\/rating\s*/i, ''), 700); const p = raw.split('|').map(x => x.trim());
  const t = getTx(Number(p[0])); const score = Number(p[1]);
  if (!t || t.buyerId !== ctx.from.id || t.status !== 'SELESAI') return ctx.reply('Rating hanya untuk transaksi milikmu yang berstatus SELESAI.');
  if (!Number.isInteger(score) || score < 1 || score > 5 || !p[2]) return ctx.reply('Format: /rating ID | 5 | Pelayanan baik');
  if (db.reviews.some(r => r.txId === t.id && r.userId === ctx.from.id)) return ctx.reply('Kamu sudah memberi rating untuk transaksi ini.');
  db.reviews.push({ txId: t.id, userId: ctx.from.id, score, text: clean(p.slice(2).join('|'), 300), at: new Date().toISOString() }); save();
  return ctx.reply('⭐ Terima kasih, ulasanmu sudah dicatat.');
});

bot.on('photo', async ctx => {
  touchUser(ctx);
  const caption = clean(ctx.message.caption, 100);
  const m = caption.match(/(?:bukti|proof)\s*#?(\d+)/i);
  if (!m) return;
  const t = getTx(Number(m[1]));
  if (!t || t.buyerId !== ctx.from.id) return ctx.reply('Transaksi tidak ditemukan atau bukan milikmu.');
  t.proofFileId = ctx.message.photo[ctx.message.photo.length - 1].file_id; t.proofAt = new Date().toISOString(); t.status = 'BUKTI_DITERIMA_MENUNGGU_PEMERIKSAAN'; save();
  await ctx.reply(`Bukti untuk transaksi #${t.id} diterima dan menunggu pemeriksaan admin. Bukti gambar bukan konfirmasi pembayaran.`);
  for (const a of cfg.adminIds) bot.telegram.sendPhoto(a, t.proofFileId, { caption: `Bukti transaksi #${t.id}\nUser: ${ctx.from.id}\nPeriksa secara manual sebelum mengubah status.` }).catch(()=>{});
});

bot.command('status', async ctx => {
  if (!isAdmin(ctx)) return ctx.reply('Khusus admin.');
  const a = clean(ctx.message.text.replace(/^\/status\s*/i, ''), 100).split(/\s+/); const t = getTx(a[0]); const status = a[1];
  const allowed = ['MENUNGGU_BUKTI', 'DIBAYAR_TERVERIFIKASI_ADMIN', 'DIPROSES', 'SELESAI', 'DIBATALKAN', 'SENGKETA'];
  if (!t || !allowed.includes(status)) return ctx.reply('Format: /status ID STATUS\nStatus: ' + allowed.join(', '));
  t.status = status; t.updatedAt = new Date().toISOString(); t.statusBy = ctx.from.id; save(); log('UBAH_STATUS', ctx, `#${t.id} ${status}`);
  await ctx.reply(`Status #${t.id} diubah menjadi ${status}.`);
  try { await ctx.telegram.sendMessage(t.buyerId, `🔔 Status transaksi #${t.id}: ${status}.`); } catch (_) {}
});
bot.command('donerekber', async ctx => {
  if (!isAdmin(ctx)) return ctx.reply('Khusus admin.');
  const id = Number(clean(ctx.message.text.replace(/^\/donerekber\s*/i, ''), 20));
  const t = getTx(id);
  if (!t) return ctx.reply('Transaksi tidak ditemukan. Format: /Donerekber ID');
  if (t.status !== 'DIBAYAR_TERVERIFIKASI_ADMIN' && t.status !== 'DIPROSES') {
    return ctx.reply('Transaksi belum siap diselesaikan. Verifikasi pembayaran secara manual terlebih dahulu, lalu ubah status ke DIBAYAR_TERVERIFIKASI_ADMIN atau DIPROSES.');
  }
  t.status = 'SELESAI'; t.updatedAt = new Date().toISOString(); t.completedBy = ctx.from.id; t.completedAt = new Date().toISOString();
  save(); log('DONEREKBER', ctx, `#${t.id}`);
  const message = db.doneMessage
    .replace(/\{nama\}/gi, clean(t.buyerName, 80))
    .replace(/\{id\}/gi, String(t.id))
    .replace(/\{barang\}/gi, clean(t.item, 100))
    .replace(/\{nominal\}/gi, money(t.amount));
  await ctx.reply(`✅ Transaksi #${t.id} ditandai SELESAI dan pesan telah dikirim ke pengguna.`);
  try { await ctx.telegram.sendMessage(t.buyerId, message); }
  catch (e) { await ctx.reply('Status selesai tersimpan, tetapi pesan ke pengguna gagal dikirim.'); }
});
setTextCommand('setdonerekber', 'doneMessage', 'Pesan selesai REKBER');

bot.command('daftartrx', ctx => {
  if (!isAdmin(ctx)) return ctx.reply('Khusus admin.');
  const arr = db.transactions.slice(-20).reverse();
  return ctx.reply(arr.length ? '📋 TRANSAKSI TERBARU\n' + arr.map(t => `#${t.id} | ${t.item} | ${money(t.amount)} | ${t.status} | user ${t.buyerId}`).join('\n') : 'Belum ada transaksi.');
});
bot.command('stats', ctx => {
  if (!isAdmin(ctx)) return ctx.reply('Khusus admin.');
  const total = db.transactions.length; const done = db.transactions.filter(t => t.status === 'SELESAI').length; const open = db.transactions.filter(t => !['SELESAI','DIBATALKAN'].includes(t.status)).length;
  return ctx.reply(`📊 STATISTIK TOMIZ\nPengguna: ${db.users.length}\nTotal permintaan: ${total}\nSelesai: ${done}\nMasih berjalan/perlu tindak lanjut: ${open}\nKomplain: ${db.complaints.length}\nRating: ${db.reviews.length}`);
});
function setTextCommand(command, key, label) {
  bot.command(command, ctx => {
    if (!isAdmin(ctx)) return ctx.reply('Khusus admin.');
    const value = clean(ctx.message.text.replace(new RegExp('^\\/' + command + '\\s*', 'i'), ''), 1500);
    if (!value) return ctx.reply(`Contoh: /${command} Tulis informasi ${label} di sini`);
    db[key] = value; save(); log('SET_' + command.toUpperCase(), ctx); return ctx.reply(`${label} berhasil diperbarui.`);
  });
}
setTextCommand('setpay', 'paymentInfo', 'Info pembayaran');
setTextCommand('setfee', 'feeInfo', 'Info biaya');
setTextCommand('setrules', 'rules', 'Peraturan');
setTextCommand('setcontact', 'contactInfo', 'Kontak admin');
bot.command('broadcast', async ctx => {
  if (!isAdmin(ctx)) return ctx.reply('Khusus admin.');
  const msg = clean(ctx.message.text.replace(/^\/broadcast\s*/i, ''), 1000);
  if (!msg) return ctx.reply('Format: /broadcast Pesan pengumuman');
  let sent = 0, failed = 0;
  for (const u of db.users) { try { await ctx.telegram.sendMessage(u.id, `📢 PENGUMUMAN TOMIZ\n\n${msg}`); sent++; } catch { failed++; } }
  log('BROADCAST', ctx, `terkirim ${sent}, gagal ${failed}`);
  return ctx.reply(`Broadcast selesai. Terkirim: ${sent}, gagal: ${failed}. Gunakan hanya untuk pengumuman layanan yang relevan.`);
});

bot.action('home', async ctx => { await ctx.answerCbQuery(); return showHome(ctx); });
bot.action('newtx', async ctx => { await ctx.answerCbQuery(); return ctx.reply('Untuk membuat transaksi, kirim:\n/rekber Nama barang | 150000 | @username_penjual'); });
bot.action('mytx', async ctx => { await ctx.answerCbQuery(); const arr = db.transactions.filter(t => t.buyerId === ctx.from.id).slice(-10).reverse(); return ctx.reply(arr.length ? arr.map(t => `#${t.id} ${t.item} — ${t.status}`).join('\n') : 'Belum ada transaksi.'); });
bot.action('rules', async ctx => { await ctx.answerCbQuery(); return ctx.reply(`📜 PERATURAN\n\n${db.rules}`); });
bot.action('pay', async ctx => { await ctx.answerCbQuery(); return ctx.reply(`💳 PEMBAYARAN\n\n${db.paymentInfo}`); });
bot.action('fee', async ctx => { await ctx.answerCbQuery(); return ctx.reply(`💰 BIAYA\n\n${db.feeInfo}`); });
bot.action('help', async ctx => { await ctx.answerCbQuery(); return ctx.reply(helpText()); });
bot.action('profile', async ctx => { await ctx.answerCbQuery(); return ctx.reply(`👤 ${userLabel(ctx.from)}\nID: ${ctx.from.id}\nTransaksi: ${db.transactions.filter(t => t.buyerId === ctx.from.id).length}`); });
bot.action('contact', async ctx => { await ctx.answerCbQuery(); return ctx.reply(db.contactInfo); });
bot.action('comments', async ctx => { await ctx.answerCbQuery(); const arr = db.comments.filter(c => c.status === 'TERBIT').slice(-15).reverse(); return ctx.reply(arr.length ? '💬 KOMENTAR PENGGUNA\n\n' + arr.map(c => `#${c.id} • ${clean(c.userName, 50)}\n${c.text}`).join('\n\n') + '\n\nTulis komentar: /comment pesan kamu' : 'Belum ada komentar. Tulis komentar pertama dengan /comment pesan kamu.'); });
bot.action('commentadmin', async ctx => { await ctx.answerCbQuery(); if (!isAdmin(ctx)) return ctx.reply('Khusus admin.'); const arr = db.comments.slice(-20).reverse(); return ctx.reply(arr.length ? '💬 MODERASI KOMENTAR\n' + arr.map(c => `#${c.id} [${c.status}] ${c.userName}: ${c.text}`).join('\n\n') + '\n\n/hidecomment ID atau /showcomment ID' : 'Belum ada komentar.'); });
bot.action('admin', async ctx => { await ctx.answerCbQuery(); if (!isAdmin(ctx)) return ctx.reply('Khusus admin.'); return ctx.reply('🛠 PANEL ADMIN\n/stats — Statistik\n/daftartrx — Transaksi\n/status ID STATUS — Ubah status\n/setpay teks — Info bayar\n/setfee teks — Info biaya\n/setrules teks — Aturan\n/setcontact teks — Kontak\n/hidecomment ID, /showcomment ID — Moderasi komentar\n/broadcast teks — Pengumuman'); });
bot.action('stats', async ctx => { await ctx.answerCbQuery(); if (!isAdmin(ctx)) return; const total = db.transactions.length; const done = db.transactions.filter(t=>t.status==='SELESAI').length; return ctx.reply(`📊 Pengguna: ${db.users.length}\nTransaksi: ${total}\nSelesai: ${done}\nKomplain: ${db.complaints.length}`); });
bot.action('adminlist', async ctx => { await ctx.answerCbQuery(); if (!isAdmin(ctx)) return; const arr=db.transactions.slice(-15).reverse(); return ctx.reply(arr.length ? arr.map(t=>`#${t.id} ${t.item} ${t.status}`).join('\n') : 'Belum ada transaksi.'); });
bot.action('settings', async ctx => { await ctx.answerCbQuery(); if (!isAdmin(ctx)) return; return ctx.reply('Pengaturan melalui perintah:\n/setpay teks\n/setfee teks\n/setrules teks\n/setcontact teks'); });
bot.action('broadcasthelp', async ctx => { await ctx.answerCbQuery(); if (!isAdmin(ctx)) return; return ctx.reply('Kirim /broadcast diikuti pengumuman layanan yang relevan.'); });
bot.action('logs', async ctx => { await ctx.answerCbQuery(); if (!isAdmin(ctx)) return; const arr=db.logs.slice(-15).reverse(); return ctx.reply(arr.length ? arr.map(x=>`${x.at.slice(0,16)} ${x.action} oleh ${x.userId} ${x.detail}`).join('\n') : 'Belum ada log.'); });

bot.catch((err, ctx) => { console.error('Bot error:', err); if (ctx) ctx.reply('Terjadi kendala. Coba lagi atau hubungi admin.').catch(()=>{}); });
bot.launch().then(() => console.log(`${cfg.botName} aktif.`)).catch(err => { console.error('Gagal menjalankan bot:', err.message); process.exit(1); });
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));

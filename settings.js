require('dotenv').config();
module.exports = {
  token: process.env.BOT_TOKEN || '',
  adminIds: (process.env.ADMIN_IDS || '').split(',').map(x => Number(x.trim())).filter(x => Number.isSafeInteger(x) && x > 0),
  botName: process.env.BOT_NAME || 'TOMIZ REKBER'
};

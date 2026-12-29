const LIVE_FRONTEND_URL = 'https://prime-health-one.vercel.app';

const isHosted = Boolean(process.env.RENDER) || process.env.NODE_ENV === 'production';
const configured = (process.env.FRONTEND_URL || '').trim().replace(/\/+$/, '');

const frontendUrl =
  isHosted && (!configured || /localhost|127\.0\.0\.1/.test(configured))
    ? LIVE_FRONTEND_URL
    : configured || 'http://localhost:5173';

const allowedOrigins = [...new Set([LIVE_FRONTEND_URL, 'http://localhost:5173', frontendUrl])];

module.exports = { isHosted, frontendUrl, allowedOrigins };

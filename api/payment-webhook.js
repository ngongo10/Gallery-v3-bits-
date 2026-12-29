const TELEGRAM_BOT_TOKEN = process.env.VITE_TELEGRAM_BOT_TOKEN || '';
const TELEGRAM_CHAT_ID = process.env.VITE_TELEGRAM_CHAT_ID || '';

const REDIS_URL =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const REDIS_TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';

async function markPaid(code, payload) {
  if (!REDIS_URL || !REDIS_TOKEN || !code) return;
  const key = `paid:${code.toUpperCase()}`;
  const value = JSON.stringify(payload);
  // Store with 24h TTL (86400s) using Upstash REST API
  await fetch(
    `${REDIS_URL.replace(/\/$/, '')}/set/${encodeURIComponent(key)}/${encodeURIComponent(value)}?EX=86400`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
    }
  );
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const expectedKey = process.env.SEPAY_API_KEY || process.env.SEPAY_SECRET_KEY || '';
  if (expectedKey) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.replace(/^(Apikey|Bearer)\s+/i, '').trim();
    if (token && token !== expectedKey) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const amount = Number(body.transferAmount || body.amount || 0);
    const content = String(body.content || body.description || '');
    const gateway = body.gateway || 'TPBank';
    const refCode = body.referenceCode || body.id || '';
    const transactionDate = body.transactionDate || new Date().toISOString();

    // Match order code after SATAKA (e.g. "THANHTOANCOC50 SATAKA 8K2P9Q") or legacy JUBI code
    const upper = content.toUpperCase();
    const match = upper.match(/SATAKA\s*([A-Z0-9]{4,10})/) || upper.match(/(JUBI[A-Z0-9]{4,10})/);
    const matchedCode = match ? match[1] : null;
    if (matchedCode && amount > 0) {
      await markPaid(matchedCode, {
        paid: true,
        amount,
        content,
        refCode,
        transactionDate,
      });
    }

    if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID && amount > 0) {
      const text = [
        '✅ ĐÃ NHẬN TIỀN CỌC (SEPAY)',
        `🏦 Ngân hàng: ${gateway}`,
        `💰 Số tiền: ${amount.toLocaleString('vi-VN')} VNĐ`,
        matchedCode ? `🆔 Mã đơn: ${matchedCode}` : '',
        content ? `📝 Nội dung: ${content}` : '',
        refCode ? `🔖 Mã GD: ${refCode}` : '',
        `🕒 Thời gian: ${transactionDate}`,
      ]
        .filter(Boolean)
        .join('\n');

      await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text,
        }),
      });
    }

    res.status(200).json({ success: true, matchedCode });
  } catch (err) {
    res.status(500).json({ error: 'Webhook error', detail: String(err?.message || err) });
  }
}

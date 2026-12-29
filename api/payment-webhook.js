const TELEGRAM_BOT_TOKEN = process.env.VITE_TELEGRAM_BOT_TOKEN || '';
const TELEGRAM_CHAT_ID = process.env.VITE_TELEGRAM_CHAT_ID || '';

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
    const content = body.content || body.description || '';
    const gateway = body.gateway || 'TPBank';
    const refCode = body.referenceCode || body.id || '';
    const transactionDate = body.transactionDate || new Date().toISOString();

    if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID && amount > 0) {
      const text = [
        '✅ ĐÃ NHẬN TIỀN CỌC (SEPAY)',
        `🏦 Ngân hàng: ${gateway}`,
        `💰 Số tiền: ${amount.toLocaleString('vi-VN')} VNĐ`,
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

    res.status(200).json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Webhook error', detail: String(err?.message || err) });
  }
}

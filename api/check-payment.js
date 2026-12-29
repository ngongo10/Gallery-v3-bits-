const REDIS_URL =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const REDIS_TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';

export default async function handler(req, res) {
  const code = String(req.query?.code || '').trim().toUpperCase();
  if (!code) {
    res.status(400).json({ paid: false, error: 'Missing code' });
    return;
  }

  if (!REDIS_URL || !REDIS_TOKEN) {
    res.status(200).json({ paid: false, configured: false });
    return;
  }

  try {
    const key = `paid:${code}`;
    const response = await fetch(
      `${REDIS_URL.replace(/\/$/, '')}/get/${encodeURIComponent(key)}`,
      {
        headers: { Authorization: `Bearer ${REDIS_TOKEN}` },
      }
    );
    const data = await response.json();
    if (data?.result) {
      let info = null;
      try {
        info = JSON.parse(data.result);
      } catch {
        info = { paid: true };
      }
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json({ paid: true, ...info });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ paid: false });
  } catch (err) {
    res.status(500).json({ paid: false, error: String(err?.message || err) });
  }
}

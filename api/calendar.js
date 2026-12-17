const DEFAULT_ICS_URL =
  'https://calendar.google.com/calendar/ical/jubisataka138%40gmail.com/public/basic.ics';

export default async function handler(req, res) {
  const icsUrl = process.env.VITE_GOOGLE_CALENDAR_ICS_URL || DEFAULT_ICS_URL;
  try {
    const response = await fetch(icsUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!response.ok) {
      res.status(response.status).send('Failed to fetch calendar');
      return;
    }
    const text = await response.text();
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    res.status(200).send(text);
  } catch {
    res.status(502).send('Calendar proxy error');
  }
}

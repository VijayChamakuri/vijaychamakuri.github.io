// Live data for the window and the calendar. Both fail quietly to something sensible.

const SF = { lat: 37.7749, lon: -122.4194 };

function kindFromCode(code) {
  if (code === 0) return 'clear';
  if (code <= 3) return code === 1 ? 'clear' : 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 95) return 'storm';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code >= 71 && code <= 77) return 'cloudy';
  return 'cloudy';
}
const WORDS = { clear: 'clear', cloudy: 'cloudy', fog: 'fog', rain: 'rain', storm: 'thunderstorm' };

export async function sfWeather() {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${SF.lat}&longitude=${SF.lon}&current=temperature_2m,weather_code,is_day,wind_speed_10m&temperature_unit=fahrenheit&timezone=America%2FLos_Angeles`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(res.status);
    const j = await res.json();
    const c = j.current;
    const kind = kindFromCode(c.weather_code);
    const f = Math.round(c.temperature_2m);
    return { live: true, kind, day: c.is_day === 1, tempF: f, tempC: Math.round(((f - 32) * 5) / 9), word: WORDS[kind], time: sfTime() };
  } catch {
    // Can't reach the forecast. San Francisco at night, foggy, is a safe bet.
    return { live: false, kind: 'fog', day: false, word: 'fog', time: sfTime() };
  } finally {
    clearTimeout(timer);
  }
}

export function sfTime() {
  try {
    return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' }).format(new Date());
  } catch { return ''; }
}

// Next Grand Prix from the Jolpica F1 API (the community successor to Ergast).
export async function nextRace() {
  const now = new Date();
  const years = [now.getUTCFullYear(), now.getUTCFullYear() + 1];
  for (const y of years) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch(`https://api.jolpi.ca/ergast/f1/${y}/races/?format=json`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) continue;
      const j = await res.json();
      const races = j?.MRData?.RaceTable?.Races || [];
      for (const r of races) {
        const d = new Date(`${r.date}T${r.time || '12:00:00Z'}`);
        if (d.getTime() > now.getTime() - 3 * 3600e3) {
          const name = String(r.raceName || 'Grand Prix');
          return {
            name,
            short: name.replace(' Grand Prix', ' GP'),
            circuit: String(r.Circuit?.circuitName || ''),
            place: [r.Circuit?.Location?.locality, r.Circuit?.Location?.country].filter(Boolean).map(String).join(', '),
            date: d,
            round: Number(r.round) || null,
          };
        }
      }
    } catch { /* try the next year */ }
  }
  return null;
}

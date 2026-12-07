/**
 * Clock formatting (pure): the time in 24 h or 12 h for a time zone, through Intl.DateTimeFormat.
 * An unknown time zone falls back to the browser's own zone instead of throwing.
 */

export type ClockFormat = '24h' | '12h';

/** Time zones the clock offers. An empty value is the browser's own zone. Labels are i18n keys. */
export const CLOCK_TIME_ZONES: { value: string; label: string }[] = [
  { value: '', label: 'clock.zones.browser' },
  { value: 'UTC', label: 'clock.zones.utc' },
  { value: 'America/Lima', label: 'clock.zones.lima' },
  { value: 'America/Mexico_City', label: 'clock.zones.mexico_city' },
  { value: 'Europe/Madrid', label: 'clock.zones.madrid' },
];

export function formatTime(date: Date, format: ClockFormat, timeZone: string, locale = 'es'): string {
  const base: Intl.DateTimeFormatOptions = {
    // 12 h shows «3:04», 24 h keeps the two digits «03:04».
    hour: format === '12h' ? 'numeric' : '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: format === '12h' ? 'h12' : 'h23',
  };
  try {
    return new Intl.DateTimeFormat(locale, timeZone ? { ...base, timeZone } : base).format(date);
  } catch {
    // An unknown time zone name: show the browser's own zone.
    return new Intl.DateTimeFormat(locale, base).format(date);
  }
}

// Calendar reminders and backup files, made in the browser.
import { SLOTS } from './content';
import { DAYS, dateStr, parseDate, type State } from './state';
import { todayIndex } from './model';

export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function calendarText(s: State) {
  const today = new Date(), ti = todayIndex(s);
  today.setHours(0, 0, 0, 0);
  const from = ti > 0 ? today : parseDate(s.start), times = ti > 0 && ti < DAYS ? DAYS - ti : DAYS;
  const ymd = dateStr(from).replaceAll('-', ''), stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const events = SLOTS.flatMap((slot, j) => ['BEGIN:VEVENT', `UID:affirmations-${ymd}-${j}@tracker.local`, `DTSTAMP:${stamp}`, `DTSTART:${ymd}T${s.remind[j].replace(':', '')}00`,
    'DURATION:PT10M', `RRULE:FREQ=DAILY;COUNT=${times}`, `SUMMARY:${slot.label} affirmations`, `DESCRIPTION:Say your ${slot.label.toLowerCase()} lines. Then tick them off in your tracker.`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${slot.label} affirmations`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Affirmation Tracker//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}

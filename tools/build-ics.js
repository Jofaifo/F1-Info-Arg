#!/usr/bin/env node
// Genera calendar.ics con todas las sesiones de cada fin de semana (práctica, clasificación, sprint y carrera).
// Los horarios de calendar-sessions.js están en hora argentina (UTC-3, sin horario de verano); acá se pasan a UTC.
// Uso:  node tools/build-ics.js        (volver a correrlo cuando cambie calendar-sessions.js, por ejemplo al armar 2027)
// Para usarlo en el celular: suscribirse a https://f1-info-arg.pages.dev/calendar.ics
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const SITE = 'https://f1-info-arg.pages.dev';

global.window = {};
require(path.join(root, 'data.js'));
require(path.join(root, 'calendar-sessions.js'));
const w = window;

const MON = { ene: 0, feb: 1, mar: 2, abr: 3, may: 4, jun: 5, jul: 6, ago: 7, sep: 8, oct: 9, nov: 10, dic: 11 };
const ART_UTC_OFFSET_H = 3;
const DAY = 24 * 3600 * 1000;
const minutes = x => x.type === 'race' ? 120 : x.type === 'sprint' ? 40 : (x.type === 'qual' && /sprint/i.test(x.label)) ? 45 : 60;
const fmt = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const esc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

// Las líneas de un .ics no pueden pasar los 75 bytes: se parten (sin cortar un carácter por la mitad)
function fold(line) {
    const out = [];
    let cur = '', bytes = 0;
    for (const ch of line) {
        const b = Buffer.byteLength(ch, 'utf8');
        if (bytes + b > (out.length === 0 ? 75 : 74)) { out.push(cur); cur = ''; bytes = 0; }
        cur += ch; bytes += b;
    }
    out.push(cur);
    return out.join('\r\n ');
}

const firstYear = new Date(w.calendar[0].date + 'T12:00:00Z').getUTCFullYear();
const STAMP = `${firstYear}0101T000000Z`;          // fijo, para que el archivo sea siempre igual si los datos no cambian
const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//F1 Info ARG//Calendario//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:F1 ${firstYear} · hora argentina`,
    'X-WR-CALDESC:Todas las sesiones de la Fórmula 1 con horarios de Argentina. Se actualiza solo.',
    'X-WR-TIMEZONE:America/Argentina/Buenos_Aires',
    'REFRESH-INTERVAL;VALUE=DURATION:P1D', 'X-PUBLISHED-TTL:PT24H',
];
let events = 0;
const skipped = [];

for (const c of w.calendar) {
    const info = w.calendarSessions[c.round];
    if (!info) { skipped.push(`ronda ${c.round} (${c.name}): sin sesiones cargadas`); continue; }
    const raceDate = new Date(c.date + 'T12:00:00Z').getTime();
    const starts = info.sessions.map(x => {
        const m = x.day.match(/^\S+\s+(\d+)\s+(\w+)/), t = x.time.match(/(\d+):(\d+)/);
        let year = new Date(raceDate).getUTCFullYear();
        const cand = Date.UTC(year, MON[m[2]], +m[1], 12);
        if (cand - raceDate > 20 * DAY) year -= 1; else if (raceDate - cand > 20 * DAY) year += 1;
        return Date.UTC(year, MON[m[2]], +m[1], +t[1] + ART_UTC_OFFSET_H, +t[2]);
    });
    const raceIdx = info.sessions.findIndex(x => x.type === 'race');
    const raceArtDate = new Date(starts[raceIdx] - ART_UTC_OFFSET_H * 3600 * 1000).toISOString().slice(0, 10);
    if (raceArtDate !== c.date) { skipped.push(`ronda ${c.round} (${c.name}): la carrera en sesiones (${raceArtDate}) no coincide con el calendario (${c.date})`); continue; }

    const counters = {};
    info.sessions.forEach((x, i) => {
        counters[x.type] = (counters[x.type] || 0) + 1;
        const uid = `f1arg-${new Date(raceDate).getUTCFullYear()}-r${c.round}-${x.type}${counters[x.type]}@f1-info-arg.pages.dev`;
        lines.push('BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${STAMP}`,
            `DTSTART:${fmt(starts[i])}`, `DTEND:${fmt(starts[i] + minutes(x) * 60000)}`,
            `SUMMARY:${esc(`${c.flag} ${c.name} · ${x.label}`)}`,
            `LOCATION:${esc(c.circuit)}`,
            `DESCRIPTION:${esc(`Ronda ${c.round} de la temporada. Horario de Argentina. Más info: ${SITE}/calendar`)}`,
            `URL:${SITE}/calendar`);
        if (x.type !== 'fp') {
            lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`${x.label} en 30 minutos`)}`, 'TRIGGER:-PT30M', 'END:VALARM');
        }
        lines.push('END:VEVENT');
        events++;
    });
}
lines.push('END:VCALENDAR');
fs.writeFileSync(path.join(root, 'calendar.ics'), lines.map(fold).join('\r\n') + '\r\n');
console.log(`✔ calendar.ics generado: ${events} eventos de ${w.calendar.length - skipped.length} rondas`);
skipped.forEach(s => console.log('  - omitida ' + s));

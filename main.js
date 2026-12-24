function getTeamImage(teamSlug) {
    const team = window.findConstructorBySlug(teamSlug);
    return team && team.image ? team.image : null;
}

// Helpers: texto sin tildes ni mayúsculas, escape de HTML y localStorage que no rompe la página
function norm(s) { return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function escapeHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
const safeStorage = {
    get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* modo privado o sin espacio */ } }
};

function searcher(query) {
    if (!query || typeof query !== 'string') return [];
    const q = norm(query.trim());

    const driverMatches = window.drivers
        .filter(driver =>
            norm(driver.name).includes(q) ||
            norm(driver.team).includes(q) ||
            (driver.nationality && norm(driver.nationality).includes(q)) ||
            (driver.code && norm(driver.code).includes(q))
        )
        .map(driver => ({ ...driver, type: 'driver' }));

    const constructorMatches = window.constructors
        .filter(team =>
            norm(team.name).includes(q) ||
            (team.origin && norm(team.origin).includes(q)) ||
            (team.engine && norm(team.engine).includes(q))
        )
        .map(team => ({ ...team, type: 'constructor' }));

    const circuitMatches = (window.circuits || [])
        .filter(c =>
            norm(c.name).includes(q) ||
            (c.city && norm(c.city).includes(q)) ||
            (c.country && norm(c.country).includes(q))
        )
        .map(c => ({ ...c, type: 'circuit' }));

    return [...driverMatches, ...constructorMatches, ...circuitMatches];
}

function createTeamCell(teamName, code, colorClass, teamSlug) {
    const span = document.createElement('span');
    span.className = `team-chip ${colorClass}`.trim();

    const teamImage = teamSlug ? getTeamImage(teamSlug) : null;
    if (teamImage) {
        const img = document.createElement('img');
        img.className = 'team-cell-logo';
        img.src = teamImage;
        img.alt = `${teamName} logo`;
        span.appendChild(img);
    }

    const logo = document.createElement('span');
    logo.className = 'logo-badge';
    logo.textContent = code;

    const text = document.createElement('span');
    text.textContent = teamName;

    span.appendChild(logo);
    span.appendChild(text);
    return span;
}

function createEntityCard(entity, type) {
    const wrapper = document.createElement('article');
    wrapper.className = 'entity-card';

    const imageSrc = type === 'constructor' ? entity.image : getTeamImage(entity.teamSlug);
    if (imageSrc) {
        const img = document.createElement('img');
        img.className = 'entity-logo';
        img.src = imageSrc;
        img.alt = `${entity.name} logo`;
        wrapper.appendChild(img);
    }

    const badge = document.createElement('span');
    badge.className = `logo-badge ${entity.colorClass}`.trim();
    badge.textContent = entity.code;

    const title = document.createElement('h3');
    title.textContent = entity.name;

    const meta = document.createElement('p');
    meta.className = 'entity-meta';
    meta.textContent = type === 'driver' ? `${entity.team} • ${entity.points} pts` : `${entity.points} pts`;

    const info = document.createElement('p');
    info.className = 'entity-description';
    info.textContent = type === 'driver' ? entity.bio : entity.description;

    const link = document.createElement('a');
    link.className = 'detail-link';
    link.href = type === 'driver' ? `driver.html?slug=${entity.slug}` : `team.html?slug=${entity.slug}`;
    link.textContent = 'Ver mini página';

    wrapper.append(badge, title, meta, info, link);
    return wrapper;
}

function renderDriverStandings() {
    const tbody = document.querySelector('#driver-standings tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const sorted = window.getSortedDrivers();

    sorted.forEach((driver, idx) => {
        const tr = document.createElement('tr');

        const positionCell = document.createElement('td');
        positionCell.className = 'position';
        positionCell.textContent = idx + 1;

        const nameCell = document.createElement('td');
        nameCell.textContent = driver.name + (driver.substitute ? ' (suplente)' : (driver.departed ? ' (ya no corre)' : ''));

        const teamCell = document.createElement('td');
        teamCell.appendChild(createTeamCell(driver.team, driver.code, driver.colorClass, driver.teamSlug));

        const pointsCell = document.createElement('td');
        pointsCell.textContent = driver.points;
        pointsCell.className = 'strong-text';

        const detailCell = document.createElement('td');
        detailCell.innerHTML = `<a class="detail-link" href="driver.html?slug=${driver.slug}">Ver</a>`;

        tr.append(positionCell, nameCell, teamCell, pointsCell, detailCell);
        tbody.appendChild(tr);
    });
}

function renderConstructorStandings() {
    const tbody = document.querySelector('#constructor-standings tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const sorted = [...window.constructors].sort((a, b) => b.points - a.points);

    sorted.forEach((team, idx) => {
        const tr = document.createElement('tr');

        const positionCell = document.createElement('td');
        positionCell.className = 'position';
        positionCell.textContent = idx + 1;

        const nameCell = document.createElement('td');
        nameCell.appendChild(createTeamCell(team.name, team.code, team.colorClass, team.slug));

        const pointsCell = document.createElement('td');
        pointsCell.textContent = team.points;
        pointsCell.className = 'strong-text';

        const detailCell = document.createElement('td');
        detailCell.innerHTML = `<a class="detail-link" href="team.html?slug=${team.slug}">Ver</a>`;

        tr.append(positionCell, nameCell, pointsCell, detailCell);
        tbody.appendChild(tr);
    });
}

function renderCards(containerId, list, type) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';

    list.forEach(item => {
        container.appendChild(createEntityCard(item, type));
    });
}

function renderSearchResults(results) {
    const resultsList = document.getElementById('search-results');
    if (!resultsList) return;
    resultsList.innerHTML = '';

    if (!results.length) {
        const emptyItem = document.createElement('li');
        emptyItem.textContent = 'Escribe un nombre de piloto o escudería para buscar.';
        emptyItem.className = 'empty-message';
        resultsList.appendChild(emptyItem);
        return;
    }

    results.forEach(entry => {
        const li = document.createElement('li');
        li.className = 'search-result-item';

        if (entry.type === 'circuit') {
            li.innerHTML = `
                <div class="search-result-content">
                    <strong>${entry.flag || ''} ${entry.name}</strong>
                    <span class="result-type">Circuito</span>
                    <span class="result-points">${entry.city ? entry.city + ', ' : ''}${entry.country || ''}</span>
                </div>
                <a class="detail-link-inline" href="circuits.html#cc-${entry.slug}">Ver circuito</a>
            `;
            resultsList.appendChild(li);
            return;
        }

        const label = entry.type === 'driver' ? 'Piloto' : 'Escudería';
        const link = entry.type === 'driver' ? `driver.html?slug=${entry.slug}` : `team.html?slug=${entry.slug}`;
        const imageSrc = entry.type === 'driver' ? getTeamImage(entry.teamSlug) : entry.image;

        li.innerHTML = `
            ${imageSrc ? `<img class="search-result-logo" src="${imageSrc}" alt="${entry.name} logo">` : ''}
            <div class="search-result-content">
                <strong>${entry.name}</strong>
                <span class="result-type">${label}</span>
                <span class="result-points">${entry.points} pts</span>
            </div>
            <a class="detail-link-inline" href="${link}">Ver mini página</a>
        `;
        resultsList.appendChild(li);
    });
}

function getSlugFromQuery() {
    const params = new URLSearchParams(window.location.search);
    return params.get('slug');
}

function renderDriverDetail(slug) {
    const driver = window.findDriverBySlug(slug);
    const detail = document.getElementById('detail-content');
    const title = document.getElementById('detail-title');
    const subtitle = document.getElementById('detail-subtitle');
    if (!detail || !title || !subtitle) return;

    if (!driver) {
        title.textContent = 'Piloto no encontrado';
        subtitle.textContent = 'Prueba con otra búsqueda o regresa a la lista de pilotos.';
        detail.innerHTML = '<p class="empty-message">No existe esta mini página de piloto.</p>';
        return;
    }
    document.title = `${driver.name} — F1 Info ARG`;

    const color = (window.teamColors && window.teamColors[driver.teamSlug]) || '#888';
    const sortedDrivers = window.getSortedDrivers();
    const realPosition = sortedDrivers.findIndex(d => d.slug === driver.slug) + 1;
    const leader = sortedDrivers[0];
    const gap = realPosition === 1 ? 'Líder' : `-${leader.points - driver.points} pts del líder`;

    // Bandera real
    const flagHtml = driver.flagImg
        ? `<img src="${driver.flagImg}" alt="${driver.nationality}" class="detail-flag-img">`
        : `<span>${driver.flag || ''}</span>`;

    // Foto del piloto
    const photoHtml = driver.photo
        ? `<img class="driver-photo" src="${driver.photo}" alt="${driver.name}" style="border: 3px solid ${color}; box-shadow: 0 0 18px ${color}44;">`
        : '';

    // Logo del equipo
    const teamObj = window.findConstructorBySlug(driver.teamSlug);
    const teamLogoHtml = teamObj && teamObj.image
        ? `<img class="detail-team-logo" src="${teamObj.image}" alt="${teamObj.name}">`
        : '';

    // Tabla de resultados por carrera
    const racesDone = window.races || [];
    const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };
    const raceRows = racesDone.map((race, i) => {
        const pos = driver.raceResults ? driver.raceResults[i] : null;
        const posLabel = pos == null
            ? '<span class="dnf">—</span>'
            : pos <= 3 ? `${medals[pos]} ${pos}º` : `${pos}º`;
        const rp = window.getRoundPoints(driver, i);
        const pts = rp.total;
        const rowClass = pos === 1 ? 'row-win' : (pos && pos <= 3 ? 'row-podium' : '');
        return `<tr class="${rowClass}">
            <td><a href="race.html?round=${race.round}">${race.flag} ${race.name}</a>${race.sprint ? ' <em class="sprint-tag">S</em>' : ''}</td>
            <td class="pos-cell">${posLabel}</td>
            <td class="pts-mini">${pts > 0 ? '+' + pts : '—'}${rp.sprint > 0 ? ` <small class="muted-text" title="Incluye ${rp.sprint} pts del sprint">(${rp.sprint} S)</small>` : ''}</td>
        </tr>`;
    }).join('');

    // Gráfico SVG puntos acumulados
    const cumPts = window.getCumulativePoints ? window.getCumulativePoints(driver) : [];
    let chartHtml = '';
    if (cumPts.length > 1) {
        const W = 400, H = 150;
        const PAD = { top: 12, right: 16, bottom: 28, left: 36 };
        const iW = W - PAD.left - PAD.right;
        const iH = H - PAD.top - PAD.bottom;
        const maxPts = Math.max(...cumPts, 1);
        const n = cumPts.length;
        const xS = i => PAD.left + (i / (n - 1)) * iW;
        const yS = v => PAD.top + iH - (v / maxPts) * iH;
        const polyPts = cumPts.map((v, i) => `${xS(i)},${yS(v)}`).join(' ');
        const areaPts = [`${xS(0)},${PAD.top + iH}`,
            ...cumPts.map((v, i) => `${xS(i)},${yS(v)}`),
            `${xS(n - 1)},${PAD.top + iH}`].join(' ');
        const xLabels = racesDone.map((r, i) =>
            `<text x="${xS(i)}" y="${H - 4}" text-anchor="middle" fill="#555" font-size="9">${r.short}</text>`
        ).join('');
        const yLines = [0, 0.5, 1].map(t => {
            const y = PAD.top + iH - t * iH;
            return `<line x1="${PAD.left}" x2="${PAD.left + iW}" y1="${y}" y2="${y}" stroke="rgba(255,255,255,0.06)"/>
                    <text x="${PAD.left - 4}" y="${y + 4}" text-anchor="end" fill="#555" font-size="9">${Math.round(t * maxPts)}</text>`;
        }).join('');
        const dots = cumPts.map((v, i) =>
            `<circle cx="${xS(i)}" cy="${yS(v)}" r="4" fill="${color}" stroke="#111" stroke-width="2"><title>${racesDone[i]?.name}: ${v} pts</title></circle>`
        ).join('');
        chartHtml = `<div class="chart-wrapper">
            <h4 class="chart-title">Evolución de puntos</h4>
            <svg viewBox="0 0 ${W} ${H}" class="points-chart">
                <defs><linearGradient id="ag-${driver.slug}" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="${color}" stop-opacity="0.3"/>
                    <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
                </linearGradient></defs>
                ${yLines}${xLabels}
                <polygon points="${areaPts}" fill="url(#ag-${driver.slug})"/>
                <polyline points="${polyPts}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>
                ${dots}
            </svg></div>`;
    }

    title.innerHTML = `${flagHtml} ${driver.name}`;
    subtitle.textContent = `${driver.team} · ${driver.points} pts · P${realPosition}`;

    detail.innerHTML = `
        <div class="detail-grid">
            <div class="detail-card-main">
                <div class="driver-hero">
                    ${photoHtml}
                    <div class="driver-hero-info">
                        ${teamLogoHtml}
                        <div class="driver-stats-row">
                            <div class="driver-stat-pill" style="border-color:${color}">
                                <span class="stat-pill-num">${driver.wins}</span>
                                <span class="stat-pill-label">Victorias</span>
                            </div>
                            <div class="driver-stat-pill" style="border-color:${color}">
                                <span class="stat-pill-num">${driver.podiums}</span>
                                <span class="stat-pill-label">Podios</span>
                            </div>
                            <div class="driver-stat-pill" style="border-color:${color}">
                                <span class="stat-pill-num">${driver.poles || 0}</span>
                                <span class="stat-pill-label">Poles</span>
                            </div>
                            <div class="driver-stat-pill" style="border-color:${color}">
                                <span class="stat-pill-num">${driver.fastestLaps || 0}</span>
                                <span class="stat-pill-label">V. Rápidas</span>
                            </div>
                        </div>
                        <ul class="detail-list">
                            <li><strong>Posición:</strong> ${realPosition}º <span class="muted-text">(${gap})</span></li>
                            <li><strong>Puntos:</strong> ${driver.points}</li>
                            <li><strong>Nacionalidad:</strong> ${driver.nationality}</li>
                            <li><strong>Edad:</strong> ${driver.age} años</li>
                        </ul>
                    </div>
                </div>
                <p class="driver-bio">${driver.bio}</p>
                ${racesDone.length ? `
                <div class="race-results-table">
                    <h4>Resultados 2026</h4>
                    <table class="results-mini-table">
                        <thead><tr><th>Carrera</th><th>Pos.</th><th>Pts.</th></tr></thead>
                        <tbody>${raceRows}</tbody>
                    </table>
                </div>` : ''}
            </div>
            <div class="detail-aside">
                ${chartHtml}
                <h3 style="margin-top:1.25rem">Equipo</h3>
                <a class="team-link" href="team.html?slug=${driver.teamSlug}" style="color:${color}">${driver.team} →</a>
            </div>
        </div>`;
}

function renderTeamDetail(slug) {
    const team = window.findConstructorBySlug(slug);
    const detail = document.getElementById('detail-content');
    const title = document.getElementById('detail-title');
    const subtitle = document.getElementById('detail-subtitle');
    if (!detail || !title || !subtitle) return;

    if (!team) {
        title.textContent = 'Escudería no encontrada';
        subtitle.textContent = 'Prueba con otra búsqueda o regresa a la lista de equipos.';
        detail.innerHTML = '<p class="empty-message">No existe esta mini página de escudería.</p>';
        return;
    }
    document.title = `${team.name} — F1 Info ARG`;

    const color = (window.teamColors && window.teamColors[team.slug]) || '#888';
    const sortedConstructors = [...window.constructors].sort((a, b) => b.points - a.points);
    const realPosition = sortedConstructors.findIndex(c => c.slug === team.slug) + 1;
    const leader = sortedConstructors[0];
    const gap = realPosition === 1 ? 'Líder' : `-${leader.points - team.points} pts del líder`;

    const teamImage = team.image
        ? `<img class="detail-image" src="${team.image}" alt="${team.name} logo">`
        : '';

    // Banderas origen y base
    const originFlagHtml = team.originFlag
        ? `<img src="${team.originFlag}" class="detail-flag-img" alt=""> ${team.origin}`
        : team.origin || '—';
    const baseFlagHtml = team.baseFlag
        ? `<img src="${team.baseFlag}" class="detail-flag-img" alt=""> ${team.base}`
        : team.base || '—';

    // Pilotos con foto, bandera y puntos
    const driverCards = team.topDrivers.map(name => {
        const d = window.drivers.find(x => x.name === name);
        if (!d) return '';
        const dColor = (window.teamColors && window.teamColors[d.teamSlug]) || '#888';
        const pct = team.points > 0 ? Math.round((d.points / team.points) * 100) : 0;
        const dFlag = d.flagImg ? `<img src="${d.flagImg}" class="detail-flag-img" alt="">` : (d.flag || '');
        const dPhoto = d.photo ? `<img src="${d.photo}" class="driver-card-photo" alt="${d.name}" style="border-color:${dColor}">` : '';
        return `<div class="team-driver-card">
            ${dPhoto}
            <div class="team-driver-info">
                <div class="team-driver-name">${dFlag} <a href="driver.html?slug=${d.slug}" style="color:${dColor}">${d.name}</a></div>
                <div class="driver-bar-track" style="margin-top:0.4rem">
                    <div class="driver-bar-fill" style="width:${pct}%;background:${dColor}"></div>
                </div>
                <div class="team-driver-pts"><strong>${d.points}</strong> pts</div>
            </div>
        </div>`;
    }).join('');

    title.innerHTML = `${team.flagImg ? `<img src="${team.flagImg}" class="detail-flag-img" alt="">` : (team.flag || '')} ${team.name}`;
    subtitle.textContent = `${team.points} pts · P${realPosition} · ${team.championships} campeonatos`;

    detail.innerHTML = `
        <div class="detail-grid">
            <div class="detail-card-main">
                ${teamImage}
                <p class="driver-bio">${team.description}</p>
                <ul class="detail-list">
                    <li><strong>Posición:</strong> ${realPosition}º <span class="muted-text">(${gap})</span></li>
                    <li><strong>Puntos:</strong> ${team.points}</li>
                    <li><strong>Origen:</strong> ${originFlagHtml}</li>
                    <li><strong>Base:</strong> ${baseFlagHtml}</li>
                    <li><strong>Team Principal:</strong> ${team.teamPrincipal}</li>
                    <li><strong>Motor:</strong> ${team.engine}</li>
                    <li><strong>Campeonatos:</strong> ${team.championships}</li>
                </ul>
            </div>
            <div class="detail-aside">
                <h3>Pilotos</h3>
                <div class="team-drivers-grid">${driverCards}</div>
            </div>
        </div>`;
}

function initSearcher() {
    const input = document.getElementById('search-input');
    if (!input) return;

    input.addEventListener('input', () => {
        const results = searcher(input.value);
        renderSearchResults(results);
    });

    renderSearchResults([]);
}


// ─── COUNTDOWN ────────────────────────────────────────────────────────────────
function renderCountdown() {
    const el = document.getElementById('countdown');
    if (!el) return;
    const nextRace = (window.calendar || []).find(r => r.status === 'next' || r.status === 'upcoming');
    if (!nextRace) { el.style.display = 'none'; return; }
    const raceDate = new Date(`${nextRace.date}T${nextRace.time ? nextRace.time + ':00' : '12:00:00'}-03:00`);

    // Next sprint: find upcoming sprint weekend after current race
    const nextSprint = (window.calendar || []).find(r =>
        (r.status === 'next' || r.status === 'upcoming') && r.sprint && r.round !== nextRace.round
    );
    const sprintTag = nextRace.sprint
        ? '<span class="cd-sprint-badge">🏎 Fin de semana Sprint</span>'
        : (nextSprint ? '<span class="cd-next-sprint">Próximo Sprint: ' + nextSprint.flag + ' ' + nextSprint.name + ' (R' + nextSprint.round + ')</span>' : '');

    function tick() {
        const diff = raceDate - new Date();
        if (diff <= 0) { el.innerHTML = '<span class="countdown-live">¡EN VIVO AHORA!</span>'; return; }
        const d = Math.floor(diff / 86400000);
        const h = Math.floor((diff % 86400000) / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        el.innerHTML =
            '<div class="countdown-label">Próxima: ' + (nextRace.flag || '') + ' ' + nextRace.name + '</div>' +
            sprintTag +
            '<div class="countdown-time">' +
            '<span class="cd-unit"><strong>' + d + '</strong><small>días</small></span>' +
            '<span class="cd-sep">:</span>' +
            '<span class="cd-unit"><strong>' + String(h).padStart(2,'0') + '</strong><small>hs</small></span>' +
            '<span class="cd-sep">:</span>' +
            '<span class="cd-unit"><strong>' + String(m).padStart(2,'0') + '</strong><small>min</small></span>' +
            '<span class="cd-sep">:</span>' +
            '<span class="cd-unit"><strong>' + String(s).padStart(2,'0') + '</strong><small>seg</small></span>' +
            '</div>' +
            (nextRace.time ? '<div class="countdown-hour">🇦🇷 ' + nextRace.time + ' hs Argentina · Fox Sports / Disney+</div>' : '');
    }
    tick();
    setInterval(tick, 1000);
}

// ─── LÍDERES EN HOME ─────────────────────────────────────────────────────────
function renderChampionshipLeaders() {
    var dEl = document.getElementById('driver-leader');
    var tEl = document.getElementById('team-leader');
    if (dEl && window.drivers && window.drivers.length) {
        var d = window.getSortedDrivers()[0];
        var dColor = (window.teamColors && window.teamColors[d.teamSlug]) || '#888';
        var dFlag = d.flagImg ? '<img src="' + d.flagImg + '" class="detail-flag-img" alt="">' : (d.flag || '');
        dEl.innerHTML =
            '<div class="leader-label">Líder de pilotos</div>' +
            '<div class="leader-name" style="color:' + dColor + '">' + dFlag + ' ' + d.name + '</div>' +
            '<div class="leader-detail">' + d.team + ' · <strong>' + d.points + ' pts</strong></div>' +
            '<a class="detail-link" href="driver.html?slug=' + d.slug + '">Ver →</a>';
    }
    if (tEl && window.constructors && window.constructors.length) {
        var t = [...window.constructors].sort((a, b) => b.points - a.points)[0];
        var tColor = (window.teamColors && window.teamColors[t.slug]) || '#888';
        var tFlag = t.flagImg ? '<img src="' + t.flagImg + '" class="detail-flag-img" alt="">' : (t.flag || '');
        tEl.innerHTML =
            '<div class="leader-label">Líder de constructores</div>' +
            '<div class="leader-name" style="color:' + tColor + '">' + tFlag + ' ' + t.name + '</div>' +
            '<div class="leader-detail"><strong>' + t.points + ' pts</strong></div>' +
            '<a class="detail-link" href="team.html?slug=' + t.slug + '">Ver →</a>';
    }
}

// ─── RENDER: SUSCRIPCIÓN AL CALENDARIO (calendar.ics) ─────────────────────────
function renderIcsCard() {
    const el = document.getElementById('ics-card');
    if (!el) return;
    const host = window.location.host || 'f1-info-arg.pages.dev';
    const webcal = `webcal://${host}/calendar.ics`;
    const google = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;
    const upcoming = (window.calendar || []).some(c => c.status !== 'done');
    const year = new Date(window.calendar[0].date + 'T12:00:00').getFullYear();
    el.innerHTML = upcoming
        ? `<h2>📲 Llevate el calendario al celular</h2>
           <p>Suscribite una sola vez y todas las sesiones (prácticas, clasificación, sprint y carrera) aparecen en tu calendario <strong>con la hora argentina</strong>, con aviso 30 minutos antes de la clasificación, el sprint y la carrera. Si cambia un horario, se actualiza solo.</p>
           <div class="ics-actions">
               <a class="btn-ics" href="${webcal}">📅 Suscribirme (iPhone, Mac y Outlook)</a>
               <a class="btn-ics" href="${google}" target="_blank" rel="noopener noreferrer">Google Calendar (Android y web)</a>
               <a class="btn-ics" href="calendar.ics" download>⬇ Descargar el archivo</a>
           </div>`
        : `<h2>📲 Calendario para el celular</h2>
           <p>La temporada ${year} ya terminó. Cuando se publique el calendario de la próxima, acá vas a poder suscribirte para tener todas las sesiones en tu celular con la hora argentina. Mientras tanto podés descargar el archivo de esta temporada.</p>
           <div class="ics-actions"><a class="btn-ics" href="calendar.ics" download>⬇ Descargar calendario ${year}</a></div>`;
}

function renderCalendar(filter) {
    const list = document.getElementById('calendar-list-dynamic');
    if (!list || !window.calendar) return;
    filter = filter || 'all';

    const races = window.calendar.filter(race => {
        if (filter === 'upcoming') return race.status === 'next' || race.status === 'upcoming';
        if (filter === 'sprint') return !!race.sprint;
        if (filter === 'done') return race.status === 'done';
        return true;
    });

    if (!races.length) {
        list.innerHTML = '<li style="color:var(--muted);padding:1rem">No hay carreras que coincidan con este filtro.</li>';
        return;
    }

    const SUPPORT_LABELS = { f2: 'F2', f3: 'F3', fa: 'F1 Ac.' };
    const tvBadge = val => val === 'live'
        ? '<span class="tv-badge live">EN VIVO</span>'
        : '<span class="tv-badge delayed">DIFERIDO</span>';
    const fmtDate = iso => {
        if (!iso) return '';
        const d = new Date(iso + 'T00:00:00');
        const s = d.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' });
        return s.charAt(0).toUpperCase() + s.slice(1).replace('.', '');
    };

    list.innerHTML = races.map(race => {
        const sess = (window.calendarSessions && window.calendarSessions[race.round]) || null;
        const liClass = race.status === 'done' ? 'race-done'
            : race.status === 'next' ? 'race-next'
            : 'race-upcoming';

        const raceName = (race.name || '').replace('GP de ', '');
        const sprintTag = race.sprint ? ' <em class="sprint-tag">Sprint</em>' : '';
        const timeStr = race.time ? ` · <strong>${race.time} hs ARG</strong>` : '';
        const dateStr = race.status === 'done' ? `${fmtDate(race.date)} · ` : '';

        const supportChips = sess && sess.support
            ? `<div class="support-chips-row">${sess.support.map(s => `<span class="support-chip ${s}">${SUPPORT_LABELS[s] || s.toUpperCase()}</span>`).join('')}</div>`
            : '<div class="support-chips-row"></div>';

        const tvChips = (sess && sess.tv && race.status !== 'done')
            ? `<div class="tv-chips">
                <span class="tv-chip"><img src="img/Fox Sport.png" alt="Fox" class="tv-logo-sm"> ${tvBadge(sess.tv.fox)}</span>
                <span class="tv-chip"><img src="img/Disney+.png" alt="Disney+" class="tv-logo-sm"> ${tvBadge(sess.tv.disney)}</span>
              </div>`
            : '';

        const statusHtml = race.status === 'done'
            ? '<span class="race-status done">✅</span>'
            : race.status === 'next'
                ? '<span class="race-status next">🔜 PRÓXIMA</span>'
                : '<span class="race-status">⏳</span>';

        const hasResult = (window.races || []).some(r => r.round === race.round);
        const winnerHtml = race.status === 'done'
            ? (race.winner
                ? (hasResult
                    ? `<a class="race-winner" href="race.html?round=${race.round}" title="Ver resultado completo">🏆 ${race.winner} →</a>`
                    : `<span class="race-winner">🏆 ${race.winner}</span>`)
                : '<span class="race-winner">⏳ Resultado pendiente</span>')
            : '';

        const scheduleHtml = (sess && sess.sessions && race.status !== 'done')
            ? `<div class="race-schedule">${sess.sessions.map(s => {
                const dotClass = s.type === 'race' ? 'race-dot' : s.type === 'sprint' ? 'sprint-sched' : s.type;
                const rowClass = s.type === 'race' ? 'sched-row race-row' : 'sched-row';
                return `<div class="${rowClass}"><span class="sched-dot ${dotClass}"></span><span class="sched-label">${s.label}</span><span class="sched-time">${s.day} · ${s.time}</span></div>`;
            }).join('')}</div>`
            : '';

        return `<li class="${liClass}">
            <div class="race-main-row">
                <span class="race-round">R${race.round}</span>
                <span class="race-info">${dateStr}${race.flag} <strong>${raceName}</strong>${race.circuit ? ', ' + race.circuit : ''}${sprintTag}${timeStr}</span>
                ${supportChips}
                ${tvChips}
                ${winnerHtml}
                ${statusHtml}
            </div>
            ${scheduleHtml}
        </li>`;
    }).join('');
}

function initCalendarFilters() {
    const filterBar = document.getElementById('calendar-filters');
    if (!filterBar) return;
    filterBar.querySelectorAll('.cal-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            filterBar.querySelectorAll('.cal-filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderCalendar(btn.dataset.filter);
        });
    });
}

const SESSION_DURATION_MIN = {
    fp: 60, fp1: 60, fp2: 60, fp3: 60,
    qual: 60, quali: 60, 'sprint-quali': 45,
    sprint: 40, race: 130
};
const MONTH_ABBR = { ene:0, feb:1, mar:2, abr:3, may:4, jun:5, jul:6, ago:7, sep:8, oct:9, nov:10, dic:11 };

function parseSessionDate(dayStr, timeStr, year) {
    // dayStr viene como "Sáb 18 jul" — nombre del día, número, mes abreviado
    const m = dayStr.match(/(\d{1,2})\s+([a-záéíóú]{3})/i);
    const tm = (timeStr || '').match(/(\d{1,2}:\d{2})/); // acepta '10:00' o '10:00 hs'
    if (!m || !tm) return null;
    const day = parseInt(m[1]);
    const month = MONTH_ABBR[m[2].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')];
    if (month === undefined) return null;
    // Forzamos -03:00 (hora Argentina) explícito, igual que el countdown,
    // para que la detección no dependa de la zona horaria del visitante.
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return new Date(`${year}-${mm}-${dd}T${tm[1]}:00-03:00`);
}

function renderLiveSessionBanner() {
    const el = document.getElementById('live-session-card');
    if (!el || !window.calendar || !window.calendarSessions) return;

    const candidates = window.calendar.filter(r => r.status === 'next' || r.status === 'upcoming');
    const now = new Date();
    let liveSession = null, liveRace = null;

    for (const race of candidates) {
        const sess = window.calendarSessions[race.round];
        if (!sess || !sess.sessions) continue;
        for (const s of sess.sessions) {
            const start = parseSessionDate(s.day, s.time, parseInt(race.date.slice(0, 4)));
            if (!start) continue;
            const durMin = SESSION_DURATION_MIN[s.type] || 60;
            const end = new Date(start.getTime() + durMin * 60000);
            if (now >= start && now <= end) { liveSession = s; liveRace = race; break; }
        }
        if (liveSession) break;
    }

    if (!liveSession) { el.style.display = 'none'; return; }

    el.style.display = '';
    el.innerHTML = `
        <div class="live-session-inner">
            <span class="live-dot"></span>
            <div class="live-session-text">
                <strong>¡EN VIVO AHORA!</strong>
                <span>${liveSession.label} — ${liveRace.flag} ${liveRace.name}</span>
            </div>
            <a href="calendar.html" class="live-session-link">Ver calendario →</a>
        </div>
    `;
}

function renderHomeStats() {
    if (!window.calendar) return;
    const done = window.calendar.filter(r => r.status === 'done').length;
    const remaining = window.calendar.length - done;
    const setStat = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };
    setStat('stat-races-done', done);
    setStat('stat-races-remaining', remaining);
    setStat('stat-teams', (window.constructors || []).length);
    setStat('stat-drivers', (window.drivers || []).length);
}

// ─── INIT ─────────────────────────────────────────────────────────────────────
// ─── RENDER: DETALLE DE UNA CARRERA ──────────────────────────────────────────
function renderRaceDetail() {
    const content = document.getElementById('race-content');
    const title = document.getElementById('race-title');
    const subtitle = document.getElementById('race-subtitle');
    if (!content || !title || !subtitle) return;

    const round = parseInt(new URLSearchParams(window.location.search).get('round'), 10);
    const races = window.races || [];
    const drivers = window.drivers || [];
    const idx = races.findIndex(r => r.round === round);
    const cal = (window.calendar || []).find(c => c.round === round);

    const chips = races.map(r =>
        `<a class="rd-chip${r.round === round ? ' active' : ''}" href="race.html?round=${r.round}" title="${escapeHtml(r.name)}">${r.flag} ${escapeHtml(r.short)}</a>`
    ).join('');

    if (idx < 0) {
        title.textContent = cal ? cal.name : 'Carrera no encontrada';
        subtitle.textContent = cal
            ? 'Todavía no hay resultados cargados para esta carrera.'
            : 'Elegí una de las carreras disputadas.';
        content.innerHTML = `<p class="empty-message">${cal ? '⏳ Resultado pendiente.' : 'No existe esta carrera.'}</p>
            <div class="rd-chips">${chips}</div>`;
        return;
    }

    const race = races[idx];
    const raceTitle = cal ? cal.name : `GP de ${race.name}`;
    document.title = `${raceTitle} 2026 — Resultados — F1 Info ARG`;

    const fmtLong = iso => {
        if (!iso) return '';
        const s = new Date(iso + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        return s.charAt(0).toUpperCase() + s.slice(1);
    };
    title.innerHTML = `${race.flag} ${escapeHtml(raceTitle)}`;
    subtitle.textContent = [`Ronda ${race.round}`, cal && fmtLong(cal.date), cal && cal.circuit].filter(Boolean).join(' · ');

    const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };
    const byName = n => drivers.find(d => d.name === n);
    const driverLink = d => d
        ? `<a href="driver.html?slug=${d.slug}">${escapeHtml(d.name)}</a>`
        : '<span class="muted-text">Sin dato</span>';

    const classified = drivers.filter(d => d.raceResults && d.raceResults[idx] != null)
        .sort((a, b) => a.raceResults[idx] - b.raceResults[idx]);
    const absent = drivers.filter(d => d.raceResults && d.raceResults[idx] == null && !d.substitute && !(d.debutRound && race.round < d.debutRound));

    const teamOf = d => {
        const slug = window.getTeamSlugForRound(d, race.round);
        return { slug, obj: window.findConstructorBySlug(slug), color: window.getTeamColor(slug) };
    };

    // Podio
    const podium = classified.slice(0, 3).map(d => {
        const t = teamOf(d);
        const pos = d.raceResults[idx];
        return `<a class="rd-podium-card" href="driver.html?slug=${d.slug}" style="border-top-color:${t.color}">
            <span class="rd-medal">${medals[pos]}</span>
            ${d.photo ? `<img class="rd-podium-photo" src="${d.photo}" alt="${escapeHtml(d.name)}" style="border-color:${t.color}">` : ''}
            <strong>${escapeHtml(d.name)}</strong>
            <span class="muted-text">${t.obj ? escapeHtml(t.obj.name) : ''}</span>
        </a>`;
    }).join('');

    // Clasificación de la carrera
    const raceRows = classified.map(d => {
        const pos = d.raceResults[idx];
        const rp = window.getRoundPoints(d, idx);
        const t = teamOf(d);
        const sp = d.sprintResults ? d.sprintResults[idx] : null;
        const cls = pos === 1 ? 'row-win' : (pos <= 3 ? 'row-podium' : '');
        return `<tr class="${cls}">
            <td class="pos-cell">${medals[pos] ? medals[pos] + ' ' : ''}${pos}º</td>
            <td><span class="rd-dot" style="background:${t.color}"></span>${driverLink(d)}${d.substitute ? ' <em class="sprint-tag">suplente</em>' : ''}</td>
            <td>${t.obj ? escapeHtml(t.obj.name) : ''}</td>
            ${race.sprint ? `<td class="pos-cell">${sp != null ? sp + 'º' : '—'}</td>` : ''}
            <td class="pts-mini">${rp.total > 0 ? '+' + rp.total : '—'}${rp.sprint > 0 ? ` <small class="muted-text" title="Incluye ${rp.sprint} pts del sprint">(${rp.sprint} S)</small>` : ''}</td>
        </tr>`;
    }).join('');

    // Clasificación del sprint (si hubo)
    let sprintHtml = '';
    if (race.sprint) {
        const sprinters = drivers.filter(d => d.sprintResults && d.sprintResults[idx] != null)
            .sort((a, b) => a.sprintResults[idx] - b.sprintResults[idx]);
        if (sprinters.length) {
            sprintHtml = `<h3 class="rd-h3">⚡ Sprint</h3>
            <table class="results-mini-table rd-table"><thead><tr><th>Pos.</th><th>Piloto</th><th>Equipo</th><th>Pts.</th></tr></thead><tbody>
            ${sprinters.map(d => {
                const p = d.sprintResults[idx], t = teamOf(d);
                const pts = window.getRoundPoints(d, idx).sprint;
                return `<tr class="${p === 1 ? 'row-win' : (p <= 3 ? 'row-podium' : '')}">
                    <td class="pos-cell">${medals[p] ? medals[p] + ' ' : ''}${p}º</td>
                    <td><span class="rd-dot" style="background:${t.color}"></span>${driverLink(d)}${d.substitute ? ' <em class="sprint-tag">suplente</em>' : ''}</td>
                    <td>${t.obj ? escapeHtml(t.obj.name) : ''}</td>
                    <td class="pts-mini">${pts > 0 ? '+' + pts : '—'}</td></tr>`;
            }).join('')}</tbody></table>`;
        }
    }

    // Campeonato después de esta carrera
    const afterRows = drivers.map(d => ({ d, pts: window.getCumulativePoints(d)[idx] || 0 }))
        .sort((a, b) => b.pts - a.pts || a.d.name.localeCompare(b.d.name, 'es'))
        .slice(0, 5);
    const leaderPts = afterRows[0] ? afterRows[0].pts : 0;
    const afterHtml = afterRows.map((x, i) => `<tr>
        <td class="pos-cell">${i + 1}º</td>
        <td><span class="rd-dot" style="background:${window.getTeamColor(x.d.teamSlug)}"></span>${driverLink(x.d)}</td>
        <td class="pts-mini">${x.pts}${i > 0 ? ` <small class="muted-text">(-${leaderPts - x.pts})</small>` : ''}</td></tr>`).join('');

    const prev = races[idx - 1], next = races[idx + 1];
    const poleDriver = byName(race.polePosition), flDriver = byName(race.fastestLap);

    content.innerHTML = `
        <div class="rd-meta">
            <div class="rd-meta-item"><span class="muted-text">Ganador</span><strong>${driverLink(classified[0])}</strong></div>
            <div class="rd-meta-item"><span class="muted-text">Pole position</span><strong>${driverLink(poleDriver)}</strong></div>
            <div class="rd-meta-item"><span class="muted-text">Vuelta rápida</span><strong>${race.fastestLap ? driverLink(flDriver) : '<span class="muted-text">Sin dato</span>'}</strong></div>
            ${race.sprint ? '<div class="rd-meta-item"><span class="muted-text">Formato</span><strong>Fin de semana con sprint</strong></div>' : ''}
        </div>
        <div class="rd-actions">
            <button type="button" class="rd-share-btn" id="rd-share-btn">📤 Compartir resultado</button>
            <button type="button" class="rd-share-btn" id="rd-copy-btn">🔗 Copiar enlace</button>
        </div>
        <div class="rd-podium">${podium}</div>
        <div class="detail-grid">
            <div class="detail-card-main">
                <h3 class="rd-h3">🏁 Clasificación de la carrera</h3>
                <table class="results-mini-table rd-table">
                    <thead><tr><th>Pos.</th><th>Piloto</th><th>Equipo</th>${race.sprint ? '<th>Sprint</th>' : ''}<th>Pts.</th></tr></thead>
                    <tbody>${raceRows}</tbody>
                </table>
                ${absent.length ? `<p class="muted-text rd-note">No corrió${absent.length > 1 ? 'n' : ''}: ${absent.map(d => escapeHtml(d.name)).join(', ')}.</p>` : ''}
                ${sprintHtml}
            </div>
            <div class="detail-aside">
                <h3 class="rd-h3">📊 Campeonato tras esta carrera</h3>
                <table class="results-mini-table rd-table"><tbody>${afterHtml}</tbody></table>
                <p class="muted-text rd-note">Puntos de carrera y sprint acumulados hasta la ronda ${race.round}.</p>
            </div>
        </div>
        <nav class="rd-nav">
            ${prev ? `<a class="rd-nav-link" href="race.html?round=${prev.round}">← ${prev.flag} ${escapeHtml(prev.name)}</a>` : '<span></span>'}
            <a class="rd-nav-link" href="calendar.html">📅 Calendario</a>
            ${next ? `<a class="rd-nav-link" href="race.html?round=${next.round}">${next.flag} ${escapeHtml(next.name)} →</a>` : '<span></span>'}
        </nav>
        <div class="rd-chips">${chips}</div>`;

    const shareBtn = document.getElementById('rd-share-btn');
    if (shareBtn) shareBtn.addEventListener('click', () => shareRaceResult(idx));
    const copyBtn = document.getElementById('rd-copy-btn');
    if (copyBtn) copyBtn.addEventListener('click', () => {
        const done = txt => { copyBtn.textContent = txt; setTimeout(() => { copyBtn.textContent = '🔗 Copiar enlace'; }, 2000); };
        try { navigator.clipboard.writeText(window.location.href).then(() => done('✅ Enlace copiado'), () => done('No se pudo copiar')); }
        catch (e) { done('No se pudo copiar'); }
    });
}

// ─── RENDER: SECCIÓN DE COLAPINTO ─────────────────────────────────────────────
function renderColapinto() {
    const el = document.getElementById('colapinto-content');
    if (!el) return;
    const d = window.findDriverBySlug('franco-colapinto');
    if (!d) { el.innerHTML = '<p class="empty-message">No hay datos de Colapinto.</p>'; return; }

    const races = window.races || [];
    const mate = window.drivers.find(x => x.teamSlug === d.teamSlug && x.slug !== d.slug && !x.substitute) || null;
    const color = window.getTeamColor(d.teamSlug);
    const mateColor = mate ? window.getTeamColor(mate.teamSlug) : '#888';
    const sorted = window.getSortedDrivers();
    const position = sorted.findIndex(x => x.slug === d.slug) + 1;
    const teamObj = window.findConstructorBySlug(d.teamSlug);

    const rows = races.map((race, i) => ({
        race, i,
        pos: d.raceResults[i], mpos: mate ? mate.raceResults[i] : null,
        pts: window.getRoundPoints(d, i).total, mpts: mate ? window.getRoundPoints(mate, i).total : 0,
    }));
    const raced = rows.filter(x => x.pos != null);
    const scoring = rows.filter(x => x.pts > 0);
    const best = raced.length ? Math.min(...raced.map(x => x.pos)) : null;
    const bestRaces = raced.filter(x => x.pos === best);
    const avg = raced.length ? raced.reduce((s, x) => s + x.pos, 0) / raced.length : 0;
    const both = rows.filter(x => x.pos != null && x.mpos != null);
    const ahead = both.filter(x => x.pos < x.mpos).length;
    const behind = both.length - ahead;
    const bestRound = bestRaces[0];

    // Gráfico de puntos acumulados (Colapinto vs compañero)
    const W = 560, H = 210, P = { t: 14, r: 16, b: 30, l: 38 };
    const iW = W - P.l - P.r, iH = H - P.t - P.b;
    const cumA = window.getCumulativePoints(d);
    const cumB = mate ? window.getCumulativePoints(mate) : [];
    const maxY = Math.max(...cumA, ...cumB, 1);
    const n = races.length;
    const xS = i => P.l + (n > 1 ? (i / (n - 1)) * iW : iW / 2);
    const yS = v => P.t + iH - (v / maxY) * iH;
    const line = (vals, c, w) => vals.length > 1
        ? `<polyline points="${vals.map((v, i) => `${xS(i)},${yS(v)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>` : '';
    const grid = [0, 0.5, 1].map(t => {
        const y = P.t + iH - t * iH;
        return `<line x1="${P.l}" x2="${P.l + iW}" y1="${y}" y2="${y}" stroke="rgba(128,128,128,0.2)"/><text x="${P.l - 5}" y="${y + 3}" text-anchor="end" fill="#888" font-size="9">${Math.round(t * maxY)}</text>`;
    }).join('');
    const labels = races.map((r, i) => `<text x="${xS(i)}" y="${H - 8}" text-anchor="middle" fill="#888" font-size="8">${escapeHtml(r.short)}</text>`).join('');
    const dots = cumA.map((v, i) => `<circle cx="${xS(i)}" cy="${yS(v)}" r="3.5" fill="${color}"><title>${escapeHtml(races[i].name)}: ${v} pts</title></circle>`).join('');
    const chart = `<svg viewBox="0 0 ${W} ${H}" class="points-chart" role="img" aria-label="Puntos acumulados de Colapinto${mate ? ' y ' + escapeHtml(mate.name) : ''}">
        ${grid}${labels}${mate ? line(cumB, mateColor, 2) : ''}${line(cumA, color, 3)}${dots}</svg>`;

    // Tabla carrera por carrera
    const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };
    const fmtPos = p => p == null ? '<span class="dnf">—</span>' : (medals[p] ? medals[p] + ' ' : '') + p + 'º';
    const tableRows = rows.map(x => {
        const win = x.pos != null && x.mpos != null ? (x.pos < x.mpos ? 'ahead' : 'behind') : '';
        return `<tr class="${win === 'ahead' ? 'sp-ahead' : ''}">
            <td><a href="race.html?round=${x.race.round}">${x.race.flag} ${escapeHtml(x.race.name)}</a>${x.race.sprint ? ' <em class="sprint-tag">S</em>' : ''}</td>
            <td class="pos-cell">${fmtPos(x.pos)}</td>
            <td class="pts-mini">${x.pts > 0 ? '+' + x.pts : '—'}</td>
            ${mate ? `<td class="pos-cell">${fmtPos(x.mpos)}</td><td class="pts-mini">${x.mpts > 0 ? '+' + x.mpts : '—'}</td>` : ''}
        </tr>`;
    }).join('');

    // Momentos de la temporada, calculados con los datos
    const items = [];
    if (bestRound) items.push(`Mejor resultado: <strong>${best}º</strong> en ${bestRaces.map(x => `${x.race.flag} ${escapeHtml(x.race.name)}`).join(' y ')}${bestRound.pts ? ` (+${bestRound.pts} pts)` : ''}.`);
    items.push(`Sumó puntos en <strong>${scoring.length}</strong> de ${races.length} fechas (contando carreras y sprints).`);
    if (both.length && mate) items.push(`Terminó por delante de ${escapeHtml(mate.name)} en <strong>${ahead}</strong> de ${both.length} carreras en las que corrieron los dos.`);
    const gpTop10 = raced.filter(x => x.pos <= 10).length;
    items.push(`Terminó dentro de los 10 primeros en <strong>${gpTop10}</strong> carreras.`);

    const flagHtml = d.flagImg ? `<img src="${d.flagImg}" alt="${escapeHtml(d.nationality)}" class="detail-flag-img">` : (d.flag || '');
    el.innerHTML = `
        <div class="sp-hero">
            ${d.photo ? `<img class="driver-photo sp-photo" src="${d.photo}" alt="${escapeHtml(d.name)}" style="border:3px solid ${color};box-shadow:0 0 18px ${color}44">` : ''}
            <div class="sp-hero-info">
                <h2 class="sp-name">${flagHtml} ${escapeHtml(d.name)}</h2>
                <p class="muted-text">${escapeHtml(d.team)} · ${escapeHtml(d.nationality)}</p>
                <div class="driver-stats-row">
                    <div class="driver-stat-pill" style="border-color:${color}"><span class="stat-pill-num">${position}º</span><span class="stat-pill-label">Campeonato</span></div>
                    <div class="driver-stat-pill" style="border-color:${color}"><span class="stat-pill-num">${d.points}</span><span class="stat-pill-label">Puntos</span></div>
                    <div class="driver-stat-pill" style="border-color:${color}"><span class="stat-pill-num">${best != null ? best + 'º' : '—'}</span><span class="stat-pill-label">Mejor resultado</span></div>
                    <div class="driver-stat-pill" style="border-color:${color}"><span class="stat-pill-num">${scoring.length}</span><span class="stat-pill-label">Fechas con puntos</span></div>
                    <div class="driver-stat-pill" style="border-color:${color}"><span class="stat-pill-num">${avg ? 'P' + avg.toFixed(1) : '—'}</span><span class="stat-pill-label">Llegada promedio</span></div>
                </div>
                <p class="driver-bio">${escapeHtml(d.bio)}</p>
                <p><a class="detail-link-inline" href="driver.html?slug=${d.slug}">Ver ficha completa →</a>
                   ${teamObj ? ` · <a class="detail-link-inline" href="team.html?slug=${teamObj.slug}">${escapeHtml(teamObj.name)} →</a>` : ''}</p>
            </div>
        </div>
        ${mate && both.length ? `
        <h3 class="rd-h3">⚔️ Frente a ${escapeHtml(mate.name)}</h3>
        <div class="sp-h2h">
            <span class="sp-h2h-side" style="color:${color}"><strong>${ahead}</strong> ${escapeHtml(d.name.split(' ').pop())}</span>
            <div class="sp-h2h-bar"><span style="width:${(ahead / both.length) * 100}%;background:${color}"></span><span style="width:${(behind / both.length) * 100}%;background:${mateColor}"></span></div>
            <span class="sp-h2h-side" style="color:${mateColor}">${escapeHtml(mate.name.split(' ').pop())} <strong>${behind}</strong></span>
        </div>
        <p class="muted-text rd-note">Posición final en las ${both.length} carreras en las que corrieron los dos. Puntos del campeonato: ${d.points} contra ${mate.points}.</p>` : ''}
        <h3 class="rd-h3">📈 Puntos acumulados</h3>
        <div class="chart-wrapper">${chart}
            <p class="muted-text rd-note"><span style="color:${color}">●</span> ${escapeHtml(d.name)}${mate ? ` · <span style="color:${mateColor}">●</span> ${escapeHtml(mate.name)}` : ''}</p>
        </div>
        <h3 class="rd-h3">✨ Momentos de la temporada</h3>
        <ul class="detail-list">${items.map(t => `<li>${t}</li>`).join('')}</ul>
        <h3 class="rd-h3">🏁 Carrera por carrera</h3>
        <table class="results-mini-table rd-table">
            <thead><tr><th>Carrera</th><th>Colapinto</th><th>Pts.</th>${mate ? `<th>${escapeHtml(mate.name.split(' ').pop())}</th><th>Pts.</th>` : ''}</tr></thead>
            <tbody>${tableRows}</tbody>
        </table>
        ${mate ? '<p class="muted-text rd-note">Las filas resaltadas son las carreras en las que terminó por delante de su compañero.</p>' : ''}`;
}

// ─── RENDER: BANNER DE CAMPEÓN (home) ─────────────────────────────────────────
function renderChampionBanner() {
    const el = document.getElementById('champion-banner');
    if (!el || !window.getChampionshipStatus) return;
    const st = window.getChampionshipStatus();
    const parts = [];
    if (st.drivers.champion) parts.push(`🏆 ${escapeHtml(st.drivers.champion.name)}, campeón del mundo 2026`);
    if (st.teams.champion) parts.push(`${escapeHtml(st.teams.champion.name)}, campeón de constructores`);
    if (!parts.length) { el.style.display = 'none'; return; }
    el.innerHTML = `<span class="champion-banner-text">${parts.join(' · ')}</span><span class="champion-banner-cta">Ver el campeonato →</span>`;
    el.style.display = '';
}

// ─── RENDER: CAMPEONATO (quién ganó, quién puede ganar y qué falta) ───────────
function renderChampionship() {
    const el = document.getElementById('champ-content');
    if (!el) return;
    const st = window.getChampionshipStatus();
    const D = st.drivers, T = st.teams, rem = st.remaining;
    const lastRace = window.races[window.races.length - 1];

    const badge = s => s === 'champion' ? '<span class="champ-badge champ-badge-gold">🏆 Campeón</span>'
        : (s === 'alive' ? '<span class="champ-badge champ-badge-alive">Con chances</span>'
        : '<span class="champ-badge champ-badge-out">Sin chances</span>');
    const clinchText = at => at ? `Se aseguró el título en el GP de ${escapeHtml(at.name)} (ronda ${at.round}), cuando su ventaja ya era mayor que todos los puntos que quedaban en juego.` : '';

    const hero = (label, icon, block, nameHtml, extra) => {
        if (block.champion) {
            return `<div class="champ-hero champ-hero-won">
                <span class="champ-hero-icon">${icon}</span>
                <div><span class="champ-hero-label">${label}</span>
                <h2 class="champ-hero-name">${nameHtml}</h2>
                <p>${block.rows[0].points} puntos. ${clinchText(block.clinchedAt)}</p>${extra || ''}</div></div>`;
        }
        const second = block.rows[1];
        return `<div class="champ-hero">
            <span class="champ-hero-icon">🏁</span>
            <div><span class="champ-hero-label">${label}</span>
            <h2 class="champ-hero-name">Todavía abierto</h2>
            <p>Lidera ${nameHtml} con ${block.rows[0].points} puntos${second ? `, a ${block.rows[0].points - second.points} del segundo` : ''}.
            Quedan ${rem.length} ${rem.length === 1 ? 'carrera' : 'carreras'} y ${block.maxLeft} puntos en juego.</p></div></div>`;
    };

    const dChamp = D.champion;
    const dName = dChamp ? `<a href="driver.html?slug=${dChamp.slug}">${escapeHtml(dChamp.name)}</a>` : (D.rows[0] ? `<a href="driver.html?slug=${D.rows[0].item.slug}">${escapeHtml(D.rows[0].item.name)}</a>` : '');
    const tChamp = T.champion;
    const tName = tChamp ? `<a href="team.html?slug=${tChamp.slug}">${escapeHtml(tChamp.name)}</a>` : (T.rows[0] ? `<a href="team.html?slug=${T.rows[0].item.slug}">${escapeHtml(T.rows[0].item.name)}</a>` : '');
    const youngest = dChamp && dChamp.slug === 'kimi-antonelli'
        ? `<p class="champ-note">Con ${dChamp.age} años, es el campeón más joven de la historia de la Fórmula 1.</p>` : '';

    const driverRows = D.rows.map(r => {
        const d = r.item;
        const tag = d.substitute ? ' <em class="sprint-tag">suplente</em>' : (d.departed ? ' <em class="sprint-tag">ya no corre</em>' : '');
        return `<tr class="${r.status === 'out' ? 'champ-out' : ''}">
            <td class="pos-cell">${r.rank}º</td>
            <td><span class="rd-dot" style="background:${window.getTeamColor(d.teamSlug)}"></span><a href="driver.html?slug=${d.slug}">${escapeHtml(d.name)}</a>${tag}</td>
            <td class="pts-mini">${r.points}</td>
            <td class="pts-mini">${r.gap === 0 ? '—' : '-' + r.gap}</td>
            <td class="pts-mini">${r.maxPossible}</td>
            <td>${badge(r.status)}</td></tr>`;
    }).join('');
    const teamRows = T.rows.map(r => {
        const t = r.item;
        return `<tr class="${r.status === 'out' ? 'champ-out' : ''}">
            <td class="pos-cell">${r.rank}º</td>
            <td><span class="rd-dot" style="background:${window.getTeamColor(t.slug)}"></span><a href="team.html?slug=${t.slug}">${escapeHtml(t.name)}</a></td>
            <td class="pts-mini">${r.points}</td>
            <td class="pts-mini">${r.gap === 0 ? '—' : '-' + r.gap}</td>
            <td class="pts-mini">${r.maxPossible}</td>
            <td>${badge(r.status)}</td></tr>`;
    }).join('');
    const head = '<thead><tr><th>Pos.</th><th>%s</th><th>Pts.</th><th>Dif.</th><th>Máx. posible</th><th>Estado</th></tr></thead>';

    const fmtDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long' });
    const remHtml = rem.length
        ? `<ul class="champ-remaining">${rem.map(c => `<li><span>${c.flag} <strong>${escapeHtml(c.name)}</strong></span><span class="muted-text">${fmtDate(c.date)}${c.sprint ? ' · con sprint' : ''}</span></li>`).join('')}</ul>`
        : '<p class="muted-text">La temporada terminó: no quedan carreras por disputar.</p>';
    const remTitle = rem.length ? '📅 Lo que queda por disputar' : '🏁 Temporada finalizada';
    const remNote = rem.length
        ? `Puntos máximos en juego: <strong>${D.maxLeft}</strong> por piloto y <strong>${T.maxLeft}</strong> por equipo.${lastRace ? ` Datos hasta el GP de ${escapeHtml(lastRace.name)}.` : ''}`
        : `Clasificaciones finales${lastRace ? ` tras el GP de ${escapeHtml(lastRace.name)}` : ''}.`;

    el.innerHTML = `
        <div class="champ-heroes">
            ${hero('Campeonato de pilotos', '🏆', D, dName, youngest)}
            ${hero('Campeonato de constructores', '🏆', T, tName)}
        </div>
        <h3 class="rd-h3">${remTitle}</h3>
        ${remHtml}
        <p class="muted-text rd-note">${remNote}</p>
        <h3 class="rd-h3">👤 Pilotos: quién puede ser campeón</h3>
        <div class="table-scroll"><table class="results-mini-table rd-table champ-table">${head.replace('%s', 'Piloto')}<tbody>${driverRows}</tbody></table></div>
        <h3 class="rd-h3">🏭 Constructores: quién puede ser campeón</h3>
        <div class="table-scroll"><table class="results-mini-table rd-table champ-table">${head.replace('%s', 'Equipo')}<tbody>${teamRows}</tbody></table></div>
        <p class="muted-text rd-note">Cómo se calcula: <strong>Máx. posible</strong> es lo que sumaría un piloto o equipo si ganara todo lo que queda
        (25 puntos por carrera y 8 por sprint; un equipo, con doblete, 43 por carrera y 15 por sprint). No hay punto por vuelta rápida en 2026.
        Si un rival puede igualar al líder, se lo cuenta como "con chances" porque el desempate es por victorias.</p>`;
}

// ─── NOTICIAS: notas cargadas a mano + resumen automático de cada fecha ───────
const NEWS_PAGE_SIZE = 10;
function safeUrl(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; }
function listEs(names) {
    if (names.length <= 1) return names.join('');
    return names.slice(0, -1).join(', ') + ' y ' + names[names.length - 1];
}
function fmtNewsDate(iso) {
    if (!iso) return '';
    return new Date(iso + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
}

// Resumen de una fecha, armado solo con los datos del sitio (resultados, pole, vuelta rápida, campeonato)
function buildRaceRecap(idx) {
    const races = window.races, drivers = window.drivers;
    const race = races[idx];
    const cal = (window.calendar || []).find(c => c.round === race.round);
    const cls = drivers.filter(d => d.raceResults && d.raceResults[idx] != null).sort((a, b) => a.raceResults[idx] - b.raceResults[idx]);
    if (cls.length < 3) return null;
    const [p1, p2, p3] = cls;
    const teamName = d => { const t = window.findConstructorBySlug(window.getTeamSlugForRound(d, race.round)); return t ? t.name : d.team; };
    const st = window.getChampionshipStatus();
    const cumAt = (d, i) => (i < 0 ? 0 : (window.getCumulativePoints(d)[i] || 0));
    const lines = [];
    const tags = ['Resumen'];

    lines.push(`${p1.name} (${teamName(p1)}) ganó el GP de ${race.name}, por delante de ${p2.name} y ${p3.name}.`);
    if (race.polePosition) lines.push(race.polePosition === p1.name ? 'También había conseguido la pole.' : `La pole fue de ${race.polePosition}.`);
    if (race.fastestLap) lines.push(`La vuelta rápida fue de ${race.fastestLap}.`);
    if (race.sprint) {
        const s = drivers.find(d => d.sprintResults && d.sprintResults[idx] === 1);
        if (s) lines.push(`El sprint lo ganó ${s.name}.`);
    }

    const cum = drivers.map(d => ({ d, pts: cumAt(d, idx) })).sort((a, b) => b.pts - a.pts || a.d.name.localeCompare(b.d.name, 'es'));
    const leader = cum[0], second = cum[1];
    const dClinch = st.drivers.clinchedAt && st.drivers.clinchedAt.round === race.round ? st.drivers.champion : null;
    const tClinch = st.teams.clinchedAt && st.teams.clinchedAt.round === race.round ? st.teams.champion : null;
    if (dClinch) {
        lines.push(`🏆 ${dClinch.name} se consagró campeón del mundo con ${leader.pts} puntos.`);
        tags.push('Campeonato');
    } else {
        lines.push(`${leader.d.name} lidera el campeonato con ${leader.pts} puntos${second ? `, a ${leader.pts - second.pts} de ${second.d.name}` : ''}.`);
    }
    if (tClinch) {
        lines.push(`🏆 ${tClinch.name} se aseguró el campeonato de constructores.`);
        if (!tags.includes('Campeonato')) tags.push('Campeonato');
    }
    if (idx === races.length - 1 && st.remaining.length === 0) {
        const top = cum.slice(0, 3).map((x, i) => `${i + 1}.º ${x.d.name} (${x.pts})`);
        lines.push(`Así terminó el campeonato de pilotos: ${top.join(', ')}.`);
    }
    if (idx > 0) {
        const first = drivers.filter(d => cumAt(d, idx - 1) === 0 && cumAt(d, idx) > 0);
        if (first.length) lines.push(`Primeros puntos de la temporada para ${listEs(first.map(d => d.name))}.`);
    }
    const debuts = drivers.filter(d => d.debutRound === race.round);
    if (debuts.length) lines.push(`Debut en la F1 de ${listEs(debuts.map(d => d.name))}.`);
    const subs = cls.filter(d => d.substitute && d.debutRound !== race.round);
    if (subs.length) lines.push(`Corri${subs.length > 1 ? 'eron' : 'ó'} como suplente${subs.length > 1 ? 's' : ''}: ${listEs(subs.map(d => d.name))}.`);
    const col = window.findDriverBySlug('franco-colapinto');
    if (col && col.raceResults && col.raceResults[idx] != null) {
        const pos = col.raceResults[idx], pts = window.getRoundPoints(col, idx).total;
        lines.push(`🇦🇷 Colapinto terminó ${pos}º${pts > 0 ? ` y sumó ${pts} ${pts === 1 ? 'punto' : 'puntos'}` : ''}.`);
        if (pts > 0) tags.push('Colapinto');
    }

    let title = `GP de ${race.name}: ganó ${p1.name}`;
    if (dClinch) title += ` y ${dClinch.name} es campeón del mundo`;
    else if (tClinch) title += ` y ${tClinch.name} es campeón de constructores`;
    return { type: 'resumen', date: cal ? cal.date : '', round: race.round, title, body: lines.join(' '), tags, href: `race.html?round=${race.round}` };
}

function getNewsFeed() {
    const items = [];
    (window.newsItems || []).forEach(n => items.push({
        type: 'nota', date: n.date, title: n.title, body: n.summary, source: n.source,
        url: safeUrl(n.url), tags: n.tags || [], round: 0
    }));
    (window.races || []).forEach((_, i) => { const r = buildRaceRecap(i); if (r) items.push(r); });
    return items.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.round || 0) - (a.round || 0));
}

function newsCardHtml(it) {
    const isNote = it.type === 'nota';
    const tags = (it.tags || []).filter(t => t !== 'Resumen')
        .map(t => `<span class="news-tag${t === 'Colapinto' ? ' news-tag-ar' : ''}">${t === 'Colapinto' ? '🇦🇷 ' : ''}${escapeHtml(t)}</span>`).join('');
    let foot;
    if (isNote) {
        foot = it.url
            ? `<a class="news-link" href="${escapeHtml(it.url)}" target="_blank" rel="noopener noreferrer">Leer en ${escapeHtml(it.source || 'la fuente')} ↗</a>`
            : (it.source ? `<span class="muted-text">Fuente: ${escapeHtml(it.source)}</span>` : '');
    } else {
        foot = `<a class="news-link" href="${escapeHtml(it.href)}">Ver el resultado completo →</a>`;
    }
    return `<article class="news-card">
        <div class="news-meta"><span class="news-type">${isNote ? '📝 Nota' : '🏁 Resumen'}</span><span class="muted-text">${escapeHtml(fmtNewsDate(it.date))}</span>${tags}</div>
        <h3 class="news-title">${escapeHtml(it.title)}</h3>
        <p class="news-body">${escapeHtml(it.body)}</p>
        ${foot ? `<div class="news-foot">${foot}</div>` : ''}
    </article>`;
}

// ─── RENDER: PÁGINA DE NOTICIAS ───────────────────────────────────────────────
function renderNews() {
    const feedEl = document.getElementById('news-feed');
    const filtersEl = document.getElementById('news-filters');
    const moreEl = document.getElementById('news-more');
    if (!feedEl || !filtersEl) return;
    const all = getNewsFeed();
    const FILTERS = [
        ['todas', 'Todas', () => true],
        ['colapinto', '🇦🇷 Colapinto', i => i.tags.includes('Colapinto')],
        ['campeonato', '🏆 Campeonato', i => i.tags.includes('Campeonato')],
        ['notas', '📝 Notas', i => i.type === 'nota'],
        ['resumenes', '🏁 Resúmenes', i => i.type === 'resumen'],
    ];
    let active = 'todas', shown = NEWS_PAGE_SIZE;
    const draw = () => {
        const f = FILTERS.find(x => x[0] === active);
        const list = all.filter(f[2]);
        filtersEl.innerHTML = FILTERS.map(x => `<button type="button" class="news-chip${x[0] === active ? ' active' : ''}" data-f="${x[0]}">${x[1]} <span class="news-count">${all.filter(x[2]).length}</span></button>`).join('');
        feedEl.innerHTML = list.length ? list.slice(0, shown).map(newsCardHtml).join('') : '<p class="empty-message">No hay novedades con este filtro.</p>';
        if (moreEl) moreEl.innerHTML = list.length > shown ? `<button type="button" class="news-more-btn" id="news-more-btn">Ver más (${list.length - shown})</button>` : '';
        filtersEl.querySelectorAll('.news-chip').forEach(b => b.addEventListener('click', () => { active = b.dataset.f; shown = NEWS_PAGE_SIZE; draw(); }));
        const mb = document.getElementById('news-more-btn');
        if (mb) mb.addEventListener('click', () => { shown += NEWS_PAGE_SIZE; draw(); });
    };
    draw();
}

// ─── RENDER: ÚLTIMAS NOVEDADES (home) ─────────────────────────────────────────
function renderLatestNews() {
    const el = document.getElementById('latest-news');
    if (!el) return;
    const items = getNewsFeed().slice(0, 3);
    el.innerHTML = items.length
        ? items.map(it => `<a class="latest-news-item" href="noticias.html">
            <span class="news-type">${it.type === 'nota' ? '📝' : '🏁'}</span>
            <span class="latest-news-title">${escapeHtml(it.title)}</span>
            <span class="muted-text">${escapeHtml(fmtNewsDate(it.date))}</span></a>`).join('')
        : '<p class="muted-text">Todavía no hay novedades.</p>';
}

function initPage() {
    var body = document.body;

    if (body.classList.contains('page-home')) {
        renderHomeStats();
        renderChampionshipLeaders();
        renderChampionBanner();
        renderLatestNews();
        renderCountdown();
        renderLiveSessionBanner();
        setInterval(renderLiveSessionBanner, 60000);
        return;
    }
    if (body.classList.contains('page-search')) {
        initSearcher();
        return;
    }
    if (body.classList.contains('page-calendar')) {
        renderCalendar();
        renderIcsCard();
        initCalendarFilters();
        return;
    }
    if (body.classList.contains('page-drivers')) {
        renderDriverStandings();
        renderCards('driver-cards', window.drivers, 'driver');
        initSearcher();
        return;
    }
    if (body.classList.contains('page-teams')) {
        renderConstructorStandings();
        renderCards('team-cards', window.constructors, 'constructor');
        initSearcher();
        return;
    }
    if (body.classList.contains('page-driver-detail')) {
        renderDriverDetail(getSlugFromQuery());
        initSearcher();
        return;
    }
    if (body.classList.contains('page-team-detail')) {
        renderTeamDetail(getSlugFromQuery());
        initSearcher();
        return;
    }
    if (body.classList.contains('page-compare')) {
        initCompare();
        return;
    }
    if (body.classList.contains('page-circuits')) {
        renderCircuits();
        return;
    }
    if (body.classList.contains('page-glossary')) {
        initGlossary();
        return;
    }
    if (body.classList.contains('page-rookies')) {
        renderRookies();
        return;
    }
    if (body.classList.contains('page-today')) {
        initToday();
        return;
    }
    if (body.classList.contains('page-stats')) {
        renderStats();
        return;
    }
    if (body.classList.contains('page-timeline')) {
        renderTimeline();
        return;
    }
    if (body.classList.contains('page-predictor')) {
        renderPredictor();
        return;
    }
    if (body.classList.contains('page-trivia')) {
        renderTrivia();
        return;
    }
    if (body.classList.contains('page-race')) {
        renderRaceDetail();
        return;
    }
    if (body.classList.contains('page-colapinto')) {
        renderColapinto();
        return;
    }
    if (body.classList.contains('page-campeonato')) {
        renderChampionship();
        return;
    }
    if (body.classList.contains('page-news')) {
        renderNews();
        return;
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        initTheme();
        initPage();
        initGlobalSearch();
        initCalendarExport();
        initDriverSwipe();
        initShareButtons();
        initPWA();
        // Scroll animations run last, after page content is rendered
        requestAnimationFrame(() => initScrollAnimations());
    });
} else {
    initTheme();
    initPage();
    initGlobalSearch();
    initCalendarExport();
    initDriverSwipe();
    initShareButtons();
    initPWA();
    requestAnimationFrame(() => initScrollAnimations());
}

// ─── COMPARADOR DE PILOTOS ────────────────────────────────────────────────────
function initCompare() {
    const selA = document.getElementById('driver-a');
    const selB = document.getElementById('driver-b');
    if (!selA || !selB) return;

    window.drivers.forEach((d, i) => {
        const optA = document.createElement('option');
        optA.value = d.slug;
        optA.textContent = d.name + ' (' + d.team + ')';
        selA.appendChild(optA);

        const optB = document.createElement('option');
        optB.value = d.slug;
        optB.textContent = d.name + ' (' + d.team + ')';
        selB.appendChild(optB);
    });

    // Default to first two drivers
    if (selA.options.length > 1) selB.selectedIndex = 1;

    // Auto compare on selection change
    selA.addEventListener('change', runCompare);
    selB.addEventListener('change', runCompare);
    document.getElementById('compare-btn').addEventListener('click', runCompare);

    runCompare();
}

function runCompare() {
    const slugA = document.getElementById('driver-a').value;
    const slugB = document.getElementById('driver-b').value;
    const dA = window.findDriverBySlug(slugA);
    const dB = window.findDriverBySlug(slugB);
    const result = document.getElementById('compare-result');
    if (!dA || !dB || !result) return;

    const sortedDriversCmp = window.getSortedDrivers();
    const posA = sortedDriversCmp.findIndex(d => d.slug === dA.slug) + 1;
    const posB = sortedDriversCmp.findIndex(d => d.slug === dB.slug) + 1;

    if (slugA === slugB) {
        result.className = 'card compare-same-warning';
        result.innerHTML = '<p>Seleccioná dos pilotos distintos para comparar.</p>';
        return;
    }

    const colA = window.getTeamColor(dA.teamSlug);
    const colB = window.getTeamColor(dB.teamSlug);
    const racesDone = (window.races || []);
    const cumA = window.getCumulativePoints(dA);
    const cumB = window.getCumulativePoints(dB);

    function statBar(valA, valB, label, formatFn) {
        const fmt = formatFn || (v => v);
        const maxVal = Math.max(valA, valB, 1);
        const pctA = (valA / maxVal) * 100;
        const pctB = (valB / maxVal) * 100;
        const winnerA = valA > valB ? 'compare-stat-winner' : '';
        const winnerB = valB > valA ? 'compare-stat-winner' : '';
        return `<div class="cmp-stat-row">
            <div class="cmp-stat-a ${winnerA}">
                <span class="cmp-val" style="color:${colA}">${fmt(valA)}</span>
                <div class="cmp-bar-track"><div class="cmp-bar-fill" style="width:${pctA}%;background:${colA}"></div></div>
            </div>
            <div class="cmp-stat-label">${label}</div>
            <div class="cmp-stat-b ${winnerB}">
                <div class="cmp-bar-track cmp-bar-right"><div class="cmp-bar-fill cmp-bar-fill-right" style="width:${pctB}%;background:${colB}"></div></div>
                <span class="cmp-val" style="color:${colB}">${fmt(valB)}</span>
            </div>
        </div>`;
    }

    // Race-by-race comparison table
    const raceRows = racesDone.map((race, i) => {
        const posA = dA.raceResults ? dA.raceResults[i] : null;
        const posB = dB.raceResults ? dB.raceResults[i] : null;
        const ptsA = window.getRoundPoints(dA, i).total;
        const ptsB = window.getRoundPoints(dB, i).total;
        const clsA = posA !== null && (posB === null || posA < posB) ? 'cmp-race-winner' : '';
        const clsB = posB !== null && (posA === null || posB < posA) ? 'cmp-race-winner' : '';
        return `<tr>
            <td class="cmp-race-cell ${clsA}" style="${clsA ? 'color:'+colA : ''}">${posA !== null ? posA+'º' : '—'} <span class="cmp-race-pts">${ptsA > 0 ? '+'+ptsA : ''}</span></td>
            <td class="cmp-race-name">${race.flag} ${race.name}${race.sprint ? ' <em class="sprint-tag">S</em>' : ''}</td>
            <td class="cmp-race-cell ${clsB}" style="${clsB ? 'color:'+colB : ''}">${posB !== null ? posB+'º' : '—'} <span class="cmp-race-pts">${ptsB > 0 ? '+'+ptsB : ''}</span></td>
        </tr>`;
    }).join('');

    // SVG dual-line chart
    let chartHtml = '';
    if (cumA.length > 1 && cumB.length > 1) {
        const W = 500, H = 160;
        const PAD = { top: 12, right: 16, bottom: 28, left: 40 };
        const iW = W - PAD.left - PAD.right;
        const iH = H - PAD.top - PAD.bottom;
        const n = racesDone.length;
        const maxPts = Math.max(...cumA, ...cumB, 1);
        const xS = i => PAD.left + (i / (n - 1)) * iW;
        const yS = v => PAD.top + iH - (v / maxPts) * iH;

        const polyA = cumA.map((v, i) => `${xS(i)},${yS(v)}`).join(' ');
        const polyB = cumB.map((v, i) => `${xS(i)},${yS(v)}`).join(' ');
        const xLabels = racesDone.map((r, i) =>
            `<text x="${xS(i)}" y="${H - 4}" text-anchor="middle" fill="#555" font-size="9">${r.short}</text>`
        ).join('');
        const dotsA = cumA.map((v, i) =>
            `<circle cx="${xS(i)}" cy="${yS(v)}" r="4" fill="${colA}" stroke="#111" stroke-width="2"><title>${racesDone[i]?.name}: ${v} pts</title></circle>`
        ).join('');
        const dotsB = cumB.map((v, i) =>
            `<circle cx="${xS(i)}" cy="${yS(v)}" r="4" fill="${colB}" stroke="#111" stroke-width="2"><title>${racesDone[i]?.name}: ${v} pts</title></circle>`
        ).join('');

        chartHtml = `<div class="cmp-chart-wrap">
            <h4 class="chart-title">Evolución de puntos</h4>
            <div class="cmp-chart-legend">
                <span><span class="cmp-legend-dot" style="background:${colA}"></span> ${dA.name}</span>
                <span><span class="cmp-legend-dot" style="background:${colB}"></span> ${dB.name}</span>
            </div>
            <svg viewBox="0 0 ${W} ${H}" class="points-chart cmp-chart-svg">
                ${xLabels}
                <polyline points="${polyA}" fill="none" stroke="${colA}" stroke-width="2.5" stroke-linejoin="round"/>
                <polyline points="${polyB}" fill="none" stroke="${colB}" stroke-width="2.5" stroke-linejoin="round" stroke-dasharray="6 3"/>
                ${dotsA}${dotsB}
            </svg>
        </div>`;
    }

    result.className = 'compare-result-visible';
    result.innerHTML = `
        <!-- Headers -->
        <div class="cmp-headers">
            <div class="cmp-header-a card" style="border-top:3px solid ${colA}">
                <img src="${dA.flagImg || ''}" class="detail-flag-img" alt="">
                <div class="cmp-hname" style="color:${colA}">${dA.name}</div>
                <div class="cmp-hteam">${dA.team}</div>
                <div class="cmp-hpts">${dA.points} pts · P${posA}</div>
            </div>
            <div class="cmp-vs-badge">VS</div>
            <div class="cmp-header-b card" style="border-top:3px solid ${colB}">
                <img src="${dB.flagImg || ''}" class="detail-flag-img" alt="">
                <div class="cmp-hname" style="color:${colB}">${dB.name}</div>
                <div class="cmp-hteam">${dB.team}</div>
                <div class="cmp-hpts">${dB.points} pts · P${posB}</div>
            </div>
        </div>

        <!-- Estadísticas -->
        <div class="card cmp-stats-card">
            <h3>Estadísticas</h3>
            <div class="cmp-stats-grid">
                ${statBar(dA.points, dB.points, 'Puntos')}
                ${statBar(dA.wins, dB.wins, 'Victorias')}
                ${statBar(dA.podiums, dB.podiums, 'Podios')}
                ${statBar(dA.poles || 0, dB.poles || 0, 'Poles')}
                ${statBar(dA.fastestLaps || 0, dB.fastestLaps || 0, 'V. Rápidas')}
                ${statBar(dA.age, dB.age, 'Edad', v => v + ' años')}
            </div>
        </div>

        <!-- Gráfico -->
        ${chartHtml ? '<div class="card">' + chartHtml + '</div>' : ''}

        <!-- Carrera a carrera -->
        ${raceRows ? `<div class="card cmp-race-card">
            <h3>Carrera a carrera</h3>
            <table class="cmp-race-table">
                <thead>
                    <tr>
                        <th style="color:${colA}">${dA.code}</th>
                        <th>Carrera</th>
                        <th style="color:${colB}">${dB.code}</th>
                    </tr>
                </thead>
                <tbody>${raceRows}</tbody>
            </table>
        </div>` : ''}

        <div class="cmp-share-row">
            <button class="share-img-btn" id="cmp-share-btn">📤 Compartir comparación</button>
        </div>
    `;

    document.getElementById('cmp-share-btn')?.addEventListener('click', () => {
        shareComparison(dA, dB, colA, colB, posA, posB);
    });
}

// ─── CIRCUITOS ───────────────────────────────────────────────────────────────
function renderCircuits() {
    const grid = document.getElementById('circuits-grid');
    if (!grid || !window.circuits) return;

    grid.innerHTML = (window.circuits || []).map(c => {
        const flagHtml = c.flagImg ? `<img src="${c.flagImg}" class="detail-flag-img" alt="">` : (c.flag || '');
        const trackHtml = c.trackPath
            ? `<svg viewBox="${c.trackViewBox || '0 0 500 500'}" class="circuit-svg" xmlns="http://www.w3.org/2000/svg">
                <path d="${c.trackPath}" fill="none" stroke="${c.color}" stroke-width="5"
                      stroke-linejoin="round" stroke-linecap="round" opacity="0.3"/>
                <path d="${c.trackPath}" fill="none" stroke="${c.color}" stroke-width="2.5"
                      stroke-linejoin="round" stroke-linecap="round"/>
            </svg>`
            : `<div class="circuit-no-svg">Trazado no disponible</div>`;

        return `<div class="card circuit-card" id="cc-${c.slug}">
            <div class="circuit-header">
                <div>
                    <div class="circuit-country">${flagHtml} ${c.country} · ${c.city}</div>
                    <h3 class="circuit-name">${c.name}</h3>
                </div>
                <div class="circuit-year">Desde ${c.firstGP}</div>
            </div>
            <div class="circuit-layout-wrap" id="clw-${c.slug}">
                ${trackHtml}
            </div>
            <div class="circuit-stats">
                <div class="circuit-stat"><span class="cs-val">${c.length} km</span><span class="cs-label">Longitud</span></div>
                <div class="circuit-stat"><span class="cs-val">${c.laps}</span><span class="cs-label">Vueltas</span></div>
                <div class="circuit-stat"><span class="cs-val">${c.lapRecord}</span><span class="cs-label">Récord de vuelta</span></div>
            </div>
            <div class="circuit-record-holder">${c.lapRecordHolder} · ${c.lapRecordYear}</div>
            <p class="circuit-desc">${c.description}</p>
        </div>`;
    }).join('');
}

// ═══════════════════════════════════════════════════════════════════════════════
// BLOQUE 1 — GLOSARIO, ROOKIES, ESTE DÍA EN LA F1
// ═══════════════════════════════════════════════════════════════════════════════

// ─── DATOS: GLOSARIO F1 2026 ─────────────────────────────────────────────────
window.glossaryTerms = [
    // Reglamento 2026 — novedades
    {
        term: 'MOM',
        full: 'Manual Override Mode',
        cat: '2026',
        tag: 'NUEVO 2026',
        def: 'Modo de adelantamiento de 2026, también llamado Overtake Mode. Cuando el piloto está cerca del auto de adelante, recibe un impulso extra de energía eléctrica: la MGU-K mantiene hasta 350 kW hasta unos 337 km/h, algo que normalmente se reduce a esas velocidades. Cumple el rol de ayuda para adelantar que tenía el DRS y se habilita en zonas de detección marcadas por la FIA.'
    },
    {
        term: 'Power Unit 2026',
        full: 'Nueva Unidad de Potencia',
        cat: '2026',
        tag: 'NUEVO 2026',
        def: 'El reglamento 2026 introdujo motores completamente nuevos: el componente eléctrico (MGU-K) ahora aporta aproximadamente el 50% de la potencia total (~350 kW frente a ~120 kW anteriores). La MGU-H fue eliminada. El motor de combustión interna (ICE) sigue siendo un V6 turbo de 1.6L pero optimizado para correr con combustibles 100% sostenibles (e-fuels).'
    },
    {
        term: 'E-Fuels',
        full: 'Combustibles sostenibles',
        cat: '2026',
        tag: 'NUEVO 2026',
        def: 'Desde 2026, todos los autos de F1 corren con combustibles 100% sostenibles, elaborados a partir de residuos agrícolas, biológicos o captura de carbono. No son eléctricos — el motor sigue quemando combustible, pero con huella de carbono neta cero.'
    },
    {
        term: 'Active Aerodynamics',
        full: 'Aerodinámica activa',
        cat: '2026',
        tag: 'NUEVO 2026',
        def: 'En 2026 los alerones delantero y trasero son móviles y tienen dos modos: modo Z (máxima carga aerodinámica, para curvas) y modo X (baja resistencia, para rectas). El piloto activa el modo X en las zonas habilitadas y se desactiva al frenar. Junto con el Manual Override Mode reemplaza al DRS.'
    },
    {
        term: 'MGU-K',
        full: 'Motor Generator Unit – Kinetic',
        cat: 'Motor',
        def: 'Unidad que recupera energía cinética durante el frenado y la devuelve como potencia eléctrica al acelerar. En 2026 es el componente eléctrico principal de la power unit, aportando hasta 350 kW — mucho más que en generaciones anteriores. La MGU-H fue eliminada.'
    },
    {
        term: 'ICE',
        full: 'Internal Combustion Engine',
        cat: 'Motor',
        def: 'El motor de combustión interna de la F1: V6 turboalimentado de 1.6 litros que gira hasta 15.000 RPM. Desde 2026 corre exclusivamente con e-fuels. Cada piloto puede usar un máximo de 4 ICE por temporada antes de recibir penalidades en la grilla.'
    },
    {
        term: 'ERS',
        full: 'Energy Recovery System',
        cat: 'Motor',
        def: 'Sistema de recuperación de energía. En 2026 solo incluye la MGU-K (ya no hay MGU-H). Recupera energía en los frenos y la almacena en la batería para ser usada como boost eléctrico, especialmente en las zonas de activación del Manual Override Mode (MOM).'
    },
    {
        term: 'Parc Fermé',
        full: 'Parque cerrado',
        cat: 'Reglamento',
        def: 'Período en el que los equipos no pueden hacer cambios significativos al auto. Comienza al final de la clasificación y termina al arrancar la carrera. En fines de semana Sprint, el parc fermé es más largo. Cambios no autorizados implican largada desde el pit lane.'
    },
    {
        term: 'Undercut',
        full: 'Estrategia de adelantamiento por boxes',
        cat: 'Estrategia',
        def: 'Estrategia donde un piloto entra al pit lane antes que su rival, monta neumáticos frescos y da una vuelta rápida para salir adelante cuando el rival haga su propia parada. Efectivo cuando hay tráfico o cuando los neumáticos nuevos generan mucho tiempo por vuelta.'
    },
    {
        term: 'Overcut',
        full: 'Estrategia inversa al undercut',
        cat: 'Estrategia',
        def: 'Lo opuesto al undercut: el piloto espera más que su rival para hacer la parada, confiando en que puede mantener el ritmo con neumáticos más gastados y salir adelante aprovechando que el rival pierde tiempo al detenerse en boxes primero.'
    },
    {
        term: 'Degración',
        full: 'Degradación de neumáticos',
        cat: 'Neumáticos',
        def: 'Pérdida de rendimiento de un neumático a lo largo de su vida útil. Alta degradación significa que el piloto debe hacer más paradas o cuidar más los gomas. Es uno de los factores estratégicos más importantes de cada carrera.'
    },
    {
        term: 'Graining',
        full: 'Granulación del neumático',
        cat: 'Neumáticos',
        def: 'Fenómeno donde pequeños trozos de goma se desprenden del neumático y se adhieren a la superficie, creando una capa irregular que reduce el agarre. Suele ocurrir al inicio de un stint cuando el neumático aún no llegó a la temperatura óptima. Diferente a la degradación estructural.'
    },
    {
        term: 'Stint',
        full: 'Período entre paradas',
        cat: 'Estrategia',
        def: 'El período de vueltas que un piloto completa con el mismo juego de neumáticos entre paradas en boxes. Una carrera de dos paradas tiene tres stints. La duración y ritmo de cada stint es clave para la estrategia.'
    },
    {
        term: 'VSC',
        full: 'Virtual Safety Car',
        cat: 'Carrera',
        def: 'Procedimiento de neutralización donde todos los pilotos deben reducir velocidad a un delta mínimo sin necesidad de agruparse detrás del Safety Car físico. Se activa ante incidentes menores. Es momento clave para hacer paradas en boxes sin perder mucho tiempo.'
    },
    {
        term: 'Safety Car',
        full: 'Auto de seguridad',
        cat: 'Carrera',
        def: 'Vehículo oficial que sale a pista ante incidentes graves, obligando a todos los pilotos a formar una fila detrás suyo a baja velocidad. No se permite adelantar. Las paradas durante el Safety Car son muy valoradas porque el tiempo perdido en boxes se minimiza.'
    },
    {
        term: 'Formation Lap',
        full: 'Vuelta de formación',
        cat: 'Carrera',
        def: 'La vuelta que dan todos los pilotos antes de la salida para calentar neumáticos y frenos, y formar la grilla en las posiciones correctas. Los pilotos realizan zigzags para generar calor en los neumáticos.'
    },
    {
        term: 'Pit Window',
        full: 'Ventana de parada',
        cat: 'Estrategia',
        def: 'El rango de vueltas en el que estratégicamente conviene hacer una parada en boxes. Los equipos calculan la pit window considerando degradación de neumáticos, tráfico y posibles Safety Cars.'
    },
    {
        term: 'Flat Spot',
        full: 'Zona plana en el neumático',
        cat: 'Neumáticos',
        def: 'Desgaste plano en un punto del neumático causado por el bloqueo de ruedas en una frenada. Genera vibración en el auto y puede forzar una parada no planeada en boxes si el daño es severo.'
    },
    {
        term: 'FIA',
        full: 'Fédération Internationale de l\'Automobile',
        cat: 'Organización',
        def: 'El organismo rector del automovilismo mundial. Establece y hace cumplir el Reglamento Deportivo y Técnico de la F1. Los comisarios deportivos de la FIA son los encargados de investigar y sancionar incidentes en carrera.'
    },
    {
        term: 'FOM',
        full: 'Formula One Management',
        cat: 'Organización',
        def: 'La empresa comercial que administra los derechos televisivos, de marketing y la organización logística del campeonato de F1. Es propiedad de Liberty Media. Diferente a la FIA, que es el ente regulador.'
    },
    {
        term: 'Parrilla de largada',
        full: 'Grid de salida',
        cat: 'Carrera',
        def: 'Las posiciones de inicio de la carrera, determinadas por los tiempos de clasificación. El piloto más rápido en la Q3 larga desde la pole position. Las posiciones pueden modificarse por penalidades (cambio de motor, incidentes).'
    },
    {
        term: 'Pole Position',
        full: 'Primera posición en la grilla',
        cat: 'Carrera',
        def: 'La posición número 1 de la grilla de largada, otorgada al piloto más rápido en la sesión de clasificación. Da una ventaja importante en circuitos donde adelantar es difícil (como Mónaco o Hungaroring).'
    },
    {
        term: 'Q1 / Q2 / Q3',
        full: 'Fases de clasificación',
        cat: 'Clasificación',
        def: 'La clasificación se divide en tres segmentos eliminatorios. Q1 (18 min): eliminan los 5 más lentos. Q2 (15 min): eliminan otros 5. Q3 (12 min): los 10 restantes pelean por la pole. En Q2, los pilotos que avanzan a Q3 deben largar con los neumáticos usados en Q2.'
    },
    {
        term: 'Sprint',
        full: 'Carrera Sprint',
        cat: 'Formato',
        def: 'Carrera corta de aproximadamente 100 km (un tercio de la distancia normal) que se disputa algunos fines de semana. En 2026 hay 6 fines de semana Sprint. La grilla Sprint se determina en una clasificación específica (Sprint Qualifying). Los puntos son reducidos: 8-7-6-5-4-3-2-1 para los top 8.'
    },
    {
        term: 'Sprint Shootout',
        full: 'Clasificación para el Sprint',
        cat: 'Formato',
        def: 'La sesión de clasificación que determina la grilla de la carrera Sprint en los fines de semana que la incluyen. Es independiente de la clasificación principal y no afecta la grilla de la carrera del domingo.'
    },
    {
        term: 'Marbles',
        full: 'Bolitas de goma',
        cat: 'Pista',
        def: 'Pequeños trozos de goma que se acumulan fuera de la línea de carrera durante la carrera. Si un piloto sale de la trayectoria ideal (por ejemplo en una maniobra de adelantamiento), puede pisar marbles y perder agarre repentinamente.'
    },
    {
        term: 'DRS',
        full: 'Drag Reduction System',
        cat: 'Histórico',
        tag: 'ELIMINADO 2026',
        def: 'Sistema que permitía abrir el alerón trasero para reducir resistencia aerodinámica y facilitar adelantamientos. Estuvo vigente desde 2011 hasta 2025. En 2026 fue reemplazado por la aerodinámica activa (modos X y Z) y el Manual Override Mode del nuevo reglamento.'
    },
    {
        term: 'MGU-H',
        full: 'Motor Generator Unit – Heat',
        cat: 'Histórico',
        tag: 'ELIMINADO 2026',
        def: 'Unidad que recuperaba energía del turbocompresor (calor de los gases de escape) y la convertía en electricidad. Era el componente más complejo y costoso de la power unit 2014–2025. Fue eliminada en 2026 para reducir costos y atraer nuevos fabricantes de motores.'
    },
    {
        term: 'Concorde Agreement',
        full: 'Acuerdo Concorde',
        cat: 'Organización',
        def: 'El contrato entre la FIA, la FOM y los equipos que regula la participación en el campeonato, la distribución de los ingresos comerciales y las reglas de gobernanza. El acuerdo vigente va hasta 2029.'
    },
    {
        term: 'Cost Cap',
        full: 'Límite de presupuesto',
        cat: 'Reglamento',
        def: 'Límite al gasto de los equipos introducido en 2021. En 2026 es de aproximadamente 135 millones de dólares por temporada para los equipos grandes, con ajustes según posición en el campeonato. Excederlo resulta en penalidades deportivas y económicas.'
    },
    {
        term: 'Punto extra por VR',
        full: 'Punto por vuelta rápida',
        cat: 'Puntuación',
        def: 'Entre 2019 y 2024, el piloto que registraba la vuelta más rápida de la carrera recibía 1 punto extra, pero solo si terminaba dentro de los 10 primeros. Ese punto se eliminó a partir de la temporada 2025, así que en 2026 ya no existe.'
    },
];

// ─── DATOS: ESTE DÍA EN LA F1 ─────────────────────────────────────────────────
// Formato: { month: 1-12, day: 1-31, year, title, desc, category }
window.f1History = [
    { month:2 , day:11, year:2020, title:'Ferrari presenta el SF1000', desc:'Ferrari presenta el SF1000, el auto con el que Charles Leclerc y Sebastian Vettel disputarían la temporada 2020.', category:'Equipos' },
    { month:3 , day:1 , year:1992, title:'Mansell gana en Sudáfrica', desc:'Nigel Mansell arranca la temporada 1992 con victoria en Kyalami, camino a su único título mundial con Williams.', category:'Carreras' },
    { month:3 , day:12, year:2000, title:'Michael Schumacher gana el GP de Australia', desc:'Schumacher arranca el año 2000 ganando en Melbourne, temporada en la que lograría su primer título con Ferrari tras 21 años de sequía del equipo.', category:'Carreras' },
    { month:3 , day:16, year:2014, title:'Arranca la era híbrida V6 turbo', desc:'El GP de Australia 2014 estrena los motores V6 turbo híbridos. Nico Rosberg gana con Mercedes, el equipo que dominaría esa etapa del reglamento.', category:'Reglamento' },
    { month:5 , day:1 , year:1994, title:'Fallece Ayrton Senna en Imola', desc:'Ayrton Senna, tricampeón del mundo, muere a los 34 años tras un accidente en la curva Tamburello durante el GP de San Marino. El día anterior había fallecido Roland Ratzenberger en la clasificación.', category:'Pilotos' },
    { month:5 , day:5 , year:1994, title:'Funeral de Ayrton Senna', desc:'Brasil despide a Ayrton Senna con un funeral de estado en São Paulo. Millones de personas se agolparon en las calles para despedir al tricampeón del mundo.', category:'Pilotos' },
    { month:5 , day:8 , year:1982, title:'Gilles Villeneuve fallece en Bélgica', desc:'El querido piloto canadiense fallece tras un accidente durante la clasificación del GP de Bélgica en Zolder. El circuito de Montreal lleva su nombre en su honor.', category:'Pilotos' },
    { month:5 , day:13, year:1950, title:'Primer GP de la historia', desc:'Se disputa el primer Gran Premio del Campeonato Mundial de Fórmula 1 en Silverstone. Giuseppe Farina gana la carrera y se convertiría en el primer campeón del mundo de F1.', category:'Historia' },
    { month:5 , day:16, year:2010, title:'Mark Webber gana en Mónaco', desc:'Webber gana en Montecarlo con Red Bull, una semana después de haber ganado en España.', category:'Carreras' },
    { month:5 , day:17, year:1987, title:'Alain Prost gana en Bélgica', desc:'Prost gana en Spa con McLaren y supera el récord de victorias de Jackie Stewart al conseguir su triunfo número 28.', category:'Récords' },
    { month:5 , day:29, year:2011, title:'Sebastian Vettel gana en Mónaco', desc:'Vettel gana en Montecarlo y amplía su ventaja en el campeonato 2011, temporada en la que se consagraría bicampeón del mundo.', category:'Carreras' },
    { month:6 , day:2 , year:1970, title:'Fallece Bruce McLaren', desc:'El fundador del equipo McLaren fallece en un accidente probando el McLaren Can-Am en Goodwood. Tenía 32 años. Su equipo continuaría y se convertiría en uno de los más exitosos de la historia.', category:'Pilotos' },
    { month:6 , day:7 , year:1998, title:'Michael Schumacher gana en Canadá', desc:'Schumacher victorioso en Montreal con Ferrari, en una de las mejores actuaciones del año en su marcha hacia el título. Fue la primera victoria de Ferrari en Canadá desde 1985.', category:'Carreras' },
    { month:7 , day:9 , year:2017, title:'Bottas gana en Austria', desc:'Valtteri Bottas gana en el Red Bull Ring, por delante de Sebastian Vettel, y consigue la segunda victoria de su carrera en la F1.', category:'Carreras' },
    { month:7 , day:18, year:2021, title:'Verstappen y Hamilton chocan en Silverstone', desc:'El choque en la curva Copse, en la primera vuelta, entre Verstappen y Hamilton se convierte en uno de los más polémicos de la historia reciente. Verstappen se lleva la peor parte y Hamilton gana la carrera.', category:'Incidentes' },
    { month:7 , day:28, year:1996, title:'Damon Hill, camino al título', desc:'Hill gana en Alemania y se mete de lleno en la pelea por su primer título mundial, que confirmaría más adelante en Japón.', category:'Carreras' },
    { month:8 , day:1 , year:1976, title:'Niki Lauda sobrevive al fuego en Nürburgring', desc:'Niki Lauda sufre un terrible accidente en el Nürburgring y casi pierde la vida entre las llamas de su Ferrari. Su recuperación y regreso apenas 42 días después sigue siendo una de las historias más increíbles del deporte.', category:'Historia' },
    { month:9 , day:3 , year:2017, title:'Hamilton gana en Monza y pasa a liderar', desc:'Lewis Hamilton gana el GP de Italia y toma el liderazgo del campeonato 2017, camino a su cuarto título mundial.', category:'Carreras' },
    { month:9 , day:3 , year:2023, title:'Verstappen: 10 victorias consecutivas', desc:'Max Verstappen gana el GP de Italia en Monza, su décima victoria seguida, y establece un nuevo récord de triunfos consecutivos en la Fórmula 1.', category:'Récords' },
    { month:9 , day:7 , year:2008, title:'Felipe Massa gana en Bélgica', desc:'Massa recibe la victoria en Spa tras la sanción a Hamilton en la última vuelta. Ese año estuvo a un punto de ganar el campeonato, que se definió en la última curva de Brasil.', category:'Carreras' },
    { month:9 , day:11, year:2022, title:'Verstappen gana en Monza', desc:'Max Verstappen gana el GP de Italia tras largar séptimo, en una carrera que terminó detrás del Safety Car. Charles Leclerc, que partía desde la pole, fue segundo.', category:'Carreras' },
    { month:10, day:2 , year:2016, title:'Falla el motor de Hamilton en Malasia', desc:'Lewis Hamilton abandona cuando lideraba el GP de Malasia por una falla de motor, un golpe clave en la lucha por el campeonato 2016, que terminaría ganando Nico Rosberg. La carrera la ganó Daniel Ricciardo.', category:'Carreras' },
    { month:10, day:9 , year:2022, title:'Verstappen, bicampeón en Japón', desc:'Max Verstappen gana el GP de Japón bajo la lluvia y se consagra campeón del mundo por segunda vez, en una carrera acortada que generó confusión sobre los puntos.', category:'Campeones' },
    { month:10, day:25, year:2015, title:'Lewis Hamilton, tricampeón del mundo', desc:'Hamilton se consagra tricampeón del mundo en Austin (Estados Unidos) con tres carreras de antelación, igualando a Niki Lauda y Nelson Piquet. Era su tercer título, tras los de 2008 y 2014.', category:'Campeones' },
    { month:10, day:28, year:2018, title:'Lewis Hamilton, quinto campeonato', desc:'Hamilton iguala a Juan Manuel Fangio con cinco títulos mundiales al terminar cuarto en México 2018, una carrera que ganó Verstappen.', category:'Campeones' },
    { month:11, day:14, year:2021, title:'Verstappen lidera el campeonato en Brasil', desc:'Verstappen y Hamilton electrizan a la F1 con una batalla épica en Interlagos. Hamilton remonta desde el 10.º puesto y gana, pero el holandés mantiene la ventaja en el campeonato.', category:'Carreras' },
    { month:11, day:15, year:2020, title:'Hamilton iguala récord de Schumacher', desc:'Lewis Hamilton gana su séptimo campeonato del mundo en Turquía 2020, igualando el récord histórico de Michael Schumacher que parecía inalcanzable.', category:'Récords' },
    { month:11, day:18, year:2023, title:'Primer GP de Las Vegas moderno', desc:'La F1 corre por primera vez el Gran Premio de Las Vegas en el Strip, en una carrera nocturna de sábado. Ganó Max Verstappen, con Charles Leclerc segundo.', category:'Historia' },
    { month:12, day:12, year:2021, title:'Max Verstappen, primer campeón holandés', desc:'En la vuelta más dramática de la historia de la F1, Verstappen supera a Hamilton en la última vuelta del GP de Abu Dhabi 2021 para ganar su primer campeonato del mundo.', category:'Campeones' },
];

// ─── DATOS: ROOKIES 2026 ──────────────────────────────────────────────────────
window.rookieSlugs = [
    'arvid-lindblad',
    'franco-colapinto',
    'kimi-antonelli',
    'isack-hadjar',
    'gabriel-bortoleto',
    'oliver-bearman',
];

window.rookieExtra = {
    'arvid-lindblad': {
        dob: '26 de septiembre de 2007',
        highlight: 'Debutante de 2026 con Racing Bulls: con 18 años, uno de los pilotos más jóvenes en estrenarse en la historia de la F1.',
    },
    'franco-colapinto': {
        dob: '27 de mayo de 2003',
        highlight: 'Debutó en 2024 con Williams, como primer argentino en la F1 desde 2001. En 2026 corre su primera temporada completa con Alpine.',
    },
    'kimi-antonelli': {
        dob: '25 de agosto de 2006',
        hometown: 'Bolonia, Italia',
        champion: 'Fórmula Regional Europea 2023',
        highlight: 'Debutó en 2025 con Mercedes y en 2026, en su segunda temporada, se consagró campeón del mundo: el más joven de la historia.',
    },
    'isack-hadjar': {
        dob: '28 de febrero de 2005',
        hometown: 'París, Francia',
        champion: 'F2 2024 (subcampeón)',
        highlight: 'Debutó en 2025 con Racing Bulls y en 2026 corre para Red Bull Racing, sumando puntos importantes.',
    },
    'gabriel-bortoleto': {
        dob: '14 de octubre de 2004',
        hometown: 'São Paulo, Brasil',
        champion: 'F3 2023, F2 2024',
        highlight: 'Campeón de F3 en 2023 y de F2 en 2024. Debutó en 2025 con Sauber y en 2026 corre para Audi.',
    },
    'oliver-bearman': {
        dob: '8 de mayo de 2005',
        hometown: 'Chelmsford, Reino Unido',
        highlight: 'Debutó en 2024 reemplazando a Carlos Sainz en Ferrari. En 2026 corre su segunda temporada completa con Haas.',
    },
};

// ─── RENDER: GLOSARIO ─────────────────────────────────────────────────────────
function renderGlossary(filter = '', catFilter = 'Todos') {
    const list = document.getElementById('glossary-list');
    const empty = document.getElementById('glossary-empty');
    const emptyQ = document.getElementById('glossary-empty-q');
    if (!list) return;

    const q = norm(filter.trim());
    const terms = window.glossaryTerms.filter(t => {
        const matchCat = catFilter === 'Todos' || t.cat === catFilter;
        const matchQ = !q ||
            norm(t.term).includes(q) ||
            (t.full && norm(t.full).includes(q)) ||
            norm(t.def).includes(q);
        return matchCat && matchQ;
    });

    if (terms.length === 0) {
        list.innerHTML = '';
        empty.style.display = '';
        if (emptyQ) emptyQ.textContent = filter;
        return;
    }
    empty.style.display = 'none';

    // Group by category
    const bycat = {};
    terms.forEach(t => {
        if (!bycat[t.cat]) bycat[t.cat] = [];
        bycat[t.cat].push(t);
    });

    const catOrder = ['2026', 'Motor', 'Estrategia', 'Neumáticos', 'Carrera', 'Clasificación', 'Formato', 'Pista', 'Reglamento', 'Puntuación', 'Organización', 'Histórico'];
    const orderedCats = catOrder.filter(c => bycat[c]).concat(Object.keys(bycat).filter(c => !catOrder.includes(c)));

    list.innerHTML = orderedCats.map(cat => `
        <div class="glossary-cat-section">
            <h3 class="glossary-cat-title">${cat}</h3>
            <div class="glossary-cat-items">
                ${bycat[cat].map(t => `
                    <div class="card glossary-item">
                        <div class="glossary-item-header">
                            <div>
                                <span class="glossary-term">${t.term}</span>
                                ${t.full ? `<span class="glossary-full">— ${t.full}</span>` : ''}
                            </div>
                            ${t.tag ? `<span class="glossary-tag ${t.tag.includes('ELIM') ? 'tag-eliminated' : 'tag-new'}">${t.tag}</span>` : ''}
                        </div>
                        <p class="glossary-def">${t.def}</p>
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}

function initGlossary() {
    const catsEl = document.getElementById('glossary-cats');
    const searchEl = document.getElementById('glossary-search');
    if (!catsEl || !searchEl) return;

    // Build category filters
    const cats = ['Todos', ...new Set(window.glossaryTerms.map(t => t.cat))];
    const catOrder = ['Todos', '2026', 'Motor', 'Estrategia', 'Neumáticos', 'Carrera', 'Clasificación', 'Formato', 'Pista', 'Reglamento', 'Puntuación', 'Organización', 'Histórico'];
    const orderedCats = catOrder.filter(c => cats.includes(c)).concat(cats.filter(c => !catOrder.includes(c)));

    let activeCat = 'Todos';
    catsEl.innerHTML = orderedCats.map(c => `
        <button class="glossary-cat-btn ${c === 'Todos' ? 'active' : ''}" data-cat="${c}">${c}</button>
    `).join('');

    catsEl.addEventListener('click', e => {
        const btn = e.target.closest('.glossary-cat-btn');
        if (!btn) return;
        activeCat = btn.dataset.cat;
        catsEl.querySelectorAll('.glossary-cat-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderGlossary(searchEl.value, activeCat);
    });

    searchEl.addEventListener('input', () => renderGlossary(searchEl.value, activeCat));

    renderGlossary();
}

// ─── RENDER: ROOKIES ──────────────────────────────────────────────────────────
function renderRookies() {
    const grid = document.getElementById('rookies-grid');
    const chartEl = document.getElementById('rookies-compare-chart');
    if (!grid) return;

    const rookies = (window.rookieSlugs || [])
        .map(s => window.drivers.find(d => d.slug === s))
        .filter(Boolean);

    const sortedDriversRk = window.getSortedDrivers();

    grid.innerHTML = rookies.map(d => {
        const color = window.getTeamColor(d.teamSlug);
        const extra = (window.rookieExtra || {})[d.slug] || {};
        const cum = window.getCumulativePoints(d);
        const lastPts = cum.length > 0 ? cum[cum.length - 1] : 0;

        // Mini sparkline
        const W = 200, H = 50;
        const maxP = Math.max(...cum, 1);
        const n = cum.length;
        let sparkline = '';
        if (n > 1) {
            const pts = cum.map((v, i) => `${20 + (i/(n-1))*(W-40)},${H - 8 - (v/maxP)*(H-16)}`).join(' ');
            sparkline = `<svg viewBox="0 0 ${W} ${H}" class="rookie-sparkline">
                <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>
                ${cum.map((v, i) => `<circle cx="${20 + (i/(n-1))*(W-40)}" cy="${H - 8 - (v/maxP)*(H-16)}" r="3" fill="${color}"/>`).join('')}
            </svg>`;
        }

        return `<div class="card rookie-card" style="border-top: 3px solid ${color}">
            <div class="rookie-header">
                <img src="${d.flagImg || ''}" class="detail-flag-img" alt="">
                <div>
                    <h3 class="rookie-name" style="color:${color}">${d.name}</h3>
                    <div class="rookie-team">${d.team} · #${d.code}</div>
                </div>
                <div class="rookie-pos">P${sortedDriversRk.findIndex(x => x.slug === d.slug) + 1}</div>
            </div>
            ${extra.highlight ? `<div class="rookie-highlight">⭐ ${extra.highlight}</div>` : ''}
            <div class="rookie-stats-row">
                <div class="rookie-stat"><span class="rs-val" style="color:${color}">${d.points}</span><span class="rs-label">Puntos</span></div>
                <div class="rookie-stat"><span class="rs-val" style="color:${color}">${d.wins}</span><span class="rs-label">Victorias</span></div>
                <div class="rookie-stat"><span class="rs-val" style="color:${color}">${d.podiums}</span><span class="rs-label">Podios</span></div>
                <div class="rookie-stat"><span class="rs-val" style="color:${color}">${d.poles || 0}</span><span class="rs-label">Poles</span></div>
            </div>
            ${sparkline ? `<div class="rookie-sparkline-wrap">${sparkline}</div>` : ''}
            <div class="rookie-extra">
                ${extra.dob ? `<div class="rookie-info-row"><span>🎂</span><span>${extra.dob}</span></div>` : ''}
                ${extra.hometown ? `<div class="rookie-info-row"><span>📍</span><span>${extra.hometown}</span></div>` : ''}
                ${extra.champion ? `<div class="rookie-info-row"><span>🏆</span><span>${extra.champion}</span></div>` : ''}
                ${extra.quote ? `<blockquote class="rookie-quote">${extra.quote}</blockquote>` : ''}
            </div>
            <a href="driver.html?slug=${d.slug}" class="rookie-detail-link" style="color:${color}">Ver perfil completo →</a>
        </div>`;
    }).join('');

    // Comparison chart
    if (chartEl && rookies.length > 1) {
        const W = 600, H = 180;
        const PAD = { top: 12, right: 20, bottom: 28, left: 36 };
        const iW = W - PAD.left - PAD.right;
        const iH = H - PAD.top - PAD.bottom;
        const n = window.races.length;
        const allCums = rookies.map(d => window.getCumulativePoints(d));
        const maxPts = Math.max(...allCums.flat(), 1);
        const xS = i => PAD.left + (n > 1 ? (i / (n-1)) * iW : iW/2);
        const yS = v => PAD.top + iH - (v / maxPts) * iH;

        const lines = rookies.map((d, ri) => {
            const cum = allCums[ri];
            const color = window.getTeamColor(d.teamSlug);
            const poly = cum.map((v, i) => `${xS(i)},${yS(v)}`).join(' ');
            const dots = cum.map((v, i) => `<circle cx="${xS(i)}" cy="${yS(v)}" r="4" fill="${color}" stroke="#111" stroke-width="1.5"><title>${d.name}: ${v} pts</title></circle>`).join('');
            return `<polyline points="${poly}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>
                    ${dots}`;
        }).join('');

        const xLabels = window.races.map((r, i) =>
            `<text x="${xS(i)}" y="${H - 4}" text-anchor="middle" fill="#555" font-size="9">${r.short}</text>`
        ).join('');

        const legend = rookies.map((d, ri) => {
            const color = window.getTeamColor(d.teamSlug);
            return `<span style="display:inline-flex;align-items:center;gap:4px;margin-right:12px">
                <span style="width:10px;height:10px;border-radius:50%;background:${color};display:inline-block"></span>
                <span style="font-size:0.78rem;color:#aaa">${d.name.split(' ')[1] || d.name}</span>
            </span>`;
        }).join('');

        chartEl.innerHTML = `
            <div style="margin-bottom:0.5rem">${legend}</div>
            <svg viewBox="0 0 ${W} ${H}" style="width:100%">
                ${xLabels}${lines}
            </svg>`;
    }
}

// ─── RENDER: ESTE DÍA EN LA F1 ────────────────────────────────────────────────
let todayOffset = 0;

function renderToday(offset) {
    const mainEl = document.getElementById('today-main');
    const moreEl = document.getElementById('today-more');
    const labelEl = document.getElementById('today-date-label');
    const navLabelEl = document.getElementById('today-nav-label');
    if (!mainEl) return;

    const d = new Date();
    d.setDate(d.getDate() + offset);
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const months = ['','Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    const dateStr = `${day} de ${months[month]}`;

    if (labelEl) labelEl.textContent = dateStr;
    if (navLabelEl) navLabelEl.textContent = dateStr;

    const facts = (window.f1History || []).filter(f => f.month === month && f.day === day);

    const catColors = {
        'Historia': '#FF8700', 'Campeones': '#FFD700', 'Récords': '#00D2BE',
        'Carreras': '#E10600', 'Pilotos': '#6692FF', 'Técnica': '#64C4FF',
        'Equipos': '#FF8700', 'Reglamento': '#B6BABD', 'Incidentes': '#ff4444',
    };

    if (facts.length === 0) {
        mainEl.innerHTML = `
            <div class="today-empty">
                <div style="font-size:2.5rem;margin-bottom:0.75rem">🏎</div>
                <h3>Sin registros para el ${dateStr}</h3>
                <p>No hay hechos históricos registrados para este día. ¡Todavía puede pasar algo!</p>
            </div>`;
        if (moreEl) moreEl.innerHTML = '';
        return;
    }

    // Main feature: the most significant fact (latest year or most important)
    const main = facts[0];
    const color = catColors[main.category] || '#888';
    mainEl.innerHTML = `
        <div class="today-cat-label" style="color:${color}">${main.category}</div>
        <div class="today-year">${main.year}</div>
        <h2 class="today-title">${main.title}</h2>
        <p class="today-desc">${main.desc}</p>
    `;

    // More facts this day
    if (moreEl) {
        const rest = facts.slice(1);
        if (rest.length > 0) {
            moreEl.innerHTML = `
                <h3 class="today-more-title">También pasó un ${dateStr}…</h3>
                ${rest.map(f => {
                    const c = catColors[f.category] || '#888';
                    return `<div class="card today-more-card">
                        <div class="today-more-header">
                            <span class="today-cat-label" style="color:${c}">${f.category}</span>
                            <span class="today-more-year">${f.year}</span>
                        </div>
                        <strong class="today-more-fact-title">${f.title}</strong>
                        <p class="today-more-desc">${f.desc}</p>
                    </div>`;
                }).join('')}`;
        } else {
            moreEl.innerHTML = '';
        }
    }
}

function initToday() {
    const mainEl = document.getElementById('today-main');
    if (!mainEl) return;
    renderToday(0);
    document.getElementById('prev-day-btn')?.addEventListener('click', () => {
        todayOffset--;
        renderToday(todayOffset);
    });
    document.getElementById('next-day-btn')?.addEventListener('click', () => {
        todayOffset++;
        renderToday(todayOffset);
    });
}

// ═══════════════════════════════════════════════════════════════════════════════
// BLOQUE 2 — ESTADÍSTICAS, TIMELINE, RÉCORDS, HEAD-TO-HEAD, MATRIZ
// ═══════════════════════════════════════════════════════════════════════════════

// ─── RENDER: ESTADÍSTICAS GLOBALES ───────────────────────────────────────────
function renderStats() {
    const el = document.getElementById('stats-content');
    if (!el) return;

    const drivers = window.drivers;
    const races   = window.races;

    // ── Récords de temporada
    const records = computeSeasonRecords();

    // ── Victorias por equipo
    const winsByTeam = {};
    const podiumsByTeam = {};
    const polesByTeam = {};
    drivers.forEach(d => {
        if (!winsByTeam[d.teamSlug])   winsByTeam[d.teamSlug]   = 0;
        if (!podiumsByTeam[d.teamSlug]) podiumsByTeam[d.teamSlug] = 0;
        if (!polesByTeam[d.teamSlug])  polesByTeam[d.teamSlug]  = 0;
        winsByTeam[d.teamSlug]   += d.wins   || 0;
        podiumsByTeam[d.teamSlug] += d.podiums || 0;
        polesByTeam[d.teamSlug]  += d.poles  || 0;
    });

    // ── Nationalidades en la parrilla
    const natCount = {};
    drivers.forEach(d => { natCount[d.nationality] = (natCount[d.nationality] || 0) + 1; });
    const natSorted = Object.entries(natCount).sort((a,b) => b[1]-a[1]);

    // ── Constructores carrera a carrera
    const constructorRaceHistory = buildConstructorRaceHistory();

    el.innerHTML = `
        <!-- RÉCORDS -->
        <section class="stats-section">
            <h2 class="stats-section-title">🏆 Récords de la temporada</h2>
            <div class="records-grid">
                ${records.map(r => `
                    <div class="card record-card" style="border-left: 3px solid ${r.color}">
                        <div class="record-label">${r.label}</div>
                        <div class="record-value" style="color:${r.color}">${r.value}</div>
                        <div class="record-holder">${r.holder}</div>
                        ${r.sub ? `<div class="record-sub">${r.sub}</div>` : ''}
                    </div>`).join('')}
            </div>
        </section>

        <!-- VICTORIAS POR EQUIPO -->
        <section class="stats-section">
            <h2 class="stats-section-title">🏁 Victorias por escudería</h2>
            <div class="card stats-bar-card">
                ${buildBarChart(winsByTeam, 'Victorias')}
            </div>
        </section>

        <!-- POLES POR EQUIPO -->
        <section class="stats-section">
            <h2 class="stats-section-title">⚡ Poles por escudería</h2>
            <div class="card stats-bar-card">
                ${buildBarChart(polesByTeam, 'Poles')}
            </div>
        </section>

        <!-- PODIOS POR EQUIPO -->
        <section class="stats-section">
            <h2 class="stats-section-title">🥇 Podios por escudería</h2>
            <div class="card stats-bar-card">
                ${buildBarChart(podiumsByTeam, 'Podios')}
            </div>
        </section>

        <!-- MATRIZ DE RESULTADOS -->
        <section class="stats-section">
            <h2 class="stats-section-title">📊 Tabla de posiciones carrera a carrera (top 10)</h2>
            <div class="card" style="overflow-x:auto">
                ${buildResultsMatrix()}
            </div>
        </section>

        <!-- HEAD-TO-HEAD COMPAÑEROS -->
        <section class="stats-section">
            <h2 class="stats-section-title">⚔️ Head-to-head entre compañeros de equipo</h2>
            <div class="h2h-grid">
                ${buildH2H()}
            </div>
        </section>

        <!-- NACIONALIDADES -->
        <section class="stats-section">
            <h2 class="stats-section-title">🌍 Nacionalidades en la parrilla</h2>
            <div class="card stats-nat-card">
                ${natSorted.map(([nat, count]) => {
                    const driver = drivers.find(d => d.nationality === nat);
                    const flagImg = driver?.flagImg || '';
                    return `<div class="nat-row">
                        <img src="${flagImg}" class="nat-flag" alt="${nat}">
                        <span class="nat-name">${nat}</span>
                        <div class="nat-bar-track">
                            <div class="nat-bar" style="width:${(count/drivers.length)*100}%"></div>
                        </div>
                        <span class="nat-count">${count} piloto${count>1?'s':''}</span>
                    </div>`;
                }).join('')}
            </div>
        </section>

        <!-- CONSTRUCTORES CARRERA A CARRERA -->
        <section class="stats-section">
            <h2 class="stats-section-title">📈 Evolución constructores carrera a carrera</h2>
            <div class="card" style="padding:1.5rem">
                ${buildConstructorsChart(constructorRaceHistory)}
            </div>
        </section>
    `;
}

function computeSeasonRecords() {
    const drivers = window.drivers;
    const races = window.races;

    // Leader
    const leader = window.getSortedDrivers()[0];
    const leaderColor = window.getTeamColor(leader.teamSlug);

    // Best single race (most points in one race)
    let bestRacePts = 0, bestRaceDriver = null, bestRaceName = '';
    drivers.forEach(d => {
        (d.raceResults || []).forEach((pos, i) => {
            const p = window.getRoundPoints(d, i).total;
            if (p > bestRacePts) {
                bestRacePts = p;
                bestRaceDriver = d;
                bestRaceName = races[i]?.name || '';
            }
        });
    });

    // Most wins
    const topWins = [...drivers].sort((a,b) => b.wins - a.wins)[0];

    // Most poles
    const topPoles = [...drivers].sort((a,b) => (b.poles||0) - (a.poles||0))[0];

    // Most podiums
    const topPodiums = [...drivers].sort((a,b) => b.podiums - a.podiums)[0];

    // Most consistent (lowest average position, min 3 races)
    let bestAvg = 99, bestAvgDriver = null;
    drivers.forEach(d => {
        const valid = (d.raceResults||[]).filter(p => p !== null);
        if (valid.length >= 3) {
            const avg = valid.reduce((a,b) => a+b, 0) / valid.length;
            if (avg < bestAvg) { bestAvg = avg; bestAvgDriver = d; }
        }
    });

    return [
        {
            label: 'Líder del campeonato',
            value: `${leader.points} pts`,
            holder: leader.name,
            sub: `${leader.team} · P1`,
            color: leaderColor
        },
        {
            label: 'Más victorias',
            value: `${topWins.wins} victoria${topWins.wins !== 1 ? 's' : ''}`,
            holder: topWins.name,
            sub: topWins.team,
            color: window.getTeamColor(topWins.teamSlug)
        },
        {
            label: 'Más poles',
            value: `${topPoles.poles || 0} pole${(topPoles.poles||0) !== 1 ? 's' : ''}`,
            holder: topPoles.name,
            sub: topPoles.team,
            color: window.getTeamColor(topPoles.teamSlug)
        },
        {
            label: 'Más podios',
            value: `${topPodiums.podiums} podio${topPodiums.podiums !== 1 ? 's' : ''}`,
            holder: topPodiums.name,
            sub: topPodiums.team,
            color: window.getTeamColor(topPodiums.teamSlug)
        },
        {
            label: 'Piloto más constante',
            value: bestAvgDriver ? `P${bestAvg.toFixed(1)} promedio` : '—',
            holder: bestAvgDriver?.name || '—',
            sub: bestAvgDriver?.team || '',
            color: bestAvgDriver ? window.getTeamColor(bestAvgDriver.teamSlug) : '#888'
        },
        {
            label: 'Más puntos en un fin de semana',
            value: `+${bestRacePts} pts`,
            holder: bestRaceDriver?.name || '—',
            sub: bestRaceName,
            color: bestRaceDriver ? window.getTeamColor(bestRaceDriver.teamSlug) : '#888'
        },
    ];
}

function buildBarChart(dataBySlug, label) {
    const teams = window.constructors;
    const max = Math.max(...Object.values(dataBySlug), 1);
    const rows = teams
        .filter(t => (dataBySlug[t.slug] || 0) > 0)
        .sort((a,b) => (dataBySlug[b.slug]||0) - (dataBySlug[a.slug]||0));

    if (rows.length === 0) return `<p style="color:var(--muted);padding:1rem">Sin datos aún.</p>`;

    return `<div class="stats-bars">
        ${rows.map(t => {
            const val = dataBySlug[t.slug] || 0;
            const pct = (val / max) * 100;
            const color = window.getTeamColor(t.slug);
            return `<div class="stats-bar-row">
                <div class="stats-bar-name">
                    <img src="${t.flagImg}" class="nat-flag" alt="">
                    <span>${t.name}</span>
                </div>
                <div class="stats-bar-track">
                    <div class="stats-bar-fill" style="width:${pct}%;background:${color}"></div>
                </div>
                <span class="stats-bar-val" style="color:${color}">${val}</span>
            </div>`;
        }).join('')}
    </div>`;
}

function buildResultsMatrix() {
    const races = window.races;
    const top10 = window.getSortedDrivers().slice(0, 10);

    if (!races.length) return '<p style="color:var(--muted);padding:1rem">Sin carreras disputadas.</p>';

    const headers = races.map(r => `<th class="matrix-race-th">${r.flag}<br><small>${r.short}</small></th>`).join('');

    const rows = top10.map(d => {
        const color = window.getTeamColor(d.teamSlug);
        const cells = races.map((_, i) => {
            const pos = d.raceResults?.[i];
            if (pos === null || pos === undefined) return '<td class="matrix-cell matrix-null">—</td>';
            const rp = window.getRoundPoints(d, i);
            const pts = rp.total;
            const cls = pos === 1 ? 'matrix-p1' : pos <= 3 ? 'matrix-p3' : pos <= 10 ? 'matrix-pts' : 'matrix-nopt';
            return `<td class="matrix-cell ${cls}" title="+${pts} pts${rp.sprint ? ' (' + rp.sprint + ' del sprint)' : ''}">${pos}</td>`;
        }).join('');
        return `<tr>
            <td class="matrix-driver-cell">
                <span class="matrix-dot" style="background:${color}"></span>
                <span>${d.code}</span>
            </td>
            ${cells}
            <td class="matrix-total" style="color:${color}">${d.points}</td>
        </tr>`;
    }).join('');

    return `<table class="matrix-table">
        <thead>
            <tr>
                <th class="matrix-driver-th">Piloto</th>
                ${headers}
                <th class="matrix-total-th">PTS</th>
            </tr>
        </thead>
        <tbody>${rows}</tbody>
    </table>`;
}

function buildH2H() {
    const teams = window.constructors;
    const drivers = window.drivers;
    const races = window.races;

    return teams.map(team => {
        const pair = drivers.filter(d => d.teamSlug === team.slug && !d.substitute && !d.departed);
        if (pair.length < 2) return '';
        const [dA, dB] = pair;
        const color = window.getTeamColor(team.slug);
        let wA = 0, wB = 0, ties = 0;
        const n = Math.min((dA.raceResults||[]).length, (dB.raceResults||[]).length, races.length);

        for (let i = 0; i < n; i++) {
            const a = dA.raceResults?.[i], b = dB.raceResults?.[i];
            if (a !== null && b !== null && a !== undefined && b !== undefined) {
                if (a < b) wA++;
                else if (b < a) wB++;
                else ties++;
            }
        }
        const total = wA + wB;
        const pctA = total > 0 ? Math.round((wA/total)*100) : 50;
        const pctB = 100 - pctA;

        return `<div class="card h2h-card" style="border-top: 2px solid ${color}">
            <div class="h2h-team">${team.name}</div>
            <div class="h2h-names">
                <span style="color:${color}">${dA.code}</span>
                <span class="h2h-vs">vs</span>
                <span style="color:${color}">${dB.code}</span>
            </div>
            <div class="h2h-bar-wrap">
                <div class="h2h-bar-a" style="width:${pctA}%;background:${color};opacity:0.9"></div>
                <div class="h2h-bar-b" style="width:${pctB}%;background:${color};opacity:0.4"></div>
            </div>
            <div class="h2h-scores">
                <span class="h2h-score ${wA > wB ? 'h2h-winner' : ''}">${wA}</span>
                <span class="h2h-score-label">${total > 0 ? `de ${total}` : 'carreras'}</span>
                <span class="h2h-score ${wB > wA ? 'h2h-winner' : ''}">${wB}</span>
            </div>
            <div class="h2h-pts-row">
                <span style="color:${color}">${dA.points} pts</span>
                <span style="color:var(--muted);font-size:0.72rem">puntos</span>
                <span style="color:${color}">${dB.points} pts</span>
            </div>
        </div>`;
    }).join('');
}

function buildConstructorRaceHistory() {
    const teams = window.constructors;
    const n = window.races.length;
    const history = {};

    teams.forEach(team => {
        let cum = 0;
        history[team.slug] = [];
        for (let i = 0; i < n; i++) {
            cum += window.getTeamRoundPoints(team.slug, i);
            history[team.slug].push(cum);
        }
    });
    return history;
}

function buildConstructorsChart(history) {
    const W = 600, H = 220;
    const PAD = { top: 12, right: 80, bottom: 28, left: 44 };
    const iW = W - PAD.left - PAD.right;
    const iH = H - PAD.top - PAD.bottom;
    const races = window.races;
    const n = races.length;
    if (n === 0) return '<p style="color:var(--muted)">Sin datos aún.</p>';

    const teams = window.constructors;
    const maxPts = Math.max(...Object.values(history).map(arr => Math.max(...arr, 0)), 1);
    const xS = i => PAD.left + (n > 1 ? (i / (n-1)) * iW : iW/2);
    const yS = v => PAD.top + iH - (v / maxPts) * iH;

    const lines = teams.map(team => {
        const data = history[team.slug] || [];
        if (!data.length) return '';
        const color = window.getTeamColor(team.slug);
        const poly = data.map((v, i) => `${xS(i)},${yS(v)}`).join(' ');
        const lastX = xS(data.length - 1) + 6;
        const lastY = yS(data[data.length-1]);
        return `
            <polyline points="${poly}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>
            <circle cx="${xS(data.length-1)}" cy="${yS(data[data.length-1])}" r="4" fill="${color}" stroke="#111" stroke-width="1.5"/>
            <text x="${lastX}" y="${lastY+4}" fill="${color}" font-size="9" font-weight="700">${team.code}</text>`;
    }).join('');

    const xLabels = races.map((r, i) =>
        `<text x="${xS(i)}" y="${H - 4}" text-anchor="middle" fill="#555" font-size="9">${r.short}</text>`
    ).join('');

    // Y axis labels
    const yLabels = [0, 0.25, 0.5, 0.75, 1].map(f => {
        const v = Math.round(maxPts * f);
        const y = yS(v);
        return `<text x="${PAD.left - 6}" y="${y + 4}" text-anchor="end" fill="#444" font-size="8">${v}</text>
                <line x1="${PAD.left}" y1="${y}" x2="${PAD.left + iW}" y2="${y}" stroke="rgba(255,255,255,0.05)" stroke-width="1"/>`;
    }).join('');

    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;overflow:visible">
        ${yLabels}${xLabels}${lines}
    </svg>`;
}

// ─── RENDER: TIMELINE DEL CAMPEONATO ─────────────────────────────────────────
function renderTimeline() {
    const el = document.getElementById('timeline-content');
    if (!el) return;

    const drivers = window.drivers;
    const races = window.races;
    const top8 = window.getSortedDrivers().slice(0, 8);

    // Build cumulative points after each race
    const cumData = {}; // slug → [pts after each race]
    top8.forEach(d => { cumData[d.slug] = window.getCumulativePoints(d); });

    // Championship leader after each race
    const leaders = races.map((_, i) => {
        let best = null, bestPts = -1;
        top8.forEach(d => {
            const pts = cumData[d.slug][i] || 0;
            if (pts > bestPts) { bestPts = pts; best = d; }
        });
        return best;
    });

    if (!races.length) {
        el.innerHTML = '<div class="card" style="padding:2rem;color:var(--muted)">Sin carreras disputadas aún.</div>';
        return;
    }

    // Gap chart
    const W = 600, H = 260;
    const PAD = { top: 16, right: 90, bottom: 28, left: 44 };
    const iW = W - PAD.left - PAD.right;
    const iH = H - PAD.top - PAD.bottom;
    const n = races.length;
    const maxPts = Math.max(...top8.map(d => Math.max(...(cumData[d.slug] || [0]))), 1);
    const xS = i => PAD.left + (n > 1 ? (i / (n-1)) * iW : iW/2);
    const yS = v => PAD.top + iH - (v / maxPts) * iH;

    const lines = top8.map(d => {
        const color = window.getTeamColor(d.teamSlug);
        const data = cumData[d.slug] || [];
        if (!data.length) return '';
        const poly = data.map((v, i) => `${xS(i)},${yS(v)}`).join(' ');
        const lastY = yS(data[data.length-1]);
        const lastX = xS(data.length-1) + 6;
        return `
            <polyline points="${poly}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>
            ${data.map((v, i) => `<circle cx="${xS(i)}" cy="${yS(v)}" r="3.5" fill="${color}" stroke="#111" stroke-width="1.5"/>`).join('')}
            <text x="${lastX}" y="${lastY+4}" fill="${color}" font-size="9" font-weight="700">${d.code}</text>`;
    }).join('');

    const xLabels = races.map((r, i) =>
        `<text x="${xS(i)}" y="${H-4}" text-anchor="middle" fill="#555" font-size="9">${r.flag} ${r.short}</text>`
    ).join('');

    const yLabels = [0, 0.25, 0.5, 0.75, 1].map(f => {
        const v = Math.round(maxPts * f);
        return `<text x="${PAD.left-6}" y="${yS(v)+4}" text-anchor="end" fill="#444" font-size="8">${v}</text>
                <line x1="${PAD.left}" y1="${yS(v)}" x2="${PAD.left+iW}" y2="${yS(v)}" stroke="rgba(255,255,255,0.05)"/>`;
    }).join('');

    // Race-by-race leader cards
    const raceCards = races.map((race, i) => {
        const leader = leaders[i];
        const leaderPts = leader ? cumData[leader.slug][i] : 0;
        const color = leader ? window.getTeamColor(leader.teamSlug) : '#888';
        const winner = window.drivers.find(d => d.name === race.winner);
        const winColor = winner ? window.getTeamColor(winner.teamSlug) : '#888';

        // Standings after this race (top 3)
        const standing = [...top8].sort((a,b) => (cumData[b.slug][i]||0) - (cumData[a.slug][i]||0)).slice(0,3);

        return `<div class="card timeline-race-card">
            <div class="tl-race-header">
                <div class="tl-round">R${race.round}</div>
                <div class="tl-race-info">
                    <div class="tl-race-name">${race.flag} ${race.name}${race.sprint ? ' <em class="sprint-tag">S</em>' : ''}</div>
                    <div class="tl-winner" style="color:${winColor}">🏆 ${race.winner}</div>
                </div>
                <div class="tl-leader-wrap">
                    <div class="tl-leader-label">Líder</div>
                    <div class="tl-leader-name" style="color:${color}">${leader?.code || '—'}</div>
                    <div class="tl-leader-pts">${leaderPts} pts</div>
                </div>
            </div>
            <div class="tl-podium">
                ${standing.map((d, ri) => {
                    const c = window.getTeamColor(d.teamSlug);
                    const pts = cumData[d.slug][i] || 0;
                    return `<div class="tl-pos-chip">
                        <span class="tl-pos-num">${ri+1}</span>
                        <span class="tl-pos-code" style="color:${c}">${d.code}</span>
                        <span class="tl-pos-pts">${pts}</span>
                    </div>`;
                }).join('')}
            </div>
        </div>`;
    }).join('');

    el.innerHTML = `
        <!-- Chart -->
        <div class="card" style="padding:1.5rem">
            <h2 style="margin:0 0 1rem;font-size:1rem">Evolución del campeonato — Top 8</h2>
            <svg viewBox="0 0 ${W} ${H}" style="width:100%;overflow:visible">
                ${yLabels}${xLabels}${lines}
            </svg>
            <div class="tl-legend">
                ${top8.map(d => {
                    const c = window.getTeamColor(d.teamSlug);
                    return `<span style="display:inline-flex;align-items:center;gap:4px;margin:2px 8px 2px 0">
                        <span style="width:10px;height:10px;border-radius:50%;background:${c};display:inline-block;flex-shrink:0"></span>
                        <span style="font-size:0.75rem;color:#aaa">${d.name}</span>
                    </span>`;
                }).join('')}
            </div>
        </div>

        <!-- Race cards -->
        <div class="timeline-races-grid">${raceCards}</div>
    `;
}

// ═══════════════════════════════════════════════════════════════════════════════
// BLOQUE 3 — PREDICTOR, TRIVIA, EXPORTAR .ICS, BUSCADOR GLOBAL Ctrl+K
// ═══════════════════════════════════════════════════════════════════════════════

// ─── PREDICTOR ───────────────────────────────────────────────────────────────
const PRED_KEY = 'f1arg_predictions';

// Al agregar el GP de Bahréin como ronda 16, las rondas siguientes se corrieron un lugar:
// las predicciones ya guardadas de la ronda 16 en adelante se pasan a su número nuevo (una sola vez).
const PRED_MIGRATION_KEY = 'f1arg_predictions_shift16';
function migratePredictions() {
    if (safeStorage.get(PRED_MIGRATION_KEY)) return;
    let data = {};
    try { data = JSON.parse(safeStorage.get(PRED_KEY)) || {}; } catch { data = {}; }
    const shifted = {};
    Object.keys(data).forEach(k => {
        const round = parseInt(k, 10);
        shifted[round >= 16 ? round + 1 : round] = data[k];
    });
    safeStorage.set(PRED_KEY, JSON.stringify(shifted));
    safeStorage.set(PRED_MIGRATION_KEY, '1');
}

function loadPredictions() {
    migratePredictions();
    try { return JSON.parse(safeStorage.get(PRED_KEY)) || {}; }
    catch { return {}; }
}
function savePredictions(data) {
    safeStorage.set(PRED_KEY, JSON.stringify(data));
}

function renderPredictor() {
    const el = document.getElementById('predictor-content');
    if (!el) return;

    const preds = loadPredictions();
    const nextRace = window.calendar.find(r => r.status === 'next' || r.status === 'upcoming');
    const doneRaces = window.calendar.filter(r => r.status === 'done');

    // Scoring: 3 pts exact position, 1 pt correct driver wrong position
    function scorePredict(pred, race) {
        if (!pred || !race) return null;
        const actual = window.races.find(r => r.round === race.round);
        if (!actual) return null;

        // El podio completo se arma a partir de raceResults de cada piloto
        // (posición por ronda), que es lo que guarda el panel de admin.
        const roundIdx = window.races.findIndex(r => r.round === race.round);
        const findByPosition = pos => {
            const d = window.drivers.find(dr => (dr.raceResults || [])[roundIdx] === pos);
            return d ? d.name : (pos === 1 ? actual.winner : null);
        };
        const actuals = [findByPosition(1), findByPosition(2), findByPosition(3)];

        let score = 0, max = 11;
        ['p1','p2','p3'].forEach((pos, i) => {
            if (!pred[pos] || !actuals[i]) return;
            if (pred[pos] === actuals[i]) score += 3;
            else if (actuals.includes(pred[pos])) score += 1;
        });
        if (pred.fl && actual.fastestLap && pred.fl === actual.fastestLap) score += 2;
        return { score, max, pct: Math.round((score/max)*100) };
    }

    // Build prediction form for next race
    const driverOptions = window.drivers.filter(d => !d.substitute && !d.departed).map(d =>
        `<option value="${d.name}">${d.name} (${d.team})</option>`
    ).join('');

    const nextPred = nextRace ? (preds[nextRace.round] || {}) : {};
    const nextForm = nextRace ? `
        <div class="card pred-form-card">
            <h2 class="pred-race-title">
                ${nextRace.flag} ${nextRace.name}
                ${nextRace.sprint ? '<em class="sprint-tag">Sprint</em>' : ''}
            </h2>
            <p class="pred-race-sub">${nextRace.date} · ${nextRace.circuit}</p>
            <div class="pred-podium-inputs">
                ${['p1','p2','p3'].map((pos, i) => `
                    <div class="pred-pos-group">
                        <div class="pred-pos-medal">${['🥇','🥈','🥉'][i]}</div>
                        <label class="pred-pos-label">P${i+1}</label>
                        <select class="pred-select" id="pred-${pos}">
                            <option value="">— Elegir piloto —</option>
                            ${driverOptions}
                        </select>
                    </div>`).join('')}
            </div>
            <div class="pred-pos-group" style="margin-top:0.85rem">
                <div class="pred-pos-medal">⚡</div>
                <label class="pred-pos-label">Vuelta rápida</label>
                <select class="pred-select" id="pred-fl">
                    <option value="">— Elegir piloto —</option>
                    ${driverOptions}
                </select>
            </div>
            <button class="btn-primary pred-save-btn" id="pred-save-btn" style="margin-top:1rem">
                Guardar predicción 🎯
            </button>
            <div id="pred-saved-msg" class="pred-saved-msg" style="display:none">
                ✅ Predicción guardada para ${nextRace.name}
            </div>
        </div>` : `<div class="card" style="padding:1.5rem;color:var(--muted)">No hay próxima carrera disponible.</div>`;

    // History of predictions vs results
    const historyCards = doneRaces.map(race => {
        const pred = preds[race.round];
        const actual = window.races.find(r => r.round === race.round);
        if (!pred && !actual) return '';
        const s = pred ? scorePredict(pred, race) : null;

        const roundIdx = window.races.findIndex(r => r.round === race.round);
        const podium = [1, 2, 3].map(pos => {
            const d = window.drivers.find(dr => (dr.raceResults || [])[roundIdx] === pos);
            return d ? d.name : (pos === 1 ? actual?.winner : null);
        });

        return `<div class="card pred-hist-card">
            <div class="pred-hist-header">
                <span class="pred-hist-race">${race.flag} ${race.name}</span>
                ${s ? `<span class="pred-hist-score" style="color:${s.pct >= 66 ? '#6eff99' : s.pct >= 33 ? '#ffcc00' : '#ff6b6b'}">
                    ${s.score}/${s.max} pts
                </span>` : '<span class="pred-hist-score" style="color:var(--muted)">Sin predicción</span>'}
            </div>
            <div class="pred-hist-compare">
                <div class="pred-hist-col">
                    <div class="pred-hist-col-title">Tu predicción</div>
                    ${pred ? ['p1','p2','p3'].map((p,i) => `
                        <div class="pred-hist-row">
                            <span class="pred-hist-pos">${['🥇','🥈','🥉'][i]}</span>
                            <span class="pred-hist-name">${pred[p] || '—'}</span>
                        </div>`).join('') : '<p style="color:var(--muted);font-size:0.82rem">No predijiste esta carrera</p>'}
                    ${pred && pred.fl ? `<div class="pred-hist-row"><span class="pred-hist-pos">⚡</span><span class="pred-hist-name">${pred.fl}</span></div>` : ''}
                </div>
                <div class="pred-hist-divider"></div>
                <div class="pred-hist-col">
                    <div class="pred-hist-col-title">Resultado real</div>
                    ${['🥇','🥈','🥉'].map((medal, i) => `
                        <div class="pred-hist-row">
                            <span class="pred-hist-pos">${medal}</span>
                            <span class="pred-hist-name"${podium[i] ? '' : ' style="color:var(--muted)"'}>${podium[i] || '—'}</span>
                        </div>`).join('')}
                    <div class="pred-hist-row"><span class="pred-hist-pos">⚡</span><span class="pred-hist-name"${actual?.fastestLap ? '' : ' style="color:var(--muted)"'}>${actual?.fastestLap || '—'}</span></div>
                </div>
            </div>
        </div>`;
    }).filter(Boolean).reverse().join('');

    // Total score
    let totalScore = 0, totalMax = 0;
    doneRaces.forEach(race => {
        const s = scorePredict(preds[race.round], race);
        if (s) { totalScore += s.score; totalMax += s.max; }
    });
    const totalPct = totalMax > 0 ? Math.round((totalScore/totalMax)*100) : 0;

    // Stats de precisión (no hay backend para un ranking entre usuarios,
    // así que mostramos tu propio track record)
    let exactWinners = 0, flHits = 0, fullPodiums = 0, predictedRaces = 0;
    doneRaces.forEach(race => {
        const pred = preds[race.round];
        if (!pred) return;
        const actual = window.races.find(r => r.round === race.round);
        if (!actual) return;
        predictedRaces++;
        const roundIdx = window.races.findIndex(r => r.round === race.round);
        const podium = [1, 2, 3].map(pos => {
            const d = window.drivers.find(dr => (dr.raceResults || [])[roundIdx] === pos);
            return d ? d.name : (pos === 1 ? actual.winner : null);
        });
        if (pred.p1 && pred.p1 === podium[0]) exactWinners++;
        if (pred.p1 === podium[0] && pred.p2 === podium[1] && pred.p3 === podium[2] && podium[0]) fullPodiums++;
        if (pred.fl && actual.fastestLap && pred.fl === actual.fastestLap) flHits++;
    });

    el.innerHTML = `
        ${nextForm}
        ${totalMax > 0 ? `
        <div class="card pred-score-summary">
            <div class="pred-score-label">Tu puntaje total</div>
            <div class="pred-score-value" style="color:${totalPct>=66?'#6eff99':totalPct>=33?'#ffcc00':'#ff6b6b'}">${totalScore} <span style="font-size:1rem;color:var(--muted)">/ ${totalMax} pts posibles</span></div>
            <div class="pred-score-bar-track"><div class="pred-score-bar" style="width:${totalPct}%;background:${totalPct>=66?'#6eff99':totalPct>=33?'#ffcc00':'#ff6b6b'}"></div></div>
            <div class="pred-accuracy-grid">
                <div class="pred-accuracy-item"><div class="pred-accuracy-num">${predictedRaces}</div><div class="pred-accuracy-label">Carreras predichas</div></div>
                <div class="pred-accuracy-item"><div class="pred-accuracy-num">${exactWinners}</div><div class="pred-accuracy-label">Ganador acertado</div></div>
                <div class="pred-accuracy-item"><div class="pred-accuracy-num">${fullPodiums}</div><div class="pred-accuracy-label">Podio exacto</div></div>
                <div class="pred-accuracy-item"><div class="pred-accuracy-num">${flHits}</div><div class="pred-accuracy-label">Vuelta rápida</div></div>
            </div>
        </div>` : ''}
        ${historyCards ? `<div>
            <h3 style="font-size:0.85rem;font-weight:800;text-transform:uppercase;letter-spacing:0.1em;color:var(--muted);margin:0.5rem 0 0.75rem">Historial de predicciones</h3>
            <div class="pred-history-grid">${historyCards}</div>
        </div>` : ''}
    `;

    // Pre-fill saved values
    if (nextRace) {
        ['p1','p2','p3','fl'].forEach(pos => {
            const sel = document.getElementById(`pred-${pos}`);
            if (sel && nextPred[pos]) sel.value = nextPred[pos];
        });
        document.getElementById('pred-save-btn')?.addEventListener('click', () => {
            const p1 = document.getElementById('pred-p1')?.value;
            const p2 = document.getElementById('pred-p2')?.value;
            const p3 = document.getElementById('pred-p3')?.value;
            const fl = document.getElementById('pred-fl')?.value;
            if (!p1 && !p2 && !p3 && !fl) return;
            const all = loadPredictions();
            all[nextRace.round] = { p1, p2, p3, fl, savedAt: new Date().toISOString() };
            savePredictions(all);
            const msg = document.getElementById('pred-saved-msg');
            if (msg) { msg.style.display = ''; setTimeout(() => msg.style.display = 'none', 3000); }
        });
    }
}

// ─── TRIVIA ───────────────────────────────────────────────────────────────────
window.triviaQuestions = [
    // 2026
    { q: '¿Quién se consagró campeón de pilotos en 2026?', opts: ['George Russell','Kimi Antonelli','Charles Leclerc','Lando Norris'], ans: 1, cat: '2026' },
    { q: '¿En qué Gran Premio se aseguró Antonelli el título de 2026?', opts: ['Estados Unidos','México','Brasil','Singapur'], ans: 1, cat: '2026' },
    { q: '¿Qué equipo ganó el campeonato de constructores 2026?', opts: ['Ferrari','McLaren','Mercedes','Red Bull'], ans: 2, cat: '2026' },
    { q: '¿Qué reemplazó al DRS en el reglamento 2026?', opts: ['Aerodinámica activa y Manual Override Mode','Un segundo alerón fijo','Kinetic Push','Turbo Boost'], ans: 0, cat: '2026' },
    { q: '¿Cuántas carreras tiene el calendario 2026 después de las cancelaciones y los cambios de sede?', opts: ['24','23','22','21'], ans: 1, cat: '2026' },
    { q: '¿Cuál fue el primer equipo nuevo en entrar a la F1 en 2026?', opts: ['Audi','Cadillac','Andretti','Porsche'], ans: 1, cat: '2026' },
    { q: '¿Qué equipo presentó su livrée 2026 durante el Super Bowl LX?', opts: ['Audi','Williams','Cadillac','Haas'], ans: 2, cat: '2026' },
    { q: '¿Qué par de GPs fue cancelado en abril de 2026 por conflicto bélico?', opts: ['Turquía y Rusia','Bahrein y Arabia Saudita','Israel y Emiratos','Qatar y Kuwait'], ans: 1, cat: '2026' },
    { q: '¿En qué circuito se corrió finalmente el GP de Bahréin 2026?', opts: ['Sakhir, en Bahréin','Sepang, en Malasia','Marina Bay, en Singapur','Lusail, en Qatar'], ans: 1, cat: '2026' },
    { q: '¿Qué equipo contrató a Adrian Newey para diseñar su auto 2026?', opts: ['Ferrari','Red Bull','Aston Martin','Williams'], ans: 2, cat: '2026' },
    { q: '¿Cuál es el motor proveedor de Alpine en 2026?', opts: ['Renault','Ferrari','Honda','Mercedes'], ans: 3, cat: '2026' },
    { q: '¿Quién ganó la primera carrera de 2026 en Australia?', opts: ['Kimi Antonelli','Lando Norris','George Russell','Charles Leclerc'], ans: 2, cat: '2026' },
    { q: '¿De qué ciudad argentina es originario Franco Colapinto?', opts: ['Buenos Aires','Mendoza','San Andrés de Giles','Neuquén'], ans: 2, cat: '2026' },
    // Historia
    { q: '¿Cuántos campeonatos mundiales tiene Lewis Hamilton?', opts: ['5','6','7','8'], ans: 2, cat: 'Historia' },
    { q: '¿En qué año se disputó el primer Campeonato del Mundo de F1?', opts: ['1948','1950','1952','1955'], ans: 1, cat: 'Historia' },
    { q: '¿Quién tiene más victorias en la historia de la F1?', opts: ['Michael Schumacher','Ayrton Senna','Lewis Hamilton','Max Verstappen'], ans: 2, cat: 'Historia' },
    { q: '¿En qué circuito se disputa el GP de Mónaco?', opts: ['Circuit de Monaco','Montecarlo GP Track','Principality Circuit','Monaco Street Circuit'], ans: 0, cat: 'Historia' },
    { q: '¿Qué piloto ganó 4 títulos consecutivos con Red Bull entre 2010 y 2013?', opts: ['Mark Webber','Daniel Ricciardo','Sebastian Vettel','Nico Rosberg'], ans: 2, cat: 'Historia' },
    { q: '¿Cuántas vueltas tiene el GP de Mónaco?', opts: ['65','72','78','80'], ans: 2, cat: 'Historia' },
    { q: '¿Qué significa "undercut" en F1?', opts: ['Adelantamiento en pista','Entrar a boxes antes que el rival para ganar posición','Estrategia de neumáticos duros','Penalidad por salida falsa'], ans: 1, cat: 'Reglamento' },
    { q: '¿Cuántos puntos vale una victoria en F1?', opts: ['20','25','30','10'], ans: 1, cat: 'Reglamento' },
    { q: '¿Qué es el "parc fermé"?', opts: ['Zona de boxes','Período en que no se pueden modificar los autos','Área de prensa','Pit lane cerrado'], ans: 1, cat: 'Reglamento' },
    { q: '¿Cuántos puntos se dan al ganador de una carrera Sprint?', opts: ['10','12','8','25'], ans: 2, cat: 'Reglamento' },
    { q: '¿Qué país tiene más GPs en el calendario 2026?', opts: ['Reino Unido','Alemania','Estados Unidos','Italia'], ans: 2, cat: '2026' },
    { q: '¿Cuál es el circuito más corto del calendario 2026?', opts: ['Mónaco','Red Bull Ring','Hungaroring','Zandvoort'], ans: 0, cat: 'Circuitos' },
    { q: '¿Qué circuito es conocido como el "Templo de la Velocidad"?', opts: ['Silverstone','Suzuka','Monza','Spa'], ans: 2, cat: 'Circuitos' },
    { q: '¿En qué país se ubica el circuito de Suzuka?', opts: ['China','Corea del Sur','Japón','Tailandia'], ans: 2, cat: 'Circuitos' },
    { q: '¿Cuántos títulos de constructores tiene Ferrari?', opts: ['12','14','16','18'], ans: 2, cat: 'Historia' },
];

const TRIVIA_KEY = 'f1arg_trivia_score';

function renderTrivia() {
    const el = document.getElementById('trivia-content');
    if (!el) return;

    let state = {
        questions: shuffle([...window.triviaQuestions]).slice(0, 10),
        current: 0,
        score: 0,
        answered: [],
        finished: false
    };

    function shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    function renderQuestion() {
        if (state.finished) { renderResults(); return; }
        const q = state.questions[state.current];
        const shuffledOpts = q.opts.map((opt, i) => ({ opt, i }));

        el.innerHTML = `
            <div class="card trivia-progress-card">
                <div class="trivia-progress-header">
                    <span class="trivia-cat-tag">${q.cat}</span>
                    <span class="trivia-counter">${state.current + 1} / ${state.questions.length}</span>
                    <span class="trivia-score-live">🎯 ${state.score} pts</span>
                </div>
                <div class="trivia-progress-bar-track">
                    <div class="trivia-progress-bar" style="width:${(state.current/state.questions.length)*100}%"></div>
                </div>
            </div>
            <div class="card trivia-question-card">
                <h2 class="trivia-question">${q.q}</h2>
                <div class="trivia-options" id="trivia-opts">
                    ${shuffledOpts.map(({opt, i}) => `
                        <button class="trivia-opt-btn" data-idx="${i}">${opt}</button>
                    `).join('')}
                </div>
                <div id="trivia-feedback" class="trivia-feedback" style="display:none"></div>
                <button id="trivia-next-btn" class="btn-primary trivia-next-btn" style="display:none">
                    ${state.current + 1 < state.questions.length ? 'Siguiente →' : 'Ver resultados 🏁'}
                </button>
            </div>`;

        document.querySelectorAll('.trivia-opt-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const chosen = parseInt(btn.dataset.idx);
                const correct = q.ans;
                const isCorrect = chosen === correct;
                if (isCorrect) state.score++;
                state.answered.push({ q: q.q, chosen, correct, isCorrect });

                document.querySelectorAll('.trivia-opt-btn').forEach(b => {
                    b.disabled = true;
                    if (parseInt(b.dataset.idx) === correct) b.classList.add('trivia-correct');
                    else if (parseInt(b.dataset.idx) === chosen && !isCorrect) b.classList.add('trivia-wrong');
                });

                const fb = document.getElementById('trivia-feedback');
                fb.style.display = '';
                fb.innerHTML = isCorrect
                    ? `<span class="trivia-fb-correct">✅ ¡Correcto! +1 punto</span>`
                    : `<span class="trivia-fb-wrong">❌ Incorrecto. La respuesta era: <strong>${q.opts[correct]}</strong></span>`;

                document.getElementById('trivia-next-btn').style.display = '';
            });
        });

        document.getElementById('trivia-next-btn')?.addEventListener('click', () => {
            state.current++;
            if (state.current >= state.questions.length) state.finished = true;
            renderQuestion();
        });
    }

    function renderResults() {
        const pct = Math.round((state.score / state.questions.length) * 100);
        const emoji = pct >= 80 ? '🏆' : pct >= 60 ? '🎖' : pct >= 40 ? '👍' : '📚';
        const msg = pct >= 80 ? '¡Experto en F1!' : pct >= 60 ? '¡Buen nivel!' : pct >= 40 ? 'Podés mejorar' : 'Seguí aprendiendo';

        // Save best score
        const prev = parseInt(safeStorage.get(TRIVIA_KEY) || '0');
        if (state.score > prev) safeStorage.set(TRIVIA_KEY, state.score);

        el.innerHTML = `
            <div class="card trivia-results-card">
                <div class="trivia-result-emoji">${emoji}</div>
                <h2 class="trivia-result-title">${msg}</h2>
                <div class="trivia-result-score">${state.score}<span style="font-size:1.5rem;color:var(--muted)"> / ${state.questions.length}</span></div>
                <div class="trivia-result-pct" style="color:${pct>=80?'#6eff99':pct>=60?'#ffcc00':'#ff6b6b'}">${pct}% de aciertos</div>
                <div class="trivia-result-bar-track"><div class="trivia-result-bar" style="width:${pct}%;background:${pct>=80?'#6eff99':pct>=60?'#ffcc00':'#ff6b6b'}"></div></div>
                <button class="btn-primary" id="trivia-restart-btn" style="margin-top:1.5rem;width:100%">Jugar de nuevo 🔄</button>
            </div>
            <div class="card trivia-review-card">
                <h3 style="margin:0 0 1rem;font-size:0.9rem">Revisión de respuestas</h3>
                ${state.answered.map((a, i) => `
                    <div class="trivia-review-item ${a.isCorrect ? 'review-correct' : 'review-wrong'}">
                        <div class="review-q">${i+1}. ${a.q}</div>
                        <div class="review-a">${a.isCorrect ? '✅' : '❌'} ${state.questions[i].opts[a.chosen]}
                        ${!a.isCorrect ? `<span style="color:#6eff99;margin-left:0.5rem">→ ${state.questions[i].opts[a.correct]}</span>` : ''}
                        </div>
                    </div>`).join('')}
            </div>`;

        document.getElementById('trivia-restart-btn')?.addEventListener('click', () => {
            state = {
                questions: shuffle([...window.triviaQuestions]).slice(0, 10),
                current: 0, score: 0, answered: [], finished: false
            };
            renderQuestion();
        });
    }

    renderQuestion();
}

// ─── EXPORTAR CALENDARIO .ICS ─────────────────────────────────────────────────
function exportCalendarICS() {
    const races = window.calendar;
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//F1 Info ARG//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];

    const fmtUTC = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const stamp = fmtUTC(new Date());

    races.forEach(race => {
        // La hora de data.js es de Argentina (UTC-3); Date se encarga de pasar al día correcto en UTC
        const startDate = new Date(`${race.date}T${race.time || '12:00'}:00-03:00`);
        const endDate = new Date(startDate.getTime() + 2 * 60 * 60 * 1000); // la carrera dura ~2 hs
        const dtStart = fmtUTC(startDate);
        const dtEnd = fmtUTC(endDate);

        lines.push('BEGIN:VEVENT');
        lines.push(`UID:f1arg-2026-r${race.round}@formula1arg`);
        lines.push(`DTSTAMP:${stamp}`);
        lines.push(`DTSTART:${dtStart}`);
        lines.push(`DTEND:${dtEnd}`);
        lines.push(`SUMMARY:🏎 ${race.name} 2026`);
        lines.push(`DESCRIPTION:Ronda ${race.round} · ${race.circuit}${race.sprint ? ' · Fin de semana Sprint' : ''}${race.winner ? ' · Ganador: ' + race.winner : ''}`);
        lines.push(`LOCATION:${race.circuit}`);
        lines.push(`CATEGORIES:F1,Formula 1`);
        lines.push('END:VEVENT');
    });

    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'F1-2026-calendario.ics';
    a.click();
    URL.revokeObjectURL(url);
}

// Attach ICS export button if present
function initCalendarExport() {
    const btn = document.getElementById('export-ics-btn');
    if (btn) btn.addEventListener('click', exportCalendarICS);
}

// ─── BUSCADOR GLOBAL Ctrl+K ───────────────────────────────────────────────────
function initGlobalSearch() {
    // Inject modal HTML
    if (document.getElementById('global-search-modal')) return;

    const modal = document.createElement('div');
    modal.id = 'global-search-modal';
    modal.className = 'gs-modal';
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML = `
        <div class="gs-backdrop" id="gs-backdrop"></div>
        <div class="gs-dialog">
            <div class="gs-input-wrap">
                <span class="gs-icon">🔍</span>
                <input type="text" id="gs-input" class="gs-input"
                       placeholder="Buscar piloto, equipo, circuito, término…"
                       autocomplete="off" spellcheck="false">
                <kbd class="gs-esc-hint">ESC</kbd>
            </div>
            <div id="gs-results" class="gs-results"></div>
            <div class="gs-footer">
                <span><kbd>↑↓</kbd> navegar</span>
                <span><kbd>↵</kbd> abrir</span>
                <span><kbd>ESC</kbd> cerrar</span>
            </div>
        </div>`;
    document.body.appendChild(modal);

    const input = document.getElementById('gs-input');
    const resultsEl = document.getElementById('gs-results');
    let selectedIdx = -1;

    function openModal() {
        modal.classList.add('gs-open');
        input.value = '';
        resultsEl.innerHTML = '';
        selectedIdx = -1;
        setTimeout(() => input.focus(), 50);
    }
    function closeModal() {
        modal.classList.remove('gs-open');
        input.blur();
    }

    // Triggers
    document.addEventListener('keydown', e => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); openModal(); }
        if (e.key === 'Escape') closeModal();
        if (modal.classList.contains('gs-open')) {
            const items = resultsEl.querySelectorAll('.gs-result-item');
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                selectedIdx = Math.min(selectedIdx + 1, items.length - 1);
                items.forEach((el, i) => el.classList.toggle('gs-selected', i === selectedIdx));
                items[selectedIdx]?.scrollIntoView({ block: 'nearest' });
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                selectedIdx = Math.max(selectedIdx - 1, 0);
                items.forEach((el, i) => el.classList.toggle('gs-selected', i === selectedIdx));
                items[selectedIdx]?.scrollIntoView({ block: 'nearest' });
            } else if (e.key === 'Enter') {
                const sel = items[selectedIdx] || items[0];
                if (sel?.dataset.href) window.location.href = sel.dataset.href;
            }
        }
    });

    document.getElementById('gs-backdrop')?.addEventListener('click', closeModal);

    // Search logic
    input.addEventListener('input', () => {
        const q = norm(input.value.trim());
        selectedIdx = -1;
        if (!q) { resultsEl.innerHTML = ''; return; }

        const results = [];

        // Drivers
        window.drivers.forEach(d => {
            const score =
                (norm(d.name).includes(q) ? 3 : 0) +
                (norm(d.code).includes(q) ? 2 : 0) +
                (norm(d.nationality).includes(q) ? 1 : 0) +
                (norm(d.team).includes(q) ? 1 : 0);
            if (score > 0) results.push({
                type: 'driver', score,
                title: d.name, sub: `${d.team} · ${d.nationality}`,
                href: `driver.html?slug=${d.slug}`,
                color: window.getTeamColor(d.teamSlug),
                icon: d.flagImg ? `<img src="${d.flagImg}" style="width:18px;height:12px;object-fit:cover;border-radius:2px">` : '👤'
            });
        });

        // Teams
        window.constructors.forEach(t => {
            const score =
                (norm(t.name).includes(q) ? 3 : 0) +
                (norm(t.origin).includes(q) ? 1 : 0) +
                (norm(t.engine).includes(q) ? 1 : 0);
            if (score > 0) results.push({
                type: 'team', score,
                title: t.name, sub: `${t.base} · Motor ${t.engine}`,
                href: `team.html?slug=${t.slug}`,
                color: window.getTeamColor(t.slug),
                icon: `<span style="width:12px;height:12px;border-radius:50%;background:${window.getTeamColor(t.slug)};display:inline-block"></span>`
            });
        });

        // Circuits
        (window.circuits || []).forEach(c => {
            const score =
                (norm(c.name).includes(q) ? 3 : 0) +
                (norm(c.country).includes(q) ? 2 : 0) +
                (norm(c.city).includes(q) ? 1 : 0);
            if (score > 0) results.push({
                type: 'circuit', score,
                title: c.name, sub: `${c.country} · ${c.length} km`,
                href: `circuits.html#cc-${c.slug}`,
                color: c.color || '#888',
                icon: c.flag || '🏁'
            });
        });

        // Carreras disputadas
        (window.races || []).forEach(r => {
            const cal = (window.calendar || []).find(c => c.round === r.round);
            const label = cal ? cal.name : `GP de ${r.name}`;
            if (norm(label).includes(q) || norm(r.name).includes(q) || norm(r.short).includes(q)) {
                results.push({
                    type: 'race', score: 2,
                    title: label, sub: `Resultados · ganó ${r.winner}`,
                    href: `race.html?round=${r.round}`,
                    color: '#E10600',
                    icon: r.flag || '🏁'
                });
            }
        });

        // Glossary
        (window.glossaryTerms || []).forEach(t => {
            if (norm(t.term).includes(q) || norm(t.full).includes(q)) {
                results.push({
                    type: 'glossary', score: 1,
                    title: t.term, sub: t.full || t.cat,
                    href: `glossary.html`,
                    color: '#00D2BE',
                    icon: '📖'
                });
            }
        });

        // Pages
        const pages = [
            { title: 'Noticias', sub: 'Resumen de cada fecha y novedades de la F1', href: 'noticias.html', icon: '📰' },
            { title: 'Campeonato 2026', sub: 'Campeones, puntos en juego y quién puede ganar', href: 'campeonato.html', icon: '🏆' },
            { title: 'Franco Colapinto', sub: 'Su temporada 2026 en detalle', href: 'colapinto.html', icon: '🇦🇷' },
            { title: 'Estadísticas', sub: 'Victorias, poles, récords', href: 'stats.html', icon: '📊' },
            { title: 'Timeline', sub: 'Evolución del campeonato', href: 'timeline.html', icon: '📈' },
            { title: 'Predictor', sub: 'Predecí el próximo podio', href: 'predictor.html', icon: '🎯' },
            { title: 'Trivia', sub: '¿Cuánto sabés de F1?', href: 'trivia.html', icon: '🧠' },
            { title: 'Rookies', sub: 'Nuevas caras 2026', href: 'rookies.html', icon: '🌟' },
            { title: 'Glosario', sub: 'Términos F1 2026', href: 'glossary.html', icon: '📖' },
            { title: 'Calendario', sub: 'Carreras 2026', href: 'calendar.html', icon: '📅' },
            { title: 'Circuitos', sub: 'Trazados y récords', href: 'circuits.html', icon: '🗺' },
        ];
        pages.forEach(p => {
            if (norm(p.title).includes(q)) results.push({ ...p, type: 'page', score: 2, color: '#888' });
        });

        results.sort((a,b) => b.score - a.score);
        const top = results.slice(0, 8);

        if (!top.length) {
            resultsEl.innerHTML = `<div class="gs-empty">Sin resultados para "<strong>${escapeHtml(input.value.trim())}</strong>"</div>`;
            return;
        }

        const typeLabels = { driver:'Piloto', team:'Escudería', circuit:'Circuito', glossary:'Glosario', page:'Página' };
        resultsEl.innerHTML = top.map((r, i) => `
            <a href="${r.href}" class="gs-result-item ${i === 0 ? 'gs-selected' : ''}" data-href="${r.href}">
                <span class="gs-result-icon">${typeof r.icon === 'string' ? r.icon : ''}</span>
                <span class="gs-result-info">
                    <span class="gs-result-title" style="color:${r.color}">${r.title}</span>
                    <span class="gs-result-sub">${r.sub}</span>
                </span>
                <span class="gs-result-type">${typeLabels[r.type] || r.type}</span>
            </a>`).join('');

        selectedIdx = 0;
        resultsEl.querySelectorAll('.gs-result-item').forEach(item => {
            item.addEventListener('click', () => closeModal());
        });
    });

    // Add trigger hint badge to page if not on mobile
    if (window.innerWidth > 768) {
        const hint = document.createElement('div');
        hint.className = 'gs-trigger-hint';
        hint.innerHTML = '<kbd>Ctrl</kbd> <kbd>K</kbd>';
        hint.addEventListener('click', openModal);
        document.body.appendChild(hint);
    }
}

// ═══════════════════════════════════════════════════════════════════════════════
// BLOQUE 4 — MODO CLARO/OSCURO, SCROLL ANIM, SWIPE, PWA, PUSH, SHARE IMAGE
// ═══════════════════════════════════════════════════════════════════════════════

// ─── MODO CLARO / OSCURO ─────────────────────────────────────────────────────
const THEME_KEY = 'f1arg_theme';

function initTheme() {
    const saved = safeStorage.get(THEME_KEY);
    const prefersDark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const isDark = saved ? saved === 'dark' : prefersDark;
    applyTheme(isDark ? 'dark' : 'light', false);
    injectThemeToggle();
}

function applyTheme(theme, save = true) {
    document.documentElement.setAttribute('data-theme', theme);
    if (save) safeStorage.set(THEME_KEY, theme);
    const btn = document.getElementById('theme-toggle-btn');
    if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
}

function injectThemeToggle() {
    if (document.getElementById('theme-toggle-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'theme-toggle-btn';
    btn.className = 'theme-toggle-btn';
    btn.title = 'Cambiar tema';
    btn.textContent = document.documentElement.getAttribute('data-theme') === 'dark' ? '☀️' : '🌙';
    btn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        applyTheme(current === 'dark' ? 'light' : 'dark');
    });
    document.body.appendChild(btn);
}

// ─── ANIMACIONES AL HACER SCROLL ─────────────────────────────────────────────
function initScrollAnimations() {
    // Only animate if IntersectionObserver is supported
    if (!('IntersectionObserver' in window)) return;

    const targets = document.querySelectorAll('.card');
    if (!targets.length) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('scroll-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });

    targets.forEach((el, i) => {
        // Skip cards already in view (above the fold) — animate them immediately
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight) {
            el.classList.add('scroll-visible');
            return;
        }
        el.classList.add('scroll-hidden');
        el.style.transitionDelay = `${Math.min(i % 4, 3) * 50}ms`;
        observer.observe(el);
    });
}

// ─── SWIPE ENTRE PILOTOS (mobile, página de detalle) ─────────────────────────
function initDriverSwipe() {
    if (!document.body.classList.contains('page-driver-detail')) return;
    const params = new URLSearchParams(window.location.search);
    const currentSlug = params.get('slug');
    if (!currentSlug) return;

    const drivers = window.getSortedDrivers();
    const idx = drivers.findIndex(d => d.slug === currentSlug);
    if (idx < 0) return;

    const prevDriver = idx > 0 ? drivers[idx - 1] : null;
    const nextDriver = idx < drivers.length - 1 ? drivers[idx + 1] : null;

    // Inject swipe nav
    const nav = document.createElement('div');
    nav.className = 'swipe-nav';
    nav.innerHTML = `
        ${prevDriver ? `<a class="swipe-btn swipe-prev" href="driver.html?slug=${prevDriver.slug}">
            ← <span>${prevDriver.name}</span>
        </a>` : '<span class="swipe-btn swipe-disabled">←</span>'}
        <span class="swipe-counter">${idx + 1} / ${drivers.length}</span>
        ${nextDriver ? `<a class="swipe-btn swipe-next" href="driver.html?slug=${nextDriver.slug}">
            <span>${nextDriver.name}</span> →
        </a>` : '<span class="swipe-btn swipe-disabled">→</span>'}`;

    const container = document.querySelector('.container');
    if (container) container.insertBefore(nav, container.firstChild);

    // Touch swipe
    let touchStartX = 0;
    document.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
    document.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) < 60) return;
        if (dx < 0 && nextDriver) window.location.href = `driver.html?slug=${nextDriver.slug}`;
        if (dx > 0 && prevDriver) window.location.href = `driver.html?slug=${prevDriver.slug}`;
    });

    // Arrow keys
    document.addEventListener('keydown', e => {
        const t = e.target;
        if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
        if (e.key === 'ArrowLeft' && prevDriver) window.location.href = `driver.html?slug=${prevDriver.slug}`;
        if (e.key === 'ArrowRight' && nextDriver) window.location.href = `driver.html?slug=${nextDriver.slug}`;
    });
}

// ─── COMPARTIR RESULTADO COMO IMAGEN ─────────────────────────────────────────
function initShareButtons() {
    // Botón flotante para compartir la clasificación (home y pilotos)
    if (document.body.classList.contains('page-home') || document.body.classList.contains('page-drivers')) {
        const fabShare = document.createElement('button');
        fabShare.className = 'share-fab-btn';
        fabShare.title = 'Compartir clasificación';
        fabShare.textContent = '📤';
        fabShare.addEventListener('click', shareStandings);
        document.body.appendChild(fabShare);
    }
}

function shareStandings() {
    const canvas = document.createElement('canvas');
    const W = 540, ROWS = Math.min(window.drivers.length, 10);
    const ROW_H = 54, HEADER_H = 90, FOOTER_H = 48;
    canvas.width = W;
    canvas.height = HEADER_H + ROWS * ROW_H + FOOTER_H;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = '#0f0f1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header gradient
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, '#1a0a0a');
    grad.addColorStop(1, '#0f0f1a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, HEADER_H);

    // Red accent bar
    ctx.fillStyle = '#E10600';
    ctx.fillRect(0, 0, 4, HEADER_H);

    // Title
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px Arial';
    ctx.fillText('Campeonato de Pilotos 2026', 24, 36);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '13px Arial';
    const racesDone = window.races.length;
    ctx.fillText(`Después de ${racesDone} carrera${racesDone !== 1 ? 's' : ''}`, 24, 58);

    // Rows
    window.getSortedDrivers().slice(0, ROWS).forEach((d, i) => {
        const y = HEADER_H + i * ROW_H;
        const color = window.getTeamColor(d.teamSlug);

        // Row bg alternating
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'transparent';
        ctx.fillRect(0, y, W, ROW_H);

        // Team color accent
        ctx.fillStyle = color;
        ctx.fillRect(0, y + 8, 3, ROW_H - 16);

        // Position
        ctx.fillStyle = i < 3 ? '#FFD700' : 'rgba(255,255,255,0.35)';
        ctx.font = `bold ${i < 3 ? '20' : '17'}px Arial`;
        ctx.fillText(`${i + 1}`, 18, y + ROW_H / 2 + 7);

        // Name
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 15px Arial';
        ctx.fillText(d.name, 44, y + ROW_H / 2 + 5);

        // Team
        ctx.fillStyle = color;
        ctx.font = '11px Arial';
        ctx.fillText(d.team, 44, y + ROW_H / 2 + 20);

        // Points
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 17px Arial';
        ctx.textAlign = 'right';
        ctx.fillText(`${d.points} pts`, W - 20, y + ROW_H / 2 + 7);
        ctx.textAlign = 'left';
    });

    // Footer
    const fy = HEADER_H + ROWS * ROW_H;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, fy, W, FOOTER_H);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '11px Arial';
    ctx.fillText('F1 Info ARG · @formula1arg__ en Instagram', 20, fy + 28);

    // Download / share
    canvas.toBlob(blob => {
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [new File([blob], 'f1-standings.png', { type: 'image/png' })] })) {
            navigator.share({
                title: 'Campeonato F1 2026',
                text: `Top 10 después de ${window.races.length} carreras`,
                files: [new File([blob], 'f1-standings.png', { type: 'image/png' })]
            });
        } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = 'f1-standings-2026.png';
            a.click();
            URL.revokeObjectURL(url);
        }
    }, 'image/png');
}

function shareRaceResult(idx) {
    const race = window.races[idx];
    if (!race) return;
    const cal = (window.calendar || []).find(c => c.round === race.round);
    const rows = window.drivers.filter(d => d.raceResults && d.raceResults[idx] != null)
        .sort((a, b) => a.raceResults[idx] - b.raceResults[idx]).slice(0, 10);
    const canvas = document.createElement('canvas');
    const W = 540, ROW_H = 50, HEADER_H = 96, INFO_H = 44, FOOTER_H = 48;
    canvas.width = W;
    canvas.height = HEADER_H + INFO_H + rows.length * ROW_H + FOOTER_H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0f0f1a';
    ctx.fillRect(0, 0, W, canvas.height);
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, '#1a0a0a');
    grad.addColorStop(1, '#0f0f1a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, HEADER_H);
    ctx.fillStyle = '#E10600';
    ctx.fillRect(0, 0, 4, HEADER_H);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px Arial';
    ctx.fillText(`${cal ? cal.name : 'GP de ' + race.name} 2026`, 24, 38);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '13px Arial';
    const dateTxt = cal && cal.date ? new Date(cal.date + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    ctx.fillText(`Resultado de la carrera · Ronda ${race.round}${dateTxt ? ' · ' + dateTxt : ''}`, 24, 62);
    ctx.fillText(race.sprint ? 'Fin de semana con sprint' : '', 24, 80);

    const infoY = HEADER_H;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(0, infoY, W, INFO_H);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '12px Arial';
    ctx.fillText(`Pole: ${race.polePosition || '—'}`, 24, infoY + 26);
    ctx.textAlign = 'right';
    ctx.fillText(`Vuelta rápida: ${race.fastestLap || 'sin dato'}`, W - 20, infoY + 26);
    ctx.textAlign = 'left';

    rows.forEach((d, i) => {
        const y = HEADER_H + INFO_H + i * ROW_H;
        const teamSlug = window.getTeamSlugForRound(d, race.round);
        const team = window.findConstructorBySlug(teamSlug);
        const color = window.getTeamColor(teamSlug);
        const pts = window.getRoundPoints(d, idx).total;

        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'transparent';
        ctx.fillRect(0, y, W, ROW_H);
        ctx.fillStyle = color;
        ctx.fillRect(0, y + 8, 3, ROW_H - 16);

        ctx.fillStyle = i < 3 ? '#FFD700' : 'rgba(255,255,255,0.35)';
        ctx.font = `bold ${i < 3 ? '20' : '17'}px Arial`;
        ctx.fillText(`${i + 1}`, 18, y + ROW_H / 2 + 7);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 15px Arial';
        ctx.fillText(d.name + (d.substitute ? ' (suplente)' : ''), 44, y + ROW_H / 2 + 3);
        ctx.fillStyle = color;
        ctx.font = '11px Arial';
        ctx.fillText(team ? team.name : d.team, 44, y + ROW_H / 2 + 18);

        ctx.fillStyle = pts > 0 ? '#FFFFFF' : 'rgba(255,255,255,0.3)';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'right';
        ctx.fillText(pts > 0 ? `+${pts} pts` : '—', W - 20, y + ROW_H / 2 + 6);
        ctx.textAlign = 'left';
    });

    const fy = HEADER_H + INFO_H + rows.length * ROW_H;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, fy, W, FOOTER_H);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '11px Arial';
    ctx.fillText('F1 Info ARG · @formula1arg__ en Instagram', 20, fy + 28);

    const fileName = `f1-gp-${window.slugify(race.name)}-2026.png`;
    canvas.toBlob(blob => {
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            navigator.share({ title: `${cal ? cal.name : 'GP de ' + race.name} 2026`, text: `Resultado del ${cal ? cal.name : 'GP de ' + race.name}`, files: [file] });
        } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = fileName;
            a.click();
            URL.revokeObjectURL(url);
        }
    }, 'image/png');
}

function shareComparison(dA, dB, colA, colB, posA, posB) {
    const canvas = document.createElement('canvas');
    const W = 560, H = 460;
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0f0f1a';
    ctx.fillRect(0, 0, W, H);

    // Header
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, '#1a0a0a');
    grad.addColorStop(1, '#0f0f1a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 70);
    ctx.fillStyle = '#E10600';
    ctx.fillRect(0, 0, 4, 70);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px Arial';
    ctx.fillText('F1 Info ARG · Comparador de pilotos', 24, 34);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '13px Arial';
    ctx.fillText('Temporada 2026', 24, 54);

    // Nombres enfrentados
    ctx.textAlign = 'left';
    ctx.fillStyle = colA;
    ctx.font = 'bold 22px Arial';
    ctx.fillText(dA.name, 24, 112);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '13px Arial';
    ctx.fillText(`${dA.team} · P${posA}`, 24, 132);

    ctx.textAlign = 'right';
    ctx.fillStyle = colB;
    ctx.font = 'bold 22px Arial';
    ctx.fillText(dB.name, W - 24, 112);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '13px Arial';
    ctx.fillText(`${dB.team} · P${posB}`, W - 24, 132);
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('VS', W / 2, 118);
    ctx.textAlign = 'left';

    // Barras de stats
    const stats = [
        ['Puntos', dA.points, dB.points],
        ['Victorias', dA.wins, dB.wins],
        ['Podios', dA.podiums, dB.podiums],
        ['Poles', dA.poles || 0, dB.poles || 0],
        ['V. Rápidas', dA.fastestLaps || 0, dB.fastestLaps || 0],
    ];
    let y = 175;
    const rowH = 56, barW = 190, midX = W / 2;
    stats.forEach(([label, valA, valB]) => {
        const maxVal = Math.max(valA, valB, 1);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(label, midX, y - 6);

        // Track
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(midX - 12 - barW, y, barW, 14);
        ctx.fillRect(midX + 12, y, barW, 14);

        // Fill A (crece hacia la izquierda desde el centro)
        const wA = (valA / maxVal) * barW;
        ctx.fillStyle = colA;
        ctx.fillRect(midX - 12 - wA, y, wA, 14);
        // Fill B
        const wB = (valB / maxVal) * barW;
        ctx.fillStyle = colB;
        ctx.fillRect(midX + 12, y, wB, 14);

        // Valores
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'right';
        ctx.fillText(String(valA), midX - 12 - barW - 8, y + 12);
        ctx.textAlign = 'left';
        ctx.fillText(String(valB), midX + 12 + barW + 8, y + 12);

        y += rowH;
    });

    // Footer
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, H - 40, W, 40);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '11px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('F1 Info ARG · @formula1arg__ en Instagram', 20, H - 16);

    canvas.toBlob(blob => {
        const filename = `f1-comparacion-${dA.slug}-vs-${dB.slug}.png`;
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [new File([blob], filename, { type: 'image/png' })] })) {
            navigator.share({
                title: 'F1 Info ARG — Comparador',
                text: `${dA.name} vs. ${dB.name}`,
                files: [new File([blob], filename, { type: 'image/png' })]
            });
        } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = filename;
            a.click();
            URL.revokeObjectURL(url);
        }
    }, 'image/png');
}

// ─── PWA: SERVICE WORKER + INSTALL PROMPT ────────────────────────────────────
function initPWA() {
    // Register service worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(() => {});
    }

    // Install prompt
    let deferredPrompt = null;
    window.addEventListener('beforeinstallprompt', e => {
        e.preventDefault();
        deferredPrompt = e;
        showInstallBanner();
    });

    function showInstallBanner() {
        if (document.getElementById('pwa-install-banner')) return;
        const banner = document.createElement('div');
        banner.id = 'pwa-install-banner';
        banner.className = 'pwa-banner';
        banner.innerHTML = `
            <div class="pwa-banner-content">
                <img src="img/logo-f1arg.jpg" class="pwa-banner-icon" alt="F1 Info ARG">
                <div>
                    <strong>Instalá F1 Info ARG</strong>
                    <p>Accedé como app desde tu pantalla de inicio</p>
                </div>
            </div>
            <div class="pwa-banner-actions">
                <button class="pwa-install-btn" id="pwa-install-btn">Instalar</button>
                <button class="pwa-dismiss-btn" id="pwa-dismiss-btn">✕</button>
            </div>`;
        document.body.appendChild(banner);
        setTimeout(() => banner.classList.add('pwa-banner-visible'), 100);

        document.getElementById('pwa-install-btn')?.addEventListener('click', async () => {
            if (!deferredPrompt) return;
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            deferredPrompt = null;
            banner.remove();
        });
        document.getElementById('pwa-dismiss-btn')?.addEventListener('click', () => {
            banner.classList.remove('pwa-banner-visible');
            setTimeout(() => banner.remove(), 300);
        });
    }
}


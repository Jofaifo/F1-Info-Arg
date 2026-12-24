# F1 Info ARG 🏎️🇦🇷

Sitio web en español con la temporada 2026 de la Fórmula 1: clasificación de pilotos y equipos, calendario con horarios en hora argentina, resultados carrera a carrera, estadísticas, comparador, predictor, trivia y más. Funciona como app instalable (PWA) y no necesita servidor: son archivos estáticos.

## Qué hay en cada página

| Página | Qué muestra |
|---|---|
| `index.html` | Próxima carrera con cuenta regresiva, banner "en vivo", líder y accesos rápidos |
| `drivers.html` / `driver.html` | Clasificación de pilotos y ficha de cada uno |
| `teams.html` / `team.html` | Clasificación de constructores y ficha de cada equipo |
| `calendar.html` | Calendario completo, sesiones de cada fin de semana y export a calendario (.ics) |
| `circuits.html` | Datos y trazado de cada circuito |
| `compare.html` | Comparador de dos pilotos |
| `stats.html`, `timeline.html` | Récords de la temporada y evolución del campeonato |
| `predictor.html`, `trivia.html` | Juegos |
| `rookies.html`, `glossary.html`, `today.html`, `search.html` | Rookies, glosario, "Este día en la F1" y buscador |
| `race.html?round=N` | Resultado completo de cada carrera: podio, clasificación, sprint, pole, vuelta rápida y campeonato tras esa fecha |
| `campeonato.html` | Campeones de pilotos y constructores, quién todavía puede ganar y los puntos que quedan en juego (se calcula solo con los datos) |
| `noticias.html` | Zona de noticias: un resumen automático de cada Gran Premio (armado con los datos del sitio) más las notas que cargues desde el admin |
| `colapinto.html` | Temporada de Franco Colapinto: puntos, mejor resultado, comparación con su compañero y carrera por carrera |
| `admin-login.html`, `admin.html` | Panel para cargar resultados (ver más abajo) |

## Estructura del código

- `data.js` — **todos los datos de la temporada**: carreras, pilotos, equipos, circuitos y calendario. También define `getSortedDrivers()` (orden oficial del campeonato con desempate) y `getRoundPoints()` (puntos de cada fin de semana).
- `calendar-sessions.js` — horarios de cada sesión (práctica, clasificación, sprint, carrera) en hora argentina.
- `main.js` — la lógica de todas las páginas; cada una se activa según la clase del `<body>`.
- `style.css` — estilos (tema oscuro y claro).
- `sw.js`, `manifest.json` — service worker y manifiesto de la PWA (funcionan en la raíz de un dominio o en una subcarpeta).
- `tools/check-data.js` — chequeo de coherencia de los datos.
- `news.js` — notas de la zona de noticias (se editan desde el panel de admin).
- `tools/build-sitemap.js` — regenera `sitemap.xml`.
- `tools/build-ics.js` — regenera `calendar.ics`, el calendario con todas las sesiones en hora argentina.
- `.github/workflows/check-data.yml` — GitHub corre el chequeo de datos en cada cambio (pestaña **Actions**).
- `tools/resize-photo.py` — recorta y guarda la foto de un piloto en el formato del sitio (ver abajo).

## Cómo se guardan los resultados

Cada piloto tiene `raceResults` y `sprintResults`, con una posición por ronda. Un `null` significa que esa ronda no tuvo sprint o que el piloto no corrió (por ejemplo, un suplente). **Los puntos, victorias y podios se calculan a partir de esas posiciones**; las poles y vueltas rápidas salen de `polePosition` y `fastestLap` de cada carrera en `races[]` (solo las del Gran Premio, no las del sprint).

**Suplentes:** un piloto que reemplaza a otro se agrega a la lista con `substitute: true` (queda marcado como suplente en las tablas). Si un titular corre para otro equipo durante un fin de semana, se anota en `teamByRound`, por ejemplo `teamByRound: { 12: 'red-bull-racing' }`, y esos puntos suman al equipo con el que corrió. Los puntos de los equipos se calculan con `getTeamTotalPoints()`.

El estado de cada carrera (`done`, `next`, `upcoming`) se calcula con la fecha de hoy al cargar el sitio.

## Cargar una carrera nueva

1. Abrí `admin-login.html` e ingresá.
2. En el panel, pestaña **Resultado de carrera**: elegí la ronda, cargá las posiciones de todos los que corrieron (al menos 20, sin saltos; dejá en blanco a quien no corrió) o traelas con el botón de sincronización, y guardá. Si hubo sprint, cargalo en la pestaña **Sprint**: queda pendiente hasta que guardes la carrera.
3. **Exportá `data.js`** (o publicalo directo a GitHub desde el panel).
4. Antes de subir los cambios, corré el chequeo:

```bash
node tools/check-data.js
```

Si algo no cierra (puntos que no coinciden, un día de la semana mal escrito, una imagen que falta…), el script lo lista.

## Calendario en el celular

`calendar.ics` tiene todas las sesiones de cada fin de semana (con aviso 30 minutos antes de la clasificación, el sprint y la carrera). Se suscribe una sola vez desde la página **Calendario** (botones para iPhone/Mac/Outlook y para Google Calendar) y se mantiene al día solo. Cuando cambien los horarios en `calendar-sessions.js` (por ejemplo, al armar una temporada nueva):

```bash
node tools/build-ics.js
```

El script avisa qué rondas omitió si sus horarios no coinciden con el calendario. El workflow de GitHub falla si `calendar.ics` quedó desactualizado.

## Noticias

La página `noticias.html` junta dos cosas: un **resumen automático de cada carrera** (se arma solo con los datos: ganador, pole, vuelta rápida, campeonato, primeros puntos, suplentes y cómo le fue a Colapinto) y las **notas que cargues vos** desde el admin, en la pestaña **📰 Noticias**.

Para cada nota se carga el título, la fecha, un **resumen escrito con tus propias palabras**, el nombre de la fuente y el enlace a la nota original. El sitio muestra solo eso: nunca se copia el texto de otros medios. Con el botón **Publicar en GitHub** se sube `news.js` y el cambio se ve enseguida.

## Fotos de pilotos

Si se suma un piloto nuevo (por ejemplo, otro suplente) y todavía no tiene foto, `data.js` apunta a `img/drivers/<slug>.jpg` y el chequeo de datos avisa que falta. Para dejarla en el formato del sitio:

```bash
pip install pillow
python3 tools/resize-photo.py mi-foto.jpg yuki-tsunoda            # centrada
python3 tools/resize-photo.py mi-foto.jpg ryo-hirakawa --arriba   # prioriza la parte de arriba (la cara)
```

Se guarda como `img/drivers/<slug>.jpg` (300×320), que es lo que busca `data.js`. Usá una foto de la que tengas permiso para publicar.

## Seguridad del panel de admin

El login del panel es solo una barrera de la interfaz: el código es público y funciona en el navegador. Para protegerlo de verdad:

1. **Cloudflare Access.** En el panel de Cloudflare entrá a **Zero Trust → Access → Applications → Add an application → Self-hosted**. Como destino poné el dominio del sitio con la ruta `admin` seguida de un asterisco (`f1-info-arg.pages.dev/admin*`, que cubre `admin` y `admin-login`). Creá una política **Allow** que incluya únicamente tu email. Desde ese momento, quien abra el panel tiene que validarse primero con un código que le llega por email.
2. **Token de GitHub limitado.** En GitHub: **Settings → Developer settings → Personal access tokens → Fine-grained tokens**. Elegí *Only select repositories* (este repo), permiso **Contents: Read and write** y una fecha de vencimiento corta.

## Publicarlo

Son archivos estáticos, se pueden servir desde cualquier hosting (Cloudflare Pages, GitHub Pages, Netlify…). Para ver el sitio en tu computadora:

```bash
python3 -m http.server 8000
# y abrí http://localhost:8000
```

El sitio está en **https://f1-info-arg.pages.dev/** (Cloudflare Pages, que sirve las páginas sin `.html`: `drivers.html` pasa a `/drivers`). Las páginas ya traen la vista previa al compartir (`og:image`, `img/og-image.png`) y la URL canónica con ese dominio; si algún día cambia el dominio, hay que actualizarlo en los `<head>`, en `robots.txt`, en `tools/build-sitemap.js` y volver a correr:

```bash
node tools/build-sitemap.js   # regenera sitemap.xml (páginas + ficha de cada piloto y equipo)
```

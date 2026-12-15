// Fixed board structure. Nothing here is decided by AI: it only receives
// validated colours, a font name from a whitelist, text and image file names.

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fontUrl = (f) => `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;700&family=Nunito:wght@600;800&display=swap`;

// Average glyph width per font, in em. Used to size the title so it always fits on one line.
const GLYPH = { 'Fredoka': 0.6, 'Baloo 2': 0.58, 'Lilita One': 0.56, 'Chewy': 0.54, 'Bungee': 0.82, 'Luckiest Guy': 0.7, 'Cinzel Decorative': 0.84, 'Orbitron': 0.84 };

// title size as a fraction of the board width: capped, and shrunk until the whole title fits in the plaque
export const titleFraction = (b) => Math.min(0.095, 0.86 / (Math.max(4, b.title.length) * (GLYPH[b.font] || 0.84)));

export function renderBoard(b) {
  const p = b.palette;
  const titleSize = titleFraction(b).toFixed(4);
  const tileCss = b.tiles.map((t, i) => `.k${i}{--top:${t.top};--bottom:${t.bottom};--edge:${t.edge};--img:url(icon-${i + 1}.png)}`).join('\n');
  const cells = b.grid.map((k) => `<div class="tile k${k}" role="img" aria-label="${esc(b.tiles[k].name)}"></div>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(b.title)} · Play48 board</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="${fontUrl(b.font)}">
<style>
:root{--sky:${p.sky};--panel:${p.panel};--tile:${p.tile};--title:${p.title};--text:${p.text};--accent:${p.accent};
  --board:min(92vw,calc(100vh - 170px),640px);--gap:calc(var(--board)*.014)}
*{box-sizing:border-box;margin:0}
html,body{min-height:100%}
body{font-family:Nunito,"Trebuchet MS",system-ui,sans-serif;color:var(--text);background:var(--sky) url(background.jpg) center/cover fixed no-repeat;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px 12px;min-height:100vh}
header{width:var(--board);min-width:280px;text-align:center;padding:12px 18px 14px;border-radius:22px;
  background:color-mix(in srgb,var(--panel) 90%,transparent);border:3px solid var(--accent);box-shadow:0 8px 24px rgba(0,0,0,.35)}
h1{font-family:"${b.font}","Arial Rounded MT Bold","Trebuchet MS",sans-serif;font-weight:700;color:var(--title);
  font-size:min(58px,calc(var(--board)*${titleSize}));line-height:1.05;letter-spacing:.01em;white-space:nowrap;text-shadow:0 3px 0 rgba(0,0,0,.28)}
header p{margin-top:5px;font-weight:600;font-size:clamp(14px,calc(var(--board)*.03),18px)}
.board{width:var(--board);min-width:280px;aspect-ratio:${b.cols}/${b.rows};display:grid;grid-template-columns:repeat(${b.cols},1fr);gap:var(--gap);
  padding:calc(var(--gap)*1.6);border-radius:calc(var(--board)*.045);background:color-mix(in srgb,var(--panel) 88%,transparent);
  border:3px solid var(--accent);box-shadow:0 14px 34px rgba(0,0,0,.4),inset 0 2px 10px rgba(0,0,0,.35)}
.tile{aspect-ratio:1;border-radius:22%;background:var(--img) center/82% no-repeat,linear-gradient(160deg,var(--top),var(--bottom));
  box-shadow:inset 0 2px 0 rgba(255,255,255,.55),inset 0 -4px 0 var(--edge),0 2px 3px rgba(0,0,0,.35)}
${tileCss}
</style>
</head>
<body>
<header><h1>${esc(b.title)}</h1><p>${esc(b.tagline)}</p></header>
<main class="board" aria-label="Match three board, ${b.cols} by ${b.rows}">${cells}</main>
</body>
</html>
`;
}

export function renderGallery(boards) {
  const cards = boards.map((b) => `<a href="${b.slug}/index.html" style="background:${b.palette.panel};color:${b.palette.title};border-color:${b.palette.accent}">
  <img src="${b.slug}/background.jpg" alt=""><span>${b.tiles.map((_, i) => `<img src="${b.slug}/icon-${i + 1}.png" alt="">`).join('')}</span>
  <b>${esc(b.title)}</b><small style="color:${b.palette.text}">theme: ${esc(b.theme)}</small></a>`).join('\n');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Play48 boards</title><style>
body{margin:0;padding:32px 20px;font-family:system-ui,sans-serif;background:#15131c;color:#f2eff8}
h1{font-size:22px;margin:0 0 20px}
div{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:18px}
a{display:flex;flex-direction:column;gap:6px;padding:0 0 14px;border-radius:18px;border:3px solid;overflow:hidden;text-decoration:none;text-align:center}
a>img{width:100%;aspect-ratio:3/2;object-fit:cover}
span{display:flex;justify-content:center;gap:4px;margin-top:-34px}
span img{width:52px;height:52px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5))}
b{font-size:20px}small{font-size:13px}
</style></head><body><h1>Play48 boards</h1><div>
${cards}
</div></body></html>
`;
}

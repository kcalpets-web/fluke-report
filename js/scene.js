// ฉากหน้าแรก วาดเองทั้งหมดเป็น SVG · pct = ความคืบหน้าของเดือน (0–100) ใช้วางนักปีนเขาบนทาง
(function () {
  'use strict';
  const P = {
    dawn: { sky: ['#f7cfc4', '#fbe3d0', '#eef0ee'], ink: '#2b2338', far: '#d9cfe2', mid: '#bdb9da', a: '#a3a6d0', b: '#8388bb', snow: '#fff8f3', h1: '#b9d3bd', h2: '#8fbb9f', h3: '#6fa389', tree: '#4c8270', sun: '#fff1d6', win: '#ffe2a6', cloud: '#fff' },
    day: { sky: ['#9fd2ee', '#cfe9f3', '#f0f5ea'], ink: '#12303f', far: '#c3d9e8', mid: '#a3c1da', a: '#86a9c9', b: '#6889b0', snow: '#ffffff', h1: '#b5d8a8', h2: '#8bc08a', h3: '#66a674', tree: '#3f8060', sun: '#fff6cf', win: '#dff1f7', cloud: '#fff' },
    dusk: { sky: ['#54538f', '#c97f95', '#fbc39a'], ink: '#ffffff', far: '#c98ba4', mid: '#99709f', a: '#75609a', b: '#564b82', snow: '#ffe0d0', h1: '#7d7a92', h2: '#5d6b80', h3: '#455c6c', tree: '#2f4757', sun: '#ffe3b0', win: '#ffd58a', cloud: '#ffd9cf' },
    night: { sky: ['#121a3c', '#243166', '#46569a'], ink: '#ffffff', far: '#4a5a9a', mid: '#3a4a88', a: '#2f3d78', b: '#232f62', snow: '#c8d3f5', h1: '#2a4168', h2: '#213655', h3: '#1a2b47', tree: '#132238', sun: '#f4efdc', win: '#ffd36e', cloud: '#7f8dc7' }
  };
  const phase = h => h >= 5 && h < 10 ? 'dawn' : h >= 10 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'dusk' : 'night';
  const TRAIL = [[126, 288], [168, 268], [196, 246], [184, 222], [214, 202], [238, 184], [230, 164], [252, 142], [262, 120], [271, 101]];
  const seg = TRAIL.slice(1).map((p, i) => Math.hypot(p[0] - TRAIL[i][0], p[1] - TRAIL[i][1])), LEN = seg.reduce((a, b) => a + b, 0);
  function at(pct) {
    let d = Math.max(0, Math.min(1, pct / 100)) * LEN; const pts = [TRAIL[0]];
    for (let i = 0; i < seg.length; i++) { const a = TRAIL[i], b = TRAIL[i + 1]; if (d <= seg[i]) { const k = d / seg[i]; pts.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); break; } pts.push(b); d -= seg[i]; }
    return pts;
  }
  const line = p => p.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L');
  const tree = (x, y, s, c) => `<path fill="${c}" d="M${x} ${y - 30 * s}l${8 * s} ${13 * s}h${-4 * s}l${7 * s} ${11 * s}h${-9 * s}v${6 * s}h${-4 * s}v${-6 * s}h${-9 * s}l${7 * s} ${-11 * s}h${-4 * s}z"/>`;
  function draw(name, pct) {
    const c = P[name], n = name === 'night', pts = at(pct || 0), [cx, cy] = pts[pts.length - 1];
    const stars = n ? Array.from({ length: 54 }, (_, i) => (i * 83 + 17) % 390 < 215 && (i * 47 + 9) % 150 < 100 ? '' : `<circle class="tw" style="animation-delay:${-(i * 0.7 % 4)}s" cx="${(i * 83 + 17) % 390}" cy="${(i * 47 + 9) % 150}" r="${i % 5 ? .9 : 1.6}" fill="#fff"/>`).join('') : '';
    const sun = { dawn: [66, 176, 22], day: [338, 46, 20], dusk: [84, 196, 26], night: [336, 48, 17] }[name];
    const cloud = (x, y, s, k) => `<g class="cl${k}" opacity="${n ? .28 : .8}"><path transform="translate(${x} ${y}) scale(${s})" fill="${c.cloud}" d="M0 20c0-8 7-12 13-10C16 2 30 0 36 9c8-4 18 1 18 9 7 0 9 8 2 8H4c-4 0-4-3-4-6z"/></g>`;
    return `<svg class="scene" viewBox="0 0 390 340" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><defs><linearGradient id="sk" x2="0" y2="1"><stop stop-color="${c.sky[0]}"/><stop offset=".45" stop-color="${c.sky[1]}"/><stop offset=".8" stop-color="${c.sky[2]}"/></linearGradient><radialGradient id="gl"><stop stop-color="${c.sun}" stop-opacity=".75"/><stop offset="1" stop-color="${c.sun}" stop-opacity="0"/></radialGradient><linearGradient id="mi" x2="0" y2="1"><stop stop-color="${c.sky[2]}" stop-opacity="0"/><stop offset="1" stop-color="${c.sky[2]}" stop-opacity="${n ? .35 : .75}"/></linearGradient></defs>
<path fill="url(#sk)" d="M-200 -200h800v600h-800z"/>${stars}<circle cx="${sun[0]}" cy="${sun[1]}" r="${sun[2] * 3.2}" fill="url(#gl)"/>${n ? `<path fill="${c.sun}" d="M${sun[0]} ${sun[1] - 17}a17 17 0 1017 21a14 14 0 01-17-21z"/>` : `<circle cx="${sun[0]}" cy="${sun[1]}" r="${sun[2]}" fill="${c.sun}"/>`}
${cloud(14, 128, .9, 1)}${cloud(300, 92, .7, 2)}${cloud(150, 108, .55, 1)}
<path fill="${c.far}" d="M-60 262L20 178l28 26 44-58 40 46 34-34 70 70 60-62 50 48 60-64 80 90v80H-60z"/>
<path fill="${c.mid}" d="M-60 290L10 214l34 26 38-44 60 62 58-34 200 40 60-66 70 70v60H-60z"/>
<path fill="url(#mi)" d="M-200 190h800v90h-800z"/>
<path fill="${c.a}" d="M96 306L172 214l20 8 42-62 14 4 24-64 26 44 16 4 28 52 18 6 52 100z"/>
<path fill="${c.b}" d="M272 100l26 44 16 4 28 52 18 6 52 100H258l18-46-14-36 20-34-16-34z"/>
<path fill="${c.snow}" d="M272 100l26 44-10 10-9-9-8 15-9-12-12 14-8-6 8-20z"/><path fill="${c.b}" opacity=".18" d="M272 100l26 44-10 10-9-9-13-11z"/>
<path fill="${c.snow}" opacity=".7" d="M172 214l20 8-9 11-10-6-11 9-6-2z"/>
<path fill="url(#mi)" d="M-200 226h800v84h-800z"/>
<path d="M${line(TRAIL)}" fill="none" stroke="${c.snow}" stroke-opacity=".75" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round"/><path d="M${line(pts)}" fill="none" stroke="#f2a43a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M272 101V78" stroke="${n ? '#fff' : '#4a3f35'}" stroke-width="1.8" stroke-linecap="round"/><path class="fl" fill="#e0533d" d="M273 78c6-3 9 3 16 0v11c-7 3-10-3-16 0z"/>
<path fill="${c.h1}" d="M-200 292c90-34 190-26 270-6s190 22 330-14v90h-600z"/>
${[[20, 296, .8], [40, 300, 1], [326, 296, .9], [350, 292, 1.15], [374, 296, .85], [70, 298, .7]].map(t => tree(...t, c.h3)).join('')}
<path fill="${c.h2}" d="M-200 312c110-26 220-6 300 0s170-22 300-6v80h-600z"/>
<g transform="translate(296 288)"><path fill="${n || name === 'dusk' ? '#5b4038' : '#a8694a'}" d="M0 8h30v18H0z"/><path fill="${n || name === 'dusk' ? '#3d2c2c' : '#7c4636'}" d="M-5 10L15-6 35 10z"/><path fill="${c.win}" d="M5 12h7v7H5z"/><path fill="#4b2f28" d="M18 13h7v13h-7z"/></g>
${[[250, 318, 1.1], [272, 322, .85], [352, 320, 1.3], [376, 326, 1], [8, 322, 1.25], [32, 328, .95], [-20, 326, 1.2]].map(t => tree(...t, c.tree)).join('')}
<path fill="${c.h3}" d="M-200 328c130-16 230 2 310 0s150-14 290-4v60h-600z"/>
<g class="cb" transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})"><circle r="11" cy="-9" fill="#fff" opacity="${n ? .16 : .35}"/><path d="M-2.500 0l1.500-7M3 0L1-7" stroke="#22324a" stroke-width="2.4" stroke-linecap="round"/><rect x="-3.500" y="-14.500" width="7" height="8.500" rx="2.500" fill="#e0533d"/><rect x="-6.500" y="-14" width="4" height="7" rx="1.500" fill="#17654f"/><circle cy="-17.500" r="3.200" fill="#f3c9a5"/><path d="M-3.600-18.300a3.600 3.600 0 017.200 0z" fill="#22324a"/><path d="M3-12.500l4 3.500M7-13V0" stroke="#22324a" stroke-width="1.500" stroke-linecap="round"/></g></svg>`;
  }
  window.Scene = { phase, draw, P };
})();

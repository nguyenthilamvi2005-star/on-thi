'use strict';
/* Tranh và biểu tượng tự vẽ bằng SVG */
window.TRANH = (() => {
  const V = '#8a78ad', KEM = '#fffaf5', HONG = '#f7b9cb';
  const at = (x, y, s, h, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${h}</g>`;
  const svg = (c, w, h, b) => `<svg class="${c}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${b}</svg>`;
  const net = `stroke="${V}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
  const tim = (c = HONG) => `<path d="M0 8C-10 1 -9 -7 -4 -7C-1.500 -7 0 -5 0 -3.500C0 -5 1.500 -7 4 -7C9 -7 10 1 0 8Z" fill="${c}" stroke="${V}" stroke-width="1"/>`;
  const sao = (c = '#ffe3a3') => `<path d="M0 -9L2.700 -3L9 -2.400L4.300 1.900L5.700 8L0 4.800L-5.700 8L-4.300 1.900L-9 -2.400L-2.700 -3Z" fill="${c}" stroke="#d9a860" stroke-width="1.200" stroke-linejoin="round"/>`;
  const mat = (y = 0) => `<circle cx="-11" cy="${y}" r="2.600" fill="#4b3d63"/><circle cx="11" cy="${y}" r="2.600" fill="#4b3d63"/><ellipse cx="-19" cy="${y + 7}" rx="5" ry="3.200" fill="${HONG}" opacity=".75"/><ellipse cx="19" cy="${y + 7}" rx="5" ry="3.200" fill="${HONG}" opacity=".75"/><path d="M-2.500 ${y + 4}h5l-2.500 2.600ZM0 ${y + 6.500}c0 3 -4 3.500 -5 1M0 ${y + 6.500}c0 3 4 3.500 5 1" fill="#4b3d63" stroke="#4b3d63" stroke-width="1.200" stroke-linecap="round" stroke-linejoin="round"/>`;
  const no = c => `<path d="M0 0C-8 -12 -22 -12 -21 0C-22 11 -8 10 0 0C8 -12 22 -12 21 0C22 11 8 10 0 0ZM-2 3L-10 17L-3 15L0 5L3 15L10 17L2 3" fill="${c}" ${net}/><circle r="4.500" fill="${c}" ${net}/>`;
  const dauGau = (c = KEM) => `<g ${net}><circle cx="-25" cy="-22" r="11" fill="${c}"/><circle cx="25" cy="-22" r="11" fill="${c}"/><ellipse rx="35" ry="30" fill="${c}"/></g><circle cx="-25" cy="-22" r="5" fill="${HONG}"/><circle cx="25" cy="-22" r="5" fill="${HONG}"/>${mat(-1)}`;
  const dauTho = `<g ${net}><path d="M-22 -18C-33 -52 -22 -66 -14 -60C-5 -52 -6 -36 -7 -24M22 -18C33 -52 22 -66 14 -60C5 -52 6 -36 7 -24" fill="${KEM}"/><ellipse rx="33" ry="28" fill="${KEM}"/></g><path d="M-16 -29C-21 -45 -18 -54 -14 -51C-11 -46 -11 -38 -12 -29ZM16 -29C21 -45 18 -54 14 -51C11 -46 11 -38 12 -29Z" fill="${HONG}"/>${mat(0)}`;
  const sach = (w, c) => `<rect x="${-w / 2}" y="-12" width="${w}" height="12" rx="3" fill="${c}" ${net}/><path d="M${-w / 2 + 8} -4h${w - 20}" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
  const coc = `<path d="M-14 -20H14V-6C14 2 8 4 0 4S-14 2 -14 -6ZM14 -16C23 -17 23 -4 13 -5" fill="#d9c5f3" ${net}/><path d="M-5 -26c-3 -4 3 -5 0 -10M5 -26c-3 -4 3 -5 0 -10" fill="none" ${net} opacity=".6"/>${at(0, -8, .6, tim())}`;
  const nhanh = (a, h) => `<g transform="rotate(${a})"><path d="M0 0V${-h}" stroke="#9db98c" stroke-width="2.400" stroke-linecap="round"/><path d="M0 ${-h * .3}q8 -3 10 -12M0 ${-h * .22}q-8 -3 -10 -12" fill="none" stroke="#9db98c" stroke-width="2.400" stroke-linecap="round"/>${[0, 1, 2, 3, 4].map(i => `<ellipse cx="${i % 2 ? 4 : -4}" cy="${-h + i * 7}" rx="4.600" ry="5.400" fill="${i % 2 ? '#b798e2' : '#a583d6'}"/>`).join('')}<ellipse cx="0" cy="${-h - 6}" rx="4" ry="5.500" fill="#b798e2"/></g>`;
  const lo = `${nhanh(-20, 66)}${nhanh(16, 70)}${nhanh(-3, 80)}<path d="M-16 -14H16C22 2 20 18 14 22H-14C-20 18 -22 2 -16 -14Z" fill="#eadffa" ${net}/>${at(0, 5, .8, tim())}`;
  const may = (mt = 1) => `<path d="M-36 16C-52 16 -50 -4 -35 -4C-34 -20 -12 -24 -5 -12C4 -26 28 -20 27 -4C44 -6 48 16 32 16Z" fill="#fff" ${net}/>${mt ? at(-3, 2, .62, mat(0)) : ''}`;
  const gauDoc = `<path d="M-38 46C-42 14 -28 2 0 2S42 14 38 46Z" fill="${KEM}" ${net}/><ellipse cx="-27" cy="50" rx="14" ry="10" fill="${KEM}" ${net}/><ellipse cx="27" cy="50" rx="14" ry="10" fill="${KEM}" ${net}/><ellipse cx="-27" cy="52" rx="6" ry="4.500" fill="${HONG}"/><ellipse cx="27" cy="52" rx="6" ry="4.500" fill="${HONG}"/>${at(0, -18, 1, dauGau())}${at(0, 11, .62, no('#c9b1ee'))}<path d="M0 26C-9 18 -24 18 -33 22V46C-24 42 -9 42 0 49C9 42 24 42 33 46V22C24 18 9 18 0 26ZM0 26V49" fill="#a98bd9" ${net}/><circle cx="-33" cy="33" r="6.500" fill="${KEM}" ${net}/><circle cx="33" cy="33" r="6.500" fill="${KEM}" ${net}/>`;
  const hoc = svg('art', 260, 190, `<ellipse cx="130" cy="176" rx="118" ry="9" fill="#cdb6ee" opacity=".45"/>${at(58, 176, 1, sach(74, '#f2b5c8'))}${at(56, 163, 1, sach(64, '#b9a0e4'))}${at(60, 150, 1, sach(54, '#f8d9a8'))}${at(56, 134, .95, coc)}${at(150, 114, 1.05, gauDoc)}${at(222, 152, 1, lo)}${at(92, 40, 1, sao())}${at(208, 32, .8, tim())}${at(28, 66, .7, tim('#d5c0f3'))}${at(238, 62, .7, sao('#f9cfdc'))}`);
  const tho = svg('tho', 110, 130, `<path d="M26 126C20 96 34 84 55 84S90 96 84 126Z" fill="${KEM}" ${net}/>${at(55, 66, .95, dauTho)}${at(55, 108, 1.9, sao())}<circle cx="36" cy="108" r="7" fill="${KEM}" ${net}/><circle cx="74" cy="108" r="7" fill="${KEM}" ${net}/>`);
  const goc = svg('goc', 180, 150, `${at(44, 146, .9, sach(66, '#f2b5c8'))}${at(42, 134, .9, sach(56, '#a98bd9'))}${at(42, 118, .8, coc)}${at(104, 96, .85, gauDoc)}${at(158, 126, .8, lo)}${at(60, 32, .9, tim())}${at(150, 34, .8, sao())}`);
  const I = d => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  return {hoc, tho, goc, no: svg('no', 52, 44, at(26, 20, 1, no('#d9c5f3'))), may: svg('may', 104, 50, at(54, 28, 1, may())), sao: svg('sao', 22, 22, at(11, 11, 1, sao())), tim: svg('timm', 22, 20, at(11, 10, 1, tim())),
    lo: svg('lo', 80, 120, at(40, 94, 1, lo)), kep: svg('kep', 26, 62, '<path d="M8 20V46a6 6 0 0 0 12 0V13a8 8 0 0 0 -16 0V44" fill="none" stroke="#9d85c9" stroke-width="3" stroke-linecap="round"/>'),
    mat: svg('mat', 80, 34, at(40, 12, 1, mat(0))), i: {
    xh: I('M9 11a3 3 0 1 0 0-6a3 3 0 0 0 0 6M3 19c0-3 2.500-5 6-5s6 2 6 5M16 5.500a3 3 0 0 1 0 5.500M18 14.500c2 .7 3 2.300 3 4.500'),
    kh: I('M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.5.400.8 1 .8 1.600h5.400c0-.6.300-1.200.8-1.600A6 6 0 0 0 12 3'),
    cs: I('M3 12h4l2.500-6l4 12L16 12h5'), tl: I('M12 20C5 15.500 3.500 12 3.500 9A4.300 4.300 0 0 1 12 7.500A4.300 4.300 0 0 1 20.500 9c0 3-1.500 6.500-8.500 11'),
    sach: I('M4 5c3-1 6-.5 8 1.500c2-2 5-2.500 8-1.500v13c-3-1-6-.5-8 1.500c-2-2-5-2.500-8-1.500zM12 6.500v13')}};
})();

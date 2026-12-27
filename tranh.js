'use strict';
/* Tranh và biểu tượng tự vẽ bằng SVG */
window.TRANH = (() => {
  const fl = (x, y, r, c = '#f58fae', k = '#ffd9e4') => `<g transform="translate(${x} ${y}) scale(${r})">${[0, 72, 144, 216, 288].map(a => `<path transform="rotate(${a})" d="M0 -2C-9 -8 -8 -20 0 -19C8 -20 9 -8 0 -2Z" fill="${c}" stroke="#fff" stroke-width=".8"/><path transform="rotate(${a})" d="M0 -4V-11" stroke="${k}" stroke-width="1.6" stroke-linecap="round"/>`).join('')}<circle r="4.2" fill="#ffe08a"/><circle r="1.7" fill="#e9a94b"/></g>`;
  const la = (x, y, a, s = 1, c = '#b9cf7f') => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 0C7 -8 7 -21 0 -30C-7 -21 -7 -8 0 0Z" fill="${c}"/><path d="M0 -2V-24" stroke="#fff" stroke-width="1" opacity=".7"/></g>`;
  const nu = (x, y, a, h) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0Q3 ${-h / 2} 0 ${-h}" fill="none" stroke="#9db865" stroke-width="2.4"/>${la(0, -h * .3, 48, .55)}${la(0, -h * .5, -48, .5)}<path d="M-7 ${-h}C-9 ${-h - 13} -3 ${-h - 17} 0 ${-h - 11}C3 ${-h - 17} 9 ${-h - 13} 7 ${-h}C4 ${-h + 5} -4 ${-h + 5} -7 ${-h}Z" fill="#f58fae"/></g>`;
  const canh = s => `<g transform="translate(160 0) scale(${s} 1) translate(-160 0)"><path d="M214 104C236 40 292 18 314 34C318 72 292 116 222 126Z" fill="#fff" fill-opacity=".62" stroke="#fff" stroke-width="2"/><path d="M218 130C262 124 296 142 298 166C272 186 236 172 216 146Z" fill="#eef5cf" fill-opacity=".8" stroke="#fff" stroke-width="2"/><path d="M222 118C250 88 278 62 304 44M226 122C256 108 284 88 302 66M222 138C250 140 272 150 288 164" fill="none" stroke="#f7a9c0" stroke-width="1.4" opacity=".75"/></g>`;
  const cua = `<svg class="art" viewBox="0 0 320 268" aria-hidden="true"><ellipse cx="160" cy="252" rx="132" ry="11" fill="#cfdf9d"/>${canh(1)}${canh(-1)}
  <path d="M86 250V128C86 78 118 46 160 46S234 78 234 128V250Z" fill="#c98f6b"/><path d="M86 250V128C86 78 118 46 160 46S234 78 234 128V250" fill="none" stroke="#a96f50" stroke-width="3"/>
  <path d="M101 250V130C101 88 127 62 160 62S219 88 219 130V250Z" fill="#fff3f4"/><path d="M125 250V80M148 250V63M172 250V63M196 250V80" stroke="#f4c3cd" stroke-width="2.4"/>
  <path d="M101 142H156L163 148L156 154H101ZM101 214H156L163 220L156 226H101Z" fill="#a96f50"/><circle cx="110" cy="148" r="2" fill="#ffe08a"/><circle cx="110" cy="220" r="2" fill="#ffe08a"/>
  <path d="M138 122V104C138 90 148 83 160 83S182 90 182 104V122Z" fill="#bfe3ee" stroke="#a96f50" stroke-width="4"/><path d="M160 84V121M139 106H181" stroke="#a96f50" stroke-width="2.6"/><circle cx="203" cy="184" r="6" fill="#ffd46b" stroke="#c98f3a" stroke-width="1.6"/>
  ${la(118, 74, -70)}${la(202, 74, 70)}${la(160, 48, -40, .9)}${la(160, 48, 42, .9)}${la(98, 104, -100, .8)}${la(222, 104, 100, .8)}
  ${fl(160, 45, 1.15)}${fl(130, 56, .95, '#ffb8c9', '#fff')}${fl(190, 56, .95, '#ffb8c9', '#fff')}${fl(106, 80, .85)}${fl(214, 80, .85)}${fl(92, 108, .65, '#fff', '#f7a9c0')}${fl(228, 108, .65, '#fff', '#f7a9c0')}
  ${nu(58, 252, -14, 62)}${nu(40, 252, -24, 42)}${nu(264, 252, 14, 66)}${nu(284, 252, 24, 44)}${la(84, 252, -30, 1)}${la(238, 252, 30, 1)}${la(70, 252, -58, .9)}${la(252, 252, 58, .9)}
  ${fl(82, 238, 1.1)}${fl(60, 246, .8, '#ffb8c9', '#fff')}${fl(240, 238, 1.1)}${fl(262, 246, .8, '#ffb8c9', '#fff')}${fl(102, 249, .65, '#fff', '#f7a9c0')}${fl(220, 249, .65, '#fff', '#f7a9c0')}</svg>`;
  const goc = `<svg class="goc" viewBox="0 0 150 110" aria-hidden="true">${nu(38, 108, -16, 58)}${nu(108, 108, 18, 46)}${la(60, 108, -34, 1.2)}${la(92, 108, 36, 1.2)}${la(75, 104, 4, 1.3)}${fl(75, 82, 1.35)}${fl(50, 96, .85, '#ffb8c9', '#fff')}${fl(100, 96, .85, '#ffb8c9', '#fff')}</svg>`;
  const I = d => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  return {cua, goc, i: {
    xh: I('M9 11a3 3 0 1 0 0-6a3 3 0 0 0 0 6M3 19c0-3 2.500-5 6-5s6 2 6 5M16 5.500a3 3 0 0 1 0 5.500M18 14.500c2 .7 3 2.300 3 4.500'),
    kh: I('M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.5.400.8 1 .8 1.600h5.400c0-.6.300-1.200.8-1.600A6 6 0 0 0 12 3'),
    cs: I('M3 12h4l2.500-6l4 12L16 12h5'), tl: I('M12 20C5 15.500 3.500 12 3.500 9A4.300 4.300 0 0 1 12 7.500A4.300 4.300 0 0 1 20.500 9c0 3-1.500 6.500-8.500 11'),
    sach: I('M4 5c3-1 6-.5 8 1.500c2-2 5-2.500 8-1.500v13c-3-1-6-.5-8 1.500c-2-2-5-2.500-8-1.500zM12 6.500v13')}};
})();

'use strict';
/* Hình minh họa bài giảng, tự vẽ bằng SVG. Nhóm có data-k được bật sáng khi lời giảng nhắc tới */
window.HINH = (() => {
  const svg = (c, b) => `<svg class="hv ${c}" viewBox="0 0 480 360" role="img" aria-label="Hình minh họa">${b}</svg>`;
  const g = (k, b, c = '') => `<g data-k="${k}" class="${c}">${b}</g>`;
  const t = (x, y, s, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}">${s}</text>`;
  const o = {};
  /* neuron */
  const truc = 'M150 172C210 190 270 168 372 214';
  o.neuron = svg('mo', `
  ${g('nhanh', '<path d="M92 130C70 112 62 92 40 84M70 108C66 90 72 74 64 58M84 176C60 186 46 204 26 208M62 188C58 206 64 220 54 236M112 118C112 92 126 78 122 52M118 82C130 72 142 72 150 58M104 196C102 222 114 236 104 262M105 230C92 242 86 250 78 268" class="st w7"/>' + t(92, 32, 'Sợi nhánh'))}
  ${g('truc', `<path d="${truc}" class="st w9"/>` + t(262, 140, 'Sợi trục'))}
  ${g('than', '<path d="M68 150C72 118 128 106 148 138C166 166 142 202 108 200C78 198 64 178 68 150Z" class="f"/><circle cx="108" cy="156" r="15" class="nhan"/>' + t(108, 300, 'Thân tế bào') + '<path d="M108 282V206" class="ke"/>')}
  ${g('myelin', '<path d="M186 180C202 183 214 183 230 181M254 180C270 180 282 182 298 186M320 193C332 197 342 201 354 207" class="st w24"/>' + t(232, 232, 'Bao myelin'))}
  ${g('eo', '<circle cx="242" cy="181" r="13" class="vong"/><circle cx="309" cy="189" r="13" class="vong"/>' + t(300, 264, 'Eo Ranvier') + '<path d="M306 246L309 206" class="ke"/>')}
  ${g('cuc', '<path d="M372 214C392 206 402 192 420 186M372 214C396 220 410 224 430 224M372 214C388 236 398 246 414 260" class="st w6"/><circle cx="426" cy="183" r="11" class="f"/><circle cx="438" cy="225" r="11" class="f"/><circle cx="421" cy="266" r="11" class="f"/>' + t(400, 306, 'Cúc tận cùng'))}
  <circle r="6" class="xung"><animateMotion dur="2.6s" repeatCount="indefinite" path="${truc}"/></circle>`);
  /* não nhìn nghiêng, mặt quay sang trái */
  const V = (k, d, x, y, s, c = '') => g(k, `<path d="${d}" class="f"/>` + t(x, y, s), c);
  o.nao = svg('mo nao', `
  ${V('ng', 'M246 232H284L282 262H248Z', 190, 292, 'Não giữa', 'than')}
  ${V('cn', 'M246 262H282C292 272 292 288 282 298H250C236 290 236 272 246 262Z', 176, 304, 'Cầu não', 'than')}
  ${V('hn', 'M251 298H281L274 346H258Z', 196, 336, 'Hành não', 'than')}
  ${g('tn', '<path d="M298 236C330 228 372 234 394 224C412 258 388 304 340 306C302 306 282 280 292 250Z" class="f"/><path d="M304 254C334 250 366 252 396 246M300 270C332 270 364 272 392 266M308 288C334 290 356 290 376 286" class="nep"/>' + t(372, 334, 'Tiểu não'))}
  ${V('tr', 'M235 56C170 36 95 72 68 134C52 175 66 207 110 214C150 218 186 202 206 182C226 150 232 108 235 56Z', 146, 128, 'Trán', 'thuy')}
  ${V('di', 'M235 56C292 48 342 72 368 114C346 134 330 150 318 174C286 166 240 170 206 182C226 150 232 108 235 56Z', 286, 118, 'Đỉnh', 'thuy')}
  ${V('ch', 'M368 114C404 145 416 186 400 220C376 234 346 234 325 228C317 206 314 192 318 174C330 150 346 134 368 114Z', 362, 190, 'Chẩm', 'thuy')}
  ${V('td', 'M110 214C150 218 186 202 206 182C240 170 286 166 318 174C314 192 317 206 325 228C300 248 240 264 190 264C145 264 112 242 110 214Z', 166, 248, 'Thái dương', 'thuy')}
  ${V('pfc', 'M162 58C112 76 80 106 70 136C56 172 66 202 108 212C132 180 152 120 162 58Z', 84, 60, 'Trước trán', 'trong')}
  ${V('ofc', 'M68 186C76 206 94 214 122 214C144 214 164 206 178 198C146 192 100 198 68 186Z', 74, 244, 'Trán ổ mắt', 'trong')}
  ${g('nt', '<path d="M166 150C196 122 264 122 300 156C290 166 276 160 262 152C236 140 206 142 184 160C174 168 158 162 166 150Z" class="f nuoc"/>' + t(240, 112, 'Não thất'), 'trong')}
  ${g('hd', '<path d="M158 168C160 122 214 102 262 112C300 120 318 140 316 160" class="st w12"/>' + t(262, 94, 'Hồi đai'), 'trong')}
  ${V('nn', 'M182 158C186 142 214 140 226 152C232 166 210 176 196 174C186 172 180 168 182 158Z', 168, 138, 'Hạch nền', 'trong')}
  ${V('dt', 'M226 176C226 158 272 156 280 174C280 192 232 194 226 176Z', 322, 168, 'Đồi thị', 'trong')}
  ${V('vd', 'M212 200C214 190 238 188 242 200C242 212 216 214 212 200Z', 140, 196, 'Vùng dưới đồi', 'trong')}
  ${V('ha', 'M180 226C182 212 206 212 208 226C206 240 182 240 180 226Z', 110, 262, 'Hạch hạnh nhân', 'trong')}
  ${g('hm', '<path d="M218 230C244 242 282 234 296 206" class="st w12"/>' + t(338, 226, 'Hồi hải mã'), 'trong')}
  ${V('dao', 'M170 198C172 182 222 176 232 190C230 208 176 214 170 198Z', 152, 176, 'Thùy đảo', 'trong')}`);
  /* lát cắt tủy sống */
  o.tuy = svg('mo', `
  ${g('trang', '<ellipse cx="240" cy="180" rx="146" ry="122" class="f sang"/>' + t(240, 290, 'Chất trắng'))}
  ${g('h', '<path d="M176 88C196 92 206 130 214 156H266C274 130 284 92 304 88C318 92 308 140 300 172C312 200 322 244 300 262C276 262 268 226 262 204H218C212 226 204 262 180 262C158 244 168 200 180 172C172 140 162 92 176 88Z" class="f"/>' + t(240, 186, 'Chất xám'))}
  ${g('sau', '<path d="M176 92C130 70 90 66 40 66M304 92C350 70 390 66 440 66" class="st w9"/><ellipse cx="104" cy="68" rx="19" ry="13" class="f"/><ellipse cx="376" cy="68" rx="19" ry="13" class="f"/>' + t(240, 34, 'Phía sau: rễ lưng, cảm giác vào'))}
  ${g('truoc', '<path d="M182 260C140 296 90 300 40 300M298 260C340 296 390 300 440 300" class="st w9"/>' + t(240, 342, 'Phía trước: rễ bụng, vận động ra'))}`);
  /* các tuyến nội tiết */
  const ke = (x, y, a, s, b) => `<path d="M${a < 240 ? a + 6 : a - 6} ${y}H${x}" class="ke"/>` + b + t(a, y + 7, s, a < 240 ? 'end' : 'start');
  o.tuyen = svg('mo', `<path d="M240 12C272 12 284 38 280 64C277 84 266 94 262 104C264 116 306 120 326 136C340 176 340 240 334 352H146C140 240 140 176 154 136C174 120 216 116 218 104C214 94 203 84 200 64C196 38 208 12 240 12Z" class="than-ng"/>
  ${g('tung', ke(248, 46, 352, 'Tuyến tùng', '<circle cx="247" cy="46" r="7" class="f"/>'))}
  ${g('giap', ke(226, 112, 130, 'Tuyến giáp', '<path d="M240 112C232 98 220 102 222 114C224 126 236 124 240 116C244 124 256 126 258 114C260 102 248 98 240 112Z" class="f"/>'))}
  ${g('can', ke(254, 120, 352, 'Cận giáp', '<circle cx="230" cy="106" r="4.500" class="f"/><circle cx="250" cy="106" r="4.500" class="f"/><circle cx="230" cy="121" r="4.500" class="f"/><circle cx="250" cy="121" r="4.500" class="f"/>'))}
  ${g('than', ke(204, 208, 130, 'Thượng thận', '<path d="M196 232C188 214 200 210 210 214C222 218 222 234 212 232ZM284 232C292 214 280 210 270 214C258 218 258 234 268 232Z" class="f"/><path d="M194 236C184 250 190 276 204 276C216 274 214 244 210 236ZM286 236C296 250 290 276 276 276C264 274 266 244 270 236Z" class="than-ng"/>'))}
  ${g('tuy', ke(262, 196, 352, 'Tuyến tụy', '<path d="M212 200C226 186 252 192 268 186C276 188 272 200 262 202C244 206 226 212 214 210C206 208 206 204 212 200Z" class="f"/>'))}
  ${g('sd', ke(218, 318, 130, 'Sinh dục', '<ellipse cx="218" cy="318" rx="11" ry="8" class="f"/><ellipse cx="262" cy="318" rx="11" ry="8" class="f"/>'))}`);
  /* synapse: hiện theo bước */
  const tui = (x, y) => `<circle cx="${x}" cy="${y}" r="15" class="f sang"/><circle cx="${x - 5}" cy="${y - 3}" r="3.500" class="hat"/><circle cx="${x + 5}" cy="${y - 2}" r="3.500" class="hat"/><circle cx="${x}" cy="${y + 6}" r="3.500" class="hat"/>`;
  o.synapse = svg('buoc', `<path d="M206 0V54C206 80 120 84 112 130C106 172 150 186 240 186S374 172 368 130C360 84 274 80 274 54V0" class="te"/><path d="M84 262H396C420 262 420 360 420 360H60S60 262 84 262Z" class="te"/>${t(446, 30, 'Trước', 'end')}${t(472, 346, 'Sau', 'end')}${tui(206, 108)}${tui(274, 108)}${tui(240, 82)}
  ${g(1, '<path d="M60 126H104M420 126H376" class="mt"/><circle cx="48" cy="126" r="9" class="ca"/><circle cx="432" cy="126" r="9" class="ca"/><circle cx="140" cy="140" r="9" class="ca"/><circle cx="342" cy="140" r="9" class="ca"/>' + t(54, 104, 'Ca²⁺'))}
  ${g(2, tui(206, 160) + tui(274, 160) + '<g class="roi"><circle cx="196" cy="204" r="5" class="hat"/><circle cx="214" cy="212" r="5" class="hat"/><circle cx="240" cy="202" r="5" class="hat"/><circle cx="264" cy="212" r="5" class="hat"/><circle cx="284" cy="204" r="5" class="hat"/></g>')}
  ${g(3, '<path d="M170 262V246H180V254H190V246H200V262M230 262V246H240V254H250V246H260V262M290 262V246H300V254H310V246H320V262" class="tt"/><circle cx="185" cy="246" r="5" class="hat"/><circle cx="245" cy="246" r="5" class="hat"/><circle cx="305" cy="246" r="5" class="hat"/>')}
  ${g(4, '<path d="M184 270V302M306 270V302" class="mt"/>' + t(150, 330, '+ phát đi') + t(330, 330, '− dừng lại'))}
  ${g(5, '<path d="M330 224C372 220 388 190 372 164" class="mt"/><path d="M150 224H96" class="mt"/>' + t(60, 220, 'dọn khe'))}`);
  /* điện thế hoạt động */
  o.dienthe = svg('buoc', `<path d="M62 24V322H466" class="truc"/><path d="M62 214H466" class="ngat"/>${t(460, 206, 'ngưỡng −55', 'end')}${t(54, 64, '+30', 'end')}${t(54, 244, '−70', 'end')}${t(264, 350, 'thời gian')}
  ${g(1, '<path d="M64 238H150" class="dg"/>' + t(108, 268, 'nghỉ'))}
  ${g(2, '<path d="M150 238C172 236 180 214 190 180C200 130 206 60 222 58" class="dg"/>' + t(182, 112, 'Na⁺ vào', 'end'))}
  ${g(3, '<path d="M222 58C240 60 246 140 262 210C270 246 276 268 292 270" class="dg"/>' + t(262, 112, 'K⁺ ra', 'start'))}
  ${g(4, '<path d="M292 270C330 268 350 240 390 238H462" class="dg"/><rect x="222" y="284" width="130" height="26" rx="13" class="f"/>' + t(287, 304, 'giai đoạn trơ'))}`);
  /* hai loại sợi */
  const mi = [62, 148, 234, 320].map(x => `<rect x="${x}" y="226" width="68" height="34" rx="16" class="f"/>`).join('');
  o.soi = svg('buoc', `${g(1, t(240, 52, 'Không có myelin: đi từng bước') + '<path d="M40 100H440" class="st w12"/><circle r="9" class="xung"><animateMotion dur="7s" repeatCount="indefinite" path="M40 100H440"/></circle>' + t(240, 142, '0,5–2 m/s'))}${g(2, t(240, 204, 'Có myelin: nhảy cóc') + '<path d="M40 243H440" class="st w12"/>' + mi + '<circle r="9" class="xung"><animateMotion dur="1.8s" repeatCount="indefinite" calcMode="linear" path="M50 243Q96 190 139 243Q182 190 225 243Q268 190 311 243Q354 190 397 243L440 243"/></circle>' + t(240, 302, 'tới 120 m/s'))}`);
  /* đường cong chữ U ngược */
  o.dothi = svg('buoc', `<path d="M56 30V300H456" class="truc"/><path d="M70 284C150 270 180 76 256 74C334 76 362 270 444 284" class="dg nhat"/>${t(256, 334, 'mức căng thẳng')}${t(66, 24, 'hiệu quả', 'start')}
  ${g(1, '<circle cx="104" cy="270" r="13" class="f"/>' + t(112, 240, 'quá ít'))}${g(2, '<circle cx="256" cy="74" r="13" class="f"/>' + t(256, 50, 'vừa phải'))}${g(3, '<circle cx="408" cy="270" r="13" class="f"/>' + t(404, 240, 'quá nhiều'))}`);
  /* hormone và tế bào */
  const tb = '<path d="M20 110C120 74 360 74 460 110V360H20Z" class="te"/><path d="M20 110C120 74 360 74 460 110" class="mang"/><ellipse cx="240" cy="274" rx="120" ry="66" class="nhan2"/>' + t(440, 150, 'trong tế bào', 'end') + t(440, 50, 'máu', 'end');
  const dna = '<path d="M176 286C196 262 216 310 236 286S276 262 296 286M176 286C196 310 216 262 236 286S276 310 296 286" class="dna"/>';
  o.steroid = svg('buoc', `${tb}${t(330, 322, 'nhân')}${dna}
  ${g(1, '<path d="M130 24V124" class="mt"/><path d="M130 20l13 22h-26z" class="hor"/>' + t(160, 36, 'steroid', 'start'))}
  ${g(2, '<path d="M108 170c0 -14 12 -20 22 -20s22 6 22 20v10h-44z" class="f"/><path d="M130 140l12 20h-24z" class="hor"/>' + t(96, 204, 'thụ thể'))}
  ${g(3, '<path d="M152 190L196 252" class="mt"/><path d="M196 250l12 20h-24z" class="hor"/>' + t(262, 252, 'bật gen'))}
  ${g(4, '<path d="M296 262L338 206" class="mt"/><path d="M350 190c14 -10 22 12 36 2s20 10 34 2" class="st w9"/>' + t(388, 226, 'protein mới'))}`);
  o.khongst = svg('buoc', `${tb}${t(240, 322, 'nhân')}
  ${g(1, '<circle cx="130" cy="44" r="14" class="hor"/>' + t(154, 50, 'không steroid', 'start'))}
  ${g(2, '<path d="M108 84V68H118V78H142V68H152V84L146 124H114Z" class="f"/><circle cx="130" cy="64" r="13" class="hor"/>' + t(92, 84, 'thụ thể', 'end'))}
  ${g(3, '<path d="M134 130L168 166" class="mt"/><circle cx="184" cy="178" r="11" class="ca"/>' + t(202, 176, 'cAMP', 'start'))}
  ${g(4, '<path d="M196 190L232 212M196 190L214 236M262 218L310 200M262 222L316 232M246 244L290 270" class="mt"/>' + [[240, 222], [216, 246], [322, 196], [330, 236], [302, 278], [356, 214], [362, 250], [340, 272]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" class="f"/>`).join(''))}`);
  /* tảng băng ý thức */
  o.bang = svg('buoc', `<path d="M0 126C60 116 120 136 180 126S300 116 360 126S450 134 480 126V360H0Z" class="te"/>
  ${g(1, '<path d="M184 122L214 62L246 34L280 74L306 122Z" class="f sang"/>' + t(326, 76, 'Ý thức', 'start'))}
  ${g(2, '<path d="M176 130H314L334 172H152Z" class="f"/>' + t(350, 160, 'Tiền ý thức', 'start'))}
  ${g(3, '<path d="M150 178H336L372 232L332 302L246 342L160 306L112 236Z" class="f"/>' + t(242, 256, 'Vô thức'))}
  <path d="M0 126C60 116 120 136 180 126S300 116 360 126S450 134 480 126" class="mang"/>`);
  /* tháp nhu cầu */
  o.thap = svg('buoc', ['Sinh lý', 'An toàn', 'Yêu thương', 'Tôn trọng', 'Tự thể hiện'].map((s, i) => { const y = 342 - i * 64, a = 206 - i * 40, b = a - 36; return g(i + 1, `<path d="M${240 - a} ${y}H${240 + a}L${240 + Math.max(b, 8)} ${y - 58}H${240 - Math.max(b, 8)}Z" class="f${i % 2 ? ' sang' : ''}"/>` + t(240, y - 22, s)); }).join(''));
  /* ba góc của Bandura */
  o.tamgiac = svg('mo', `<path d="M196 96L118 232M128 240L206 104M284 96L362 232M352 240L274 104M166 290H314M314 302H166" class="mt"/><path d="M111 218l7 14 13-8M193 116l13-12 7 15M349 224l13 8 7-14M267 119l7-15 13 12M302 281l12 9-12 9M178 293l-12 9 12 9" class="mt"/>
  ${[[1, 240, 62, 'Cá nhân'], [2, 90, 292, 'Hành vi'], [3, 390, 292, 'Môi trường']].map(([k, x, y, s]) => g(k, `<rect x="${x - 76}" y="${y - 34}" width="152" height="68" rx="34" class="f"/>` + t(x, y + 6, s))).join('')}`);
  /* bốn góc của Eysenck */
  o.goc = svg('buoc', `<path d="M240 44V316M70 180H410" class="truc"/>${t(240, 30, 'Không ổn định')}${t(240, 342, 'Ổn định')}${t(6, 172, 'Hướng', 'start')}${t(6, 196, 'nội', 'start')}${t(474, 172, 'Hướng', 'end')}${t(474, 196, 'ngoại', 'end')}
  ${[[1, 322, 112, 'Nóng nảy'], [2, 322, 248, 'Hăng hái'], [3, 158, 248, 'Bình thản'], [4, 158, 112, 'Ưu tư']].map(([k, x, y, s]) => g(k, `<rect x="${x - 68}" y="${y - 44}" width="136" height="88" rx="20" class="f"/>` + t(x, y + 6, s))).join('')}`);
  return o;
})();

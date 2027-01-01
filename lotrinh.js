'use strict';
/* Chia lịch ôn theo môn, ngày thi và số giờ mỗi ngày của từng người. */
(function (root) {
  const add = (s, n) => new Date(Date.parse(s + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const wd = s => new Date(s + 'T00:00:00Z').getUTCDay();
  const five = h => Math.max(5, Math.round(h * 12) * 5) / 60;
  /* Danh sách việc của một môn, theo đúng thứ tự nên học. skip(id) = true nếu phần đó đã thuộc. */
  function work(s, D, skip) {
    const o = [], p = (id, h, t, g) => { id = 'g:' + s + ':' + id; if (!skip(id)) o.push({id, s, h: five(h), t, g}); };
    if (s === 'xh') {
      D.xh.clusters.filter(c => !c.old).forEach(c => p('c' + c.n, Math.max(.5, c.qs.length / 6), c.th ? `Luyện nhóm tình huống ${c.n - 30}: ${c.name} (${c.qs.length} câu)` : `Học cụm ${c.n}: ${c.name} (${c.qs.length} câu)`, 'vd:' + c.n));
      p('b1', .5, 'Bốc thăm 3 lượt (1 lý thuyết, 1 tình huống), tự chấm Thuộc / Tạm / Chưa', 'boc'); p('b2', 1, 'Bốc thăm 5 lượt, chỉ lấy câu chưa thuộc', 'boc:yeu'); p('b3', .5, 'Đọc lại đáp án các câu chưa thuộc', 'on:xh:0');
    } else if (s === 'cs') {
      D.cs.qs.forEach(q => p('h' + q.n, 1, `Học câu ${q.n}: ${q.t.length > 90 ? q.t.slice(0, 88).replace(/\s\S*$/, '') + '…' : q.t.replace(/\.$/, '')}`, 'bai:' + q.n));
      D.cs.qs.forEach(q => p('v' + q.n, .75, `Viết tính giờ câu ${q.n}, chấm theo dàn ý`, 'bai:' + q.n)); p('on', 1, 'Viết nhanh dàn ý cả 9 câu, mỗi câu 5 phút', 'on:cs');
    } else {
      const n = D[s].ch.map((_, c) => D[s].q.filter(q => q.c === c).length), bo = s === 'kh' || s === 'tl';
      const ly = (i, x) => p('l' + i, x[1], `Đọc lý thuyết ${D[s].th[x[0] - 1].t.replace(/^(Chương|Phụ)/, m => m.toLowerCase())}`, `on:${s}:${x[0]}`);
      /* Câu hỏi xếp theo bộ, trộn chương, nên đọc hết lý thuyết trước. */
      if (s === 'kh') [[0, 1, .5], [1, 2, 1.5], [3, 3, 1], [4, 4, .5], [5, 5, .25]].forEach(([i, ...x]) => ly(i, x));
      if (s === 'tl') { [[0, 1, .5], [1, 2, 1.5], [2, 3, 1], [3, 4, .75], [4, 5, 1.5]].forEach(([i, ...x]) => ly(i, x)); p('k', 1, 'Học bảng 100 khái niệm, chìa khóa của 400 câu Bộ 3', 'on:tl:6'); }
      D[s].ch.forEach((c, i) => {
        const nm = c.split('. ')[0];
        const k = Math.ceil(n[i] / (s === 'tl' && i > 1 ? 60 : 30)); for (let j = 0; j < k; j++) p(`${bo ? 'b' : 'q'}${i}.${j}`, n[i] / k / (s === 'tl' && i > 1 ? 80 : 45), `Luyện ${bo ? 'trắc nghiệm ' + c.replace(/^Bộ/, 'bộ').replace(/^(bộ [12])\..*/, '$1') : 'câu hỏi ' + nm}${k > 1 ? `, phần ${j + 1}/${k}` : ''} (${Math.floor(n[i] * (j + 1) / k) - Math.floor(n[i] * j / k)} câu)`, `tn:${s}:${i}`);
      });
      if (s === 'kh') { p('d1', 1.25, 'Làm đề thi thử số 1, xem lại câu sai', 'de:0'); p('d2', 1.25, 'Làm đề thi thử số 2, mục tiêu từ 45/50 câu', 'de:1'); } else p('d1', 1.25, 'Làm đề ngẫu nhiên 50 câu, xem lại câu sai', 'de:tl');
      p('s', .5, 'Làm lại các câu từng sai', 'sai:' + s); p('o', .5, 'Đọc trang tổng ôn', `on:${s}:0`);
    }
    return o;
  }
  /* o = {subs: {xh: '2026-12-30', …}, hours, start, rest: [0..6]} */
  function makePlan(o, D, skip = () => false) {
    const S = Object.keys(o.subs).filter(s => o.subs[s] >= o.start).sort((a, b) => o.subs[a] < o.subs[b] ? -1 : 1), Q = {}, out = [];
    if (!S.length) return {tasks: [], need: 0, rate: 0};
    const end = o.subs[S[S.length - 1]], cap = {};
    for (let d = o.start; d <= end; d = add(d, 1)) cap[d] = o.rest.includes(wd(d)) ? 0 : S.some(s => o.subs[s] === d) ? o.hours / 2 : o.hours;
    S.forEach(s => Q[s] = work(s, D, skip));
    const sum = l => l.reduce((a, t) => a + t.h, 0), free = (a, b) => Object.keys(cap).filter(d => d >= a && d < b).reduce((x, d) => x + cap[d], 0);
    /* Nếu không đủ giờ trước một môn thi thì rút ngắn thời lượng cho vừa. */
    let need = 0, tot = 0; const rate = []; S.forEach((s, i) => { tot += sum(Q[s]); rate[i] = free(o.start, o.subs[s]) ? tot / free(o.start, o.subs[s]) : tot ? Infinity : 0; }); const worst = Math.max(...rate); need = sum(S.flatMap(s => Q[s]));
    let from = 0;
    while (from < S.length) {
      const a = from ? o.subs[S[from - 1]] : o.start; let best = 0, bi = S.length - 1, w = 0;
      for (let i = from; i < S.length; i++) { w += sum(Q[S[i]]); const f = free(a, o.subs[S[i]]), r = f ? w / f : w ? Infinity : 0; if (r >= best) { best = r; bi = i; } }
      if (best <= .88) break;
      for (let i = from; i <= bi; i++) Q[S[i]].forEach(t => t.h = five(t.h / Math.min(best / .88, 4.5)));
      from = bi + 1;
    }
    for (const d of Object.keys(cap)) {
      S.filter(s => o.subs[s] === d).forEach(s => out.push({id: `g:${s}:cuoi`, d, s, h: .5, t: 'Trước giờ thi: đọc lướt phần còn yếu', g: s === 'cs' ? 'on:cs' : `on:${s}:0`}));
      let c = cap[d], used = [];
      const live = S.filter(s => o.subs[s] > d);
      while (c > .08) {
        const left = live.filter(s => Q[s].length); if (!left.length) break;
        /* Ưu tiên môn sắp thi nếu quỹ giờ còn lại đã sát; nếu không, chọn môn cần nhiều giờ mỗi ngày nhất. */
        let pick = null, acc = 0, tight = false;
        for (const s of left) { acc += sum(Q[s]); const f = c + free(add(d, 1), o.subs[s]); if (f - acc < Math.max(.75, o.hours * .5)) { tight = true; pick = left.find(x => Q[x].length); break; } }
        if (!pick) { const r = s => sum(Q[s]) / Math.max(.1, c + free(add(d, 1), o.subs[s])) * (used.includes(s) ? .6 : 1); pick = left.filter(s => used.length < 2 || used.includes(s)).sort((a, b) => r(b) - r(a))[0] || left[0]; }
        const t = Q[pick][0]; if (t.h > c + (tight ? .7 : .26) && c < cap[d]) break;
        out.push({...Q[pick].shift(), d}); c -= t.h; if (!used.includes(pick)) used.push(pick);
      }
      /* Hôm trước ngày thi: việc nào còn sót thì dồn vào đây, không để rơi mất. */
      live.filter(s => add(d, 1) === o.subs[s]).forEach(s => { while (Q[s].length) out.push({...Q[s].shift(), d}); });
    }
    return {tasks: out, need, rate: worst};
  }
  root.planWork = (s, D) => work(s, D, () => false); root.makePlan = makePlan; if (typeof module !== 'undefined') module.exports = {makePlan, add};
})(typeof window === 'undefined' ? globalThis : window);

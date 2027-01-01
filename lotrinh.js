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
  /* ---------- xếp việc vào giờ rảnh ----------
     o = {subs: {kh: '2027-01-11', …}, gio: {kh: 480}, hours (tối đa mỗi ngày), start, rest: [0..6], ngu: [giờ ngủ, giờ dậy],
          ban: {thứ: [[từ, đến, tên], …]}, bng: [{d, a, b, t}], rn: [{d, a, b}] (giờ rảnh riêng của một ngày, thay cho lịch tuần), vao: 'sang' | 'chieu' | 'toi', core}. Giờ tính bằng phút từ 0:00. */
  const WIN = {sang: [0, 720], chieu: [720, 1080], toi: [1080, 1440]}, GAN = {sang: ['sang', 'chieu', 'toi'], chieu: ['chieu', 'toi', 'sang'], toi: ['toi', 'chieu', 'sang']};
  const r5 = m => Math.max(5, Math.round(m / 5) * 5);
  const cut = (l, a, b) => l.flatMap(([x, y]) => b <= x || a >= y ? [[x, y]] : [[x, a], [b, y]].filter(([p, q]) => q - p >= 5));
  const size = l => l.reduce((n, [a, b]) => n + b - a, 0), mins = t => Math.round(t.h * 60);
  const rieng = (o, d) => (o.rn || []).find(x => x.d === d);
  const tuan = (o, d) => { const r = rieng(o, d); return r ? [[0, r.a], [r.b, 1440]] : o.ban?.[wd(d)] || []; };
  /* Khoảng rảnh của một ngày. blocks = việc đã chiếm chỗ [{d, a, b}]. */
  function free(o, d, now, blocks = []) {
    const [ng, day] = o.ngu || [1380, 390], S = Object.keys(o.subs); let end = ng <= 720 ? 1440 : ng;
    if (S.some(s => o.subs[s] === add(d, 1))) end = Math.min(end, 1350);
    const r = rieng(o, d); let l = r ? cut([[r.a, r.b]], S.some(s => o.subs[s] === add(d, 1)) ? 1350 : 1440, 1440) : day < end ? [[day, end]] : [];
    if (!r && o.rest?.includes(wd(d))) l = [];
    tuan(o, d).forEach(([a, b]) => l = cut(l, a, b));
    (o.bng || []).filter(x => x.d === d).forEach(x => l = cut(l, x.a, x.b));
    /* Chưa biết giờ thi thì để trống tới 17:00. */
    S.filter(s => o.subs[s] === d).forEach(s => { const g = o.gio?.[s]; l = g == null ? cut(l, 0, 1020) : cut(l, g - 60, g + 150); });
    blocks.filter(x => x.d === d).forEach(x => l = cut(l, x.a - 5, x.b + 5));
    if (now && d === now.d) l = cut(l, 0, Math.ceil(now.m / 5) * 5 + 5);
    return l.map(([a, b]) => [Math.ceil(a / 5) * 5, Math.floor(b / 5) * 5]).filter(([a, b]) => b - a >= 15);
  }
  /* Chia việc dài thành các phiên tối đa 50 phút. Mã phiên luôn cố định nên dấu tick không lệch khi chia lại. */
  function phien(s, D, o) {
    return work(s, D, () => false).flatMap(t => {
      const k = t.id.split(':')[2]; let m = mins(t);
      if (o.core) { if (/^v\d/.test(k) || (s === 'kh' && k === 'd1')) return []; if (/^b/.test(k)) { m = Math.max(15, r5(m * .6)); t = {...t, t: t.t + ', làm trước một nửa'}; } }
      if (/^[so]$/.test(k)) t.tu = add(o.subs[s], k === 'o' ? -1 : -2);
      if (/^d\d/.test(k)) return [{...t, id: t.id + '~1', h: 50 / 60, t: t.t.replace(', xem lại câu sai', '')}, {...t, id: t.id + '~2', h: 25 / 60, t: 'Xem lại và làm lại câu sai sau đề thử', g: 'sai:' + s}];
      const lr = /^[lh]\d|^k$/.test(k) ? (k === 'k' ? '100 khái niệm' : s === 'cs' ? 'câu ' + k.slice(1) : t.t.replace(/^Đọc lý thuyết /, '').split('. ')[0]) : '', n = Math.ceil(m / 50);
      return Array.from({length: n}, (_, i) => ({...t, id: n > 1 ? `${t.id}~${i + 1}` : t.id, h: r5(m / n) / 60, t: n > 1 ? `${t.t} (buổi ${i + 1}/${n})` : t.t, lr: i === n - 1 ? lr : ''}));
    });
  }
  const bare = ({tu, lr, ...t}) => t;
  function run(o, D, x, M) {
    const S = Object.keys(o.subs).filter(s => o.subs[s] >= o.start).sort((a, b) => o.subs[a] < o.subs[b] ? -1 : 1), Q = {}, out = [], miss = [], hoc = {}, F = {}, cap = {};
    if (!S.length) return {tasks: [], miss: [], need: 0, have: 0};
    const end = o.subs[S[S.length - 1]], sum = l => l.reduce((a, t) => a + mins(t), 0), dne = id => x.done(id) || x.done(id.split('~')[0]);
    S.forEach(s => Q[s] = phien(s, D, o).filter(t => { const d = dne(t.id); if (d && t.lr) (hoc[d] ||= []).push(t); return !d; }));
    const need = sum(S.flatMap(s => Q[s]));
    for (let d = o.start; d <= end; d = add(d, 1)) {
      F[d] = free(o, d, x.now, x.blocks); const mx = Math.max(0, o.hours * 60 / (S.some(s => o.subs[s] === d) ? 2 : 1) - (x.used?.[d] || 0));
      cap[d] = Math.min(mx, size(F[d]) * .86);
    }
    const have = Object.values(cap).reduce((a, b) => a + b, 0), fut = (d, s) => { let n = 0; for (const k in cap) if (k > d && k < o.subs[s]) n += cap[k] * M.f; return n; };
    let cho = {};
    for (const d of Object.keys(F)) {
      const on = S.filter(s => o.subs[s] === d), live = S.filter(s => o.subs[s] > d); let bud = cap[d] * M.f, l = F[d];
      on.forEach(s => {
        miss.push(...Q[s]); Q[s] = []; const id = `g:${s}:cuoi`; if (dne(id)) return;
        const g = o.gio?.[s], t = {id, d, s, h: .5, t: 'Trước giờ thi: đọc lướt phần còn yếu', g: s === 'cs' ? 'on:cs' : `on:${s}:0`};
        /* đặt sớm trong ngày, xong trước giờ thi 45 phút; không có chỗ thì để người học tự chọn lúc */
        let w = [[(o.ngu || [0, 390])[1] + 15, g == null ? 1440 : g - 45]]; tuan(o, d).forEach(([a, b]) => w = cut(w, a, b)); (o.bng || []).filter(y => y.d === d).forEach(y => w = cut(w, y.a, y.b)); (x.blocks || []).filter(y => y.d === d).forEach(y => w = cut(w, y.a, y.b)); if (x.now && x.now.d === d) w = cut(w, 0, x.now.m + 5); on.forEach(y => o.gio?.[y] != null && (w = cut(w, o.gio[y] - 45, o.gio[y] + 150))); out.filter(y => y.d === d && y.a != null).forEach(y => w = cut(w, y.a, y.a + mins(y)));
        w = w.filter(([a, b]) => b - a >= 30 && a <= (g == null ? 600 : 1440))[0]; if (w) { t.a = Math.ceil(w[0] / 5) * 5; l = cut(l, t.a - 5, t.a + 35); } out.push(t);
      });
      /* ôn lại phần mới học sau 1 và 3 ngày, gộp mỗi môn một lượt ngắn */
      const rv = []; if (M.rv) live.forEach(s => {
        const due = [...(cho[s] || []), ...(hoc[add(d, -1)] || []), ...(hoc[add(d, -3)] || [])].filter((t, i, a) => t.s === s && a.findIndex(z => z.id === t.id) === i); cho[s] = [];
        const id = `r:${s}:${d}`; if (!due.length || x.done(id)) return; const q = [...new Set(due.map(t => t.lr))];
        rv.push({id, s, d, h: (M.ng ? 10 : Math.min(25, 10 + 5 * (due.length - 1))) / 60, t: `Ôn lại bằng trí nhớ: ${q.join(', ')}`, g: due[0].g, due});
      });
      const rm = Math.min(sum(rv), bud); let nb = bud - rm;
      /* chọn phần giờ rảnh để dùng: khung giờ học vào nhất trước, rồi tới khung gần đó, nới dần cho tới khi đủ chỗ */
      const chon = w => {
        let want = bud * w + 15; const pick = [], V = o.vao || 'toi';
        GAN[V].forEach(g => { const p = l.map(([a, b]) => [Math.max(a, WIN[g][0]), Math.min(b, WIN[g][1])]).filter(([a, b]) => b - a >= 5), back = WIN[g][0] < WIN[V][0]; if (back) p.reverse(); p.forEach(([a, b]) => { if (want <= 0) return; const n = Math.min(b - a, Math.max(25, r5(want))); pick.push(back ? [b - n, b] : [a, a + n]); want -= n; }); });
        return pick.sort((a, b) => a[0] - b[0]).reduce((r, p) => { const e = r[r.length - 1]; if (e && e[1] === p[0]) e[1] = p[1]; else r.push([...p]); return r; }, []);
      };
      const xep = gio => {
        const q = {}, puts = [], rest = [], used = []; let n = nb; live.forEach(s => q[s] = [...Q[s]]);
        for (let [a, b] of gio) {
          while (b - a >= 15) {
            const ok = live.filter(s => q[s].length && !(M.hold && q[s][0].tu > d)); if (!ok.length) break;
            let ord; const eve = ok.some(s => o.subs[s] === add(d, 1));
            if (M.edf || eve) ord = ok;
            else {
              let acc = 0, tight = false; for (const s of live) { acc += sum(q[s]); if (n + fut(d, s) - acc < Math.max(45, o.hours * 30)) { tight = true; break; } }
              const r = s => sum(q[s]) / Math.max(5, n + fut(d, s)) * (used[used.length - 1] === s ? .6 : 1);
              ord = tight ? ok : [...ok].sort((x, y) => (new Set(used).size > 1 ? used.includes(y) - used.includes(x) : 0) || r(y) - r(x));
            }
            const s = ord.find(k => mins(q[k][0]) <= Math.min(b - a, n)); if (!s) break;
            const t = q[s].shift(), m = mins(t); puts.push([t, a]); used.push(s); n -= m; a += m + (m >= 40 ? 10 : 5);
          }
          if (b - a >= 10) rest.push([a, b]);
        }
        return {q, puts, rest, n, het: !live.some(s => q[s].length && !(M.hold && q[s][0].tu > d))};
      };
      let R = null; for (const w of [1.1, 1.25, 1.4, 1.6, 1.9, 2.4, 3.5, 99]) { const r = xep(chon(w)); if (!R || r.n < R.n - 15) R = r; if (r.het || r.n < 15) break; }
      const rest = R.rest; live.forEach(s => Q[s] = R.q[s]); R.puts.forEach(([t, a]) => { out.push({...bare(t), d, a}); if (t.lr) (hoc[d] ||= []).push(t); });
      /* việc ôn nhẹ xếp vào khoảng trống cuối ngày; không có chỗ thì dời sang hôm sau */
      let bl = rm; const gaps = rest.reverse();
      rv.reverse().forEach(t => { const m = mins(t), g = m <= bl + 5 && gaps.find(([a, b]) => b - a >= m); const {due, ...z} = t; if (!g) { cho[t.s] = due; return; } out.push({...z, a: g[0]}); g[0] += m + 5; bl -= m; });
    }
    out.sort((p, q) => p.d < q.d ? -1 : p.d > q.d ? 1 : (p.a ?? -1) - (q.a ?? -1));
    return {tasks: out, miss: miss.map(bare), need: need / 60, have: have / 60};
  }
  /* x = {done(id): ngày đã xong hoặc '', now: {d, m}, blocks, used: {ngày: phút đã học}}. Trả về miss = việc không còn chỗ. */
  function makePlan(o, D, x = {}) {
    x = {done: () => '', ...x}; let best = null;
    for (const M of [{f: .85, hold: 1, rv: 1}, {f: 1, hold: 1, rv: 1}, {f: 1, rv: 1}, {f: 1, rv: 1, ng: 1}, {f: 1, rv: 1, ng: 1, edf: 1}, {f: 1, hold: 1}, {f: 1}, {f: 1, edf: 1}]) {
      const r = run(o, D, x, M); r.m = r.miss.reduce((a, t) => a + mins(t), 0); r.full = M.f === 1; r.rv = !!M.rv;
      if (!best || r.m < best.m) best = r; if (!r.m) break;
    }
    return best;
  }
  /* Dời việc bị lỡ vào giờ rảnh kế tiếp, không đụng tới các việc khác. */
  function shift(o, tasks, late, now) {
    const S = o.subs, end = Object.values(S).sort().pop(), L = new Set(late.map(t => t.id)), giu = tasks.filter(t => !L.has(t.id)), ok = [], bl = giu.filter(t => t.a != null).map(t => ({d: t.d, a: t.a, b: t.a + mins(t)}));
    let q = [...late].sort((a, b) => (S[a.s] || end) < (S[b.s] || end) ? -1 : (S[a.s] || end) > (S[b.s] || end) ? 1 : a.d < b.d ? -1 : a.d > b.d ? 1 : (a.a || 0) - (b.a || 0));
    for (let d = now.d; d <= end && q.length; d = add(d, 1)) {
      let bud = o.hours * 60 / (Object.values(S).includes(d) ? 2 : 1) - giu.filter(t => t.d === d).reduce((n, t) => n + mins(t), 0);
      for (let [a, b] of free(o, d, now, bl)) for (const t of [...q]) { const m = mins(t); if (m > b - a || m > bud || (S[t.s] && S[t.s] <= d)) continue; ok.push({...t, d, a}); a += m + (m >= 40 ? 10 : 5); bud -= m; q = q.filter(z => z !== t); }
    }
    return {ok, con: q};
  }
  root.planWork = (s, D) => work(s, D, () => false); root.makePlan = makePlan; root.shiftLate = shift; root.addDay = add; root.freeDay = (o, d) => size(free(o, d)); if (typeof module !== 'undefined') module.exports = {makePlan, shift, free, add, wd};
})(typeof window === 'undefined' ? globalThis : window);

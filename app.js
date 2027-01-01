'use strict';
{
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const app = $('#app'), KEY = 'onthi-v1';
const SUB = {
  xh: {t: 'Xã hội học đại cương', s: 'Xã hội học', d: '2026-12-30', f: 'Vấn đáp, bốc 2 câu: 1 lý thuyết, 1 tình huống'},
  kh: {t: 'Nhập môn khoa học nhận thức', s: 'Khoa học nhận thức', d: '2027-01-11', f: 'Trắc nghiệm, 40–50 câu'},
  cs: {t: 'Cơ sở sinh lý thần kinh của hành vi', s: 'Sinh lý thần kinh', d: '2027-01-12', f: 'Tự luận, 9 câu'},
  tl: {t: 'Tâm lý học nhân cách', s: 'Tâm lý học nhân cách', d: '2027-01-15', f: 'Trắc nghiệm'}};
/* Môn đã thi xong, không hiện trên web nữa. Để [] và thêm lại liên kết Vấn đáp trong index.html nếu muốn hiện lại Xã hội học. */
const AN = ['xh']; AN.forEach(s => delete SUB[s]);
const ALL = ['xh', 'kh', 'cs', 'tl'].filter(s => SUB[s]), RATE = ['Chưa', 'Tạm', 'Thuộc'], WD = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
/* câu có trong tài liệu nhưng không thi; để [] nếu muốn hiện lại */
const BO = [36, 37, 38, 39, 40, 41];
let D = {}, PLAN = [], ORDER = [], TASKS = [], F = null, MO = '';

/* ---------- lưu tiến độ: mỗi mục là [giá trị, thời điểm], bản mới hơn thắng ---------- */
const DOCS = ['xh', 'cs', 'kh', 'tl', 'plan', 'log', 'nhap', 'cfg'];
const blank = () => Object.fromEntries(DOCS.map(d => [d, {}]));
let ST = blank(), UI = {}, ME = null, FB = null, stop = null, signing = false;
const key = () => KEY + (ME ? '-' + ME.uid : '');
const read = k => { try { const o = JSON.parse(localStorage.getItem(k) || '{}'); return Object.fromEntries(DOCS.map(d => [d, o[d] || {}])); } catch { return blank(); } };
const load = () => { ST = read(key()); try { UI = JSON.parse(localStorage.getItem(key() + '-ui') || '{}'); } catch { UI = {}; } if (UI.draw && UI.draw.v !== 3) UI.draw = null; if (AN.includes(UI.on)) { UI.on = ''; UI.onI = 0; } if (D.xh && /^\d+$/.test(UI.scope) && !D.xh.clusters.some(c => c.n === +UI.scope)) UI.scope = 'all'; if (UI.on === 'xh') UI.onI = Math.min(UI.onI || 0, D.xh.clusters.length + 1); if (UI.quiz?.s === 'kh' && UI.quiz.ids.some(n => n < 1001)) UI.quiz = null; if (UI.quiz?.s === 'tl' && UI.quiz.ids.some(n => n < 2001)) UI.quiz = null; F = null; setup(); };
const saveLocal = () => { try { localStorage.setItem(key(), JSON.stringify(ST)); } catch {} };
const saveUI = () => { try { localStorage.setItem(key() + '-ui', JSON.stringify(UI)); } catch {} };
const get = (d, k) => ST[d][k]?.[0];
const put = (d, k, v) => { ST[d][k] = [v, Date.now()]; saveLocal(); dirty.add(d); schedule(); };
const dirty = new Set(); let ready = false, timer = 0, writing = false;
const sync = t => { $('#sync').textContent = t; };
const OK = 'Tiến độ đã đồng bộ giữa các thiết bị.', OFF = 'Chưa đồng bộ được, tiến độ vẫn lưu trên máy này.';
const schedule = (ms = 2500) => { if (!ready) return; clearTimeout(timer); timer = setTimeout(flush, ms); };
const merge = (d, r) => { let ch = false; for (const k in r) if (Array.isArray(r[k]) && !(ST[d][k]?.[1] >= r[k][1])) { ST[d][k] = r[k]; ch = true; } return ch; };
const parse = x => { try { return JSON.parse(x.data()?.j || '{}'); } catch { return {}; } };
async function flush() {
  if (writing || !ready || !dirty.size) return; writing = true; const me = ME; let bad = false;
  try {
    while (dirty.size && ME === me) {
      const d = [...dirty][0], ref = FB.doc(FB.db, 'users', me.uid, 'data', d); dirty.delete(d);
      /* đọc bản mới nhất rồi mới ghi, để hai máy không ghi đè mất của nhau */
      try { await FB.runTransaction(FB.db, async t => { const r = parse(await t.get(ref)); if (ME !== me) return; merge(d, r); t.set(ref, {j: JSON.stringify(ST[d])}); }); }
      catch (e) { if (ME === me) dirty.add(d); throw e; }
    }
    if (ME === me) { saveLocal(); sync(OK); }
  } catch (e) { bad = true; if (ME === me) sync(OFF); }
  writing = false; if (dirty.size) schedule(bad ? 15000 : 500);
}
function watch() {
  const me = ME; sync('Đang tải tiến độ của bạn…');
  stop = FB.onSnapshot(FB.collection(FB.db, 'users', me.uid, 'data'), {includeMetadataChanges: true}, q => {
    if (ME !== me || q.metadata.fromCache || q.metadata.hasPendingWrites) return;
    let ch = false; const seen = {};
    q.docs.forEach(x => { if (ST[x.id]) { seen[x.id] = parse(x); ch = merge(x.id, seen[x.id]) || ch; } });
    if (!ready) {
      /* phần đã học trước khi đăng nhập được nhập vào tài khoản, rồi xóa khỏi máy để người sau không dính */
      const old = read(KEY); if (ST.cfg.o) old.cfg = {}; DOCS.forEach(d => ch = merge(d, old[d]) || ch);
      ready = true; saveLocal(); try { localStorage.removeItem(KEY); localStorage.removeItem(KEY + '-ui'); } catch {}
    }
    DOCS.forEach(d => { for (const k in ST[d]) if (!(seen[d]?.[k]?.[1] >= ST[d][k][1])) { dirty.add(d); break; } });
    saveLocal(); setup(); if (dirty.size) schedule(); else sync(OK);
    if (UI.wait) { UI.wait = false; render(); } else if (ch) { if (busy()) CHO = true; else render(true); }
  }, () => { if (ME === me) { ready = false; UI.wait = false; sync(OFF); render(true); } });
}
function account() {
  $('#acc').innerHTML = !FB ? '' : ME ? `<button id="out" aria-label="Đăng xuất ${esc(ME.displayName || '')}">${esc((ME.displayName || 'Tài khoản').split(' ').pop())} · Đăng xuất</button>` : '<button id="in">Đăng nhập</button>';
}
const inApp = /FBAN|FBAV|FB_IAB|Zalo|Instagram|Line\//i.test(navigator.userAgent);
async function login() {
  if (signing || !FB) return; signing = true;
  try { if (inApp) throw {code: 'inapp'}; await FB.signInWithPopup(FB.auth, new FB.GoogleAuthProvider()); note(''); }
  catch (e) {
    const c = e?.code || ''; if (!/popup-closed|cancelled-popup/.test(c)) note(c === 'inapp' ? 'Google không cho đăng nhập trong Zalo hoặc Facebook. Hãy mở trang này bằng Chrome hoặc Safari.' : c === 'auth/popup-blocked' ? 'Trình duyệt đang chặn cửa sổ đăng nhập. Hãy cho phép cửa sổ bật lên rồi thử lại.' : c === 'auth/unauthorized-domain' ? 'Địa chỉ web này chưa được thêm vào Authorized domains trong Firebase.' : 'Chưa đăng nhập được. Kiểm tra mạng rồi thử lại.');
  }
  signing = false;
}
const note = t => { const n = $('#note'); n.textContent = t; n.hidden = !t; };
async function logout() { if (dayOn()) tatDay(); clearTimeout(timer); await Promise.race([flush(), new Promise(r => setTimeout(r, 3000))]); await FB.signOut(FB.auth); }
async function connect() {
  if (!window.FIREBASE_CONFIG) return;
  try {
    const m = await import('./vendor/firebase.js'), fa = m.initializeApp(window.FIREBASE_CONFIG);
    FB = {...m, auth: m.getAuth(fa), db: m.getFirestore(fa)};
    if (window.FIREBASE_EMULATOR) { m.connectAuthEmulator(FB.auth, 'http://127.0.0.1:9099', {disableWarnings: true}); m.connectFirestoreEmulator(FB.db, '127.0.0.1', 8080); }
    m.onAuthStateChanged(FB.auth, u => {
      if (u?.uid === ME?.uid) { account(); if (!u && !$('.cd,.setup')) render(); return; }
      stop?.(); stop = null; ready = false; dayXem = false; dirty.clear(); clearTimeout(timer); ME = u; load(); account(); if (MO) setTimeout(openMo);
      if (u) { UI.wait = !ST.cfg.o; watch(); } else sync('Đã đăng xuất. Tiến độ mới sẽ lưu trên máy này.');
      render();
    });
  } catch (e) { console.error(e); sync('Phần đăng nhập chưa tải được, tiến độ lưu trên máy này.'); }
}
document.addEventListener('click', e => { if (e.target.id === 'in' || e.target.dataset?.a === 'login') login(); if (e.target.id === 'out') logout(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && dirty.size) { clearTimeout(timer); flush(); } });
const busy = () => (route() === 'hoc' && !!UI.bai) || (route() === 'lich' && (UI.edit || UI.form || TRG)) || (route() === 'trac-nghiem' && UI.quiz) || (route() === 'tu-luan' && UI.es) || (route() === 'van-dap' && (UI.draw || UI.hoc || $('details[open]'))) || !!document.activeElement?.matches('textarea, select, input:not([type=checkbox]):not([type=radio])');
let TRG = false; let CHO = false; /* có dữ liệu mới từ máy khác nhưng người dùng đang gõ: vẽ lại khi gõ xong */
addEventListener('focusout', () => setTimeout(() => { if (CHO && !busy()) { CHO = false; render(true); } }, 200));

/* ---------- lộ trình riêng ---------- */
/* Ngân hàng Khoa học nhận thức đổi từ 242 sang 277 câu (số câu từ 1001): giữ kết quả các câu trùng, thay việc luyện câu hỏi cũ bằng việc theo 4 bộ mới. */
function newKh(l) {
  if (!D.kh?.old) return l;
  for (const a in D.kh.old) { const b = D.kh.old[a]; if (ST.kh[a] && !ST.kh[b]) ST.kh[b] = ST.kh[a]; }
  const old = l.filter(t => /^g:kh:q/.test(t.id)); if (!old.length) return l;
  const nw = planWork('kh', D).filter(t => /^g:kh:b/.test(t.id) && !l.some(x => x.id === t.id)), at = {};
  old.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0); nw.forEach((t, i) => (at[old[Math.floor(i * old.length / nw.length)].id] ||= []).push(t));
  return l.flatMap(t => /^g:kh:q/.test(t.id) ? (at[t.id] || []).map(x => ({...x, d: t.d})) : [t]);
}
/* Nhân cách đổi sang ngân hàng 481 câu (số câu từ 2001): thay việc luyện câu hỏi cũ bằng việc theo bộ mới, vào đúng những ngày ấy. */
function newTl(l) {
  const cu = t => /^g:tl:q/.test(t.id), old = l.filter(cu); if (!D.tl?.kn || !old.length) return l;
  const nw = planWork('tl', D).filter(t => /^g:tl:[bk]/.test(t.id) && !l.some(x => x.id === t.id)), at = {};
  old.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0); nw.forEach((t, i) => (at[old[Math.floor(i * old.length / nw.length)].id] ||= []).push(t));
  return l.flatMap(t => cu(t) ? (at[t.id] || []).map(x => ({...x, d: t.d})) : [t]);
}
/* Câu tình huống đổi sang dạng đề của cô (nhóm 31 trở đi): lịch lập trước đó được thay 9 nhóm cũ chưa tick bằng các nhóm mới, vào đúng những ngày ấy. */
function newTh(l) {
  if (!D.xh || !l.some(t => /^g:xh:c\d+$/.test(t.id)) || l.some(t => /^g:xh:c3\d$/.test(t.id))) return l;
  const cu = l.filter(t => /^g:xh:c2\d$/.test(t.id)), ds = [...new Set((cu.length ? cu : l.filter(t => /^g:xh:[cb]\d+$/.test(t.id))).map(t => t.d))].sort(), half = cu.length ? ds : ds.slice(Math.floor(ds.length / 2)), nw = planWork('xh', D).filter(t => /^g:xh:c3\d$/.test(t.id));
  nw.forEach((t, i) => { const d = half[Math.floor(i * half.length / nw.length)]; let at = l.findLastIndex(x => x.d === d && /^g:xh:c\d+$/.test(x.id)); if (at < 0) at = l.findIndex(x => x.d === d) - 1; l = l.toSpliced(at + 1, 0, {...t, d}); });
  return l.filter(t => !/^g:xh:c2\d$/.test(t.id) || get('plan', t.id));
}
function setup() {
  const o = get('cfg', 'o'); TASKS = (get('cfg', 'tasks') || []).filter(t => !AN.includes(t.s)).filter(t => !/^g:xh:c\d+$/.test(t.id) || !D.xh || D.xh.clusters.some(c => 'g:xh:c' + c.n === t.id)); TASKS = newTh(newTl(newKh(TASKS)));
  ORDER = o ? Object.keys(o.subs).filter(s => SUB[s]).sort((a, b) => o.subs[a] < o.subs[b] ? -1 : 1) : []; ORDER.forEach(s => SUB[s].d = o.subs[s]);
  const by = {}; TASKS.forEach(t => t.d && (by[t.d] ||= []).push(t)); if (o) ORDER.forEach(s => by[o.subs[s]] ||= []);
  PLAN = Object.keys(by).sort().map(d => [d, by[d].sort((a, b) => (a.a ?? 1e4) - (b.a ?? 1e4))]);
}
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const setTasks = l => { put('cfg', 'tasks', l); setup(); };
/* ---------- giờ bận và lộ trình ---------- */
const hm = m => Math.floor(m / 60) % 24 + ':' + String(m % 60).padStart(2, '0'), ti = m => hm(m).padStart(5, '0'), pm = v => { const m = /^(\d+):(\d+)/.exec(v || ''); return m ? +m[1] * 60 + +m[2] : undefined; };
const now = () => { const n = new Date(); return {d: iso(n), m: n.getHours() * 60 + n.getMinutes()}; };
const TUAN = [1, 2, 3, 4, 5, 6, 0], O1 = 360, SO = 36, copy = x => JSON.parse(JSON.stringify(x));
const narrow = matchMedia('(max-width:760px),(pointer:coarse)');
const tickDay = id => { const e = ST.plan[id]; return e?.[0] ? iso(new Date(e[1])) : ''; };
/* Lập lại: giữ việc đã tick và việc tự thêm, xếp lại phần chưa xong */
function build(o) {
  const keep = TASKS.filter(t => get('plan', t.id) || t.id.startsWith('c:')), has = new Set(keep.map(t => t.id)), n = now(), used = {};
  keep.forEach(t => { const d = get('plan', t.id) ? tickDay(t.id) : t.d; if (d) used[d] = (used[d] || 0) + Math.round(t.h * 60); });
  const p = makePlan(o, D, {done: tickDay, now: n, used, blocks: keep.filter(t => t.a != null && t.d >= n.d).map(t => ({d: t.d, a: t.a, b: t.a + Math.round(t.h * 60)}))});
  return {p, l: [...keep, ...p.tasks.filter(t => !has.has(t.id)), ...p.miss.map(t => ({...t, d: ''}))]};
}
const rnCon = o => (o?.rn || []).filter(x => x.d >= iso(today())).map(x => ({...x})); /* giờ riêng của những ngày chưa qua */
const newF = o => ({ban: copy(o?.ban || Object.fromEntries(TUAN.map(d => [d, [[690, 750, 'Ăn trưa'], [1080, 1140, 'Ăn tối']]]))), bng: copy(o?.bng || []), rn: rnCon(o), core: !!o?.core, day: day(iso(today())).getDay()});
const formNow = () => {
  const subs = {}, gio = {}; $$('.fs input[type=checkbox]').forEach(c => { const v = $(`#fd-${c.value}`).value, g = pm($(`#fg-${c.value}`).value); if (c.checked && v) { subs[c.value] = v; if (g != null) gio[c.value] = g; } });
  return {subs, gio, hours: +$('#fh').value, start: $('#fst').value || iso(today()), rest: $$('.fw input').filter(c => !c.checked).map(c => +c.value), ngu: [pm($('#fn').value) ?? 1380, pm($('#fday').value) ?? 390], vao: $('[name=fv]:checked').value, ban: F.ban, bng: F.bng, rn: F.rn, core: F.core};
};
const GH = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7, 8, 9, 10];
function vForm() {
  const o = get('cfg', 'o'), nw = iso(today()), st = o && o.start > nw ? o.start : nw; F ||= newF(o);
  app.innerHTML = `<div class="in pad setup"><h1>${o ? 'Sửa lộ trình' : 'Lập lộ trình ôn của bạn'}</h1><p class="lead">${o ? 'Việc đã tick và việc bạn tự thêm được giữ lại, phần chưa xong được xếp lại vào giờ rảnh.' : 'Cho web biết ngày thi và giờ bận, web sẽ xếp từng việc vào lúc bạn rảnh. Bạn vẫn sửa được từng việc sau đó.'}</p>
  ${FB && !ME ? '<p class="tip">Đã có lộ trình trên máy khác? <button class="txt" data-a="login">Đăng nhập Google</button></p>' : ''}
  <form id="form"><fieldset class="fs"><legend>1. Môn thi</legend>${ALL.map(s => `<div><label><input type="checkbox" value="${s}" ${!o || o.subs[s] ? 'checked' : ''}><span>${SUB[s].t}<small>${SUB[s].f}</small></span></label><span class="ng"><input type="date" id="fd-${s}" aria-label="Ngày thi ${SUB[s].t}" value="${esc(o?.subs[s] || SUB[s].d)}"><input type="time" id="fg-${s}" aria-label="Giờ thi ${SUB[s].t}, bỏ trống nếu chưa biết" value="${o?.gio?.[s] != null ? ti(o.gio[s]) : ''}"></span></div>`).join('')}<p class="sm mut">Chưa biết giờ thi thì để trống, web sẽ không xếp việc môn khác trước 17:00 ngày hôm đó.</p></fieldset>
  <fieldset class="f2"><legend>2. Sức học của bạn</legend><div class="row fx"><label for="fh">Học tối đa mỗi ngày</label><select id="fh">${GH.map(h => `<option value="${h}" ${h === (o?.hours || 3) ? 'selected' : ''}>${hrs(h)}</option>`).join('')}</select></div>
  <div class="row fx"><label for="fday">Dậy lúc</label><input type="time" id="fday" value="${ti((o?.ngu || [1380, 390])[1])}"><label for="fn">Ngủ lúc</label><input type="time" id="fn" value="${ti((o?.ngu || [1380, 390])[0])}"><label for="fst">Bắt đầu từ</label><input type="date" id="fst" value="${st}" min="${nw}"></div>
  <div class="row fx fv" role="radiogroup" aria-label="Lúc học vào nhất"><span>Học vào nhất lúc</span>${[['sang', 'Sáng'], ['chieu', 'Chiều'], ['toi', 'Tối']].map(([v, t]) => `<label><input type="radio" name="fv" value="${v}" ${v === (o?.vao || 'toi') ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
  <div class="fw" role="group" aria-label="Ngày học trong tuần"><p>Những ngày có học</p>${TUAN.map(d => `<label><input type="checkbox" value="${d}" ${o?.rest.includes(d) ? '' : 'checked'}><span>${WD[d]}</span></label>`).join('')}</div></fieldset>
  <fieldset id="fban"><legend>3. Giờ bận trong tuần</legend><p class="sm mut">${narrow.matches ? 'Chọn ngày, rồi chạm hoặc vuốt ngang để tô giờ bận. Chạm lại để bỏ.' : 'Kéo chuột để tô giờ bận, kéo lại để xóa. Ô trắng là giờ rảnh.'}</p>
  <div class="row mau"><button type="button" data-a="mau" data-v="sang">Bận buổi sáng</button><button type="button" data-a="mau" data-v="hc">Bận giờ hành chính</button><button type="button" data-a="mau" data-v="toi">Chỉ rảnh buổi tối</button><button type="button" data-a="mau" data-v="xoa">Xóa hết</button></div>
  <div id="luoi"></div>
  <details class="tl"><summary><span></span><span>Nhập giờ bận bằng cách gõ</span></summary><div class="row nhapb"><select id="bd" aria-label="Ngày bận">${[['tuan', 'Cả tuần'], ['lam', 'Thứ 2 đến thứ 6'], ...TUAN.map(d => [d, d ? WD[d] : 'Chủ nhật']), ['ngay', 'Một ngày cụ thể']].map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select><input type="date" id="bng" aria-label="Ngày cụ thể" value="${nw}" min="${nw}" hidden><label>từ <input type="time" id="ba" value="08:00"></label><label>đến <input type="time" id="bb" value="11:00"></label><input type="text" id="bt" maxlength="40" placeholder="Tên việc, ví dụ: Đi học" aria-label="Tên việc bận"><button type="button" data-a="bthem">Thêm</button></div><p id="bmsg" class="sm" role="status"></p></details>
  <div id="bds"></div></fieldset>
  <div id="fmsg" role="status"></div><div class="row"><button class="pri" type="submit" id="fgo">${o ? 'Xếp lại lịch' : 'Lập lịch ôn'}</button>${o ? '<button type="button" data-a="formx">Hủy</button>' : ''}</div></form></div>`;
  luoi(); check();
}
const DOW = d => d ? 'T' + (d + 1) : 'CN', isBan = (d, k) => F.ban[d]?.find(([a, b]) => a < O1 + k * 30 + 30 && b > O1 + k * 30);
function luoi() {
  const ds = narrow.matches ? [F.day] : TUAN, c = (d, k) => { const x = isBan(d, k); return `<i data-o="${d},${k}" class="${x ? 'ban' : ''}"${x ? ` title="${esc(x[2] || 'Bận')}"` : ''}>${narrow.matches ? hm(O1 + k * 30) : ''}</i>`; };
  $('#luoi').innerHTML = narrow.matches ? `<div class="lday" role="group" aria-label="Chọn ngày để tô">${TUAN.map(d => `<button type="button" data-a="lday" data-v="${d}" aria-pressed="${d === F.day}" aria-label="${WD[d]}">${DOW(d)}</button>`).join('')}</div><div class="l1" aria-hidden="true">${Array.from({length: SO}, (_, k) => c(F.day, k)).join('')}</div><div class="row chep"><button type="button" data-a="chep" data-v="lam">Chép ${WD[F.day]} sang thứ 2–6</button><button type="button" data-a="chep" data-v="tuan">Chép sang cả tuần</button></div>`
    : `<div class="l7" aria-hidden="true"><b></b>${TUAN.map(d => `<b>${WD[d]}</b>`).join('')}${Array.from({length: SO}, (_, k) => `<span>${k % 2 ? '' : hm(O1 + k * 30)}</span>` + ds.map(d => c(d, k)).join('')).join('')}</div>`;
  dsBan();
}
const veO = () => $$('#luoi i').forEach(i => { const [d, k] = i.dataset.o.split(','), x = isBan(+d, +k); i.className = x ? 'ban' : ''; i.title = x ? x[2] || 'Bận' : ''; });
function dsBan() {
  const g = {}; TUAN.forEach(d => (F.ban[d] || []).forEach(x => (g[x.join('|')] ||= []).push(d))); const ten = l => l.length === 7 ? 'cả tuần' : l.join() === '1,2,3,4,5' ? 'thứ 2–6' : l.map(DOW).join(', ');
  const h = Object.entries(g).map(([k, l]) => { const [a, b, t] = k.split('|'); return [+a, `<li><span><b>${esc(t || 'Bận')}</b> ${hm(+a)}–${+b === 1440 ? '24:00' : hm(+b)}, ${ten(l)}</span><button type="button" class="txt" data-a="bxoa" data-k="${esc(k)}" aria-label="Xóa ${esc(t || 'Bận')}">Xóa</button></li>`]; }).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  F.bng.forEach((x, i) => h.push(`<li><span><b>${esc(x.t || 'Bận')}</b> ${hm(x.a)}–${hm(x.b)}, ngày ${dm(x.d)}</span><button type="button" class="txt" data-a="bxoa" data-i="${i}" aria-label="Xóa">Xóa</button></li>`));
  F.rn.forEach((x, i) => h.push(`<li><span><b>Giờ học riêng</b> ${hm(x.a)}–${x.b === 1440 ? '24:00' : hm(x.b)}, ngày ${dm(x.d)}</span><button type="button" class="txt" data-a="bxoa" data-r="${i}" aria-label="Xóa giờ học riêng ngày ${dm(x.d)}">Xóa</button></li>`));
  $('#bds').innerHTML = h.length ? `<ul class="bds">${h.join('')}</ul>` : '<p class="sm mut">Chưa có giờ bận nào.</p>';
}
const bo = (l, a, b) => l.flatMap(([x, y, t]) => b <= x || a >= y ? [[x, y, t]] : [[x, a, t], [b, y, t]].filter(([p, q]) => q > p));
/* tô [a, b) là bận; tên việc cũ trong khoảng đó được giữ */
function tobBan(l, a, b, t = '') { let g = [[a, b]]; l.forEach(([x, y]) => g = bo(g, x, y)); const o = [...l, ...g.map(([x, y]) => [x, y, t])].sort((p, q) => p[0] - q[0]), r = []; o.forEach(x => { const e = r[r.length - 1]; e && e[1] === x[0] && e[2] === x[2] ? e[1] = x[1] : r.push([...x]); }); return r; }
const datBan = (d, a, b, t) => { F.ban[d] = tobBan(bo(F.ban[d] || [], a, b), a, b, t); };
let VE = null;
const veTo = e => { const c = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#luoi i'); if (!c || !VE) return; const [d, k] = c.dataset.o.split(',').map(Number), i = TUAN.indexOf(d), [i0, k0] = VE.at; F.ban = copy(VE.cu); for (let x = Math.min(i, i0); x <= Math.max(i, i0); x++) { const w = TUAN[x], a = O1 + Math.min(k, k0) * 30, b = O1 + Math.max(k, k0) * 30 + 30; F.ban[w] = VE.on ? tobBan(F.ban[w] || [], a, b) : bo(F.ban[w] || [], a, b); } veO(); };
app.addEventListener('pointerdown', e => { const c = e.target.closest?.('#luoi i'); if (!c || e.button) return; const [d, k] = c.dataset.o.split(',').map(Number); VE = {id: e.pointerId, cu: copy(F.ban), at: [TUAN.indexOf(d), k], on: !isBan(d, k)}; if (e.pointerType === 'mouse') e.preventDefault(); veTo(e); });
addEventListener('pointermove', e => { if (VE?.id === e.pointerId) veTo(e); });
addEventListener('pointerup', e => { if (VE?.id !== e.pointerId) return; VE = null; if ($('#luoi')) { dsBan(); check.t = setTimeout(check, 60); } });
addEventListener('pointercancel', e => { if (VE?.id !== e.pointerId) return; F.ban = VE.cu; VE = null; if ($('#luoi')) veO(); });
narrow.addEventListener('change', () => { if ($('#luoi')) luoi(); });
app.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('.nhapb') && e.target.tagName === 'INPUT') { e.preventDefault(); FA.bthem(); } });
function formChange(t) { if (t.id === 'bd') $('#bng').hidden = t.value !== 'ngay'; if (!t.closest('.nhapb')) check(); }
/* giờ học riêng cho một ngày: thay lịch tuần của đúng ngày đó rồi xếp lại cả lịch */
const moRn = a => { const o = get('cfg', 'o'), d = iso(today()), c = rnCon(o).find(x => x.d === d), ng = (o?.ngu || [1380])[0]; UI.rn = {d, a: a ?? c?.a ?? Math.min(1380, Math.ceil(now().m / 30) * 30), b: a == null && c ? c.b : ng <= 720 || (a ?? 0) > ng - 30 ? 1440 : ng}; UI.form = false; };
function xepRn(x) {
  const c = get('cfg', 'o'), N = iso(today()), d = x ? x.d : UI.rn.d, rn = [...rnCon(c).filter(y => y.d !== d), ...(x ? [x] : [])].sort((p, q) => p.d < q.d ? -1 : 1);
  UI.rn = null; if (!c.ban) { F = {...newF(c), rn}; UI.form = true; saveUI(); render(); return; }
  const o = {...c, rn, start: d === N || c.start < N ? N : c.start}, {l, p} = build(o), v = l.filter(t => t.d === d && t.a != null && !get('plan', t.id)).sort((p, q) => p.a - q.a), ten = d === N ? 'Hôm nay' : 'Ngày ' + dm(d);
  put('cfg', 'o', o); setTasks(l); UI.bq = ''; UI.bao = `Đã xếp lại lịch. ${v.length ? `${ten} có ${v.length} việc, bắt đầu lúc ${hm(v[0].a)}, tổng ${hrs(v.reduce((n, t) => n + t.h, 0))}.` : `${ten} không có việc nào.`}${p.m ? ` Cả đợt còn thiếu chỗ cho ${p.miss.length} việc (${hrs(p.m / 60)}), xem ở phần kế hoạch bên dưới.` : ''}`; saveUI(); render();
}
function rnTuan() { const e = $('#rnt'); if (!e) return; const d = $('#rnd').value; if (!d) return; const o = get('cfg', 'o'), w = day(d).getDay(), t = d ? WD[w] : '', l = o.ban?.[w] || []; e.textContent = o.rest?.includes(w) ? `${t} hằng tuần vẫn là ngày nghỉ.` : l.length ? `Các ngày ${t} khác giữ nguyên giờ bận: ${l.map(([a, b]) => `${hm(a)}–${b === 1440 ? '24:00' : hm(b)}`).join(', ')}.` : `Lịch tuần chưa ghi giờ bận nào vào ${t}.`; }
function rnHTML() {
  const z = UI.rn, co = rnCon(get('cfg', 'o')).some(x => x.d === z.d);
  return `<section class="nhac rn" id="rn"><h2>Giờ học riêng cho một ngày</h2><p>Chỉ đổi đúng ngày này rồi xếp lại các việc chưa làm. Việc đã tick được giữ nguyên.</p><div class="row"><label>Ngày <input type="date" id="rnd" value="${z.d}" min="${iso(today())}"></label><label>Rảnh từ <input type="time" id="rna" value="${ti(z.a)}"></label><label>đến <input type="time" id="rnb" value="${ti(z.b)}"></label></div><p class="sm mut" id="rnt"></p><p class="sm" id="rnm" role="alert"></p><div class="row"><button class="pri" data-a="rngo">Xếp lại lịch</button>${co ? '<button data-a="rnxoa">Bỏ giờ riêng ngày này</button>' : ''}<button data-a="rnx">Hủy</button></div></section>`;
}
/* những ngày sắp tới không xếp được việc nào vì bận kín hoặc đang để nghỉ */
function trongNgay() {
  const o = get('cfg', 'o'); if (!o?.ban) return []; const e = Object.values(o.subs).sort().pop(), r = []; 
  for (let d = addDay(iso(today()), 1); d < e; d = addDay(d, 1)) if (!Object.values(o.subs).includes(d) && !TASKS.some(t => t.d === d) && freeDay(o, d) < 30) r.push(d);
  return r;
}
const vsTrong = (o, w) => o.rest?.includes(w) ? 'đang để là ngày nghỉ' : 'đang bận ' + tobBan(o.ban[w] || [], 0, 0).filter(x => x[1] > x[0]).map(([a, b]) => `${hm(a)}–${b === 1440 ? '24:00' : hm(b)}`).join(', ');
function trongHTML() {
  const o = get('cfg', 'o'), l = trongNgay(), k = l.join(); if (!l.length || UI.boTrong === k) return '';
  const W = TUAN.filter(w => l.some(d => day(d).getDay() === w));
  return `<section class="nhac trg" id="trg"><h2>${l.length} ngày sắp tới chưa có giờ học</h2><p>Các ngày ${l.map(dm).join(', ')} đang bận kín hoặc để nghỉ, nên web không xếp được việc nào. Chọn ngày và giờ bạn học được, web sẽ xếp lại cả lịch.</p>${W.map(w => `<div class="trr"><label><input type="checkbox" value="${w}" checked><span><b>${w ? WD[w] : 'Chủ nhật'}</b><small>${vsTrong(o, w)}</small></span></label><span class="row"><label>từ <input type="time" data-t="a" value="19:00" aria-label="${WD[w]} học từ"></label><label>đến <input type="time" data-t="b" value="22:00" aria-label="${WD[w]} học đến"></label></span></div>`).join('')}<p class="sm" id="trm" role="alert"></p><div class="row"><button class="pri" data-a="trgo">Thêm giờ học và xếp lại lịch</button><button class="txt" data-a="trbo" data-k="${k}">Để trống các ngày này</button></div></section>`;
}
function trGo() {
  const c = get('cfg', 'o'), o = {...c, ban: copy(c.ban), rest: [...(c.rest || [])], rn: rnCon(c), start: c.start < iso(today()) ? iso(today()) : c.start}; let n = 0;
  for (const r of $$('.trr')) {
    const x = $('input[type=checkbox]', r); if (!x.checked) continue; const w = +x.value, a = pm($('[data-t=a]', r).value), b = pm($('[data-t=b]', r).value) || 1440;
    if (a == null || b - a < 30) { $('#trm').textContent = `${w ? WD[w] : 'Chủ nhật'}: giờ kết thúc phải sau giờ bắt đầu ít nhất 30 phút.`; return; }
    /* ngày đang để nghỉ thì chỉ mở đúng khung giờ vừa chọn */
    if (o.rest.includes(w)) { o.rest = o.rest.filter(z => z !== w); o.ban[w] = [...(a > 0 ? [[0, a, 'Không học']] : []), ...(b < 1440 ? [[b, 1440, 'Không học']] : [])]; }
    else o.ban[w] = bo(o.ban[w] || [], a, b);
    if (o.ngu) o.ngu = [o.ngu[0] > 720 && b > o.ngu[0] ? (b === 1440 ? 0 : b) : o.ngu[0], Math.min(o.ngu[1], a)]; n++;
  }
  if (!n) { $('#trm').textContent = 'Chọn ít nhất một ngày.'; return; }
  const {l, p} = build(o); put('cfg', 'o', o); setTasks(l); UI.bq = ''; const con = trongNgay(); UI.boTrong = con.join(); UI.bao = `Đã thêm giờ học và xếp lại lịch.${con.length ? ` Các ngày ${con.map(dm).join(', ')} vẫn để trống.` : ' Ngày nào cũng có việc hoặc còn giờ trống.'}${p.m ? ` Còn thiếu chỗ cho ${p.miss.length} việc (${hrs(p.m / 60)}).` : ''}`; saveUI(); render();
}
let GY = null;
const moi = () => { luoi(); check(); };
/* các nút trong phần lộ trình */
const FA = {
  lday: d => { F.day = +d.v; luoi(); }, chep: d => { (d.v === 'lam' ? [1, 2, 3, 4, 5] : TUAN).forEach(x => F.ban[x] = copy(F.ban[F.day] || [])); moi(); },
  mau: d => { const T5 = [1, 2, 3, 4, 5]; if (d.v === 'xoa') { F.ban = {}; F.bng = []; F.rn = []; } if (d.v === 'sang') T5.forEach(x => datBan(x, 420, 690, 'Bận sáng')); if (d.v === 'hc') T5.forEach(x => { datBan(x, 480, 690, 'Giờ hành chính'); datBan(x, 750, 1020, 'Giờ hành chính'); }); if (d.v === 'toi') TUAN.forEach(x => datBan(x, 360, 1080, 'Bận ban ngày')); moi(); },
  bthem: () => {
    const v = $('#bd').value, a = pm($('#ba').value), b = pm($('#bb').value) || 1440, t = $('#bt').value.trim().replace(/\|/g, ' '), m = $('#bmsg');
    if (a == null || b <= a) { m.textContent = 'Giờ kết thúc phải sau giờ bắt đầu. Việc kéo qua nửa đêm thì nhập thành hai lần.'; return; }
    if (v === 'ngay') { const d = $('#bng').value; if (!d) { m.textContent = 'Chọn ngày bận trước đã.'; return; } F.bng = [...F.bng, {d, a, b, t}].sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : x.a - y.a); }
    else (v === 'tuan' ? TUAN : v === 'lam' ? [1, 2, 3, 4, 5] : [+v]).forEach(d => datBan(d, a, b, t));
    m.textContent = `Đã thêm ${t || 'giờ bận'} ${hm(a)}–${hm(b)}.`; $('#bt').value = ''; moi();
  },
  bxoa: d => { if (d.r != null) F.rn.splice(+d.r, 1); else if (d.i != null) F.bng.splice(+d.i, 1); else TUAN.forEach(x => F.ban[x] = (F.ban[x] || []).filter(y => y.join('|') !== d.k)); moi(); },
  themgio: d => { $('#fh').value = d.v; check(); }, core: () => { F.core = !F.core; check(); }, botban: () => $('#fban').scrollIntoView(),
  rn: () => { moRn(); saveUI(); render(true); $('#rn')?.scrollIntoView({block: 'nearest'}); $('#rna')?.focus({preventScroll: true}); },
  rnx: () => { UI.rn = null; saveUI(); render(true); }, rnxoa: () => xepRn(null), rngo: () => {
    const d = $('#rnd').value, a = pm($('#rna').value), b = pm($('#rnb').value) || 1440, m = $('#rnm'), N = now();
    if (!d || d < N.d) m.textContent = 'Chọn hôm nay hoặc một ngày sắp tới.'; else if (a == null || b - a < 30) m.textContent = 'Giờ kết thúc phải sau giờ bắt đầu ít nhất 30 phút. Học tới nửa đêm thì nhập 00:00.';
    else if (d === N.d && b - Math.max(a, N.m) < 30) m.textContent = 'Khoảng giờ này hôm nay đã qua hoặc sắp hết.'; else xepRn({d, a, b});
  },
  dahoc: d => { UI.daHoc = [...(UI.daHoc || []), d.k]; saveUI(); render(true); },
  trgo: () => trGo(), trbo: d => { UI.boTrong = d.k; saveUI(); render(true); },
  chua: d => {
    const t = TASKS.find(x => x.id === d.k), c = get('cfg', 'o'), N = now(); if (!t) return; put('plan', t.id, null);
    if (c.ban) { const o = {...c, rn: rnCon(c), start: c.start < N.d ? N.d : c.start}, {l} = build(o), x = l.find(y => y.id === t.id || y.id.startsWith(t.id + '~')); put('cfg', 'o', o); setTasks(l); UI.bq = ''; UI.bao = `Đã trả lại "${t.t}" và xếp lại lịch. ${x?.d ? `Việc này học lúc ${hm(x.a)} ${x.d === N.d ? 'hôm nay' : 'ngày ' + dm(x.d)}.` : 'Việc này chưa có chỗ, xem ở phần kế hoạch bên dưới.'}`; }
    else UI.bao = `Đã bỏ dấu tick của "${t.t}".`; saveUI(); render();
  },
  'redo-plan': () => { const c = get('cfg', 'o'); if (!c.ban) { F = null; UI.form = true; saveUI(); render(); return; } const o = {...c, start: iso(today())}, {l, p} = build(o); put('cfg', 'o', o); setTasks(l); UI.bq = ''; UI.bao = 'Đã xếp lại các việc chưa làm, bắt đầu từ bây giờ.' + (p.m ? ` Còn thiếu chỗ cho ${p.miss.length} việc (${hrs(p.m / 60)}).` : ''); saveUI(); render(); },
  doilo: () => { const r = shiftLate(get('cfg', 'o'), TASKS, lo(), now()), m = new Map(r.ok.map(t => [t.id, t])); setTasks(TASKS.map(t => m.get(t.id) || t)); UI.bq = ''; UI.bao = `Đã dời ${r.ok.length} việc vào giờ rảnh.` + (r.con.length ? ` Còn ${r.con.length} việc chưa có chỗ, nên bấm "Xếp lại cả lịch".` : ''); saveUI(); render(true); },
  tmgo: () => { const t = UI.tm || {len: +$('#tml').value, left: +$('#tml').value * 60}, x = tmLeft(); try { ACX ||= new AudioContext(); ACX.resume(); } catch {} UI.tm = t.end ? {len: t.len, left: Math.ceil(x)} : {len: t.len, end: Date.now() + (x || t.len * 60) * 1000}; document.title = TEN; saveUI(); veTm(); },
  boqua: () => { UI.bq = iso(today()) + lo().length; saveUI(); render(true); }, ics: () => taiIcs()
};
function check() {
  clearTimeout(check.t); const o = formNow(), m = $('#fmsg'), n = Object.keys(o.subs).length, live = Object.values(o.subs).filter(d => d > o.start).length;
  $('#fgo').disabled = !live; m.className = '';
  if (!live) { m.textContent = n ? 'Các môn đã chọn đều thi trước hoặc đúng ngày bắt đầu. Kiểm tra lại ngày thi.' : 'Chọn ít nhất một môn.'; return; }
  const {p} = build(o), late = n - Object.values(o.subs).filter(d => d >= o.start).length, core = F.core ? ' <button type="button" class="txt" data-a="core">Học đầy đủ trở lại</button>' : '';
  let h = `<p>Cần <b>${hrs(Math.round(p.need * 4) / 4)}</b> để học hết${F.core ? ' phần trọng tâm' : ''}. `;
  if (!p.m) h += (p.full ? 'Vừa đủ chỗ, nhưng lịch khá kín nên cố gắng đừng để lỡ.' : 'Đủ chỗ, vẫn còn giờ trống để bù khi trễ.') + (p.rv ? '' : ' Lịch quá kín nên đã bỏ các lượt ôn lại sau 1 và 3 ngày.') + core + '</p>';
  else {
    const them = GH.find(h => h > o.hours && !build({...o, hours: h}).p.m), cl = !F.core && build({...o, core: true}).p.m;
    h += `<b>Còn thiếu ${hrs(p.m / 60)}</b>, tức ${p.miss.length} việc chưa có chỗ.${core}</p><p>Chọn một cách:</p><div class="row">${them ? `<button type="button" data-a="themgio" data-v="${them}">Học tối đa ${hrs(them)} mỗi ngày</button>` : ''}${F.core ? '' : `<button type="button" data-a="core">Chỉ học phần trọng tâm${cl ? ` (còn thiếu ${hrs(cl / 60)})` : ''}</button>`}<button type="button" data-a="botban">Bớt giờ bận</button></div>${F.core ? '' : '<p class="sm">Phần trọng tâm: giữ đủ lý thuyết và 9 câu tự luận, làm trước một nửa số câu trắc nghiệm, bỏ các buổi viết cả bài tính giờ và đề thử số 1.</p>'}<p class="sm">Nếu vẫn lập lịch, các việc chưa có chỗ sẽ nằm riêng để bạn tự xếp, không bị mất.</p>`;
  }
  m.innerHTML = h + (late ? `<p>Có ${late} môn đã qua ngày thi nên không xếp lịch.</p>` : ''); m.className = p.m ? 'warn' : '';
}
app.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'add') { const a = pm($('#aa').value); setTasks([...TASKS, {id: 'c:' + Date.now(), s: '', d: $('#ad').value, ...(a == null ? {} : {a}), h: Math.max(5, +$('#ah').value || 30) / 60, t: $('#at').value.trim() || 'Việc riêng', g: ''}]); render(true); $('#at').focus(); return; } if (e.target.id !== 'form') return; const o = formNow(); if ($('#fgo').disabled) return; const {l} = build(o); put('cfg', 'o', o); setTasks(l); UI.form = false; UI.rn = null; UI.bao = ''; F = null; saveUI(); render(); });

/* ---------- ngày tháng ---------- */
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const left = s => Math.round((day(s) - today()) / 864e5);
const dm = s => { const d = day(s); return d.getDate() + '/' + (d.getMonth() + 1); };
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const hrs = h => { const m = Math.round(h * 60), a = Math.floor(m / 60), b = m % 60; return [a && a + ' giờ', (b || !a) && b + ' phút'].filter(Boolean).join(' '); };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- hiển thị nội dung tài liệu ---------- */
const T = window.TRANH; $('#goc').innerHTML = T.goc;
/* chữ in đậm trong file là từ khóa; nhãn đứng đầu dòng (Khái niệm:, Vai trò:) giữ nguyên để làm mốc nhớ */
const kw = h => h.replace(/<b>(.*?)<\/b>/gs, (m, t, o, all) => (!all.slice(0, o).replace(/<[^>]*>/g, '').trim() && (/[:.]\s*$/.test(t) || /^\s*(<\/i>)?\s*:/.test(all.slice(o + m.length)))) || t.length < 2 ? m : `<b class="kw">${t}</b>`);
const tools = () => `<div class="tools"><button data-a="mask" aria-pressed="${!!UI.mask}">${UI.mask ? 'Đang che từ khóa' : 'Che từ khóa<span class="lg"> để tự nhớ</span>'}</button>${UI.mask ? '<button data-a="showall">Hiện hết</button>' : ''}<span class="fs-b"><button data-a="fs" data-v="-1" aria-label="Chữ nhỏ hơn">A−</button><button data-a="fs" data-v="1" aria-label="Chữ to hơn">A+</button></span></div>${UI.mask ? '<p class="tipm">Tự nói ra trước, rồi chạm vào ô hồng để kiểm tra.</p>' : ''}`;
function doc(bs) {
  let o = '', ul = 0; const lv = n => { while (ul > n) { o += '</ul>'; ul--; } while (ul < n) { o += '<ul>'; ul++; } };
  for (const b of bs) {
    if (b.k === 'li') { lv(1); o += '<li>' + kw(b.h); continue; }
    if (b.k === 'li2') { lv(2); o += '<li>' + kw(b.h); continue; }
    lv(0);
    if (b.k === 't') {
      const hd = b.r[0].every(c => !c || c.startsWith('<b>')), w = b.r[0].length > 3 ? ' class="w"' : '';
      o += `<div class="scroll"><table${w}>${b.r.map((r, i) => `<tr${hd && !i ? ' class="hd"' : ''}>${r.map((c, j) => `<td>${i && j ? kw(c) : c}</td>`).join('')}</tr>`).join('')}</table></div>`;
    } else if (b.k === 'img') o += `<img src="${b.src}" width="${Math.round(b.w * 1.9)}" height="${Math.round(b.hh * 1.9)}" loading="lazy" alt="">`;
    else if (b.k === 'h') o += `<h3${b.s === 1 ? ' class="big"' : ''}>${esc(b.h)}</h3>`;
    else o += `<p${b.k === 'p' ? '' : ` class="${b.k}"`}>${b.k === 'cap' ? esc(b.h) : b.k === 'p' || b.k === 'n' ? kw(b.h) : b.h}</p>`;
  }
  lv(0);
  return '<div class="doc">' + o.replace(/<img([^>]*)alt="">(<p class="cap">)([^<]*)/g, (m, a, p, c) => `<img${a}alt="${c}">${p}${c}`) + '</div>';
}
const rateBtns = (d, k) => `<div class="row rate">${[0, 1, 2].map(r => `<button data-a="rate" data-d="${d}" data-k="${k}" data-r="${r}" class="${get(d, k) === r ? 'r' + r : ''}" aria-pressed="${get(d, k) === r}">${RATE[r]}</button>`).join('')}</div>`;
const tag = (d, k) => { const r = get(d, k); return `<span class="tag ${r == null ? '' : 'r' + r}" data-tag="${d}-${k}">${r == null ? 'Chưa học' : RATE[r]}</span>`; };

/* ---------- số liệu tiến độ ---------- */
const allXh = () => D.xh.clusters.flatMap(c => c.qs), ltXh = () => allXh().filter(q => !q.lt), thXh = () => allXh().filter(q => q.lt);
const sh = n => n > 200 ? 'TH ' + (n - 200) : n > 100 ? 'BT ' + (n - 100) : 'Câu ' + n;
const nm = q => q.old ? 'Bài tập ' + (q.n - 100) : q.lt ? 'Tình huống ' + (q.n - 200) : 'Câu ' + q.n;
const dc = () => thXh().filter(q => !q.old);
const ck = c => c.old ? 'Bài tập nhóm ' + (c.n - 20) : c.th ? 'Nhóm tình huống ' + (c.n - 30) : 'Cụm ' + c.n;
const TQ = 'Theo dạng đề của cô: có số liệu, nguồn và hai câu hỏi. Tình huống 1 và 2 giữ nguyên từ ảnh đề của cô, các câu khác soạn thêm để luyện. Đáp án đều là gợi ý, nên đối chiếu vở ghi.';
const SRC = {co: 'Đề của cô, chép từ ảnh', ten: 'Tên theo đề của cô, nội dung soạn thêm', moi: 'Soạn thêm theo dạng đề của cô'};
const de = q => q.q2 ? `<p class="sm mut">${SRC[q.src]} · 5 điểm</p><p>${esc(q.s)}</p><p class="sm mut">Nguồn: ${esc(q.ng)}</p><ol class="two-q">${q.q2.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : q.lt ? `<p>${esc(q.s)}</p><ol class="two-q"><li>Vận dụng một lý thuyết xã hội học phù hợp để giải thích tình huống trên.</li><li>${esc(q.k)}</li></ol>` : '';
function prog(s) {
  if (s === 'xh') { const l = allXh().filter(q => !q.old), n = l.filter(q => get('xh', q.n) === 2).length, N = l.length; return [n, N, `${n}/${N} câu đã thuộc`]; }
  if (s === 'cs') { const n = D.cs.qs.filter(q => get('cs', q.n) === 2).length; return [n, 9, `${n}/9 câu đã thuộc`]; }
  const n = D[s].q.filter(q => vung(s, q.n)).length; return [n, D[s].q.length, `${n}/${D[s].q.length} câu đã vững`];
}

/* ---------- LỊCH THI VÀ KẾ HOẠCH ---------- */
const het = t => t.a + Math.round(t.h * 60), conThi = t => !SUB[t.s] || left(SUB[t.s].d) >= 0;
/* việc đã qua giờ mà chưa tick, của môn chưa thi */
const lo = () => { const n = now(); return TASKS.filter(t => t.d && !get('plan', t.id) && conThi(t) && !(t.id.endsWith(':cuoi') && SUB[t.s]?.d < n.d) && (t.d < n.d || (t.d === n.d && t.a != null && het(t) <= n.m))); };
const keTiep = () => { const n = now(); return TASKS.filter(t => t.d && !get('plan', t.id) && conThi(t) && (t.d > n.d || (t.d === n.d && (t.a == null || het(t) > n.m)))).sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : (x.a ?? 1e4) - (y.a ?? 1e4))[0]; };
let MOC = ''; const moment = () => { const k = keTiep(), n = now(); return [iso(today()), lo().length, k?.id, k && k.d === n.d && k.a <= n.m].join(); };
const viSao = t => { const k = t.id.split(':')[2] || '', n = SUB[t.s] ? left(SUB[t.s].d) : 0; return (t.id.startsWith('r:') ? 'Ôn đúng lúc sắp quên thì nhớ lâu hơn.' : /^[lhk]/.test(k) ? 'Phần mới, cần hiểu trước, chưa phải thuộc ngay.' : /^v/.test(k) ? 'Tập viết như lúc thi thật.' : /^b/.test(k) ? 'Tự nhớ lại qua câu hỏi giúp nhớ lâu hơn đọc lại.' : /^d/.test(k) ? 'Thử sức để biết còn yếu chỗ nào.' : k === 's' ? 'Câu từng sai là chỗ dễ lấy lại điểm nhất.' : '') + (n > 0 ? ` ${SUB[t.s].s} còn ${n} ngày.` : ''); };
/* việc "Học câu n" mở bài giảng trước, buổi 2 mở bài mẫu */
const gOf = t => { const m = /^g:cs:h(\d)(~1)?$/.exec(t.id); const k = {'g:kh:l0': 1, 'g:kh:l0~1': 2, 'g:kh:l1': 3, 'g:kh:l1~1': 4, 'g:kh:l3': 6, 'g:kh:l3~1': 7, 'g:kh:l4': 8}[t.id]; if (t.id === 'g:tl:k') return 'the:tl'; if (t.id.endsWith(':cuoi') && SUB[t.s]) return 'ba:' + t.s; const l = bgTl(t); return m ? 'hoc:cs:' + m[1] : k ? 'hoc:kh:' + k : l ? 'hoc:tl:' + (l.find(n => !get('nhap', 'x:tl:' + n)) || l[0]) : t.g; };
const bgTl = t => { const m = /^g:tl:l(\d)(~\d)?$/.exec(t.id); return m && [[1], [5, 6, 3], [2, 4, 7], [9], [8, 10]][m[1]]; };
const taskHTML = (t, p = 'a') => {
  const on = !!get('plan', t.id), id = esc(t.id);
  if (p === 'a' && UI.edit) return `<div class="task ed"><input type="text" maxlength="300" data-a="ed" data-f="t" data-k="${id}" aria-label="Nội dung việc" value="${esc(t.t)}"><input type="date" data-a="ed" data-f="d" data-k="${id}" aria-label="Ngày học" value="${esc(t.d)}"><input type="time" data-a="ed" data-f="a" data-k="${id}" aria-label="Giờ bắt đầu" value="${t.a != null ? ti(t.a) : ''}"><label class="mn"><input type="number" min="5" max="600" step="5" data-a="ed" data-f="h" data-k="${id}" aria-label="Số phút" value="${Math.round(t.h * 60)}"> phút</label><button data-a="del" data-k="${id}">Xóa</button></div>`;
  return `<div class="task"><input type="checkbox" id="${p}-${id}" data-a="tick" data-k="${id}" ${on ? 'checked' : ''}><label for="${p}-${id}">${t.a != null && p !== 'c' ? `<b class="gio">${hm(t.a)}</b>` : ''}<i class="cham m-${SUB[t.s] ? t.s : 'x'}"></i><span class="nd"><span class="${on ? 'done' : ''}">${esc(t.t)}</span><small>${p === 'c' && t.d ? dm(t.d) + ' · ' : ''}${SUB[t.s] ? SUB[t.s].s + ' · ' : ''}${bgTl(t) ? 'bài giảng ' + bgTl(t).join(', ') + ' · ' : ''}${hrs(t.h)}${t.a != null && p !== 'c' ? ', xong lúc ' + hm(het(t)) : ''}</small></span></label>${gOf(t) ? `<button data-a="go" data-go="${esc(gOf(t))}">Mở</button>` : ''}</div>`;
};
function vLich() {
  if (UI.wait) { app.innerHTML = '<p class="in load">Đang tải lộ trình của bạn…</p>'; return; }
  if (!ORDER.length || UI.form) return vForm();
  const O = get('cfg', 'o'), N = now(), nx = ORDER.find(s => left(SUB[s].d) >= 0); MOC = moment();
  const cd = ORDER.map(s => {
    const n = left(SUB[s].d), [a, b, t] = prog(s), x = SUB[s];
    return `<div class="m-${s} ${s === nx ? 'next' : ''}"><span class="tile">${T.i[s]}</span><div><h2>${x.s}</h2><p>${WD[day(x.d).getDay()]}, ${dm(x.d)}${O.gio?.[s] != null ? ' lúc ' + hm(O.gio[s]) : ''} · ${x.f.split(',')[0]}</p></div><b>${n > 0 ? `${n}<small>ngày</small>` : `<small>${n ? 'Đã thi' : 'Hôm nay'}</small>`}</b><div class="bar"><i style="width:${a / b * 100}%"></i></div><p class="pt">${t}</p></div>`;
  }).join('');
  const T0 = PLAN.find(p => left(p[0]) >= 0 && p[1].length), n = T0 ? left(T0[0]) : 0, lt = lo(), nt = keTiep(), xep = TASKS.filter(t => !t.d && !get('plan', t.id) && conThi(t));
  const daX = TASKS.filter(t => t.id.startsWith('g:') && SUB[t.s] && get('plan', t.id) && conThi(t));
  /* phần lý thuyết đã tick từ hôm trước nhưng chưa nghe hết bài giảng: hỏi lại ngay đầu trang */
  const ngo = daX.filter(t => { const m = /^g:(kh|tl|cs):[lh](\d+)(~\d+)?$/.exec(t.id); if (!m || tickDay(t.id) >= N.d || (UI.daHoc || []).includes(t.id)) return false; const l = m[1] === 'cs' ? [+m[2]] : m[1] === 'tl' ? bgTl(t) : KC.kh[+m[2] + 1]; return !!l && !l.every(n => bx(m[1], n)); });
  const logs = Object.entries(ST.log).filter(e => e[1][0]).sort((a, b) => b[0] - a[0]).slice(0, 5);
  const nn = nx ? left(SUB[nx].d) : -1, td = T0 ? T0[1] : [], dn = td.filter(t => get('plan', t.id)).length;
  const luc = !nt ? '' : nt.a == null ? (nt.d === N.d ? 'Hôm nay' : left(nt.d) === 1 ? 'Ngày mai' : 'Ngày ' + dm(nt.d)) : nt.d === N.d ? nt.a <= N.m ? `Đang tới giờ, học đến ${hm(het(nt))}` : `Lúc ${hm(nt.a)} hôm nay` : `${left(nt.d) === 1 ? 'Ngày mai' : 'Ngày ' + dm(nt.d)} lúc ${hm(nt.a)}`;
  const doi = lt.length && O.ban && UI.bq !== iso(today()) + lt.length ? shiftLate(O, TASKS, lt, N) : null, d0 = doi?.ok.slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.a - b.a)[0];
  const rR = T0 && (O.rn || []).find(x => x.d === T0[0]), bn = T0 ? [...(rR ? [] : O.ban?.[day(T0[0]).getDay()] || []), ...(O.bng || []).filter(x => x.d === T0[0]).map(x => [x.a, x.b, x.t])].map(([a, b, t]) => ({a, h: `<div class="bn"><b class="gio">${hm(a)}</b><span>${esc(t || 'Bận')}, đến ${b === 1440 ? '24:00' : hm(b)}</span></div>`})) : [];
  const ngay = T0 ? T0[1].some(t => t.a != null) ? [...T0[1].map(t => ({a: t.a ?? -1, h: taskHTML(t, 'b')})), ...bn].sort((x, y) => x.a - y.a).map(x => x.h).join('') : T0[1].map(t => taskHTML(t, 'b')).join('') : '<p>Chúc bạn nghỉ ngơi thật tốt.</p>';
  const g0 = new Date().getHours(), buoi = g0 < 11 ? 'buổi sáng' : g0 < 14 ? 'buổi trưa' : g0 < 18 ? 'buổi chiều' : 'buổi tối', pc = td.length ? Math.round(dn / td.length * 100) : 0, tong = td.reduce((a, t) => a + t.h, 0), xong = td.filter(t => get('plan', t.id)).reduce((a, t) => a + t.h, 0);
  app.innerHTML = `<div class="in pad home">${banner()}<div class="chao"><div><h1>Chào ${buoi}${ME?.displayName ? ', ' + esc(ME.displayName.split(' ').pop()) : ''}! ${T.sao}</h1><p>${nx ? nn ? `Còn <b>${nn} ngày</b> tới buổi thi ${SUB[nx].s}. Từng chút một là được.` : `Hôm nay thi ${SUB[nx].s}. Bình tĩnh và tự tin nhé.` : 'Bạn đã thi xong hết rồi. Nghỉ ngơi thật tốt nhé.'}</p></div>${T.may}</div>
  ${UI.bao ? `<p class="nhac ok" role="status">${esc(UI.bao)}</p>` : ''}
  ${nx && nn === 0 && !(O.gio?.[nx] <= N.m) ? `<section class="nhac"><p><b>Hôm nay thi ${SUB[nx].s}${O.gio?.[nx] != null ? ' lúc ' + hm(O.gio[nx]) : ''}.</b> Chỉ đọc lại những gì đã học.</p><button class="pri" data-a="go" data-go="ba:${nx}">Mở trang 30 phút trước giờ thi</button></section>` : ''}
  ${ngo.length ? `<section class="nhac ngo"><h2>Bạn đã học ${ngo.length > 1 ? 'các phần' : 'phần'} này chưa?</h2><p>Web đang ghi là đã xong nên không xếp vào lịch, nhưng bạn chưa nghe hết bài giảng của phần này.</p>${ngo.map(t => `<div class="dax"><span><b>${esc(t.t)}</b><small>${SUB[t.s].s} · tick ngày ${dm(tickDay(t.id))}</small></span><span class="row"><button class="pri" data-a="chua" data-k="${esc(t.id)}">Chưa học, xếp lại lịch</button><button data-a="dahoc" data-k="${esc(t.id)}">Đã học rồi</button></span></div>`).join('')}</section>` : ''}
  ${nx && !UI.rn ? trongHTML() : ''}
  ${UI.rn && nx ? rnHTML() : ''}
  ${!O.ban && nx && !UI.rn ? '<section class="nhac"><p><b>Lịch của bạn chưa có giờ cụ thể.</b> Cho web biết giờ bận trong tuần để xếp từng việc vào lúc bạn rảnh.</p><div class="row"><button class="pri" data-a="form">Chọn giờ bận</button></div></section>' : ''}
  ${doi && !UI.rn ? `<section class="nhac"><p><b>Bạn lỡ ${lt.length} việc${lt.every(t => t.d === N.d) ? ' hôm nay' : ''}.</b> ${d0 ? `Xếp lại từ ${hm(d0.a)} ${d0.d === N.d ? 'hôm nay' : left(d0.d) === 1 ? 'ngày mai' : 'ngày ' + dm(d0.d)}?${doi.con.length ? ` Có ${doi.con.length} việc không còn chỗ trống.` : ''}` : 'Các khoảng trống đã hết, nên xếp lại cả lịch.'}</p><div class="row">${d0 ? '<button class="pri" data-a="doilo">Xếp lại việc bị lỡ</button>' : ''}<button ${d0 ? '' : 'class="pri" '}data-a="redo-plan">Xếp lại cả lịch</button><button class="txt" data-a="boqua">Bỏ qua</button></div></section>` : ''}
  <div class="h1r"><section class="card bay"><div><p class="nhan">Bây giờ học gì</p>${nt ? `<h2>${esc(nt.t)}</h2><p><b>${luc}</b>, ${hrs(nt.h)}. ${viSao(nt)}</p><div class="row">${gOf(nt) ? `<button class="pri" data-a="go" data-go="${esc(gOf(nt))}">Học tiếp</button>` : ''}<button data-a="tolich">Xem cả lịch</button></div>` : `<h2>${nx ? 'Đã hết việc trong lịch' : 'Nghỉ ngơi thật tốt nhé'}</h2><div class="row"><button data-a="tolich">Xem cả lịch</button></div>`}</div>${T.hoc}</section>
  <section class="card vong"><h2>${n === 0 ? 'Hôm nay' : T0 ? 'Ngày ' + dm(T0[0]) : 'Hôm nay'}</h2><div class="ring" id="ring" style="--p:${pc}"><b id="hpb">${pc}%</b></div><p><span id="hpt">${dn}/${td.length} việc</span><small id="hph">${hrs(xong)} trên ${hrs(tong)}</small></p></section>
  <section class="card tam"><span class="tai"></span><span class="tai"></span>${T.mat}<h2>Hẹn giờ tập trung</h2><b id="tmr" role="timer">25:00</b><div class="row"><button class="pri" data-a="tmgo" id="tmgo">Bắt đầu</button><select id="tml" aria-label="Thời lượng">${[[25, '25 phút'], [45, '45 phút'], [5, 'Nghỉ 5 phút'], [10, 'Nghỉ 10 phút']].map(([v, t]) => `<option value="${v}" ${v === (UI.tm?.len || 25) ? 'selected' : ''}>${t}</option>`).join('')}</select></div><p class="sm mut" id="tms" role="status"></p></section></div>
  <div class="two"><section class="card kh"><div class="row sp"><h2>${!T0 ? 'Đã xong lịch ôn' : n === 0 ? 'Kế hoạch hôm nay' : n === 1 ? 'Kế hoạch ngày mai' : 'Kế hoạch ngày ' + dm(T0[0])}</h2>${T.no}</div>${nx ? `<p class="rnl">${rR ? `Giờ học riêng ngày này: ${hm(rR.a)}–${rR.b === 1440 ? '24:00' : hm(rR.b)}. ` : ''}<button class="txt" data-a="rn">${rR ? 'Đổi' : 'Hôm nay rảnh hoặc bận khác mọi khi?'}</button>${O.ban ? ' <button class="txt" data-a="redo-plan">Xếp lại lịch</button>' : ''}</p>` : ''}${ngay}
  ${lt.filter(t => t.d < N.d).length ? `<details class="tl"><summary><span></span><span>Việc bị lỡ từ hôm trước (${lt.filter(t => t.d < N.d).length})</span></summary>${lt.filter(t => t.d < N.d).map(t => taskHTML(t, 'c')).join('')}</details>` : ''}
  ${daX.length ? `<details class="tl"><summary><span></span><span>Việc web đang ghi là đã xong (${daX.length})</span></summary><p class="sm mut">Việc nào thật ra chưa học thì bấm "Chưa học", web sẽ xếp lại lịch.</p>${daX.map(t => `<div class="dax"><span>${esc(t.t)}<small>${SUB[t.s].s} · tick ngày ${dm(tickDay(t.id))}</small></span><button data-a="chua" data-k="${esc(t.id)}" aria-label="Chưa học: ${esc(t.t)}">Chưa học</button></div>`).join('')}</details>` : ''}
  ${xep.length ? `<h3>Chưa có chỗ trong lịch (${xep.length} việc, ${hrs(xep.reduce((a, t) => a + t.h, 0))})</h3><p class="sm mut">Giờ rảnh không đủ cho các việc này. Tăng giờ học, bớt giờ bận, hoặc bấm "Sửa từng việc" để tự chọn ngày.</p><details class="tl"><summary><span></span><span>Xem các việc này</span></summary>${xep.map(t => taskHTML(t, 'c')).join('')}</details><button data-a="form" style="margin-top:12px">Tìm thêm chỗ</button>` : ''}</section>
  <div class="side"><section class="card cd"><h2 class="hd">Lịch thi và tiến độ</h2>${cd}<button class="txt" data-a="go" data-go="tiendo">Xem điểm yếu và mức sẵn sàng</button></section>
  <section class="card chu"><h2>Cần chú ý</h2>${T.tho}
  ${(x => x ? `<div class="stat"><b>10</b><span>thẻ nhớ ${SUB[x].s}, hợp lúc chỉ rảnh 5 đến 10 phút<br><button class="txt" data-a="go" data-go="the:${x}">Lật 10 thẻ</button></span></div>` : '')(ORDER.find(x => D.the[x] && left(SUB[x].d) >= 0))}
  ${['kh', 'tl'].filter(s => ORDER.includes(s)).map(s => `<div class="stat"><b>${denHan(s).length}</b><span>câu ${SUB[s].s} cần ôn lại hôm nay<br><button class="txt" data-a="go" data-go="thong:${s}">Luyện thông minh</button></span></div>`).join('')}
  ${logs.length ? `<h3>Lượt thi gần đây</h3>${logs.map(([k, [v]]) => { const t = new Date(+k); return `<p class="sm">${t.getDate()}/${t.getMonth() + 1} · ${esc(v.t)}: <b>${+v.r}/${+v.n}</b></p>`; }).join('')}` : ''}</section>
  <section class="card giay">${T.kep}<h2><label for="gchu">Ghi chú nhanh</label></h2><textarea id="gchu" maxlength="2000" placeholder="Chỗ chưa hiểu, câu cần hỏi lại giảng viên…">${esc(get('nhap', 'gchu') || '')}</textarea></section></div></div>
  <section class="card" id="ca-lich"><div class="row sp"><h2>Cả đợt thi</h2><div class="row"><button data-a="edit" aria-pressed="${!!UI.edit}">${UI.edit ? 'Xong' : 'Sửa từng việc'}</button><button data-a="form">Đổi giờ bận, ngày thi</button></div></div>
  ${TASKS.some(t => t.a != null && t.d >= N.d) ? `<details class="tl"><summary><span></span><span>Nhắc học bằng lịch điện thoại</span></summary><div class="body"><p>Tải tệp lịch rồi mở trên điện thoại. Mỗi việc được nhắc trước 10 phút, và 21:00 mỗi ngày có một lời nhắc kiểm tra việc trong ngày.</p><ul><li><b>iPhone:</b> mở tệp vừa tải, chọn thêm tất cả vào Lịch. Nên tạo một lịch riêng tên "Ôn thi" để sau này dễ xóa.</li><li><b>Android hoặc Google Lịch:</b> mở calendar.google.com trên máy tính, vào Cài đặt, mục Nhập và xuất, rồi chọn tệp này.</li></ul><p class="sm mut">Lịch điện thoại không biết bạn đã học xong hay chưa. Khi đổi kế hoạch, hãy xóa các sự kiện cũ rồi tải lại. Một số ứng dụng, như Google Lịch, có thể dùng giờ nhắc mặc định của bạn thay cho 10 phút.</p><div class="row"><button class="pri" data-a="ics">Tải tệp lịch</button><button data-a="go" data-go="tiendo">Cài đặt nhắc học</button></div></div></details>` : ''}
  ${UI.edit ? `<form id="add" class="task ed"><input type="text" id="at" maxlength="300" placeholder="Thêm việc của bạn" aria-label="Việc mới" required><input type="date" id="ad" aria-label="Ngày học" value="${T0 ? T0[0] : iso(today())}" required><input type="time" id="aa" aria-label="Giờ bắt đầu"><label class="mn"><input type="number" id="ah" min="5" max="600" step="5" value="30" aria-label="Số phút"> phút</label><button class="pri">Thêm</button></form>${xep.length ? `<h3>Chưa có chỗ</h3>${xep.map(t => taskHTML(t)).join('')}` : ''}` : ''}${[...PLAN, ...trongNgay().map(d => [d, null])].sort((x, y) => x[0] < y[0] ? -1 : 1).map(([d, l]) => { if (!l) return `<div class="day trong"><b>${dm(d)}</b><span>${WD[day(d).getDay()]}<small>Chưa có giờ học, ${vsTrong(O, day(d).getDay())}</small></span></div>`; const e = ORDER.filter(s => SUB[s].d === d), k = left(d); const dn = l.filter(t => get('plan', t.id)).length; return `<details class="day ${k < 0 ? 'past' : k === 0 ? 'now' : ''}" ${UI.edit && k >= 0 || (T0 && d === T0[0]) ? 'open' : ''}><summary><b>${dm(d)}</b><span>${k === 0 ? 'Hôm nay' : WD[day(d).getDay()]}${l.length ? `<small>${l.length} việc · ${hrs(l.reduce((a, t) => a + t.h, 0))}</small>` : ''}</span>${e.length ? `<em class="ex">Thi ${e.map(s => SUB[s].s).join(', ')}</em>` : l.length ? `<em>${dn}/${l.length}</em>` : ''}</summary><div class="body">${e.map(s => `<p class="exam">Thi ${SUB[s].t}, ${SUB[s].f.toLowerCase()}</p>`).join('')}${l.map(t => taskHTML(t)).join('')}</div></details>`; }).join('')}</section></div>`;
  rnTuan();
}
/* ---------- hẹn giờ tập trung ---------- */
let ACX = null;
const tmLeft = () => { const t = UI.tm || {len: 25, left: 1500}; return t.end ? Math.max(0, (t.end - Date.now()) / 1000) : t.left ?? t.len * 60; };
function veTm() { if (!$('#tmr')) return; const t = UI.tm, x = tmLeft(); $('#tmr').textContent = mmss(x); $('#tmgo').textContent = t?.end ? 'Tạm dừng' : t && t.left < t.len * 60 && t.left > 0 ? 'Chạy tiếp' : 'Bắt đầu'; $('#tms').textContent = t?.xong || ''; }
const TEN = document.title;
setInterval(() => {
  const t = UI.tm; if (!t?.end) return; const x = tmLeft();
  if (x <= 0) { const nghi = t.len <= 10; UI.tm = {len: t.len, left: t.len * 60, xong: nghi ? 'Hết giờ nghỉ, học tiếp thôi.' : 'Xong một phiên rồi. Đứng dậy nghỉ vài phút nhé.'}; saveUI(); document.title = nghi ? 'Hết giờ nghỉ!' : 'Hết phiên học!'; try { [0, .25, .5].forEach(d => { const o = ACX.createOscillator(), g = ACX.createGain(); o.frequency.value = 660; g.gain.value = .08; o.connect(g).connect(ACX.destination); o.start(ACX.currentTime + d); o.stop(ACX.currentTime + d + .15); }); } catch {} }
  else document.title = mmss(x) + ' · ' + TEN;
  veTm();
}, 500);
/* ---------- tệp lịch .ics ---------- */
function icsText() {
  const O = get('cfg', 'o'), N = now(), z = n => String(n).padStart(2, '0'), u = (d, m) => { const t = day(d); t.setMinutes(m); return t.toISOString().replace(/[-:]|\.\d+/g, ''); }, x = s => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'), web = location.origin + location.pathname;
  const gap = l => { const o = []; let c = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { o.push(c); c = ' '; n = 1; } c += ch; n += b; } return [...o, c].join('\r\n'); };
  const st = new Date().toISOString().replace(/[-:]|\.\d+/g, ''), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//On thi cuoi ky//VI', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Ôn thi'];
  const ev = (id, a, b, t, moTa, url, nhac, them = []) => L.push('BEGIN:VEVENT', `UID:${id.replace(/[^\w]/g, '-')}@on-thi`, 'DTSTAMP:' + st, 'DTSTART:' + a, 'DTEND:' + b, 'SUMMARY:' + x(t), 'DESCRIPTION:' + x(moTa), 'URL:' + url, ...them, ...nhac.flatMap(n => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + x(t), 'TRIGGER:' + n, 'END:VALARM']), 'END:VEVENT');
  TASKS.filter(t => t.d && t.a != null && !get('plan', t.id) && conThi(t) && (t.d > N.d || (t.d === N.d && t.a > N.m))).forEach(t => { const l = t.g ? `${web}#mo/${gOf(t)}` : web; ev(t.id, u(t.d, t.a), u(t.d, het(t)), (SUB[t.s] ? SUB[t.s].s + ': ' : '') + t.t, 'Mở bài: ' + l, l, ['-PT10M']); });
  const E = ORDER.filter(s => left(SUB[s].d) >= 0); E.forEach(s => { const g = O.gio?.[s]; if (g != null) ev('thi-' + s, u(SUB[s].d, g), u(SUB[s].d, g + 90), 'THI ' + SUB[s].t, SUB[s].f, web, ['-P1D', '-PT1H30M']); });
  /* mỗi ngày tới hôm trước buổi thi cuối */
  if (E.length) for (let d = N.m < 1260 ? N.d : addDay(N.d, 1); d < SUB[E[E.length - 1]].d; d = addDay(d, 1)) ev('kiem-tra-' + d, u(d, 1260), u(d, 1265), 'Kiểm tra việc ôn hôm nay', 'Mở web, tick việc đã xong và xếp lại việc bị lỡ: ' + web, web, ['PT0M']);
  return [...L, 'END:VCALENDAR'].map(gap).join('\r\n') + '\r\n';
}
function taiIcs() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([icsText()], {type: 'text/calendar;charset=utf-8'})); a.download = 'lich-on-thi.ics'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
/* link trong lịch điện thoại, dạng #mo/tn:tl:6, mở thẳng bài cần học */
function readMo() { const m = /^#mo\/([\w:]+)$/.exec(decodeURIComponent(location.hash)); if (!m) return false; MO = m[1]; history.replaceState(null, '', '#lich'); openMo(); return true; }
function openMo() { const g = MO, [a, b] = g.split(':'); if (!FB && window.FIREBASE_CONFIG) setTimeout(() => { MO = ''; }, 8000); else MO = ''; if (!g) return; if (a === 'ranh') { const m = Math.min(1410, Math.max(0, +b || 0)); moRn(m); return nav('lich'); } if (UI.quiz && !UI.quiz.done && UI.quiz.mode === 'thi') return nav('trac-nghiem'); if (!({on: 1, bai: 1, mau: 1, hoc: 1, tn: 1, sai: 1, de: 1, thong: 1, the: 1, ba: 1, cd: 1, kt: 1, tiendo: 1, tiep: 1, lich: 1})[a] || (a !== 'bai' && a !== 'mau' && a !== 'de' && a !== 'tiendo' && a !== 'tiep' && a !== 'lich' && !SUB[b])) return render(); go(g); }
function go(g) {
  const [a, b, c, e] = g.split(':');
  if (a === 'tiep') { const k = keTiep(), h = k && k.d === now().d && gOf(k); if (h && h !== 'tiep') return go(h); nav('lich'); }
  if (a === 'vd') learn(+b);
  if (a === 'gap') nav('hoc-gap');
  if (a === 'cau') { UI.hoc = +b; nav('van-dap'); }
  if (a === 'boc') { UI.hoc = 0; UI.scope = b === 'yeu' ? 'yeu' : 'all'; doDraw(); nav('van-dap'); }
  if (a === 'the') startThe(b); if (a === 'kt') kiemBai(b, +c);
  if (a === 'ba' && BG[b]) { UI.the = null; UI.ba = b; nav('on-nhanh'); } if (a === 'tiendo') nav('tien-do'); if (a === 'lich') nav('lich'); if (a === 'tn0') nav('trac-nghiem');
  if (a === 'on') { UI.the = null; UI.ba = null; UI.on = b; UI.onI = +(c || 0); nav('on-nhanh'); }
  if (a === 'hoc') { UI.bai = BG[b] && c ? `${b}:${c}` : ''; UI.hs = b; hGo = e ? +e : null; hTam = false; nav('hoc'); }
  if (a === 'mau') { UI.es = +b; UI.tab = 'mau'; UI.ban9 = false; UI.cham = false; UI.wend = 0; return nav('tu-luan'); }
  if (a === 'bai') { UI.es = +b; UI.tab = tabMo(+b); UI.cham = false; UI.wend = 0; nav('tu-luan'); }
  if (a === 'tn') startChapter(b, +c);
  if (a === 'sai') wrong(b).length ? startQuiz(b, shuffle(wrong(b)).slice(0, 50), 'Câu từng sai, ' + SUB[b].s, 'luyen') : thong(b);
  if (a === 'thong') thong(b);
  if (a === 'cd') startNhom(b, D[b].q.filter(x => D.ly[b][x.n][0] === +c), `Bài ${c}, ${SUB[b].s}`, 'luyen');
  if (a === 'kn') { const l = b === 'yeu' ? yeuKn() : [+b]; if (l.length) startKn(l); }
  if (a === 'de') b === 'tl' || b === 'kh' ? mock(b) : startQuiz('kh', D.kh.exams[+b], 'Đề thi thử số ' + (+b + 1), 'thi');
}

/* ---------- VẤN ĐÁP ---------- */
let clock = 0;
function doDraw() {
  let p = allXh(); const s = UI.scope || 'all';
  if (s === 'yeu') p = p.filter(q => !q.old && get('xh', q.n) !== 2); else if (s === 'all') p = p.filter(q => !q.old); else if (s !== 'all') p = D.xh.clusters.find(x => x.n === +s)?.qs || p;
  /* Đề thi: 1 câu lý thuyết và 1 câu tình huống. Nếu chỉ chọn một cụm thì câu còn lại bốc từ toàn bộ. */
  const one = (th, all) => shuffle(p.filter(q => !!q.lt === th).length || s === 'yeu' ? p.filter(q => !!q.lt === th) : all).slice(0, 1);
  UI.draw = {v: 3, q: [...one(false, ltXh()), ...one(true, dc())].map(q => q.n), i: 0, hint: false, ans: false, end: 0}; saveUI();
}
function learn(c) { const k = D.xh.clusters.find(x => x.n === c); if (!k) return nav('van-dap'); UI.hoc = (k.qs.find(q => get('xh', q.n) !== 2) || k.qs[0]).n; nav('van-dap'); }
function vHoc() {
  const all = allXh(), at = all.findIndex(q => q.n === UI.hoc), q = all[at], k = D.xh.clusters.find(c => c.qs.includes(q)), i = k.qs.indexOf(q), nx = all[at + 1], pv = all[at - 1];
  app.innerHTML = `<div class="in pad study"><div class="row sp"><button class="pri" data-a="hoc" data-n="0">Về trang bốc thăm</button><span class="mut">Câu ${i + 1}/${k.qs.length} của ${ck(k).toLowerCase()}</span></div>
  <div class="dots" role="group" aria-label="Các câu trong cụm">${k.qs.map(x => `<button data-a="hoc" data-n="${x.n}" class="${get('xh', x.n) == null ? '' : 'r' + get('xh', x.n)}" ${x === q ? 'aria-current="true"' : ''} aria-label="${nm(x)}">${x.n > 200 ? x.n - 200 : x.lt ? x.n - 100 : x.n}</button>`).join('')}</div>
  <article class="card"><p class="kick">${ck(k)}. ${esc(k.name)}</p><h1>${esc(q.t)}</h1>${de(q)}${q.tag ? `<p class="sm mut">Phần này ${esc(q.tag.replace('phần lớn', 'phần lớn là'))}, nên đối chiếu vở ghi.</p>` : ''}${tools()}${doc(q.b)}</article>
  <div class="dock"><div>${rateBtns('xh', q.n)}</div><div class="row"><button data-a="hoc" data-n="${pv?.n || 0}" ${pv ? '' : 'disabled'}>Câu trước</button><button class="pri" data-a="hoc" data-n="${nx?.n || 0}">${!nx ? 'Xong' : i === k.qs.length - 1 ? 'Sang ' + ck(D.xh.clusters.find(c => c.qs.includes(nx))).toLowerCase() : 'Câu sau'}</button></div></div></div>`;
}
function vVan() {
  if (UI.hoc && allXh().some(q => q.n === UI.hoc)) return vHoc();
  const c = [0, 0, 0, 0]; allXh().forEach(q => c[get('xh', q.n) ?? 3]++);
  const dr = UI.draw, by = n => allXh().find(q => q.n === n), cur = dr?.q.length ? by(dr.q[dr.i]) : null;
  app.innerHTML = `<div class="in gap-w">${banner()}</div><section class="draw"><div class="in"><div class="row sp"><h1>Bốc thăm vấn đáp</h1><div class="row"><label for="scope">Bốc từ</label><select id="scope"><option value="all">Tất cả</option><option value="yeu">Câu chưa thuộc</option>${D.xh.clusters.map(k => `<option value="${k.n}">${ck(k)}: ${esc(k.name)}</option>`).join('')}</select></div></div>
  <div class="slips">${dr ? dr.q.map((n, i) => `<button class="slip ${i === dr.i ? 'on' : ''}" data-a="slip" data-i="${i}" aria-pressed="false"><small>${n > 100 ? 'Tình huống, 2 câu hỏi' : 'Lý thuyết'}</small><b>${sh(n)}</b><span>${esc(by(n).t)}</span><em>${get('xh', n) == null ? 'Bấm để trả lời câu này' : 'Lần trước: ' + RATE[get('xh', n)]}</em></button>`).join('') || '<p>Không còn câu nào trong nhóm này. Hãy chọn nhóm khác.</p>' : ['Lý thuyết', 'Tình huống'].map(x => `<button class="slip fold" data-a="draw" aria-label="Bốc thăm"><b>?</b><span>${x}</span></button>`).join('')}</div>
  <div class="row"><button class="yel" data-a="draw">${dr ? 'Bốc lượt mới' : 'Bốc 2 câu'}</button>${dr ? `<button data-a="clock" class="yel">${dr.end ? 'Dừng giờ' : 'Bấm giờ 15 phút'}</button><span class="clock" id="clock">${dr.end ? '' : '15:00'}</span>` : '<span class="mut">Đề gồm 1 câu lý thuyết và 1 câu tình huống.</span>'}<button class="txt" data-a="go" data-go="on:xh:${D.xh.clusters.length + 1}">Cách trả lời câu tình huống</button></div></div></section>
  ${cur ? `<section class="in ans" id="ans"><h2>${nm(cur)}. ${esc(cur.t)}</h2>${de(cur)}<div class="row"><button data-a="hint" aria-pressed="${dr.hint}">${cur.lt ? 'Gợi ý lý thuyết và các ý' : 'Gợi ý tên các ý'}</button><button data-a="ans" aria-pressed="${dr.ans}">Đáp án đầy đủ</button></div>${dr.hint ? `<ul class="hint">${cur.hint.map(h => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}${dr.ans ? `<div style="margin-top:16px">${doc(cur.b)}</div>` : ''}<p style="margin:18px 0 8px">Bạn trả lời được đến đâu?</p>${rateBtns('xh', cur.n)}</section>` : ''}
  <section class="in pad">${[[0, 'Câu lý thuyết', 'Trả lời theo 3 bước: khái niệm, các ý chính, ví dụ ở Việt Nam.'], [1, 'Câu tình huống theo dạng đề của cô', TQ], [2, 'Bài tập thêm: nhận diện lý thuyết', 'Tình huống ngắn không có số liệu, dùng để nhớ 32 lý thuyết. Không nằm trong phần bốc thăm, học sau nếu còn thời gian.']].map(([th, h, note]) => `<h2>${h} (${[ltXh(), dc(), thXh().filter(q => q.old)][th].length})</h2><p class="mut">${note}</p><div class="cards">${D.xh.clusters.filter(k => (k.old ? 2 : k.th ? 1 : 0) === th).map(k => { const n = k.qs.filter(q => get('xh', q.n) === 2).length; return `<button class="card cl" data-a="learn" data-c="${k.n}"><span class="tile">${T.i.sach}</span><b>${ck(k)}</b><span>${esc(k.name)}</span><small>${n}/${k.qs.length} câu đã thuộc</small><span class="bar"><i style="width:${n / k.qs.length * 100}%"></i></span></button>`; }).join('')}</div>`).join('')}</section>
  <section class="in" style="padding-bottom:40px"><div class="card"><div class="row sp"><h2 style="margin:0">Tất cả ${ltXh().length} câu lý thuyết, ${dc().length} tình huống, ${thXh().length - dc().length} bài tập</h2><input id="find" type="search" placeholder="Tìm câu, ví dụ: Durkheim" aria-label="Tìm câu hỏi" value="${esc(UI.find || '')}"></div><p class="mut" id="cnt">${c[2]} thuộc · ${c[1]} tạm · ${c[0]} chưa · ${c[3]} chưa học</p><div id="list"></div></div></section>`;
  $('#scope').value = UI.scope || 'all'; list(); tickClock();
}
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
function list() {
  const f = plain(UI.find || '').trim();
  $('#list').innerHTML = D.xh.clusters.map(k => { const q = k.qs.filter(x => !f || plain(nm(x) + ' ' + x.t + ' ' + k.name + ' ' + (x.lt || '')).includes(f)); return q.length ? `<div class="clu" id="cum${k.n}"><h3>${ck(k)}. ${esc(k.name)}</h3>${k.note && !f ? `<p class="sm mut">${k.note}</p>` : ''}${q.map(x => `<details data-q="${x.n}"><summary><b>${sh(x.n)}</b><span>${esc(x.t)}</span>${tag('xh', x.n)}</summary></details>`).join('')}</div>` : ''; }).join('') || '<p style="padding:24px 0">Không có câu nào khớp.</p>';
}
function tickClock() {
  clearInterval(clock);
  const f = () => {
    const e = $('#clock'), d = $('#qclock'), w = $('#wclock');
    if (e && UI.draw?.end) { const s = (UI.draw.end - Date.now()) / 1000; e.textContent = s > 0 ? mmss(s) : 'Hết giờ'; e.classList.toggle('low', s < 60); }
    if (w && UI.wend) { const s = (UI.wend - Date.now()) / 1000; w.textContent = s > 0 ? mmss(s) : 'Hết giờ'; w.classList.toggle('low', s < (UI.tab === 'nho' ? 60 : 300)); }
    if (d && UI.quiz?.end && !UI.quiz.done) { const s = (UI.quiz.end - Date.now()) / 1000; d.textContent = mmss(s); d.classList.toggle('low', s < 300); if (s <= 0) finish(); }
  };
  f(); clock = setInterval(f, 500);
}

/* ---------- TRẮC NGHIỆM: luyện thông minh, hẹn ngày ôn lại ---------- */
/* mỗi câu: r đúng, w sai, l lần cuối, st mức nhớ (0 phải ôn lại, 1 vừa nhớ lại, 2 chắc), d ngày hẹn ôn, h ngày đổi mức, g vì đoán */
const cong = k => { const n = today(); n.setDate(n.getDate() + k); return iso(n); };
const hen = (s, k) => { const d = cong(k), x = cong(Math.max(1, left(SUB[s].d) - 1)); return d < x ? d : x; };
const wrong = s => D[s].q.filter(q => get(s, q.n)?.l === 0).map(q => q.n);
const vung = (s, n) => { const x = get(s, n); return !!x && x.l === 1 && x.st !== 0; };
const denHan = s => { const t = iso(today()); return D[s].q.map(q => q.n).filter(n => { const x = get(s, n); return x && (x.d ? x.d <= t : x.l === 0); }).sort((a, b) => get(s, a).l - get(s, b).l || ((get(s, a).d || '') < (get(s, b).d || '') ? -1 : 1)); };
function mark(s, n, ok, doan) {
  const o = get(s, n) || {r: 0, w: 0}, t = iso(today()), x = {r: o.r + (ok && !doan ? 1 : 0), w: o.w + (ok ? 0 : 1), l: ok ? 1 : 0, h: t};
  if (!ok || doan) { x.st = 0; x.d = hen(s, 1); if (doan) x.g = 1; }
  else if (o.h === t) { x.st = o.st; x.d = o.d; if (o.g) x.g = 1; } /* đúng lại ngay trong ngày thì vẫn hẹn hôm sau */
  else if (o.st === 1 || (o.l !== 0 && o.st == null)) x.st = 2;
  else if (o.st === 2) x.st = 2;
  else { x.st = 1; x.d = hen(s, 3); }
  put(s, n, x);
}
const nhom = (s, n) => s === 'kh' ? D.ly.kh[n][0] : qOf(s, n).c, tenNhom = (s, g) => s === 'kh' ? D.ly.bai[g - 1] : D.tl.ch[g].replace(/^Bộ 3\.\d\. /, '');
function startQuiz(s, ids, t, mode) {
  if (!ids.length) return;
  UI.quiz = {s, ids: [...ids], t, mode, ord: ids.map(n => dao(s, n)), ans: ids.map(() => null), rep: [], cd: [], co: [], i: 0, end: mode === 'thi' ? Date.now() + ids.length * 6e4 : 0, done: false}; saveUI(); nav('trac-nghiem');
}
const dao = (s, n) => qOf(s, n).f ? [0, 1, 2, 3] : shuffle([0, 1, 2, 3]);
/* câu cần ôn trước, rồi câu mới, rồi câu đã đúng */
function startNhom(s, q, t, mode) {
  const n = UI.cnt ?? 20, den = new Set(denHan(s)), pr = x => { const r = get(s, x.n); return !r ? 1 : r.l === 0 || den.has(x.n) ? 0 : 2; };
  const ids = q.map(x => [pr(x), x.n]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[1]);
  startQuiz(s, n ? ids.slice(0, n) : ids, t, mode);
}
const startChapter = (s, c) => D[s].ch[c] && startNhom(s, D[s].q.filter(x => x.c === c), D[s].ch[c].split('. ')[0] + ', ' + SUB[s].s, UI.mode || 'luyen');
const soCau = () => UI.cnt || (UI.cnt === 0 ? 40 : 20);
function chia(s) {
  const n = soCau(), a = denHan(s).length, b = D[s].q.filter(q => !get(s, q.n)).length, on = Math.min(a, Math.max(Math.ceil(n * .6), n - b)), moi = Math.min(b, n - on);
  return {a, b, on, moi, cu: Math.min(D[s].q.length - a - b, n - on - moi)};
}
function thong(s) {
  const c = chia(s), on = denHan(s), o2 = new Set(on), G = {};
  /* câu mới: chia đều các phần, khái niệm chưa gặp đi trước */
  const gap = {}; if (s === 'tl') D.tl.kn.forEach((k, i) => k.n.forEach(n => { gap[n] = k.n.filter(m => get('tl', m)).length; }));
  shuffle(D[s].q.filter(q => !get(s, q.n))).sort((x, y) => (gap[x.n] || 0) - (gap[y.n] || 0)).forEach(q => (G[nhom(s, q.n)] ||= []).push(q.n));
  const moi = [], L = shuffle(Object.values(G)); while (moi.length < c.moi) L.forEach(l => l.length && moi.length < c.moi && moi.push(l.shift()));
  const cu = shuffle(D[s].q.map(q => q.n).filter(n => get(s, n) && !o2.has(n))).slice(0, c.cu);
  startQuiz(s, shuffle([...on.slice(0, c.on), ...moi, ...cu]), 'Luyện thông minh, ' + SUB[s].s, 'luyen');
}
function mock(s = 'tl') {
  const q = D[s].q, N = 50, G = {}; let ids = []; q.forEach(x => (G[nhom(s, x.n)] ||= []).push(x.n));
  Object.values(G).forEach(l => ids.push(...shuffle(l).slice(0, Math.round(l.length / q.length * N))));
  const rest = shuffle(q.map(x => x.n).filter(n => !ids.includes(n))); while (ids.length < N) ids.push(rest.pop());
  startQuiz(s, shuffle(ids).slice(0, N), 'Đề ngẫu nhiên 50 câu', 'thi');
}
/* 100 khái niệm Nhân cách: vững khi đúng cả câu định nghĩa và câu ví dụ */
const KN = ['Chưa làm', 'Cần ôn', 'Đang học', 'Vững'];
const knT = i => { const k = D.tl.kn[i], v = D.ly.vd[i], x = k.n.filter(n => get('tl', n)); return !x.length ? 0 : x.some(n => !vung('tl', n)) ? 1 : vung('tl', v) && k.n.some(n => n !== v && vung('tl', n)) ? 3 : 2; };
const yeuKn = () => D.tl.kn.map((_, i) => i).filter(i => knT(i) < 3).sort((a, b) => [2, 0, 1][knT(a)] - [2, 0, 1][knT(b)] || a - b).slice(0, 5);
const startKn = l => startQuiz('tl', l.length > 1 ? shuffle(l.flatMap(i => D.tl.kn[i].n)) : [...D.tl.kn[l[0]].n.filter(n => n !== D.ly.vd[l[0]]), D.ly.vd[l[0]]], l.length > 1 ? `${l.length} khái niệm yếu nhất` : D.tl.kn[l[0]].k, 'luyen');
const gon = t => t.trim().replace(/\.$/, '').toLowerCase(); let KT = null;
/* phương án sai của Bộ 3 là nội dung của một khái niệm khác: chỉ ra khái niệm đó */
function nham(z, q, o) {
  if (z.s !== 'tl' || q.c < 2 || o === q.a) return ''; if (!KT) { KT = {}; D.tl.kn.forEach(k => { for (const f of 'dvk') KT[gon(k[f])] = k; }); }
  const k = KT[gon(q.o[o])]; return k ? `<p class="nham"><b>Chỗ nhầm:</b> ý bạn chọn là của <b>${esc(k.k)}</b>, tức là ${esc(k.d.replace(/\.$/, ''))}.</p>` : '';
}
const thanh = (a, b, n) => `<div class="pb"><i style="width:${a / n * 100}%"></i><u style="width:${b / n * 100}%"></u></div>`;
const baiHTML = (s, B) => B.map((t, i) => { const q = cauBai(s, i + 1), g = q.filter(x => vung(s, x)).length, b = q.filter(x => get(s, x)).length - g; return q.length ? `<div class="ch"><div><b>Bài ${i + 1}. ${esc(t)}</b><div class="sm mut">${g} vững, ${b} cần ôn, trên ${q.length} câu</div></div><button data-a="go" data-go="cd:${s}:${i + 1}" aria-label="Luyện câu hỏi bài ${i + 1}">Luyện</button>${thanh(g, b, q.length)}</div>` : ''; }).join('');
function vTrac() {
  if (UI.quiz) return UI.quiz.done ? vDone() : vQuiz();
  const MN = ['kh', 'tl'], s = MN.includes(UI.ts) ? UI.ts : MN.find(x => ORDER.includes(x) && left(SUB[x].d) >= 0) || 'kh', m = UI.mode || 'luyen', Q = D[s].q, c = chia(s), w = wrong(s), V = Q.filter(q => vung(s, q.n)).length, L = Q.filter(q => get(s, q.n)).length, on = L - V;
  const lg = Object.entries(ST.log).filter(e => e[1][0] && (e[1][0].s ? e[1][0].s === s : /^Đề thi thử/.test(e[1][0].t) === (s === 'kh'))).sort((a, b) => b[0] - a[0]).slice(0, 3);
  const sel = `<select id="cnt-q">${[10, 20, 40, 0].map(v => `<option value="${v}" ${v === (UI.cnt ?? 20) ? 'selected' : ''}>${v || 'Tất cả'}</option>`).join('')}</select>`;
  app.innerHTML = `<div class="in pad"><h1>Trắc nghiệm</h1><div class="tabs" role="group" aria-label="Môn">${MN.map(x => `<button data-a="ts" data-v="${x}" aria-pressed="${x === s}">${SUB[x].s}</button>`).join('')}</div>
  <section class="card tiep"><div><p class="nhan">Luyện thông minh</p><h2>${c.on ? `${c.on} câu cần ôn lại` : ''}${c.on && c.moi ? ', ' : ''}${c.moi ? `${c.moi} câu mới` : ''}${!c.on && !c.moi ? `Ôn lại ${c.cu} câu đã làm` : ''}</h2><p class="mut">Câu sai sẽ quay lại sau vài câu, rồi ngày mai, rồi ba ngày sau. Câu đoán trúng cũng được hỏi lại.</p><div class="row"><button class="pri" data-a="go" data-go="thong:${s}">Bắt đầu luyện</button></div></div>${T.tho}</section>
  <section class="card vt"><div class="row sp"><h2>Mức vững</h2><b class="so-v">${V}/${Q.length}</b></div>${thanh(V, on, Q.length)}<p class="chu-g"><span class="v">Vững ${V}</span><span class="o">Cần ôn lại ${on}</span><span>Chưa làm ${Q.length - L}</span></p>${c.a > c.on ? `<p class="sm mut">Hôm nay có ${c.a} câu đến hạn ôn. Làm thêm lượt nữa nếu còn sức.</p>` : ''}</section>
  <div class="hai"><section class="card"><h2>Thi thử</h2><p class="mut">Mỗi câu 1 phút, chấm ở cuối, có phân tích phần còn yếu.</p><div class="row">${s === 'kh' ? '<button data-a="go" data-go="de:0">Đề thi thử số 1</button><button data-a="go" data-go="de:1">Đề thi thử số 2</button>' : ''}<button data-a="go" data-go="de:${s}">Đề ngẫu nhiên 50 câu</button></div>${lg.length ? `<h3>Lần thi gần đây</h3>${lg.map(([k, [v]]) => { const t = new Date(+k); return `<p class="sm">${t.getDate()}/${t.getMonth() + 1} · ${esc(v.t)}: <b>${+v.r}/${+v.n}</b></p>`; }).join('')}` : ''}</section>
  <section class="card"><h2>Câu từng sai</h2><p class="mut">${w.length ? 'Các câu lần gần nhất bạn trả lời sai.' : 'Hiện không có câu nào đang sai.'}</p><button data-a="go" data-go="sai:${s}" ${w.length ? '' : 'disabled'}>Làm lại câu sai (${w.length})</button></section></div>
  ${s === 'kh' ? `<section class="card"><h2>Luyện theo bài giảng</h2><p class="mut">Nghe xong bài nào thì làm câu hỏi của bài đó.</p>${baiHTML('kh', D.ly.bai)}</section>`
  : `<section class="card"><div class="row sp"><h2>100 khái niệm</h2><b class="so-v">${D.tl.kn.filter((_, i) => knT(i) === 3).length}/100 vững</b></div><p class="mut">Một khái niệm chỉ tính là vững khi bạn đúng cả câu định nghĩa và câu ví dụ. Bấm vào khái niệm để làm 4 câu của nó.</p>${yeuKn().length ? `<button data-a="go" data-go="kn:yeu">Luyện ${yeuKn().length} khái niệm yếu nhất</button>` : ''}
  ${D.tl.ch.slice(2).map((t, g) => { const l = D.tl.kn.map((k, i) => [k, i]).filter(x => x[0].g === g), d = l.filter(x => knT(x[1]) === 3).length; return `<details class="tl" data-kg="${g}" ${UI.kg === g ? 'open' : ''}><summary><span></span><span>${esc(t.replace(/^Bộ 3\.\d\. /, ''))}</span><em>${d}/${l.length}</em></summary><div class="kns">${l.map(([k, i]) => `<button class="kn k${knT(i)}" data-a="go" data-go="kn:${i}"><b>${esc(k.k)}</b><small>${KN[knT(i)]}</small></button>`).join('')}</div></details>`; }).join('')}</section>
  <section class="card"><details class="tl"><summary><span></span><span>Luyện theo bài giảng</span></summary>${baiHTML('tl', D.ly.tb)}</details></section>`}
  <section class="card"><details class="tl bo" ${UI.bo ? 'open' : ''}><summary><span></span><span>Làm theo bộ câu trong tài liệu</span></summary><div class="row set2"><span>Cách làm</span><button data-a="mode" data-v="luyen" aria-pressed="${m === 'luyen'}">Luyện, xem đáp án ngay</button><button data-a="mode" data-v="thi" aria-pressed="${m === 'thi'}">Thi, chấm ở cuối</button></div>
  ${D[s].ch.map((c, i) => { const q = Q.filter(x => x.c === i), g = q.filter(x => vung(s, x.n)).length, b = q.filter(x => get(s, x.n)).length - g; return `<div class="ch"><div><b>${esc(c)}</b><div class="sm mut">${g} vững, ${b} cần ôn, trên ${q.length} câu</div></div><button data-a="chap" data-s="${s}" data-c="${i}" aria-label="Làm ${esc(c)}">Làm</button>${thanh(g, b, q.length)}</div>`; }).join('')}</details></section>
  <div class="row"><label for="cnt-q">Số câu mỗi lượt</label>${sel}</div></div>`;
}
const qOf = (s, n) => D[s].q[n % 1000 - 1];
function vQuiz() {
  const z = UI.quiz, i = z.i, q = qOf(z.s, z.ids[i]), a = z.ans[i], luyen = z.mode === 'luyen', show = luyen && a != null, N = z.ids.length, dn = z.ans.filter(x => x != null).length, rep = z.rep?.[i], x = get(z.s, q.n), cuoi = i === N - 1;
  const hoi = show && a === q.a && !rep && z.cd && z.cd[i] == null, g = D.ly[z.s][z.ids[i]], ng = show && g?.[1] != null && (a !== q.a || z.cd?.[i] === 0);
  app.innerHTML = `<div class="in pad"><div class="quiz"><div class="row sp"><button class="txt" data-a="quit">Thoát</button><span class="mut">${esc(z.t)}</span>${z.end ? '<span class="clock" id="qclock"></span>' : `<b>${i + 1}/${N}</b>`}</div><div class="prog"><i style="width:${dn / N * 100}%"></i></div>
  ${rep ? '<p class="nhan lai">Câu này bạn vừa sai, thử lại nhé</p>' : ''}<p class="qs" id="qs" tabindex="-1">${i + 1}. ${esc(q.s)}</p>
  ${z.ord[i].map((o, k) => `<button class="opt ${show ? (o === q.a ? 'good' : o === a ? 'bad' : '') : o === a ? 'sel' : ''}" data-a="pick" data-o="${o}" ${show ? 'disabled' : ''}><b>${'ABCD'[k]}</b><span>${esc(q.o[o])}</span>${show && o === q.a ? '<i>Đúng</i>' : show && o === a ? '<i>Bạn chọn</i>' : ''}</button>`).join('')}
  ${show ? `<div class="exp" role="status"><b>${a === q.a ? 'Đúng.' : 'Chưa đúng.'}</b> ${q.w ? '<b class="warn">Đáp án trong file khác giáo trình, xem kỹ:</b> ' : ''}${esc(q.e)}${nham(z, q, a)}${a !== q.a ? `<p class="sm mut hl">${x?.w > 1 ? `Bạn đã sai câu này ${x.w} lần. ` : ''}${z.ids.indexOf(q.n, i + 1) > 0 ? 'Câu này sẽ quay lại sau vài câu, rồi ngày mai.' : 'Câu này sẽ được hỏi lại ngày mai.'}</p>` : ''}${ng ? `<button data-a="go" data-go="hoc:${z.s}:${g[0]}:${g[1]}">Nghe lại đoạn giảng, bài ${g[0]}</button>` : ''}</div>` : ''}
  ${hoi ? `<p class="hoi-c" id="hoic"><b>Bạn chắc hay đoán?</b> Câu đoán sẽ được hỏi lại ngày mai.</p><div class="row cd2" id="tiep"><button data-a="doan">Mình đoán</button><button class="pri" data-a="chac">Mình chắc, ${cuoi ? 'xem kết quả' : 'câu sau'}</button></div>${i ? '<button class="txt" data-a="prev">Câu trước</button>' : ''}`
  : `<div class="row sp dh" id="tiep" style="margin-top:16px"><button data-a="prev" ${i ? '' : 'disabled'}>Câu trước</button>${z.mode === 'thi' && z.co ? `<button data-a="co" aria-pressed="${!!z.co[i]}">${z.co[i] ? 'Đã đánh dấu đoán' : 'Đánh dấu đoán'}</button>` : ''}${!cuoi ? `<button class="pri" data-a="next">Câu sau</button>` : `<button class="pri" data-a="end">Xem kết quả</button>`}</div>`}
  ${z.mode === 'thi' ? `<div class="grid">${z.ids.map((_, i) => `<button data-a="jump" data-i="${i}" class="${z.ans[i] != null ? 'has' : ''} ${z.co?.[i] ? 'co' : ''} ${i === z.i ? 'cur' : ''}" aria-label="Câu ${i + 1}${z.ans[i] != null ? ', đã làm' : ''}${z.co?.[i] ? ', đánh dấu đoán' : ''}">${i + 1}${z.co?.[i] ? '?' : ''}</button>`).join('')}</div><div class="row" style="margin-top:18px"><button data-a="end" class="yel">Nộp bài (${dn}/${N} câu đã làm)</button></div><p id="warn" role="status" class="sm"></p>` : '<p class="sm mut kbd" style="margin-top:20px">Trên máy tính: phím A–D để chọn, Enter là chắc và sang câu, phím 0 là đoán.</p>'}</div></div>`;
  tickClock();
}
function pick(o) {
  const z = UI.quiz, i = z.i, n = z.ids[i]; if (z.mode === 'luyen' && z.ans[i] != null) return;
  z.ans[i] = o;
  if (z.mode === 'luyen') {
    const ok = o === qOf(z.s, n).a; mark(z.s, n, ok);
    /* câu sai quay lại sau 3 câu, tối đa 2 lần trong một lượt */
    if (!ok && z.rep && z.ids.filter(x => x === n).length < 3) { const j = Math.min(z.ids.length, i + 4), at = (l, v) => { while (l.length < j) l.push(null); l.splice(j, 0, v); }; at(z.ids, n); at(z.ord, dao(z.s, n)); at(z.ans, null); at(z.rep, 1); at(z.cd, null); }
  }
  saveUI(); vQuiz();
  if (z.mode === 'luyen') $('#tiep')?.scrollIntoView({block: 'nearest'});
}
function step(d) { const z = UI.quiz; z.i = Math.max(0, Math.min(z.ids.length - 1, z.i + d)); saveUI(); vQuiz(); scrollTo(0, 0); $('#qs').focus({preventScroll: true}); }
function chac(c) {
  const z = UI.quiz, i = z.i; if (!z.cd || z.cd[i] != null) return; z.cd[i] = c; if (!c) mark(z.s, z.ids[i], true, true);
  if (i < z.ids.length - 1) step(1); else finish();
}
function finish() {
  const z = UI.quiz; if (z.done) return; z.done = true;
  if (z.mode === 'thi') z.ids.forEach((n, i) => { if (z.ans[i] != null) { const ok = z.ans[i] === qOf(z.s, n).a; mark(z.s, n, ok, ok && !!z.co?.[i]); } });
  const r = z.ids.filter((n, i) => z.ans[i] === qOf(z.s, n).a).length;
  if (z.mode === 'thi') put('log', Date.now(), {t: z.t, r, n: z.ids.length, s: z.s});
  saveUI(); if (route() === 'trac-nghiem') { vDone(); scrollTo(0, 0); }
}
function vDone() {
  const z = UI.quiz, thi = z.mode === 'thi', did = z.ids.map((_, i) => i).filter(i => !z.rep?.[i] && (thi || z.ans[i] != null)), dung = i => z.ans[i] === qOf(z.s, z.ids[i]).a, r = did.filter(dung).length, bad = did.filter(i => !dung(i));
  const p = did.length ? r / did.length * 10 : 0, mai = thi ? 0 : did.filter(i => get(z.s, z.ids[i])?.st === 0).length, G = {}; did.forEach(i => { const g = nhom(z.s, z.ids[i]); (G[g] ||= [0, 0])[1]++; if (dung(i)) G[g][0]++; });
  const gs = Object.entries(G).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1] || b[1][1] - a[1][1]);
  app.innerHTML = `<div class="in pad"><div class="quiz"><p class="mut">${esc(z.t)}</p><h1 class="score">${r}<small>/${did.length} câu đúng${thi ? '' : ' ngay lần đầu'}</small></h1><p>${thi ? `Tương đương ${p.toFixed(1).replace('.', ',')} điểm. ${p >= 9 ? 'Đã đạt mục tiêu 9 điểm.' : `Cần đúng từ ${Math.ceil(did.length * .9)} câu để đạt 9 điểm.`}` : !did.length ? 'Bạn chưa trả lời câu nào.' : mai ? `${mai} câu sai hoặc đoán được hẹn ôn lại ngày mai.` : 'Đúng hết các câu đã làm.'}</p>
  <div class="row" style="margin:18px 0 26px">${thi ? bad.length ? '<button class="pri" data-a="redo">Làm lại câu sai</button>' : '' : `<button class="pri" data-a="go" data-go="thong:${z.s}">Luyện tiếp một lượt</button>${bad.length ? '<button data-a="redo">Làm lại câu sai</button>' : ''}`}<button data-a="quit">Về danh sách</button></div>
  ${did.length >= 20 && gs.length > 1 ? `<h2>Kết quả theo phần</h2><div class="pt2">${gs.map(([g, [a, n]]) => `<div class="ch"><div><b>${z.s === 'kh' ? `Bài ${g}. ` : ''}${esc(tenNhom(z.s, +g))}</b><div class="sm mut">Đúng ${a}/${n} câu</div></div>${a / n < .8 ? `<button data-a="go" data-go="${z.s === 'kh' ? 'hoc:kh:' + g : 'tn:tl:' + g}">${z.s === 'kh' ? 'Nghe lại bài' : 'Luyện phần này'}</button>` : '<span class="tag r2">Ổn</span>'}${thanh(a, n - a, n)}</div>`).join('')}</div>` : ''}
  ${bad.length ? '<h2>Xem lại câu sai</h2>' : ''}${bad.map(i => { const q = qOf(z.s, z.ids[i]); return `<div class="rev"><p><b>${esc(q.s)}</b></p>${z.ans[i] == null ? '<p class="mut">Bạn bỏ trống câu này.</p>' : `<p style="color:var(--red)">Bạn chọn: ${esc(q.o[z.ans[i]])}</p>`}<p style="color:var(--ok)">Đáp án: ${esc(q.o[q.a])}</p><p class="mut">${q.w ? '<b>Đáp án trong file khác giáo trình.</b> ' : ''}${esc(q.e)}</p>${z.ans[i] == null ? '' : nham(z, q, z.ans[i])}</div>`; }).join('')}</div></div>`;
}

/* ---------- TỰ LUẬN: tập theo 4 bước ---------- */
const BUOC = [['xep', 'Xếp lại ý'], ['dien', 'Điền từ khóa'], ['nho', 'Dàn ý trong 5 phút'], ['viet', 'Viết cả bài']];
const bd = n => get('nhap', 'b' + n) || {}, xongB = (n, k) => { const o = bd(n); if (!o[k]) put('nhap', 'b' + n, {...o, [k]: iso(today())}); };
/* mở câu ở đâu: chưa học thì đọc dàn ý, đã nghe giảng hoặc đã tập thì vào bước kế tiếp */
const tabMo = n => { const o = bd(n), k = BUOC.find(b => !o[b[0]])?.[0]; return !k ? 'viet' : BUOC.some(b => o[b[0]]) || bx('cs', n) ? k : 'dan'; };
const words = s => s.trim() ? s.trim().split(/\s+/).length : 0;
const nz = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[–−]/g, '-').replace(/[\s"“”]+/g, '');
const yBai = q => q.ol.flatMap(b => b.k === 'li' || b.k === 'n' ? [b] : b.k === 't' ? b.r.slice(1).flatMap(r => r.slice(1).map((c, i) => ({h: `<b>${r[0].replace(/<.*?>/g, '')}, ${b.r[0][i + 1].replace(/<.*?>/g, '').toLowerCase()}:</b> ${c}`}))) : []);
let hD = null;
function veDien() {
  const e = $('#dien'), n = UI.es, P = D.ly.cs[n].p, xg = bd(n).pr || {}; if (!e) return;
  if (hD?.n !== n) { const i = P.findIndex((_, i) => !xg[i]); hD = {n, i: i < 0 ? 0 : i}; }
  const p = P[hD.i], K = p.filter((_, i) => i % 2); if (!hD.o) Object.assign(hD, {o: shuffle(K.map((_, i) => i)), v: K.map(() => null), c: 0, sai: 0, t: '', dung: K.map(() => false)});
  const du = hD.v.every(x => x != null), het = hD.dung.every(Boolean), so = P.filter((_, i) => xg[i]).length;
  e.innerHTML = `<div class="row sp"><b>Đoạn ${hD.i + 1}/${P.length}</b><span class="sm mut">${so} đoạn đã xong</span></div><div class="dien"><p>${p.map((x, i) => { if (i % 2 === 0) return esc(x).replace(/\n/g, '</p><p>'); const j = (i - 1) / 2, v = hD.v[j]; return `<button class="lo ${hD.dung[j] ? 'ok' : j === hD.c && !het ? 'cur' : ''}" data-a="lo" data-i="${j}" ${hD.dung[j] ? 'disabled' : ''} aria-label="Ô ${j + 1}, ${v == null ? 'đang trống' : esc(K[v])}${hD.dung[j] ? ', đúng' : ''}">${v == null ? j + 1 : esc(K[v]) + (hD.dung[j] ? ' ✓' : '')}</button>`; }).join('')}</p></div>
  ${het ? '' : `<div class="xc kho" ${du ? 'hidden' : ''}>${hD.o.filter(i => !hD.v.includes(i)).map(i => `<button data-a="tu" data-i="${i}">${esc(K[i])}</button>`).join('')}</div>`}<p class="sm" role="status">${hD.t}</p>
  <div class="row">${het ? hD.i < P.length - 1 ? '<button class="pri" data-a="doan2" data-v="1">Đoạn tiếp theo</button>' : '<button class="pri" data-a="tab" data-v="nho">Sang bước 3</button>' : `<button class="pri" data-a="kiem" ${du ? '' : 'disabled'}>Kiểm tra</button>${hD.sai > 1 ? '<button data-a="chodap">Cho xem đáp án</button>' : ''}`}${hD.i ? '<button data-a="doan2" data-v="-1">Đoạn trước</button>' : ''}${!het && hD.i < P.length - 1 ? '<button class="txt" data-a="doan2" data-v="1">Bỏ qua đoạn này</button>' : ''}</div>`;
}
function kiem(cho) {
  const P = D.ly.cs[hD.n].p, N = hD.v.length;
  if (cho) { hD.v = hD.v.map((_, i) => i); hD.dung = hD.v.map(() => true); hD.t = 'Đây là đáp án. Đọc lại thành tiếng một lượt, lần sau quay lại làm đoạn này.'; return veDien(); }
  hD.dung = hD.v.map((v, i) => v === i); const d = hD.dung.filter(Boolean).length;
  if (d === N) { hD.t = hD.sai ? 'Đúng hết rồi. Đọc lại cả đoạn thành tiếng một lần nhé.' : 'Đúng hết ngay lần đầu.'; const o = bd(hD.n), pr = {...o.pr, [hD.i]: 1}; put('nhap', 'b' + hD.n, {...o, pr, ...(P.every((_, i) => pr[i]) ? {dien: o.dien || iso(today())} : {})}); veBuoc(); }
  else { hD.sai++; hD.v = hD.v.map((v, i) => hD.dung[i] ? v : null); hD.c = hD.v.indexOf(null); hD.t = `Đúng ${d}/${N} ô. Các ô sai đã để trống lại, thử lần nữa.`; }
  veDien();
}
const veBuoc = () => { const e = $('#buoc'), o = bd(UI.es), t = UI.tab; if (e) e.innerHTML = BUOC.map(([k, v], i) => `<li><button data-a="tab" data-v="${k}" aria-pressed="${k === t}"><span class="so">${o[k] ? '✓' : i + 1}</span>${v}${o[k] ? '<span class="an">, đã xong</span>' : ''}</button></li>`).join(''); };
const ticks = (l, g, n) => { const ck = get('nhap', g + n) || {}; return `<div data-ck="${g}">${l.map(([id, h]) => `<label class="chk"><input type="checkbox" data-a="ck" data-g="${g}" data-n="${n}" data-i="${id}" id="${g}${id}" ${ck[id] ? 'checked' : ''}><span>${h}</span></label>`).join('')}</div>`; };
const MIN = [30, 40, 55], mins = () => MIN.includes(UI.mins) ? UI.mins : 40;
const pbHTML = q => `<div class="pbo"><p><b>Phân bổ 40 phút</b></p><ul>${q.pb.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p><b>Sơ đồ:</b> ${esc(q.sd)}</p></div>`;
const r90 = q => `${doc(q.r)}<details class="tl vt"><summary><span></span><span>Viết thêm nếu thi 120 phút</span></summary><div class="body"><div class="doc"><ul>${q.vt.map(x => `<li>${x}</li>`).join('')}</ul></div></div></details>`;
/* chấm bài viết: dùng chung cho bước 4 và bài thi thử */
function chamHTML(q, own) {
  const n = q.n, pts = yBai(q), ck = get('nhap', 'k' + n) || {}, [er, ...nt] = q.err.split(/\.\s+(?=[A-ZĐ])/), loi = er.replace(/\.$/, '').split(/;\s*/), tu = [...new Set(D.ly.cs[n].p.flatMap(p => p.filter((_, i) => i % 2)))], x = nz(own), thieu = tu.filter(k => !x.includes(nz(k)));
  return `${words(own) >= 30 ? `<h3>Từ khóa trong bài: ${tu.length - thieu.length}/${tu.length}</h3><p class="mut">Web chỉ dò chữ giống bài mẫu 90 phút, không chấm ý. Bạn diễn đạt khác thì vẫn có thể đúng.</p>${thieu.length ? `<details class="tl" ${thieu.length < 16 ? 'open' : ''}><summary><span></span><span>Từ khóa chưa thấy (${thieu.length})</span></summary><p class="tks">${thieu.map(k => `<span>${esc(k)}</span>`).join('')}</p></details>` : ''}` : ''}
    <h3>Bài đã có những ý nào?</h3>${ticks(pts.map((p, i) => [i, p.h]), 'k', n)}<p class="ckn"><b id="ckn" data-ckn="k">${pts.filter((_, i) => ck[i]).length}/${pts.length} ý</b></p><h3>Lỗi hay mất điểm</h3><p class="mut">Tick những lỗi bài bạn đã tránh được.</p>${ticks(loi.map((h, i) => [i, 'Không mắc lỗi: ' + h]), 'l', n)}${nt.length ? `<p class="sm mut">${nt.join('. ')}</p>` : ''}`;
}
/* thi thử 90 phút, 2 câu: UI.tt = {q: [câu, câu], s: lúc bắt đầu, i: đang xem câu nào, xong}; bài viết ở nhap "h<câu>" */
const PHA = [[5, 'Đọc đề, gạch chân động từ, viết dàn ý cả hai câu ra nháp'], [45, 'Viết câu thứ nhất, gồm 3 phút vẽ sơ đồ'], [85, 'Viết câu thứ hai'], [90, 'Soát lỗi, bổ sung con số bị quên']];
function bocTT() {
  const l = shuffle(D.cs.qs.map(q => q.n)).sort((a, b) => !!bd(a).viet - !!bd(b).viet).slice(0, 2);
  l.forEach(n => get('nhap', 'h' + n) && put('nhap', 'h' + n, '')); UI.tt = {q: l, s: Date.now(), i: 0}; UI.es = 0; UI.wend = 0; saveUI(); render();
}
function gioTT() {
  const z = UI.tt, e = $('#ttc'); if (!e || z.xong) return; const m = (Date.now() - z.s) / 6e4, k = PHA.findIndex(p => m < p[0]), p = PHA[k];
  e.textContent = p ? mmss((p[0] - m) * 60) : 'Hết giờ'; e.classList.toggle('low', !p || p[0] - m < 3); $('#ttm').textContent = p ? `Cả bài còn ${Math.ceil(90 - m)} phút` : 'Dừng bút, bấm nộp bài để tự chấm.';
  if (z.k !== k) { z.k = k; $('#ttp').textContent = p ? p[1] : 'Đã hết 90 phút'; }
}
function vThiTL() {
  const z = UI.tt, n = z.q[z.i], q = D.cs.qs.find(x => x.n === n), own = get('nhap', 'h' + n) || ''; z.k = null;
  const tab = `<div class="tabs" role="group" aria-label="Câu">${z.q.map((x, i) => `<button data-a="tti" data-i="${i}" aria-pressed="${i === z.i}">Câu thứ ${i ? 'hai' : 'nhất'}</button>`).join('')}</div>`;
  app.innerHTML = `<div class="in pad ttl"><h1>${z.xong ? 'Tự chấm bài thi thử' : 'Thi thử 90 phút'}</h1>${z.xong ? '' : '<section class="card ttg"><p id="ttp" role="status"></p><span class="clock" id="ttc" role="timer"></span><p class="sm mut" id="ttm"></p></section>'}${tab}
  <section class="card bt"><h2>${esc(q.t)}</h2>${z.xong ? `${own ? `<details class="tl"><summary><span></span><span>Bài bạn đã viết (${words(own)} chữ)</span></summary><div class="body"><p class="bv">${esc(own)}</p></div></details>` : '<p class="mut">Nếu viết ra giấy, đặt bài trước mặt rồi tick từng ý.</p>'}${chamHTML(q, own)}<details class="tl"><summary><span></span><span>So với bài mẫu 90 phút</span></summary><div class="body">${r90(q)}</div></details>`
  : `<p class="mut">Nên viết tay như lúc thi. Gõ vào đây cũng được, bài tự lưu.</p><label for="nhap" class="an">Bài viết câu thứ ${z.i ? 'hai' : 'nhất'}</label><textarea id="nhap" data-k="h${n}">${esc(own)}</textarea><p class="sm mut" id="wc">${words(own)} chữ</p>`}</section>
  <div class="row">${z.xong ? `${z.i ? '' : '<button class="pri" data-a="tti" data-i="1">Chấm câu thứ hai</button>'}<button ${z.i ? 'class="pri"' : ''} data-a="ttx">Xong, về danh sách</button>` : `<button class="pri" data-a="ttn">Nộp bài, tự chấm</button><button class="txt" data-a="ttx">Bỏ bài thi này</button>`}</div></div>`;
  if (!z.xong) { gioTT(); clock = setInterval(gioTT, 500); }
}
function vLuan() {
  if (UI.tt && !UI.es) return vThiTL();
  const q = D.cs.qs.find(x => x.n === UI.es);
  if (!q) {
    app.innerHTML = `<div class="in pad"><div class="two"><section><h1>Tự luận</h1><p class="mut" style="margin:10px 0 18px">${SUB.cs.t}${ORDER.includes('cs') ? ', thi ' + dm(SUB.cs.d) : ''}. Mỗi câu tập qua 4 bước, từ dễ đến giống lúc thi.</p>${D.cs.qs.map(x => { const o = bd(x.n), k = BUOC.filter(b => o[b[0]]).length; return `<button class="es" data-a="es" data-n="${x.n}"><b>${x.n}</b><span>${esc(x.t)}<small class="b4" aria-label="Đã xong ${k} trên 4 bước">${BUOC.map(b => `<i class="${o[b[0]] ? 'on' : ''}"></i>`).join('')} ${k ? k + '/4 bước' : 'Chưa tập'}</small></span>${tag('cs', x.n)}</button>`; }).join('')}</section><div class="side"><section class="card"><h2>Thi thử 90 phút</h2><p>Bốc 2 câu, đồng hồ nhắc từng phần như lúc thi. Ưu tiên câu bạn chưa viết.</p><button data-a="tt">Bốc 2 câu và bắt đầu</button></section><section class="card"><h2>Chia thời gian trong phòng thi</h2>${doc(D.cs.gio)}</section><details class="card tc9"><summary><h2>Một bài 9 điểm cần có gì</h2></summary>${doc(D.cs.intro.filter(b => b.k === 't'))}</details></div></div></div>`; return;
  }
  const n = q.n, t = UI.tab ||= tabMo(n), pts = yBai(q); let b = '';
  if (t === 'dan') b = tools() + `<p class="key">${esc(q.key)}</p>${pbHTML(q)}${doc(q.ol)}<h3>Lỗi hay mất điểm</h3><p class="doc">${q.err}</p><button class="pri" data-a="tab" data-v="${tabMo(n) === 'dan' ? 'xep' : tabMo(n)}">Bắt đầu tập</button>`;
  if (t === 'mau') b = `<div class="tabs" role="group" aria-label="Độ dài bài mẫu"><button data-a="ban" data-v="" aria-pressed="${!UI.ban9}">Bản 90 phút</button><button data-a="ban" data-v="1" aria-pressed="${!!UI.ban9}">Bản đầy đủ</button></div>${tools()}${UI.ban9 ? '<p class="sm mut">Bản dài 3–4 trang, để hiểu sâu hoặc viết thêm khi thi 120 phút.</p>' + doc(q.b) : pbHTML(q) + '<p class="sm mut">Nội dung nguyên văn theo bản rút gọn. Phần tô đậm giữa câu là từ khóa web đánh dấu thêm.</p>' + r90(q)}` + `<h3>Lỗi hay mất điểm</h3><p class="doc">${q.err}</p>`;
  if (t === 'xep') b = '<div id="xep"></div>';
  if (t === 'dien') b = '<h2>Điền từ khóa vào bài 90 phút</h2><p>Bấm một từ để điền vào ô đang chọn. Bấm vào ô đã điền để lấy từ ra.</p><div id="dien"></div>';
  const gio = m => `<button data-a="wclock" class="yel">${UI.wend ? 'Dừng giờ' : `Bắt đầu ${m} phút`}</button><span class="clock" id="wclock" role="timer"></span>`;
  if (t === 'nho') {
    const own = get('nhap', 'o' + n) || '', ck = get('nhap', 'q' + n) || {};
    b = `<h2>Viết dàn ý từ trí nhớ</h2><p>Không mở tài liệu. Chỉ cần gạch đầu dòng: các phần chính, mỗi phần vài từ khóa.</p><div class="row" style="margin-bottom:12px">${gio(5)}</div><label for="nhap" class="sm mut">Bài tự lưu khi bạn gõ.</label><textarea id="nhap" class="ngan" data-k="o${n}">${esc(own)}</textarea><p class="sm mut" id="wc">${words(own)} chữ</p>
    ${UI.cham ? `<h3>Dàn ý của bạn đã có ý nào?</h3><p class="mut">Tick thật với mình. Ý chưa có thì đọc to một lần rồi viết thêm vào dàn ý.</p>${ticks(pts.map((p, i) => [i, p.h]), 'q', n)}<p class="ckn"><b data-ckn="q">${pts.filter((_, i) => ck[i]).length}/${pts.length} ý</b></p><div class="row"><button class="pri" data-a="tab" data-v="viet">Sang bước 4</button><button data-a="xoanho">Viết lại từ đầu</button></div>` : `<button class="pri" data-a="cham">Xong, đối chiếu dàn ý</button><p class="sm" id="chw" role="status"></p>`}`;
  }
  if (t === 'viet') {
    const own = get('nhap', 'c' + n) || '', m = mins();
    b = `<h2>Viết cả bài như lúc thi</h2><div class="row" style="margin-bottom:12px"><label for="mins">Thời gian</label><select id="mins">${MIN.map(v => `<option value="${v}" ${v === m ? 'selected' : ''}>${v} phút${v === 40 ? ' (thi 90 phút)' : v === 55 ? ' (thi 120 phút)' : ''}</option>`).join('')}</select>${gio(m)}</div><details class="tl"><summary><span></span><span>Xem cách chia 40 phút</span></summary><div class="body">${pbHTML(q)}</div></details><label for="nhap" class="sm mut">Không nhìn tài liệu. Bài tự lưu khi bạn gõ. Nếu viết ra giấy, viết xong bấm nút chấm bên dưới.</label><textarea id="nhap" data-k="c${n}">${esc(own)}</textarea><p class="sm mut"><span id="wc">${words(own)} chữ</span> · bài mẫu 90 phút dài khoảng ${Math.round(words(q.r.map(x => x.k === 'img' || x.k === 'cap' ? '' : x.k === 't' ? x.r.flat().join(' ') : x.h).join(' ').replace(/<[^>]+>/g, '')) / 50) * 50} chữ</p>
    ${UI.cham ? chamHTML(q, own) + '<div class="row"><button data-a="tab" data-v="mau">So với bài mẫu</button></div>' : '<button class="pri" data-a="cham">Viết xong, tự chấm</button>'}`;
  }
  app.innerHTML = `<div class="in pad"><button class="txt" data-a="es" data-n="0">Danh sách 9 câu</button><h1 style="font-size:clamp(23px,3.4vw,32px);line-height:1.3;max-width:26em">Câu ${n}. ${esc(q.t)}</h1><p style="max-width:760px;margin-top:12px" class="mut">${q.an}</p><div class="row" style="margin-bottom:14px"><button data-a="go" data-go="hoc:cs:${n}">Nghe bài giảng</button><button data-a="tab" data-v="dan" aria-pressed="${t === 'dan'}">Xem dàn ý</button><button data-a="tab" data-v="mau" aria-pressed="${t === 'mau'}">Đọc bài mẫu</button></div><ol class="buoc" id="buoc" aria-label="Bốn bước tập"></ol><div class="card bt">${b}${t === 'xep' || t === 'dien' ? '' : `<p style="margin:26px 0 8px">Mức thuộc câu này</p>${rateBtns('cs', n)}`}</div></div>`;
  veBuoc(); if (t === 'xep') veXep(); if (t === 'dien') veDien(); tickClock();
}
const HL = {
  ts: d => { UI.ts = d.v; saveUI(); render(true); }, chac: () => chac(1), doan: () => chac(0), co: () => { const z = UI.quiz; z.co[z.i] = !z.co[z.i]; saveUI(); vQuiz(); },
  lo: d => { const i = +d.i; hD.v[i] = null; hD.c = i; hD.t = ''; veDien(); }, tu: d => { hD.v[hD.c] = +d.i; const j = hD.v.indexOf(null); if (j >= 0) hD.c = j; hD.t = ''; veDien(); (j < 0 ? $('[data-a=kiem]') : $('.kho button'))?.focus({preventScroll: true}); },
  kiem: () => kiem(), chodap: () => kiem(true), doan2: d => { hD = {n: hD.n, i: hD.i + +d.v}; veDien(); $('#dien').scrollIntoView({block: 'nearest'}); },
  cham: () => { const n = UI.es, t = UI.tab, k = t === 'nho' ? 'o' : 'c'; if (t === 'nho' && !(get('nhap', k + n) || '').trim()) { $('#chw').textContent = 'Viết vài ý trước đã nhé, sai hay thiếu cũng được.'; $('#nhap').focus(); return; } UI.cham = true; UI.wend = 0; xongB(n, t); saveUI(); render(true); },
  ban: d => { UI.ban9 = !!d.v; saveUI(); render(true); }, tt: () => bocTT(), tti: d => { UI.tt.i = +d.i; saveUI(); render(); },
  ttn: () => { const z = UI.tt; z.xong = 1; z.i = 0; z.q.forEach(n => xongB(n, 'viet')); saveUI(); render(); }, ttx: () => { const z = UI.tt; if (!z.xong && !confirm('Bỏ bài thi này? Phần đã gõ sẽ không được chấm.')) return; UI.tt = null; saveUI(); render(); },
  xoanho: () => { const n = UI.es; put('nhap', 'o' + n, ''); put('nhap', 'q' + n, {}); UI.cham = false; saveUI(); render(true); }
};

/* ---------- ÔN NHANH ---------- */
/* thẻ nhớ: nhap "t:<môn>:<thẻ>" = {v: 0 chưa, 1 tạm, 2 thuộc; d: ngày hẹn; h: ngày chấm} */
const THE = {}, theG = s => [...(s === 'tl' ? D.tl.ch.slice(2).map(t => t.replace(/^Bộ 3\.\d\. /, '')) : []), ...D.the[s].g];
const theL = s => THE[s] ||= [...(s === 'tl' ? D.tl.kn.map((k, i) => ({i, g: k.g, f: k.k, b: k.d, v: k.v, l: D.the.lan[i], kn: 1})) : []), ...D.the[s].c.map(([g, f, b, l], i) => s === 'tl' ? {i: 100 + i, g: g + 8, f, b, l} : {i, g, f, b, l})];
const theS = (s, i) => get('nhap', `t:${s}:${i}`);
const theDem = (s, g) => { const c = {moi: 0, den: 0, thuoc: 0, n: 0}, t = iso(today()); theL(s).forEach(x => { if (g != null && x.g !== g) return; c.n++; const k = theS(s, x.i); if (!k) c.moi++; else { if (k.d <= t) c.den++; if (k.v === 2) c.thuoc++; } }); return c; };
function startThe(s, g) {
  if (!D.the[s]) return; const t = iso(today()), A = theL(s).filter(x => g == null || x.g === g), K = x => theS(s, x.i), den = A.filter(x => K(x) && K(x).d <= t).sort((a, b) => K(a).v - K(b).v), moi = A.filter(x => !K(x)), cu = A.filter(x => K(x) && K(x).d > t).sort((a, b) => K(a).v - K(b).v || (K(a).d < K(b).d ? -1 : 1));
  const on = den.slice(0, moi.length ? 6 : 10), l = [...on, ...moi.slice(0, 10 - on.length)]; l.push(...[...den.slice(on.length), ...cu].slice(0, 10 - l.length));
  UI.on = s; UI.the = {s, g: g ?? null, l: shuffle(l.map(x => x.i)), i: 0, up: false, kq: {}}; nav('on-nhanh'); $('#the')?.focus({preventScroll: true});
}
function theCham(v) {
  const z = UI.the, i = z.l[z.i], o = theS(z.s, i), t = iso(today()); if (!z.up) return;
  /* đã chấm thấp hơn trong ngày thì vẫn hẹn hôm sau */
  const d = v < 2 || (o?.h === t && o.v < 2) ? hen(z.s, 1) : o?.h === t ? o.d : hen(z.s, o?.v === 2 ? 7 : 3);
  put('nhap', `t:${z.s}:${i}`, {v, d, h: t}); if (z.kq[i] == null) z.kq[i] = v;
  if (!v && z.l.filter(x => x === i).length < 3) z.l.splice(Math.min(z.l.length, z.i + 4), 0, i);
  z.i++; z.up = false; saveUI(); render(); (($('#the') || $('#thx')))?.focus({preventScroll: true});
}
function theLat() { const z = UI.the; if (!z || z.i >= z.l.length) return; z.up = !z.up; saveUI(); render(true); $(z.up ? '#thb' : '#the')?.focus({preventScroll: true}); if (z.up) $('.thr').scrollIntoView({block: 'nearest'}); }
function vThe() {
  const z = UI.the, s = z.s, N = z.l.length, ra = '<button class="txt" data-a="thex">Thoát</button>';
  if (z.i >= N) {
    const k = Object.entries(z.kq), c = [0, 1, 2].map(v => k.filter(x => x[1] === v).length), yeu = k.filter(([i, v]) => v < 2 && s === 'tl' && i < 100).map(x => +x[0]), d = theDem(s, z.g);
    app.innerHTML = `<div class="in pad"><div class="quiz"><p class="mut">Thẻ nhớ, ${esc(SUB[s].s)}</p><h1 class="score" id="thx" tabindex="-1">${c[2]}<small>/${k.length} thẻ nhớ ngay lần đầu</small></h1><p>${c[0] + c[1] ? `${c[0] + c[1]} thẻ chưa chắc sẽ quay lại ngày mai.` : 'Bạn nhớ hết các thẻ trong lượt này.'} ${z.g == null ? 'Cả môn' : 'Nhóm này'} đã thuộc ${d.thuoc}/${d.n} thẻ.</p><div class="row" style="margin-top:18px"><button class="pri" data-a="the" data-v="${s}" ${z.g == null ? '' : `data-g="${z.g}"`}>Lật 10 thẻ nữa</button>${yeu.length ? `<button data-a="theq">Làm câu hỏi của ${yeu.length} khái niệm chưa chắc</button>` : ''}<button data-a="thex">Về Ôn nhanh</button></div></div></div>`; return;
  }
  const x = theL(s).find(c => c.i === z.l[z.i]), vd = UI.thd === 'v' && x.v, lai = z.l.indexOf(x.i) < z.i;
  app.innerHTML = `<div class="in pad"><div class="quiz"><div class="row sp">${ra}<span class="mut">${esc(theG(s)[x.g])}</span><b>${z.i + 1}/${N}</b></div><div class="prog"><i style="width:${z.i / N * 100}%"></i></div>
  ${lai ? '<p class="nhan lai">Thẻ này bạn vừa quên, thử lại nhé</p>' : ''}
  ${z.up ? `<div class="thc lung" id="thb" tabindex="-1"><h2>${esc(x.f)}</h2><p class="thd">${esc(x.b)}</p>${x.v ? `<p><b>Ví dụ:</b> ${esc(x.v)}</p>` : ''}${x.l ? `<p class="lan"><b>${x.kn ? 'Dễ nhầm với' : 'Chú ý'}:</b> ${esc(x.l)}</p>` : ''}</div><p class="hoi-c"><b>Bạn nhớ được đến đâu?</b></p><div class="thr">${[['Chưa', 'quên hoặc sai'], ['Tạm', 'nhớ một phần'], ['Thuộc', 'nói được ngay']].map(([t, m], v) => `<button class="r${v}" data-a="thev" data-v="${v}"><b>${t}</b><small>${m}</small></button>`).join('')}</div>`
  : `<button class="thc" id="the" data-a="thel"><small>${vd ? 'Ví dụ này là khái niệm nào?' : x.kn ? 'Khái niệm này nghĩa là gì?' : 'Nói thành tiếng rồi lật'}</small><span class="${vd || x.f.length > 46 ? 'dai' : ''}">${esc(vd ? x.v : x.f)}</span><em>Bấm để lật thẻ</em></button>`}
  <p class="sm mut kbd" style="margin-top:18px">Trên máy tính: phím cách để lật, phím 1, 2, 3 để chấm.</p></div></div>`;
}
const HT = {
  the: d => startThe(d.v, d.g == null ? undefined : +d.g), thel: theLat, thev: d => theCham(+d.v), thex: () => { UI.the = null; saveUI(); render(); },
  theq: () => { const l = Object.entries(UI.the.kq).filter(([i, v]) => v < 2 && i < 100).map(x => +x[0]); UI.the = null; if (l.length) startQuiz('tl', shuffle(l.flatMap(i => D.tl.kn[i].n)), l.length > 1 ? `${l.length} khái niệm chưa chắc` : D.tl.kn[l[0]].k, 'luyen'); },
  thd: d => { UI.thd = d.v; saveUI(); render(true); }
};
addEventListener('keydown', e => { if (route() !== 'on-nhanh' || !UI.the || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,select,textarea,a')) return; if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('button:not(#the)')) { e.preventDefault(); if (!e.repeat) theLat(); } else if (UI.the.up && '123'.includes(e.key)) theCham(+e.key - 1); });
function theHTML(s) {
  const c = theDem(s), on = Math.min(c.den, c.moi ? 6 : 10), moi = Math.min(c.moi, 10 - on), G = theG(s);
  return `<section class="card tiep thn"><div><p class="nhan">Thẻ nhớ</p><h2>${on ? `${on} thẻ cần ôn lại` : ''}${on && moi ? ', ' : ''}${moi ? `${moi} thẻ mới` : ''}${!on && !moi ? 'Lật lại 10 thẻ đã học' : ''}</h2><p class="mut">Đã thuộc ${c.thuoc}/${c.n} thẻ. Mỗi lượt 10 thẻ, khoảng 5 phút.</p>${s === 'tl' ? `<div class="row set2"><span>Mặt trước</span><button data-a="thd" data-v="f" aria-pressed="${UI.thd !== 'v'}">Tên khái niệm</button><button data-a="thd" data-v="v" aria-pressed="${UI.thd === 'v'}">Ví dụ</button></div>` : ''}<div class="row"><button class="pri" data-a="the" data-v="${s}">Lật 10 thẻ</button></div></div>${T.tho}</section>
  <details class="tl card thg"><summary><span></span><span>Chọn nhóm thẻ</span><em>${G.length} nhóm</em></summary>${G.map((t, g) => { const d = theDem(s, g); return `<div class="ch"><div><b>${esc(t)}</b><div class="sm mut">Thuộc ${d.thuoc}/${d.n} thẻ${d.den ? `, ${d.den} thẻ cần ôn` : ''}</div></div><button data-a="the" data-v="${s}" data-g="${g}" aria-label="Lật thẻ nhóm ${esc(t)}">Lật</button>${thanh(d.thuoc, d.n - d.moi - d.thuoc, d.n)}</div>`; }).join('')}</details>`;
}
function vNhanh() {
  if (UI.the && D.the[UI.the.s] && SUB[UI.the.s]) return vThe();
  if (UI.ba && DH && BG[UI.ba] && SUB[UI.ba]) return vBa();
  const s = UI.on || ORDER.find(x => left(SUB[x].d) >= 0) || ALL[0], i = UI.onI || 0; let tabs = [], b = '';
  if (s === 'xh') {
    const weak = allXh().filter(q => !q.old && get('xh', q.n) !== 2), k = D.xh.clusters[i - 1], qs = k ? k.qs : weak;
    tabs = [`Chưa thuộc (${weak.length})`, ...D.xh.clusters.map(ck), 'Cách làm tình huống'];
    b = i > D.xh.clusters.length ? `<h2>Cách làm câu tình huống</h2>${doc(D.xh.guide)}` : `<h2>${k ? `${ck(k)}. ${esc(k.name)}` : 'Các câu chưa thuộc'}</h2>${k?.note ? `<p class="sm mut">${k.note}</p>` : ''}${qs.map(q => `<section class="rev"><h2 style="font-size:20px">${nm(q)}. ${esc(q.t)}${q.tag ? ` <span class="sm mut">[${esc(q.tag)}]</span>` : ''}</h2>${de(q)}${doc(q.b)}${rateBtns('xh', q.n)}</section>`).join('') || '<p>Bạn đã thuộc hết các câu.</p>'}`;
  }
  else if (s === 'cs') b = `<section class="card" style="margin-bottom:28px"><h2>Chia thời gian trong phòng thi</h2>${doc(D.cs.gio)}</section>` + D.cs.qs.map(q => `<section style="margin-bottom:34px"><h2>Câu ${q.n}. ${esc(q.t)}</h2><p class="key" style="max-width:760px">${esc(q.key)}</p>${doc(q.ol)}<p class="sm"><b>40 phút:</b> ${q.pb.map(esc).join(' · ')}. <b>Sơ đồ:</b> ${esc(q.sd)}</p></section>`).join('');
  else { tabs = ['Tổng ôn', ...D[s].th.map(t => t.t.split('. ')[0].replace('CHƯƠNG', 'Chương').replace(' lý thuyết', '')), 'Bẫy hay gặp']; b = i > D[s].th.length ? `<h2>Bẫy hay gặp trong đề</h2><p class="sm mut">Gom từ cuối các bài giảng, là phần soạn thêm dựa trên tài liệu.</p>${D.the.bay[s].map(([t, l]) => `<h3>${esc(t)}</h3><div class="doc"><ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}` : i ? `<h2>${esc(D[s].th[i - 1].t)}</h2>${KC[s]?.[i] ? `<div class="row">${KC[s][i].map(n => `<button data-a="go" data-go="hoc:${s}:${n}">Nghe bài giảng ${n}</button>`).join('')}</div>` : ''}` + doc(D[s].th[i - 1].b) : D[s].sum.map(x => `<h2 style="margin-top:22px">${esc(x.t)}</h2>${doc(x.b)}`).join(''); }
  app.innerHTML = `<div class="in pad"><h1>Ôn nhanh</h1><div class="tabs" role="group" aria-label="Môn">${ALL.map(x => `<button data-a="on" data-v="${x}" aria-pressed="${x === s}">${SUB[x].s}</button>`).join('')}</div>${D.the[s] ? theHTML(s) : ''}<h2 class="dmn">Đọc trước giờ thi</h2>${BG[s] ? `<section class="card ba0"><p><b>30 phút trước giờ thi.</b> Một trang gom ý cần nhớ, câu bạn từng sai và thẻ chưa thuộc.</p><button data-a="ba" data-v="${s}">Mở trang này</button></section>` : ''}${tabs.length ? `<div class="tabs" role="group" aria-label="Phần">${tabs.map((t, k) => `<button data-a="oni" data-i="${k}" aria-pressed="${k === i}">${esc(t)}</button>`).join('')}</div>` : ''}<div class="card">${tools()}${b}</div></div>`;
}

/* ---------- HỌC GẤP: nghe giảng từ khóa môn Xã hội học ---------- */
const AU = new Audio(); AU.preload = 'none'; let auL = -1, auM = '', auQ = 0;
const KE = [['17:15 – 19:00', 'Bài 1, 2, 3. Mỗi bài: nghe giảng kỹ, kể lại phần Cần nhớ, rồi làm Hỏi đáp'], ['19:00 – 19:45', 'Ăn tối, tắm. Nghe lại "Hỏi đáp" bài 1 đến 3'], ['19:45 – 21:45', 'Bài 4, 5, 6, 7'], ['21:45 – 22:00', 'Nghỉ, đi lại, uống nước'], ['22:00 – 23:30', 'Bài 8, 9, 10'], ['23:30 – 0:15', 'Đọc Cách làm tình huống, nghe lướt bài 11 và 12'], ['0:15 – 5:30', 'Ngủ. Giấc ngủ giúp giữ lại những gì vừa học, đừng cắt phần này'], ['5:30 – 6:45', 'Bốc thăm 3 lượt, nói thành tiếng. Nghe "Hỏi đáp" những bài còn yếu'], ['6:45 – 7:30', 'Ăn sáng, đi thi. Trên đường chỉ nhẩm mẹo nhớ, không mở câu mới']];
const banner = () => ORDER.includes('xh') && left(SUB.xh.d) >= 0 ? `<button class="gap-b" data-a="go" data-go="gap"><span class="tile">${T.i.sach}</span><span><b>Học gấp Xã hội học</b>Nghe giảng chậm, đầy đủ từng câu, cuối câu đúc kết trọng tâm</span></button>` : '';
function vGap() {
  const i = Math.min(UI.gl || 0, D.giang.length - 1), l = D.giang[i], by = n => allXh().find(q => q.n === n), on = auL === i;
  const quen = [['Câu mở đầu', '"Thưa cô, em xin trả lời theo ba phần: khái niệm, các ý chính và ví dụ."'], ['Quên khái niệm', 'kể ví dụ trước, rồi nói "từ ví dụ này có thể hiểu là…".'], ['Quên ý', 'dùng ba câu hỏi. Thuyết chức năng hỏi nó để làm gì. Thuyết xung đột hỏi ai được lợi, ai bị thiệt. Tương tác biểu trưng hỏi nó có ý nghĩa gì với mọi người.'], ['Câu tình huống', 'nhắc một con số trong đề, gọi tên lý thuyết, ghép vào chi tiết, rồi nêu giải pháp cho cá nhân, gia đình hoặc nhà trường, xã hội.'], ['Cô hỏi thêm mà không biết', '"Phần này em chưa nhớ chính xác, em xin trình bày theo cách em hiểu…". Đừng im lặng, cũng đừng bịa tên tác giả.']];
  app.innerHTML = `<div class="in pad study gap"><h1>Học gấp Xã hội học</h1><p class="lead">Mỗi câu được giảng chậm bằng chuyện đời thường, chỗ in đậm là ý chính. Cuối câu có phần đúc kết cần nhớ và câu cô có thể hỏi thêm.</p>
  <details class="card" id="gk"><summary><b>Kế hoạch từ giờ tới 8 giờ sáng ngày thi</b></summary>${KE.map(([t, x], k) => `<div class="task"><input type="checkbox" id="gt${k}" data-a="gt" data-k="t${k}" ${get('xh', 't' + k) ? 'checked' : ''}><label for="gt${k}"><span class="${get('xh', 't' + k) ? 'done' : ''}"><b>${t}</b> · ${x}</span></label></div>`).join('')}</details>
  <details class="card"><summary><b>Khi vào phòng thi mà quên</b></summary><div class="doc"><ul>${quen.map(([a, b]) => `<li><b>${a}:</b> ${b}</li>`).join('')}</ul></div></details>
  <div class="tabs" role="group" aria-label="Bài">${D.giang.map((x, k) => `<button data-a="gl" data-i="${k}" aria-pressed="${k === i}">Bài ${k + 1}${get('xh', 'g' + k) ? ' ✓' : ''}</button>`).join('')}</div>
  <h2 id="gh">Bài ${i + 1}. ${esc(l.t)}</h2><ol class="buoc">${l.au.s ? '<li>Bấm <b>Nghe giảng kỹ</b>, mắt theo đoạn đang tô hồng. Chưa cần thuộc, chỉ cần hiểu.</li><li>Hết mỗi câu, bấm dừng, nhìn phần <b>Cần nhớ</b> và kể lại bằng lời của mình.</li>' : '<li>Nghe giảng một lượt, mắt nhìn từ khóa.</li><li>Đọc to từ khóa và mẹo nhớ từng câu.</li>'}<li>Bấm <b>Hỏi đáp</b>: nghe câu hỏi, có 7 giây để tự nói từ khóa, rồi nghe đáp án.</li></ol>
  <div class="row" style="margin-bottom:14px">${l.au.s ? `<button class="pri" data-a="au" data-m="s">▶ Nghe giảng kỹ (${mmss(l.au.s.d)})</button><button data-a="au" data-m="g">▶ Ôn lướt (${mmss(l.au.g.d)})</button>` : `<button class="pri" data-a="au" data-m="g">▶ Nghe giảng (${mmss(l.au.g.d)})</button>`}<button data-a="au" data-m="h">▶ Hỏi đáp (${mmss(l.au.h.d)})</button></div>${tools()}${l.i ? `<p class="lead">${esc(l.i)}</p>` : ''}
  ${l.qs.map(q => `<article class="card gq ${on && auQ === q.n ? 'now' : ''}" id="g-${q.n}"><p class="kick">${nm(by(q.n))}</p><h3>${esc(by(q.n).t)}</h3>${sau(q)}<p class="meo"><b>Mẹo nhớ:</b> ${esc(q.m)}</p><div class="chips">${q.k.map(k => `<b class="kw">${esc(k)}</b>`).join('')}</div>${q.s ? '' : `<details><summary>Lời giảng</summary><p>${esc(q.g)}</p></details>`}<div class="row"><button data-a="aq" data-n="${q.n}">▶ Nghe câu này</button><button class="txt" data-a="go" data-go="cau:${q.n}">Đáp án đầy đủ</button></div>${rateBtns('xh', q.n)}</article>`).join('')}
  <div class="row"><button class="pri" data-a="gdone" data-i="${i}">${i < D.giang.length - 1 ? `Xong bài ${i + 1}, sang bài ${i + 2}` : 'Xong bài cuối, đi bốc thăm'}</button></div>
  <div class="dock aud" ${on ? '' : 'hidden'} id="aud"><div class="aud-t"><input type="range" id="aur" min="0" max="100" step="1" value="0" aria-label="Kéo để tua"><span id="aut" class="sm"></span></div><button data-a="sk" data-v="-1" aria-label="Câu trước" title="Câu trước">|◂</button><button data-a="s10" data-v="-10" aria-label="Lùi 10 giây">−10s</button><button class="pri" data-a="pp" id="pp" aria-label="Phát hoặc dừng">▶</button><button data-a="s10" data-v="10" aria-label="Tới 10 giây">+10s</button><button data-a="sk" data-v="1" aria-label="Câu sau" title="Câu sau">▸|</button><button data-a="sp" id="sp" aria-label="Tốc độ đọc">${UI.sp || 1}x</button></div></div>`;
  auShow();
}
const sau = q => q.s ? `<details class="sau" ${UI.mask ? '' : 'open'}><summary>Bài giảng</summary>${q.s.p.map((p, j) => `<p id="m-${q.n}-${j}">${esc(p).replace(/\{/g, '<b>').replace(/\}/g, '</b>')}</p>`).join('')}</details><div class="nho" id="m-${q.n}-r"><b>Cần nhớ</b><ul>${q.s.r.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><details class="hoi" id="m-${q.n}-h"><summary><b>Nếu cô hỏi thêm:</b> ${esc(q.s.h)}</summary><p>${esc(q.s.d)}</p></details>` : '';
let auP = '';
const auMode = {s: 'Giảng kỹ', g: 'Ôn lướt', h: 'Hỏi đáp'};
const auCue = () => auL < 0 ? [] : D.giang[auL].au[auM].c;
function auShow() {
  if (route() !== 'hoc-gap' || !$('#aud')) return;
  const on = auL === (UI.gl || 0); $('#aud').hidden = !on; if (!on) return;
  $('#pp').textContent = AU.paused ? '▶' : '❚❚'; $('#aut').textContent = `${auMode[auM]} ${mmss(AU.currentTime)} / ${mmss(D.giang[auL].au[auM].d)}`;
  const r = $('#aur'); r.max = D.giang[auL].au[auM].d; r.value = AU.currentTime; r.setAttribute('aria-valuetext', mmss(AU.currentTime));
  const c = auCue().findLast(x => x[1] <= AU.currentTime + .05), n = c ? c[0] : 0;
  if (n !== auQ) { auQ = n; $$('.gq').forEach(x => x.classList.toggle('now', x.id === 'g-' + n)); if (n && !AU.paused) $('#g-' + n)?.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); }
  const pc = (D.giang[auL].au[auM].m || []).findLast(x => x[1] <= AU.currentTime + .05), pid = pc && +pc[0].split('-')[0] === n ? pc[0] : '';
  if (pid !== auP || (pid && !$('.doc-now'))) {
    auP = pid; $$('.doc-now').forEach(x => x.classList.remove('doc-now'));
    const e = pid && $('#m-' + pid);
    if (e) { e.classList.add('doc-now'); if (pid.endsWith('h')) e.open = true; if (!pid.endsWith('-0') && !AU.paused) e.scrollIntoView({block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); }
  }
}
function auPlay(m, at) {
  const i = UI.gl || 0; if (auL !== i || auM !== m) { auL = i; auM = m; AU.src = `audio/${m}${i + 1}.mp3?v=13`; }
  auQ = -1; if (!!UI.mask !== (m === 'h')) { UI.mask = m === 'h'; saveUI(); render(true); }
  AU.currentTime = at; AU.defaultPlaybackRate = AU.playbackRate = UI.sp || 1;
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({title: `Bài ${i + 1}. ${D.giang[i].t}`, artist: auMode[m], album: 'Xã hội học đại cương'});
  AU.play().catch(e => { const t = $('#aut'); if (t && e.name !== 'AbortError') t.textContent = 'Chưa phát được, hãy bấm lại nút phát.'; }); auShow();
}
const glTo = i => { UI.gl = i; UI.mask = false; saveUI(); render(true); $('#gh').scrollIntoView(); };
const seek = t => { if (auL < 0) return; AU.currentTime = Math.max(0, Math.min(D.giang[auL].au[auM].d - 1, t)); auShow(); };
addEventListener('input', e => { if (e.target.id === 'aur') seek(+e.target.value); });
if ('mediaSession' in navigator) for (const [k, v] of [['seekbackward', -10], ['seekforward', 10]]) try { navigator.mediaSession.setActionHandler(k, () => seek(AU.currentTime + v)); } catch {}
const GA = {
  s10: d => seek(AU.currentTime + +d.v),
  gl: d => glTo(+d.i), au: d => auPlay(d.m, 0), aq: d => { const a = D.giang[UI.gl || 0].au, m = a.s ? 's' : 'g'; auPlay(m, a[m].c.find(x => x[0] === +d.n)[1]); },
  pp: () => { if (AU.paused) AU.play().catch(() => {}); else AU.pause(); },
  sp: () => { const l = [1, 1.25, 1.5, .85]; UI.sp = l[(l.indexOf(UI.sp || 1) + 1) % 4]; AU.defaultPlaybackRate = AU.playbackRate = UI.sp; saveUI(); $('#sp').textContent = UI.sp + 'x'; },
  sk: d => { const c = auCue(), k = c.findLastIndex(x => x[1] <= AU.currentTime + .05) + +d.v; AU.currentTime = c[Math.max(0, Math.min(c.length - 1, k))][1]; auShow(); },
  gdone: d => { put('xh', 'g' + d.i, 1); AU.pause(); if (+d.i < D.giang.length - 1) glTo(+d.i + 1); else { UI.mask = false; go('boc'); } }
};
['timeupdate', 'play', 'pause', 'ended'].forEach(e => AU.addEventListener(e, auShow));

/* ---------- HỌC: bài giảng có hình, chữ hiện theo lời ---------- */
const HA = new Audio(); HA.preload = 'metadata'; const DH = {}; const BG = {cs: 1, kh: 1, tl: 1}; /* môn đã có bài giảng */
const KC = {kh: {1: [1, 2], 2: [3, 4, 5], 3: [6, 7], 4: [8]}, tl: {1: [1], 2: [5, 6, 3], 3: [1, 2, 4], 4: [9], 5: [10, 8], 6: [7]}}; /* phần lý thuyết → các bài giảng */
const CB = {tl: [1, 3, 2, 3, 2, 2, 6, 5, 4, 5]}, chuong = (s, n) => s === 'tl' ? CB.tl[n - 1] : +Object.keys(KC.kh).find(c => KC.kh[c].includes(n)); /* bài giảng → phần lý thuyết */
let hT = 0, hS = -1, hSrc = '', hDay = false, hLuu = 0, hXep = null, hLoi = false, hGo = null, hTam = false; /* hTam: đang nghe lại một đoạn, không ghi đè chỗ học dở */
const bai = () => { const [s, n] = (UI.bai || '').split(':'); return DH[s]?.find(x => x.n === +n); }, bk = () => 'h:' + UI.bai, bx = (s, n) => get('nhap', `x:${s}:${n}`);
async function napHoc(s) { if (DH[s] || !BG[s]) return; try { const r = await fetch(`data/hoc_${s}.json?v=26`); if (!r.ok) throw r.status; DH[s] = await r.json(); } catch (e) { DH[s] = null; hLoi = true; console.warn(e); } if (route() === 'hoc' || (route() === 'on-nhanh' && UI.ba)) render(); }
const phut = d => Math.max(1, Math.round(d / 60)) + ' phút';
function vBaiGiang() {
  const m = (UI.bai || '').split(':')[0], s = m && BG[m] ? m : BG[UI.hs] ? UI.hs : SUB[UI.hs] ? UI.hs : ORDER.find(x => BG[x] && left(SUB[x].d) >= 0) || Object.keys(BG)[0];
  if (BG[s] && !DH[s] && !hLoi) { napHoc(s); app.innerHTML = '<p class="in load">Đang mở bài giảng…</p>'; return; }
  if (bai()) return vBai();
  const l = DH[s], pend = l?.find(x => get('nhap', `h:${s}:${x.n}`) > 5), ke = pend || l?.find(x => !bx(s, x.n));
  app.innerHTML = `<div class="in pad"><h1>Học lý thuyết</h1><p class="lead">Mỗi bài là một buổi giảng chậm có hình: nghe để hiểu trước, cuối bài mới gom lại những gì cần nhớ.</p>
  <div class="tabs" role="group" aria-label="Môn">${ALL.filter(x => x !== 'xh').map(x => `<button data-a="hs" data-v="${x}" aria-pressed="${x === s}">${SUB[x].s}</button>`).join('')}</div>
  ${l ? `${ke ? `<section class="card tiep"><div><p class="nhan">${pend ? 'Đang học dở' : 'Bài tiếp theo'}</p><h2>Bài ${ke.n}. ${esc(ke.t)}</h2><button class="pri" data-a="hb" data-v="${s}:${ke.n}">${pend ? `Học tiếp từ ${mmss(get('nhap', `h:${s}:${ke.n}`))}` : 'Vào học'}</button></div>${T.hoc}</section>` : '<section class="card"><h2>Bạn đã học hết các bài môn này</h2><p>Giờ là lúc tự nhớ lại: viết dàn ý ở phần Tự luận, không mở tài liệu.</p></section>'}
  <div class="dsb">${l.map(x => { const p = get('nhap', `h:${s}:${x.n}`) || 0, ok = bx(s, x.n); return `<button class="card m-${s}" data-a="hb" data-v="${s}:${x.n}"><span class="so">${ok ? '✓' : x.n}</span><span><b>${esc(x.t)}</b><small>${phut(x.d)}${ok ? ' · đã học' : p > 5 ? ` · dừng ở ${mmss(p)}` : ''}</small><span class="bar"><i style="width:${ok ? 100 : Math.round(p / x.d * 100)}%"></i></span></span></button>`; }).join('')}</div>`
  : BG[s] ? `<section class="card"><h2>Chưa tải được bài giảng</h2><p>Kiểm tra mạng rồi thử lại.</p><button class="pri" data-a="hlai">Tải lại</button></section>` : `<section class="card"><h2>Bài giảng ${esc(SUB[s].s)} chưa có</h2><p>Môn này sẽ được thêm bài giảng sau. Bây giờ bạn đọc lý thuyết từng chương trước nhé.</p><button class="pri" data-a="go" data-go="on:${s}:1">Đọc lý thuyết</button></section>`}</div>`;
}
/* kiểm tra ngay: 5 câu của bài vừa nghe, mỗi khái niệm một câu, câu chưa làm đi trước */
const cauBai = (s, n) => D[s].q.map(q => q.n).filter(q => D.ly[s][q][0] === n);
function kiemBai(s, n) {
  const nh = {}; if (s === 'tl') D.tl.kn.forEach((k, i) => k.n.forEach(q => { nh[q] = i; }));
  const co = new Set(), l = shuffle(cauBai(s, n)).sort((a, b) => (get(s, a) ? vung(s, a) ? 2 : 0 : 1) - (get(s, b) ? vung(s, b) ? 2 : 0 : 1)).filter(q => { const k = nh[q] ?? 'q' + q; return co.has(k) ? false : co.add(k); });
  startQuiz(s, l.slice(0, 5), `Kiểm tra bài ${n}, ${SUB[s].s}`, 'luyen');
}
function ktHTML(s, n) {
  const l = cauBai(s, n), v = l.filter(q => vung(s, q)).length;
  return l.length ? `<section class="card" id="kt"><h2>Kiểm tra ngay</h2><p>${l.length > 5 ? `Bài này có ${l.length} câu trong bộ đề, bạn đang vững ${v} câu. Làm thử 5 câu khi vừa nghe xong.` : `Bài này có ${l.length} câu trong bộ đề.`}</p><div class="row"><button class="pri" data-a="go" data-go="kt:${s}:${n}">Làm ${Math.min(5, l.length)} câu</button>${l.length > 5 ? `<button data-a="go" data-go="cd:${s}:${n}">Luyện cả bài</button>` : ''}</div></section>` : `<section class="card" id="kt"><h2>Kiểm tra ngay</h2><p>Bộ câu hỏi bạn gửi không có câu nào về bài này. Nội dung lấy từ giáo trình, nên học sau các bài khác.</p></section>`;
}
function vBai() {
  const b = bai(), [s, n] = UI.bai.split(':');
  if (hSrc !== UI.bai) { HA.pause(); hSrc = UI.bai; HA.src = `audio/hoc/${s}${n}.mp3?v=${b.d}`; hT = Math.min(get('nhap', bk()) || 0, b.d - 3); HA.currentTime = hT; hDay = hT < 1; hLoi = false; }
  if (hGo != null) { hT = b.sc[hGo]?.t || 0; HA.currentTime = hT; hDay = true; hTam = true; hGo = null; }
  hS = -1;
  app.innerHTML = `<div class="in pad baig">${UI.quiz && !UI.quiz.done ? `<p class="nhac ve"><a class="btn" href="#trac-nghiem">Quay lại câu ${UI.quiz.i + 1}/${UI.quiz.ids.length} đang làm</a></p>` : ''}<button class="txt" data-a="hra">Tất cả bài giảng</button><h1>Bài ${b.n}. ${esc(b.t)}</h1>
  <section class="san" id="san" aria-label="Bài giảng"><div class="sh"><h2 id="sh"></h2><span id="sn"></span></div><div id="sb"></div><p id="sc"></p></section>
  <div class="dk"><div class="aud-t"><input type="range" id="hr" min="0" max="${b.d}" step="1" aria-label="Kéo để tua"><span id="ht"></span></div><div class="dkn"><button data-a="hc" data-v="-1" aria-label="Cảnh trước">|◂</button><button data-a="h10" data-v="-10" aria-label="Lùi 10 giây">−10s</button><button class="pri" data-a="hp" id="hp" aria-label="Phát">▶</button><button data-a="h10" data-v="10" aria-label="Tới 10 giây">+10s</button><button data-a="hc" data-v="1" aria-label="Cảnh sau">▸|</button></div><p class="sm" id="hm" role="status"></p></div>
  <div class="row dkp"><label>Tốc độ <select id="hsp">${[[.85, 'Chậm hơn'], [1, 'Bình thường'], [1.15, 'Nhanh vừa'], [1.3, 'Nhanh'], [1.5, 'Rất nhanh']].map(([v, t]) => `<option value="${v}" ${v === (UI.hsp || 1) ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label><input type="checkbox" id="htd" ${UI.htd === false ? '' : 'checked'}> Dừng ở câu hỏi để tôi tự trả lời</label>${document.fullscreenEnabled ? '<button class="txt" data-a="hto">Toàn màn hình</button>' : ''}</div>
  ${b.dy?.length ? '<section class="card" id="xep"></section>' : ''}
  <details class="card loi" id="loi"><summary><b>Đọc lời giảng</b></summary><p class="sm mut">Bấm vào câu nào để nghe từ câu đó.</p><div class="doc">${b.sc.map((c, i) => `<h3>${esc(c.h)}</h3>${c.p.map(p => `<p>${p.map(([t, x, k]) => `<span data-a="hq" data-v="${t}" ${k ? 'class="k"' : ''}>${esc(x)}</span>`).join(' ')}</p>`).join('')}${c.k === 'nho' || c.k === 'viet' || c.k === 'bay' ? `<ul>${c.it.map(x => `<li>${esc(x[0])}</li>`).join('')}</ul>${c.m ? `<p><b>Mẹo nhớ:</b> ${esc(c.m)}</p>` : ''}${c.a ? `<p>${esc(c.a)}</p>` : ''}` : ''}`).join('')}</div></details>
  <p class="sm mut">Ví dụ đời thường, hình ảnh so sánh, câu hỏi và mẹo nhớ là phần giảng thêm, không có trong tài liệu. ${s === 'cs' ? `Khi viết bài, dùng nội dung ở <button class="txt" data-a="go" data-go="mau:${n}">bài mẫu 90 phút câu ${n}</button>.` : `Nội dung nguyên văn ở <button class="txt" data-a="go" data-go="on:${s}:${chuong(s, +n)}">${chuong(s, +n) === 6 ? 'bảng 100 khái niệm' : 'lý thuyết chương ' + chuong(s, +n)}</button>${s === 'tl' && +n < 9 && +n !== 7 ? ' và <button class="txt" data-a="go" data-go="on:tl:6">bảng 100 khái niệm</button>' : ''}.`}</p>
  ${s === 'cs' ? '' : ktHTML(s, +n)}
  <div class="row">${DH[s].some(x => x.n === +n - 1) ? `<button data-a="hb" data-v="${s}:${+n - 1}">Bài trước</button>` : ''}${DH[s].some(x => x.n === +n + 1) ? `<button data-a="hb" data-v="${s}:${+n + 1}">Bài ${+n + 1}</button>` : ''}</div></div>`;
  veXep(); hv();
}
/* dựng một cảnh */
function canh(c, i, b) {
  const it = (x, j, cls = '') => `<li data-i="${j}" class="${cls}"><b>${esc(x[0])}</b>${x[1] ? `<small>${esc(x[1])}</small>` : ''}</li>`, H = window.HINH?.[c.k];
  if (c.k === 'hoi') return `<div class="hoi2">${T.tho}<div><p class="cq">${esc(c.q)}</p><p class="ca-t" id="hda" hidden>${esc(c.a)}</p><p class="sm mut" id="hcho">Tự trả lời thành tiếng trước đã nhé.</p><button class="pri" data-a="hda" id="hdb">Nghe đáp án</button></div></div>`;
  if (c.k === 'nho' || c.k === 'viet' || c.k === 'bay') return `<ol class="gom">${c.it.map((x, j) => it(x, j)).join('')}</ol>${c.m || c.a ? `<p class="meo2 ${c.a ? 'sai' : ''}" data-tm>${c.m ? '<b>Mẹo nhớ:</b> ' + esc(c.m) : esc(c.a)}</p>` : ''}`;
  if (c.k === 'so') { const r = c.it.length; return `<div class="sos" style="--r:${r}">${c.it.map((x, j) => `<div class="sor ${j ? '' : 'dau'}" ${j ? `data-i="${j}"` : ''}><span>${esc(x[0])}</span><span>${esc(x[1] || '')}</span></div>`).join('')}</div>`; }
  if (c.k === 'luong') return `<ol class="luong">${c.it.map((x, j) => it(x, j)).join('')}</ol>`;
  if (c.k === 'vong') return `<ol class="vongt">${c.it.map((x, j) => it(x, j)).join('')}<li class="tam2" aria-hidden="true"><svg viewBox="0 0 60 60"><path d="M12 24A20 20 0 0 1 48 22M48 36A20 20 0 0 1 12 38M48 10V23H35M12 50V37H25"/></svg></li></ol>`;
  if (c.k === 'nguoc') return `<div class="nguoc"><ol class="luong">${c.it.slice(0, 3).map((x, j) => it(x, j)).join('')}</ol><div class="ng-ve" data-i="3"><b>${esc(c.it[3][0])}</b></div></div>`;
  if (H) return `<div class="hh"><div class="hk">${H}</div><ol class="ds">${c.it.map((x, j) => it(x, j)).join('')}</ol></div>`;
  return `<ol class="thes n${Math.min(c.it.length, 9)}">${c.it.map((x, j) => it(x, j)).join('')}</ol>`;
}
/* cập nhật sân khấu theo thời điểm hT */
function hv() {
  const b = bai(); if (!b || route() !== 'hoc' || !$('#san')) return; const e = .05, i = Math.max(0, b.sc.findLastIndex(c => c.t <= hT + e)), c = b.sc[i];
  if (i !== hS) { hS = i; $('#sh').textContent = c.h; $('#sn').textContent = `${i + 1}/${b.sc.length}`; $('#sb').innerHTML = canh(c, i, b); $('#sb').className = 'k-' + c.k; }
  const R = c.r || [], on = R.map(t => hDay || t <= hT + e); let cur = -1; if (!hDay) on.forEach((x, j) => { if (x && R[j] && !(c.k === 'so' && !j)) cur = j; });
  $$('#sb [data-i]').forEach(x => { const j = +x.dataset.i; x.classList.toggle('on', on[j]); x.classList.toggle('cur', j === cur); });
  const G = $$('#sb .hv [data-k]'); if (G.length) { const vung = j => c.it[j][2] ? c.it[j][2].split(' ') : [String(j + 1)], son = new Set(c.it.flatMap((x, j) => on[j] ? vung(j) : [])), scur = new Set(cur >= 0 ? vung(cur) : []); G.forEach(x => { x.classList.toggle('on', son.has(x.dataset.k)); x.classList.toggle('cur', scur.has(x.dataset.k)); }); $('#sb .hv').classList.toggle('co', scur.size > 0); $('#sb .ds').classList.toggle('co', cur >= 0); }
  const tm = $('#sb [data-tm]'); if (tm) tm.classList.toggle('on', hDay || c.tm <= hT + e);
  if (c.k === 'hoi') { const d = hT + e >= c.ta; $('#hda').hidden = !d; $('#hdb').hidden = d; $('#hcho').hidden = d; }
  const all = c.p.flat(), s = all.findLast(x => x[0] <= hT + e); $('#sc').textContent = s && !hDay && c.k !== 'hoi' ? s[1] : ''; $('#sc').classList.toggle('k', !!(s && s[2]));
  $('#hr').value = hT; $('#hr').setAttribute('aria-valuetext', mmss(hT)); $('#ht').textContent = `${mmss(hT)} / ${mmss(b.d)}`; const p = HA.paused; $('#hp').textContent = p ? '▶' : '❚❚'; $('#hp').setAttribute('aria-label', p ? 'Phát' : 'Dừng');
  if ($('#loi').open) { const q = s && $(`#loi [data-v="${s[0]}"]`); if (q && !q.classList.contains('doc-now')) { $$('#loi .doc-now').forEach(x => x.classList.remove('doc-now')); q.classList.add('doc-now'); } }
}
const hLuuT = () => { if (!hTam && bai() && hT > 5 && Math.abs((get('nhap', bk()) || 0) - hT) > 2) put('nhap', bk(), Math.round(hT)); hLuu = Date.now(); };
const hTua = (t, day) => { const b = bai(); if (!b) return; hT = Math.max(0, Math.min(b.d - 1, t)); hDay = !!day && HA.paused; HA.currentTime = hT; hv(); };
function hPhat() {
  const b = bai(); hDay = false; if (hT >= b.d - 1.5) hT = 0; if (Math.abs(HA.currentTime - hT) > .5) HA.currentTime = hT; HA.defaultPlaybackRate = HA.playbackRate = UI.hsp || 1;
  if ('mediaSession' in navigator) { const M = navigator.mediaSession; M.metadata = new MediaMetadata({title: `Bài ${b.n}. ${b.t}`, artist: 'Bài giảng', album: SUB[UI.bai.split(':')[0]].s}); for (const [k, f] of [['seekbackward', () => hTua(hT - 10)], ['seekforward', () => hTua(hT + 10)], ['previoustrack', () => hCanh(-1)], ['nexttrack', () => hCanh(1)]]) try { M.setActionHandler(k, f); } catch {} }
  if (innerWidth <= 700 && !document.fullscreenElement) { const r = $('#san').getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight - 160) scrollTo({top: scrollY + r.top - 8, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); }
  HA.play().then(() => { if ($('#hm')) $('#hm').textContent = ''; }).catch(e => { if ($('#hm') && e.name !== 'AbortError') $('#hm').textContent = 'Chưa phát được tiếng. Kiểm tra mạng rồi bấm lại. Trong lúc chờ, bạn bấm ▸| để xem từng cảnh, hoặc đọc lời giảng bên dưới.'; });
}
const hCanh = v => { const b = bai(), i = b.sc.findLastIndex(c => c.t <= hT + .05), j = v < 0 && hT - b.sc[i].t > 4 && !HA.paused ? i : Math.max(0, Math.min(b.sc.length - 1, i + v)); hTua(b.sc[j].t, true); };
HA.addEventListener('timeupdate', () => {
  const b = bai(); if (!b || HA.paused) return; const t = HA.currentTime, c = b.sc.find(c => c.k === 'hoi' && hT < c.tq + .2 && t >= c.tq + .2 && t - hT < 3);
  hT = t; if (c && UI.htd !== false && route() === 'hoc') { HA.pause(); hT = c.tq + .3; }
  if (Date.now() - hLuu > 2e4) hLuuT(); hv();
});
HA.addEventListener('pause', () => { if (hT < (bai()?.d || 0) - 2) hLuuT(); hv(); }); HA.addEventListener('play', hv);
HA.addEventListener('ended', () => {
  const b = bai(); if (!b) return; const [s, n] = UI.bai.split(':'); put('nhap', 'x:' + UI.bai, 1); put('nhap', bk(), 0); hT = b.d - .5;
  const t = s === 'cs' && TASKS.find(t => (t.id === 'g:cs:h' + n || t.id === `g:cs:h${n}~1`) && !get('plan', t.id)); if (t) put('plan', t.id, 1);
  hv(); if ($('#hm')) $('#hm').textContent = 'Xong bài này rồi.' + (t ? ' Việc này trong Lịch thi đã được tick.' : ''); if (route() === 'hoc') ($('#xep') || $('#kt'))?.scrollIntoView({block: 'nearest'});
});
/* tự xếp lại dàn ý */
const xepO = () => route() === 'tu-luan' ? {n: UI.es, dy: D.ly.cs[UI.es].dy, tl: 1, key: 't' + UI.es} : {n: bai().n, dy: bai().dy, key: UI.bai};
function veXep() {
  const e = $('#xep'); if (!e) return; const b = xepO(), n = b.dy.length; if (hXep?.key !== b.key) hXep = {key: b.key, o: shuffle([...Array(n).keys()]), k: 0, sai: 0, w: -1}; const x = hXep, xong = x.k === n;
  e.innerHTML = `<h2>Tự xếp lại dàn ý</h2><p>${xong ? (x.sai ? `Xong, chọn nhầm ${x.sai} lần. Làm lại một lượt cho chắc nhé.` : 'Đúng hết ngay lần đầu.') : 'Không mở tài liệu. Bấm các ý theo đúng thứ tự ' + (b.tl ? 'bạn' : 'em') + ' sẽ viết trong bài thi.'}</p><ol class="xd">${b.dy.slice(0, x.k).map(t => `<li>${esc(t)}</li>`).join('')}</ol>${xong ? `<div class="row"><button data-a="hx0">Xếp lại từ đầu</button>${b.tl ? '<button class="pri" data-a="tab" data-v="dien">Sang bước 2</button>' : `<button class="pri" data-a="go" data-go="bai:${b.n}">Tập tiếp bước 2: điền từ khóa</button>`}</div>` : `<div class="xc">${x.o.filter(j => j >= x.k).map(j => `<button data-a="hx" data-i="${j}" class="${x.w === j ? 'sai' : ''}">${esc(b.dy[j])}</button>`).join('')}</div><p class="sm" role="status">${x.w >= 0 ? 'Chưa phải ý này. Nghĩ lại xem ý nào đến trước.' : ''}</p>`}`;
}
const HB = {
  hs: d => { UI.hs = d.v; UI.bai = ''; hLoi = false; saveUI(); render(); }, hb: d => { hTam = false; if (hSrc === d.v) hSrc = ''; UI.bai = d.v; UI.hs = d.v.split(':')[0]; saveUI(); render(); }, hra: () => { UI.bai = ''; saveUI(); render(); }, hlai: () => { hLoi = false; delete DH[UI.hs || 'cs']; render(); },
  hp: () => { if (HA.paused) hPhat(); else { HA.pause(); if (hT < bai().d - 2) hLuuT(); } }, h10: d => hTua(hT + +d.v), hc: d => hCanh(+d.v), hq: d => { hTua(+d.v); hPhat(); }, hda: () => { const c = bai().sc[hS]; hTua(c.ta); hPhat(); },
  hto: () => { if (document.fullscreenElement) document.exitFullscreen(); else $('#san').requestFullscreen().catch(() => {}); }, hx0: () => { hXep = null; veXep(); },
  hx: d => { const j = +d.i; if (j === hXep.k) { hXep.k++; hXep.w = -1; } else { hXep.w = j; hXep.sai++; } if (hXep.k === xepO().dy.length && (route() === 'tu-luan' || bai()?.m === 'cs' || (UI.bai || '').startsWith('cs:'))) { xongB(xepO().n, 'xep'); veBuoc(); } veXep(); $('#xep button')?.focus({preventScroll: true}); }
};
addEventListener('input', e => { if (e.target.id === 'hr') hTua(+e.target.value); });
addEventListener('keydown', e => { if (route() !== 'hoc' || !bai() || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,select,textarea,button,summary,a')) return; const f = {' ': () => HB.hp(), ArrowLeft: () => hTua(hT - 10), ArrowRight: () => hTua(hT + 10)}[e.key]; if (f) { e.preventDefault(); f(); } });
addEventListener('pagehide', () => { if (!HA.paused) hLuuT(); });

/* ---------- điều hướng và sự kiện ---------- */
/* ---------- 30 PHÚT TRƯỚC GIỜ THI ---------- */
const saiBai = (s, n) => { const q = cauBai(s, n).filter(x => get(s, x)); return [q.filter(x => !vung(s, x)).length, q.length]; };
function vBa() {
  const s = UI.ba, O = get('cfg', 'o'), g = O?.gio?.[s], N = now(), nay = left(SUB[s].d) === 0;
  if (!DH[s] && !hLoi) { napHoc(s); app.innerHTML = '<p class="in load">Đang mở bài…</p>'; return; }
  const tl = s === 'cs', B = (DH[s] || []).map(x => { const c = x.sc.find(c => c.k === 'nho'), [a, n] = tl ? [get('cs', x.n) === 0 ? 2 : get('cs', x.n) === 1 ? 1 : 0, 2] : saiBai(s, x.n); return {x, c, yeu: n && a / n >= .3 ? a / n : 0}; }).filter(b => b.c).sort((a, b) => b.yeu - a.yeu || a.x.n - b.x.n);
  const sai = tl ? [] : D[s].q.map(q => [q, get(s, q.n)]).filter(([, x]) => x && (x.w > 0 || x.st === 0)).sort(([, a], [, b]) => a.l - b.l || b.w - a.w), LM = 25;
  const the = theL(s).filter(x => theS(s, x.i) && theS(s, x.i).v < 2).slice(0, 20);
  app.innerHTML = `<div class="in pad ba"><div class="row"><button class="txt" data-a="bax">Về Ôn nhanh</button></div><h1>30 phút trước giờ thi</h1><p class="lead">${SUB[s].t}. ${nay && g != null && g > N.m ? `Còn ${hrs((g - N.m) / 60)} tới giờ thi, ${g - N.m > 15 ? `dừng đọc lúc ${hm(g - 15)}` : 'gấp tài liệu lại và thở chậm vài hơi'}.` : 'Chỉ đọc những gì đã học, không mở phần mới.'}</p>
  <div class="tabs" role="group" aria-label="Môn">${ALL.filter(x => x !== 'xh').map(x => `<button data-a="ba" data-v="${x}" aria-pressed="${x === s}">${SUB[x].s}</button>`).join('')}</div>
  <section class="card"><h2>1. Ý cần nhớ <small>12 phút</small></h2><p class="sm mut">Phần bạn còn hay sai nằm trên cùng. Lấy từ mục Cần nhớ cuối các bài giảng; câu mẹo là phần soạn thêm.</p>${B.length ? B.map(({x, c, yeu}) => `<h3>${tl ? 'Câu' : 'Bài'} ${x.n}. ${esc(x.t)}${yeu ? ' <span class="tag r1">Hay sai</span>' : ''}</h3><ul>${c.it.map(i => `<li>${esc(i[0])}</li>`).join('')}</ul>${c.m ? `<p class="meo"><b>Mẹo:</b> ${esc(c.m)}</p>` : ''}`).join('') : '<p>Chưa tải được phần này. Kiểm tra mạng rồi mở lại trang.</p>'}</section>
  ${tl ? `<section class="card"><h2>2. Lỗi hay mất điểm <small>8 phút</small></h2><ul class="loi9">${D.cs.qs.map(q => `<li><b>Câu ${q.n}:</b> ${esc(q.err.replace(/<[^>]+>/g, ''))}</li>`).join('')}</ul></section>`
  : `<section class="card"><h2>2. Câu bạn từng sai <small>10 phút</small></h2>${sai.length ? `<p class="sm mut">${sai.length > LM ? `${LM} câu cần xem nhất trong ${sai.length} câu từng sai hoặc đoán.` : `${sai.length} câu từng sai hoặc đoán.`} Đọc câu hỏi, tự trả lời rồi nhìn đáp án.</p>${sai.slice(0, LM).map(([q, x]) => `<div class="hd2"><p>${esc(q.s)}</p><p class="da"><b>Đáp án:</b> ${esc(q.o[q.a])}${q.w ? ' <span class="tag r1">File khác giáo trình</span>' : ''}</p></div>`).join('')}` : '<p>Chưa có câu nào sai. Làm một lượt trắc nghiệm trước ngày thi để phần này có nội dung.</p>'}</section>`}
  ${the.length ? `<section class="card"><h2>3. Thẻ chưa thuộc <small>5 phút</small></h2><ul>${the.map(x => `<li><b>${esc(x.f)}:</b> ${esc(x.b)}</li>`).join('')}</ul></section>` : ''}
  ${D.the.bay[s] ? `<details class="tl card"><summary><span></span><span>Còn thời gian thì đọc: bẫy hay gặp trong đề</span></summary><div class="body"><ul>${D.the.bay[s].flatMap(x => x[1]).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></details>` : ''}
  <section class="card"><h2>Khi vào phòng thi</h2><p class="sm mut">Lời khuyên chung, soạn thêm.</p><ul>${(tl ? ['Đọc đề hai lần, gạch chân từng động từ: phân tích, so sánh, giải thích. Mỗi động từ là một phần bài.', 'Dành 5 phút viết dàn ý cả hai câu ra nháp, rồi mỗi câu 40 phút. Hết giờ câu thứ nhất thì chuyển ngay sang câu thứ hai.', 'Câu đầu tiên là định nghĩa. Mỗi ý lớn có cơ chế và một ví dụ.', 'Quên một ý thì chừa vài dòng trống, viết tiếp phần sau rồi quay lại.', 'Để 5 phút cuối soát số liệu, đơn vị và phần còn thiếu.'] : ['Đọc kỹ các chữ "không", "sai", "ngoại trừ" trước khi nhìn đáp án.', 'Làm hết câu chắc trước, đánh dấu câu phân vân rồi quay lại.', 'Loại hai phương án sai rõ nhất rồi mới chọn.', 'Chỉ đổi đáp án khi nhớ ra lý do cụ thể.', 'Soát để không bỏ trống câu nào, trừ khi đề có trừ điểm câu sai.']).map(x => `<li>${x}</li>`).join('')}</ul></section></div>`;
}

/* ---------- TIẾN ĐỘ ---------- */
/* mức sẵn sàng chỉ tính phần đã vững, không tính phần mới làm qua */
function san(s) {
  if (s === 'cs') { const k = D.cs.qs.reduce((a, q) => a + (get('cs', q.n) === 2 ? 5 : (bx('cs', q.n) ? 1 : 0) + BUOC.filter(b => bd(q.n)[b[0]]).length), 0); return {v: k, N: 45, dv: 'bước', t: `${k}/45 bước của 9 câu`}; }
  if (s === 'tl') { const q = D.tl.q.filter(x => x.c < 2).filter(x => vung('tl', x.n)).length, k = D.tl.kn.filter((_, i) => knT(i) === 3).length, n = D.tl.q.filter(x => x.c < 2).length; return {v: q + k, N: n + D.tl.kn.length, dv: 'mục', t: `${k}/${D.tl.kn.length} khái niệm và ${q}/${n} câu Bộ 1, 2`}; }
  const v = D[s].q.filter(q => vung(s, q.n)).length; return {v, N: D[s].q.length, dv: 'câu', t: `${v}/${D[s].q.length} câu đã vững`};
}
/* điểm yếu: bài có nhiều câu sai hoặc đoán, môn thi gần được đẩy lên; chưa đủ thì gợi ý bài chưa học */
function diemYeu() {
  const L = ORDER.filter(s => left(SUB[s].d) >= 0), o = [], ten = (s, n) => s === 'cs' ? D.cs.qs[n - 1].t : (s === 'kh' ? D.ly.bai : D.ly.tb)[n - 1];
  L.forEach(s => {
    const gan = 10 / (left(SUB[s].d) + 5);
    if (s === 'cs') D.cs.qs.forEach(q => { const r = get('cs', q.n); if (r === 0 || r === 1) o.push({s, n: q.n, d: (r ? .4 : .8) * gan, t: `Câu ${q.n}. ${ten(s, q.n)}`, l: `Bạn tự chấm ${RATE[r]}`, go: 'hoc:cs:' + q.n, g2: 'bai:' + q.n, b2: 'Tập viết'}); });
    else (s === 'kh' ? D.ly.bai : D.ly.tb).forEach((t, i) => { const [a, n] = saiBai(s, i + 1); if (a && a / n >= .15) o.push({s, n: i + 1, d: a / (n + 2) * gan, t: `Bài ${i + 1}. ${t}`, l: `${a} trong ${n} câu đã làm còn sai hoặc đoán`, go: `hoc:${s}:${i + 1}`, g2: `cd:${s}:${i + 1}`, b2: 'Luyện câu hỏi'}); });
  });
  o.sort((a, b) => b.d - a.d); const r = o.slice(0, 3), co = new Set(r.map(x => x.s + x.n)), nn = {cs: 9, kh: D.ly.bai.length, tl: D.ly.tb.length};
  const moi = L.map(s => Array.from({length: nn[s]}, (_, i) => i + 1).filter(n => !bx(s, n) && !co.has(s + n)).map(n => ({s, n, moi: 1, t: `${s === 'cs' ? 'Câu' : 'Bài'} ${n}. ${ten(s, n)}`, l: 'Chưa nghe bài giảng', go: `hoc:${s}:${n}`})));
  for (let i = 0; r.length < 3 && moi.some(l => l[i]); i++) moi.forEach(l => l[i] && r.length < 3 && r.push(l[i]));
  return r;
}
const GK = '<p class="sm mut">';
function vTien() {
  const N = iso(today()), W = Array.from({length: 7}, (_, i) => cong(i - 6)), gio = Object.fromEntries(W.map(d => [d, 0]));
  TASKS.forEach(t => { const d = tickDay(t.id); if (d in gio) gio[d] += t.h; }); const mx = Math.max(1, ...Object.values(gio)), tong = Object.values(gio).reduce((a, b) => a + b, 0);
  const yeu = diemYeu(), chac = yeu.some(x => !x.moi), lg = Object.entries(ST.log).filter(e => e[1][0] && (!e[1][0].s || SUB[e[1][0].s])).sort((a, b) => b[0] - a[0]).slice(0, 8);
  const gn = h => h ? h < 1 ? Math.round(h * 60) + 'p' : (Math.round(h * 10) / 10 + '').replace('.', ',') + 'g' : '';
  app.innerHTML = `<div class="in pad tien"><h1>Tiến độ</h1>
  ${ORDER.length ? '' : '<section class="card"><p>Bạn chưa lập lịch ôn. Lập lịch xong, trang này sẽ cho biết phần nào còn yếu.</p><button class="pri" data-a="go" data-go="lich">Lập lịch ôn</button></section>'}
  ${yeu.length ? `<section class="card"><h2>${chac ? 'Nên học lại trước' : 'Nên bắt đầu từ đây'}</h2>${chac ? '' : GK + 'Chưa đủ câu đã làm để biết bạn yếu chỗ nào. Làm vài lượt trắc nghiệm, phần này sẽ chỉ ra điểm yếu.</p>'}<ol class="yeu">${yeu.map((x, i) => `<li><span><b>${esc(x.t)}</b><small>${SUB[x.s].s} · ${x.l}</small></span><span class="row"><button ${i ? '' : 'class="pri" '}data-a="go" data-go="${x.go}">${x.moi ? 'Học bài này' : 'Học lại'}</button>${x.g2 ? `<button data-a="go" data-go="${x.g2}">${x.b2}</button>` : ''}</span></li>`).join('')}</ol></section>` : ''}
  <section class="card"><h2>Mức sẵn sàng</h2><div class="sans">${ORDER.map(s => { const a = san(s), p = Math.round(a.v / a.N * 100), n = left(SUB[s].d), can = Math.ceil(a.N * .9) - a.v, ng = Math.max(1, n); return `<div class="sa m-${s}"><div class="row sp"><b>${esc(SUB[s].s)}</b><span class="mut">${n > 0 ? `còn ${n} ngày` : n ? 'đã thi' : 'thi hôm nay'}</span></div><p class="so2">${p}%</p><div class="bar" role="img" aria-label="Sẵn sàng ${p}%"><i style="width:${p}%"></i></div><p>${a.t}</p>${n > 0 ? `<p class="sm mut">${can > 0 ? `Muốn tới 90% trước ngày thi: thêm khoảng ${Math.ceil(can / ng)} ${a.dv} mỗi ngày.` : 'Đã đạt 90%, chỉ cần ôn giữ nhịp.'}</p>` : ''}</div>`; }).join('')}</div>
  <details class="tl"><summary><span></span><span>Cách tính</span></summary><div class="body"><p>Đây là ước lượng để biết nên dồn sức vào đâu, không phải dự đoán điểm thi.</p><ul><li><b>Khoa học nhận thức:</b> số câu đã vững trên 277 câu. Câu đoán trúng không tính là vững.</li><li><b>Sinh lý thần kinh:</b> mỗi câu có 5 bước là nghe giảng, xếp ý, điền từ khóa, dàn ý từ trí nhớ và viết cả bài. Câu bạn tự chấm Thuộc được tính đủ 5 bước.</li><li><b>Nhân cách:</b> 81 câu của Bộ 1 và 2, cộng 100 khái niệm của Bộ 3. Một khái niệm chỉ tính khi đúng cả câu định nghĩa và câu ví dụ.</li></ul></div></details></section>
  <div class="two"><section class="card"><h2>Giờ học 7 ngày qua</h2>${GK}Tổng ${hrs(Math.round(tong * 12) / 12)}, tính theo việc bạn đã tick trong lịch.</p><div class="cot" role="img" aria-label="${W.map(d => `${dm(d)}: ${hrs(gio[d])}`).join(', ')}">${W.map(d => `<div title="${d === N ? 'Hôm nay' : WD[day(d).getDay()] + ', ' + dm(d)}: ${hrs(gio[d])}"><span>${gn(gio[d])}</span><i style="height:${gio[d] / mx * 120}px"></i><small>${d === N ? 'Nay' : dm(d)}</small></div>`).join('')}</div></section>
  <section class="card"><h2>Kết quả thi thử</h2>${lg.length ? `<ul class="tt">${lg.map(([k, [v]]) => { const t = new Date(+k), p = v.r / v.n * 10; return `<li><span>${esc(v.t)}<small>${v.s ? SUB[v.s].s + ' · ' : ''}${t.getDate()}/${t.getMonth() + 1}</small></span><b>${+v.r}/${+v.n}</b><span class="tag ${p >= 9 ? 'r2' : 'r1'}">${p.toFixed(1).replace('.', ',')} điểm</span></li>`; }).join('')}</ul>` : '<p>Chưa có lượt thi thử nào. Nên làm đề đầu tiên khi đã nghe hết bài giảng của môn.</p><button data-a="go" data-go="tn0">Xem đề thi thử</button>'}</section></div>
  ${nhacHTML()}</div>`;
}

/* ---------- NHẮC ĐẾN GIỜ HỌC ---------- */
/* chỉ chạy khi web đang mở; cài đặt bật tắt theo từng máy, giờ yên lặng theo tài khoản */
const NK = 'onthi-nhac', nd = () => { try { return JSON.parse(localStorage.getItem(NK)) || {}; } catch { return {}; } }, ndLuu = o => { try { localStorage.setItem(NK, JSON.stringify(o)); } catch {} };
const coNh = 'Notification' in window, yen = () => get('cfg', 'nhac') || [1350, 420];
const trongYen = m => { const [a, b] = yen(); return a === b ? false : a < b ? m >= a && m < b : m >= a || m < b; };
const swR = () => navigator.serviceWorker ? navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).catch(() => null) : Promise.resolve(null);
const nhanCuoi = async () => { try { const r = await (await caches.open('nhac')).match('nhan'); return r ? await r.json() : null; } catch { return null; } };
async function veNhan() {
  const x = $('#nhn'); if (!x) return; const v = await nhanCuoi(), d = v && new Date(v.l);
  x.textContent = !v ? 'Máy này chưa nhận được tin nào từ máy chủ.' : `Máy này nhận tin gần nhất lúc ${hm(d.getHours() * 60 + d.getMinutes())} ngày ${dm(iso(d))}: “${v.t}”.${v.loi ? ' Trình duyệt không hiện được: ' + v.loi : ''}`;
}
setInterval(veNhan, 4000);
async function bao(tag, t, body, g) {
  const o = {body, tag, icon: 'icon-192.png', lang: 'vi', data: {go: g}}, r = await Promise.race([swR(), new Promise(z => setTimeout(z, 4000))]);
  try { if (r) return await r.showNotification(t, o); const n = new Notification(t, o); n.onclick = () => { focus(); location.hash = '#mo/' + g; n.close(); }; } catch (e) { console.warn(e); }
}
/* thông báo đẩy khi web đã đóng: mã thiết bị lưu trong cfg của tài khoản, GitHub Actions đọc rồi gửi (nhac/gui.mjs) */
const dayOn = () => { const o = nd(); return !!(window.NHAC_DAY && ME && o.uid === ME.uid && o.id && get('cfg', 'tk:' + o.id)); };
const thietBi = () => Object.entries(ST.cfg).filter(([k, v]) => k.startsWith('tk:') && v[0]).length;
let FM = null;
async function layMa() {
  const r = await swR(); if (!r) throw {code: 'sw'};
  if (!FM) { const m = await import('./vendor/fcm.js?v=26'); if (!await m.isSupported()) throw {code: 'khong'}; FM = {m, x: m.getMessaging(m.getApps().length ? m.getApp() : m.initializeApp(window.FIREBASE_CONFIG))}; }
  return FM.m.getToken(FM.x, {serviceWorkerRegistration: r});
}
function tatDay() { const o = nd(); if (o.id) put('cfg', 'tk:' + o.id, null); ndLuu({...o, uid: ''}); if (FM) FM.m.deleteToken(FM.x).catch(() => {}); }
async function batDay() {
  const me = ME, t = await layMa(); if (!t || ME !== me) throw {code: 'ma'}; const o = nd(), id = o.id || Math.random().toString(36).slice(2, 10);
  ndLuu({...o, id, uid: me.uid}); put('cfg', 'tk:' + id, {t, l: Date.now(), z: new Date().getTimezoneOffset()});
}
/* mã thiết bị có thể đổi theo thời gian: mở web thì kiểm tra lại */
let dayXem = false;
async function giuDay() {
  const o = nd(); if (dayXem || !ready || !dayOn() || !coNh) return; dayXem = true;
  if (Notification.permission !== 'granted') return tatDay();
  try { const me = ME, t = await layMa(), c = get('cfg', 'tk:' + o.id); if (ME === me && t && c && c.t !== t) put('cfg', 'tk:' + o.id, {...c, t}); } catch (e) { console.warn(e); }
}
setInterval(giuDay, 7000);
let cham = Date.now(); ['pointerdown', 'keydown'].forEach(e => addEventListener(e, () => { cham = Date.now(); }, {passive: true}));
/* tối đa 3 lời nhắc mỗi ngày: lúc bắt đầu một khung học, và khi một việc đã qua giờ mà chưa tick */
function nhacNho() {
  const o = nd(), N = now(); if (!o.on || dayOn() || !coNh || Notification.permission !== 'granted' || trongYen(N.m)) return;
  const ids = o.d === N.d ? o.ids || [] : []; if (ids.length >= 3) return;
  const T = TASKS.filter(t => t.d === N.d && t.a != null && conThi(t)), ch = T.filter(t => !get('plan', t.id));
  const a = ch.find(t => t.a <= N.m && N.m < t.a + 10 && !ids.includes('a' + t.id) && !T.some(x => x !== t && het(x) <= t.a && het(x) > t.a - 20));
  const b = !a && !HA.paused ? null : !a && Date.now() - cham > 9e5 && !ids.some(i => i[0] === 'b') && ch.find(t => het(t) + 15 <= N.m && N.m < het(t) + 60);
  const x = a || b; if (!x) return; ndLuu({...o, d: N.d, ids: [...ids, (a ? 'a' : 'b') + x.id]});
  if (a) bao('hoc', 'Đến giờ học rồi', `${hm(a.a)} · ${SUB[a.s] ? SUB[a.s].s + ': ' : ''}${a.t}`, gOf(a) || 'lich'); else bao('hoc', 'Việc này chưa tick', `${b.t}. Học xong rồi thì tick, chưa kịp thì mở web để dời sang giờ khác.`, 'lich');
}
setInterval(nhacNho, 20000); if (nd().on) swR();
navigator.serviceWorker?.addEventListener('message', e => { if (typeof e.data?.go === 'string' && /^[\w:]+$/.test(e.data.go)) location.hash = '#mo/' + e.data.go; });
function nhacHTML() {
  const q = coNh ? Notification.permission : '', on = nd().on && q === 'granted', [a, b] = yen(), ip = /iPhone|iPad/.test(navigator.userAgent);
  const day = dayOn() && q === 'granted', co = window.NHAC_DAY, ho = co && coNh && 'PushManager' in window && navigator.serviceWorker, icsCo = TASKS.some(t => t.a != null && t.d >= iso(today()));
  const chan = !coNh || (co && !ho) ? `<p class="tip">${ip ? 'iPhone chỉ cho web báo khi bạn thêm web vào Màn hình chính: mở web bằng Safari, bấm nút Chia sẻ, chọn Thêm vào MH chính, rồi mở web từ biểu tượng đó và đăng nhập lại.' : 'Trình duyệt này không hỗ trợ thông báo. Hãy mở web bằng Chrome hoặc Edge.'}</p>` : q === 'denied' ? '<p class="tip">Trình duyệt đang chặn thông báo của web này. Bấm biểu tượng bên trái thanh địa chỉ, cho phép Thông báo rồi tải lại trang.</p>' : '';
  return `<section class="card" id="nhac"><h2>Nhắc học</h2>${chan}
  ${co ? `<h3>Cả khi web đã đóng</h3><p>Báo trước khi vào khung học, khi bạn có thể đã quên một việc, và buổi tối nếu còn việc chưa tick. Tối đa 3 lần mỗi ngày, có thể đến trễ vài phút tới vài chục phút.</p>
  ${chan ? '' : !ME ? '<p>Bạn cần đăng nhập để web biết lịch của bạn.</p><button class="pri" data-a="login">Đăng nhập</button>' : `<div class="row"><button ${day ? '' : 'class="pri" '}data-a="nhday">${day ? 'Tắt trên thiết bị này' : 'Bật trên thiết bị này'}</button>${day ? '<button data-a="nhthu">Hiện thử ngay</button>' : ''}</div>${day ? '<p class="sm" id="nhn"></p>' : ''}${thietBi() ? `<p class="sm mut">Đang bật trên ${thietBi()} thiết bị.</p>` : ''}`}` : ''}
  <p class="sm" id="nhm" role="status"></p>
  ${day ? '' : `<h3>Khi web đang mở</h3><p>Báo đúng giờ bắt đầu khung học và khi một việc qua giờ mà chưa tick, tối đa 3 lần mỗi ngày. Chỉ cần để web mở ở một tab.</p>${chan ? '' : `<div class="row"><button ${on || co ? '' : 'class="pri" '}data-a="nhbat">${on ? 'Tắt nhắc trên máy này' : 'Bật nhắc trên máy này'}</button>${on ? '<button data-a="nhthu">Gửi thử</button>' : ''}</div>`}`}
  <div class="row yl"><span>Giờ yên lặng</span><label>từ <input type="time" id="yla" value="${ti(a)}"></label><label>đến <input type="time" id="ylb" value="${ti(b)}"></label></div>
  <h3>Bằng lịch điện thoại</h3><p>${co ? 'Cách chắc nhất để được báo đúng giờ.' : 'Web đã đóng thì không tự báo được.'} Tải lịch học vào lịch điện thoại, mỗi việc sẽ được nhắc trước 10 phút. Xếp lại lịch thì cần tải lại.</p><button data-a="ics" ${icsCo ? '' : 'disabled'}>Tải tệp lịch</button></section>`;
}
const HN = {
  ba: d => { UI.ba = d.v; UI.the = null; saveUI(); render(); }, bax: () => { UI.ba = null; saveUI(); render(); },
  nhbat: async () => { const o = nd(); if (o.on && Notification.permission === 'granted') { ndLuu({...o, on: false}); render(true); return; } let q = Notification.permission; if (q === 'default') q = await Notification.requestPermission(); ndLuu({...o, on: q === 'granted'}); if (q === 'granted') swR(); render(true); if ($('#nhm')) $('#nhm').textContent = q === 'granted' ? 'Đã bật. Bấm Gửi thử để xem thông báo hiện thế nào.' : 'Trình duyệt chưa cho phép thông báo.'; },
  nhday: async (d, el) => {
    const noi = t => { if ($('#nhm')) $('#nhm').textContent = t; };
    if (dayOn()) { tatDay(); render(true); return noi('Đã tắt trên thiết bị này.'); }
    let q = Notification.permission; if (q === 'default') q = await Notification.requestPermission();
    if (q !== 'granted') { render(true); return noi('Trình duyệt chưa cho phép thông báo.'); }
    noi('Đang đăng ký thiết bị…');
    try { await batDay(); render(true); noi('Đã bật. Thông báo xác nhận sẽ đến trong khoảng 30 phút (từ 6:00 đến 24:00). Bạn có thể đóng web.'); }
    catch (e) { console.warn(e); render(true); noi('Chưa đăng ký được thiết bị này. Kiểm tra mạng rồi thử lại. Nếu dùng Brave hoặc tab ẩn danh, hãy chuyển sang Chrome hoặc Edge bình thường.'); }
  },
  nhthu: async () => { await bao('thu', 'Nhắc học đã bật', 'Tới giờ học, bạn sẽ nhận thông báo như thế này.', 'lich'); if ($('#nhm')) $('#nhm').textContent = 'Trình duyệt đã hiện một thông báo thử. Nếu bạn không thấy, Windows hoặc điện thoại đang ẩn thông báo của trình duyệt: kiểm tra chế độ Không làm phiền (Focus assist) và mục Thông báo trong phần Cài đặt của máy.'; }
};

const V = {'lich': vLich, 'tien-do': vTien, 'hoc': vBaiGiang, 'van-dap': vVan, 'trac-nghiem': vTrac, 'tu-luan': vLuan, 'on-nhanh': vNhanh, 'hoc-gap': vGap}; if (!SUB.xh) { delete V['van-dap']; delete V['hoc-gap']; }
const route = () => { const h = location.hash.slice(1); return V[h] ? h : 'lich'; };
function render(keep) {
  const y = scrollY, r = route(); clearInterval(clock);
  $$('#nav a').forEach(a => a.getAttribute('href') === '#' + r ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  app.classList.toggle('mask', !!UI.mask && r !== 'lich' && r !== 'trac-nghiem'); app.style.setProperty('--fs', 16.5 + (UI.fs || 0) * 1.5 + 'px');
  TRG = false; if (r !== 'hoc') HA.pause(); V[r](); veTm(); scrollTo(0, keep ? y : 0);
  $$('.tabs [aria-pressed=true]').forEach(b => { const p = b.parentNode; p.scrollLeft = b.offsetLeft - p.offsetLeft - 16; });
}
let skip = false;
function nav(r) { if (route() !== r || !location.hash) { skip = true; location.hash = r; } saveUI(); render(); }
addEventListener('hashchange', () => { if (readMo()) return; if (skip) { skip = false; return; } render(); });
$('#nav').addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.hasAttribute('aria-current')) { const r = route(); if (r === 'van-dap') UI.hoc = 0; if (r === 'tu-luan') UI.es = 0; if (r === 'hoc') UI.bai = ''; if (r === 'on-nhanh') { UI.the = null; UI.ba = null; } if (r === 'trac-nghiem' && UI.quiz?.done) UI.quiz = null; saveUI(); render(); } });
app.addEventListener('click', e => {
  const w = e.target.closest('.mask .kw'); if (w) { w.classList.toggle('on'); return; }
  const b = e.target.closest('[data-a]'); if (!b || b.type === 'checkbox') return; const d = b.dataset, z = UI.quiz;
  if (GA[d.a]) return GA[d.a](d); if (HB[d.a]) return HB[d.a](d); if (HL[d.a]) return HL[d.a](d); if (HT[d.a]) return HT[d.a](d); if (HN[d.a]) return HN[d.a](d);
  ({
    form: () => { F = null; UI.form = true; UI.edit = false; saveUI(); render(); }, formx: () => { F = null; UI.form = false; saveUI(); render(); }, ...FA, edit: () => { UI.edit = !UI.edit; saveUI(); render(true); },
    del: () => { setTasks(TASKS.filter(t => t.id !== d.k)); render(true); },
    
    learn: () => learn(+d.c), hoc: () => { UI.hoc = +d.n; saveUI(); render(); }, mask: () => { UI.mask = !UI.mask; saveUI(); render(true); }, tolich: () => $('#ca-lich').scrollIntoView(),
    showall: () => { const on = b.textContent === 'Hiện hết'; $$('.kw').forEach(x => x.classList.toggle('on', on)); b.textContent = on ? 'Che lại' : 'Hiện hết'; },
    fs: () => { UI.fs = Math.max(-1, Math.min(4, (UI.fs || 0) + +d.v)); saveUI(); app.style.setProperty('--fs', 16.5 + UI.fs * 1.5 + 'px'); },
    go: () => go(d.go), draw: () => { doDraw(); render(); },
    slip: () => { Object.assign(UI.draw, {i: +d.i, hint: false, ans: false}); saveUI(); render(true); $('#ans').scrollIntoView({block: 'nearest'}); },
    clock: () => { UI.draw.end = UI.draw.end ? 0 : Date.now() + 9e5; saveUI(); render(true); },
    hint: () => { UI.draw.hint = !UI.draw.hint; saveUI(); render(true); }, ans: () => { UI.draw.ans = !UI.draw.ans; saveUI(); render(true); },
    rate: () => {
      const r = +d.r; put(d.d, d.k, get(d.d, d.k) === r ? null : r); const v = get(d.d, d.k);
      $$('button', b.parentNode).forEach((x, i) => { x.className = v === i ? 'r' + i : ''; x.setAttribute('aria-pressed', v === i); });
      $$('.dots [aria-current]').forEach(x => x.className = v == null ? '' : 'r' + v); $$(`[data-tag="${d.d}-${d.k}"]`).forEach(x => x.outerHTML = tag(d.d, d.k));
      if (d.d === 'xh' && $('#cnt')) { const c = [0, 0, 0, 0]; allXh().forEach(q => c[get('xh', q.n) ?? 3]++); $('#cnt').textContent = `${c[2]} thuộc · ${c[1]} tạm · ${c[0]} chưa · ${c[3]} chưa học`; }
    },
    mode: () => { UI.mode = d.v; saveUI(); render(true); }, chap: () => startChapter(d.s, +d.c),
    pick: () => pick(+d.o), prev: () => step(-1), next: () => step(1), jump: () => { z.i = +d.i; step(0); },
    end: () => { const m = z.ans.filter(x => x == null).length; if (z.mode === 'thi' && m && !z.sure) { z.sure = true; let w = $('#warn'); w.innerHTML = `<b style="color:var(--red)">Còn ${m} câu chưa làm. Bấm Nộp bài lần nữa để nộp luôn.</b>`; w.scrollIntoView({block: 'nearest'}); return; } finish(); },
    quit: () => { if (z.mode === 'thi' && !z.done && !z.out && z.ans.some(x => x != null)) { z.out = true; b.textContent = 'Bấm lần nữa để bỏ bài'; return; } UI.quiz = null; saveUI(); render(); },
    redo: () => startQuiz(z.s, z.ids.filter((n, i) => z.ans[i] !== qOf(z.s, n).a && (z.mode === 'thi' || z.ans[i] != null)), 'Làm lại câu sai', 'luyen'),
    es: () => { UI.es = +d.n; UI.tab = UI.es ? tabMo(UI.es) : 'dan'; UI.cham = false; UI.wend = 0; saveUI(); render(); }, tab: () => { UI.tab = d.v; UI.cham = false; UI.wend = 0; if (d.v === 'xep') hXep = null; if (d.v === 'dien') hD = null; saveUI(); render(true); const c = $('#buoc'); if (c && c.getBoundingClientRect().top < 0) c.scrollIntoView(); },
    wclock: () => { UI.wend = UI.wend ? 0 : Date.now() + (UI.tab === 'nho' ? 5 : mins()) * 6e4; saveUI(); b.textContent = UI.wend ? 'Dừng giờ' : 'Bắt đầu lại'; if (!UI.wend) $('#wclock').textContent = ''; tickClock(); },
    on: () => { UI.on = d.v; UI.onI = 0; saveUI(); render(); }, oni: () => { UI.onI = +d.i; saveUI(); render(); }
  })[d.a]?.(d, b);
});
app.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (t.closest('#form')) formChange(t); if (t.closest('#rn') && UI.rn) { const a = pm($('#rna').value), b = pm($('#rnb').value); UI.rn = {d: $('#rnd').value || UI.rn.d, a: a ?? UI.rn.a, b: b == null ? UI.rn.b : b || 1440}; $('#rnm').textContent = ''; rnTuan(); saveUI(); }
  if (d.a === 'ed') { const v = d.f === 'h' ? Math.min(600, Math.max(5, +t.value || 30)) / 60 : d.f === 'a' ? pm(t.value) : t.value.trim(); if (v || d.f === 'a') setTasks(TASKS.map(x => x.id === d.k ? {...x, [d.f]: v} : x)); if (d.f === 'd' || d.f === 'a' || !v) render(true); }
  if (d.a === 'tick') { put('plan', d.k, t.checked ? 1 : null); $$(`[data-a=tick]`).filter(x => x.dataset.k === d.k).forEach(x => { x.checked = t.checked; $('span', x.nextElementSibling).className = t.checked ? 'done' : ''; }); if ($('#ring')) { const l = PLAN.find(p => left(p[0]) >= 0 && p[1].length)?.[1] || [], x = l.filter(x => get('plan', x.id)), pc = l.length ? Math.round(x.length / l.length * 100) : 0; $('#ring').style.setProperty('--p', pc); $('#hpb').textContent = pc + '%'; $('#hpt').textContent = `${x.length}/${l.length} việc`; $('#hph').textContent = `${hrs(x.reduce((a, t) => a + t.h, 0))} trên ${hrs(l.reduce((a, t) => a + t.h, 0))}`; } }
  if (d.a === 'gt') { put('xh', d.k, t.checked ? 1 : null); $('span', t.nextElementSibling).className = t.checked ? 'done' : ''; }
  if (d.a === 'ck') { const k = d.g + d.n, o = {...get('nhap', k)}; o[d.i] = t.checked; put('nhap', k, o); const c = $$(`[data-g=${d.g}]`), e = $(`[data-ckn=${d.g}]`); if (e) e.textContent = `${c.filter(x => x.checked).length}/${c.length} ý`; }
  if (t.id === 'yla' || t.id === 'ylb') { const a = pm($('#yla').value), b = pm($('#ylb').value); if (a != null && b != null) put('cfg', 'nhac', [a, b]); }
  if (t.id === 'tml') { UI.tm = {len: +t.value, left: +t.value * 60}; saveUI(); veTm(); } if (t.id === 'hsp') { UI.hsp = +t.value; HA.defaultPlaybackRate = HA.playbackRate = UI.hsp; saveUI(); } if (t.id === 'htd') { UI.htd = t.checked; saveUI(); } if (t.id === 'scope') { UI.scope = t.value; saveUI(); } if (t.id === 'cnt-q') { UI.cnt = +t.value; saveUI(); render(true); } if (t.id === 'mins') { UI.mins = +t.value; saveUI(); if (!UI.wend) $('[data-a=wclock]').textContent = `Bắt đầu ${UI.mins} phút`; }
});
app.addEventListener('input', e => {
  const t = e.target; if (t.closest('#trg')) TRG = true;
  if (t.id === 'gchu') put('nhap', 'gchu', t.value);
  if (t.id === 'find') { UI.find = t.value; list(); }
  if (t.id === 'nhap') { put('nhap', t.dataset.k, t.value); $('#wc').textContent = words(t.value) + ' chữ'; }
});
app.addEventListener('toggle', e => { const d = e.target; if (d.dataset?.kg) { if (d.open) UI.kg = +d.dataset.kg; else if (UI.kg === +d.dataset.kg) UI.kg = null; saveUI(); } if (d.classList?.contains('bo')) { UI.bo = d.open; saveUI(); } if (d.dataset?.q && d.open && !$('.body', d)) { const q = allXh().find(x => x.n === +d.dataset.q); d.insertAdjacentHTML('beforeend', `<div class="body">${q.tag ? `<p class="sm mut">Phần này ${esc(q.tag.replace('phần lớn', 'phần lớn là'))}, nên đối chiếu vở ghi.</p>` : ''}${de(q)}${doc(q.b)}${rateBtns('xh', q.n)}</div>`); } }, true);
addEventListener('keydown', e => {
  if (route() !== 'trac-nghiem' || !UI.quiz || UI.quiz.done || e.ctrlKey || e.metaKey || e.altKey) return; const i = 'abcd'.indexOf(e.key.toLowerCase()), z = UI.quiz;
  if (e.key.length === 1 && i >= 0) pick(z.ord[z.i][i]);
  if (e.key === '0' && $('[data-a=doan]')) return chac(0);
  if (e.key === 'Enter' && z.ans[z.i] != null && !e.target.closest('button,a')) { e.preventDefault(); if ($('[data-a=chac]')) return chac(1); z.i < z.ids.length - 1 ? step(1) : z.mode === 'luyen' && finish(); }
});
/* tới giờ học mới hoặc vừa lỡ một việc thì làm mới trang đầu */
setInterval(() => { if (!document.hidden && route() === 'lich' && ORDER.length && !busy() && !$('#app details.tl[open]') && moment() !== MOC) render(true); }, 20000);
/* sang ngày mới khi trang vẫn mở */
let dk = today().getTime(); document.addEventListener('visibilitychange', () => { if (!document.hidden && today().getTime() !== dk) { dk = today().getTime(); if (!busy()) render(true); } });

(async () => {
  try {
    const f = async n => { const r = await fetch(`data/${n}.json?v=26`); if (!r.ok) throw r.status; return r.json(); };
    const [cs, kh, tl, ly, the] = await Promise.all(['cs', 'kh', 'tl', 'luyen', 'the'].map(f)); D = {cs, kh, tl, ly, the};
    if (SUB.xh) { const [xh, th, giang] = await Promise.all(['xh', 'th', 'giang'].map(f)); xh.clusters.forEach(c => { c.qs = c.qs.filter(q => !BO.includes(q.n)); }); xh.clusters = [...xh.clusters.filter(c => c.qs.length), ...th.clusters]; xh.guide = th.guide; Object.assign(D, {xh, giang}); }
    load(); render(); readMo(); connect();
  } catch (e) { app.innerHTML = '<p class="in load">Không tải được tài liệu ôn. Hãy tải lại trang.</p>'; console.error(e); }
})();
}

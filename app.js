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
let D = {}, PLAN = [], ORDER = [], TASKS = [];

/* ---------- lưu tiến độ: mỗi mục là [giá trị, thời điểm], bản mới hơn thắng ---------- */
const DOCS = ['xh', 'cs', 'kh', 'tl', 'plan', 'log', 'nhap', 'cfg'];
const blank = () => Object.fromEntries(DOCS.map(d => [d, {}]));
let ST = blank(), UI = {}, ME = null, FB = null, stop = null, signing = false;
const key = () => KEY + (ME ? '-' + ME.uid : '');
const read = k => { try { const o = JSON.parse(localStorage.getItem(k) || '{}'); return Object.fromEntries(DOCS.map(d => [d, o[d] || {}])); } catch { return blank(); } };
const load = () => { ST = read(key()); try { UI = JSON.parse(localStorage.getItem(key() + '-ui') || '{}'); } catch { UI = {}; } if (UI.draw && UI.draw.v !== 3) UI.draw = null; if (AN.includes(UI.on)) { UI.on = ''; UI.onI = 0; } if (D.xh && /^\d+$/.test(UI.scope) && !D.xh.clusters.some(c => c.n === +UI.scope)) UI.scope = 'all'; if (UI.on === 'xh') UI.onI = Math.min(UI.onI || 0, D.xh.clusters.length + 1); if (UI.quiz?.s === 'kh' && UI.quiz.ids.some(n => n < 1001)) UI.quiz = null; if (UI.quiz?.s === 'tl' && UI.quiz.ids.some(n => n < 2001)) UI.quiz = null; setup(); };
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
    if (UI.wait) { UI.wait = false; render(); } else if (ch && !busy()) render(true);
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
async function logout() { clearTimeout(timer); await Promise.race([flush(), new Promise(r => setTimeout(r, 3000))]); await FB.signOut(FB.auth); }
async function connect() {
  if (!window.FIREBASE_CONFIG) return;
  try {
    const m = await import('./vendor/firebase.js'), fa = m.initializeApp(window.FIREBASE_CONFIG);
    FB = {...m, auth: m.getAuth(fa), db: m.getFirestore(fa)};
    if (window.FIREBASE_EMULATOR) { m.connectAuthEmulator(FB.auth, 'http://127.0.0.1:9099', {disableWarnings: true}); m.connectFirestoreEmulator(FB.db, '127.0.0.1', 8080); }
    m.onAuthStateChanged(FB.auth, u => {
      if (u?.uid === ME?.uid) { account(); if (!u && !$('.cd,.setup')) render(); return; }
      stop?.(); stop = null; ready = false; dirty.clear(); clearTimeout(timer); ME = u; load(); account();
      if (u) { UI.wait = !ST.cfg.o; watch(); } else sync('Đã đăng xuất. Tiến độ mới sẽ lưu trên máy này.');
      render();
    });
  } catch (e) { console.error(e); sync('Phần đăng nhập chưa tải được, tiến độ lưu trên máy này.'); }
}
document.addEventListener('click', e => { if (e.target.id === 'in' || e.target.dataset?.a === 'login') login(); if (e.target.id === 'out') logout(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && dirty.size) { clearTimeout(timer); flush(); } });
const busy = () => (route() === 'lich' && (UI.edit || UI.form)) || (route() === 'trac-nghiem' && UI.quiz) || (route() === 'tu-luan' && UI.es) || (route() === 'van-dap' && (UI.draw || UI.hoc || $('details[open]'))) || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);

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
  const by = {}; TASKS.forEach(t => (by[t.d] ||= []).push(t)); if (o) ORDER.forEach(s => by[o.subs[s]] ||= []);
  PLAN = Object.keys(by).sort().map(d => [d, by[d]]);
}
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const setTasks = l => { put('cfg', 'tasks', l); setup(); };
/* Lập lại: giữ việc đã tick và việc tự thêm, chia lại phần chưa xong */
function build(o) {
  const keep = TASKS.filter(t => get('plan', t.id) || t.id.startsWith('c:')), has = new Set(keep.map(t => t.id)), p = makePlan(o, D, id => has.has(id));
  return {p, l: [...keep, ...p.tasks.filter(t => !has.has(t.id))]};
}
const formNow = () => {
  const subs = {}; $$('.fs input[type=checkbox]').forEach(c => { const v = $(`#fd-${c.value}`).value; if (c.checked && v) subs[c.value] = v; });
  return {subs, hours: +$('#fh').value, start: $('#fst').value || iso(today()), rest: $$('.fw input').filter(c => !c.checked).map(c => +c.value)};
};
function vForm() {
  const o = get('cfg', 'o'), now = iso(today()), st = o && o.start > now ? o.start : now;
  app.innerHTML = `<div class="in pad setup"><h1>${o ? 'Sửa lộ trình' : 'Lập lộ trình ôn của bạn'}</h1><p class="lead">${o ? 'Việc đã tick và việc bạn tự thêm được giữ lại, phần chưa xong được chia lại.' : 'Chọn môn, ngày thi và số giờ bạn học được mỗi ngày. Web chia sẵn việc cho từng ngày, sau đó bạn vẫn sửa được từng việc.'}</p>
  ${FB && !ME ? '<p class="tip">Đã có lộ trình trên máy khác? <button class="txt" data-a="login">Đăng nhập Google</button></p>' : ''}
  <form id="form"><fieldset class="fs"><legend>Môn thi</legend>${ALL.map(s => `<div><label><input type="checkbox" value="${s}" ${!o || o.subs[s] ? 'checked' : ''}><span>${SUB[s].t}<small>${SUB[s].f}</small></span></label><input type="date" id="fd-${s}" aria-label="Ngày thi ${SUB[s].t}" value="${esc(o?.subs[s] || SUB[s].d)}"></div>`).join('')}</fieldset>
  <div class="row fx"><label for="fh">Số giờ học mỗi ngày</label><select id="fh">${[1, 1.5, 2, 3, 4, 5, 6, 8].map(h => `<option value="${h}" ${h === (o?.hours || 3) ? 'selected' : ''}>${hrs(h)}</option>`).join('')}</select><label for="fst">Bắt đầu từ</label><input type="date" id="fst" value="${st}" min="${now}"></div>
  <fieldset class="fw"><legend>Ngày học trong tuần</legend>${[1, 2, 3, 4, 5, 6, 0].map(d => `<label><input type="checkbox" value="${d}" ${o?.rest.includes(d) ? '' : 'checked'}><span>${WD[d]}</span></label>`).join('')}</fieldset>
  <p id="fmsg" role="status"></p><div class="row"><button class="pri" type="submit" id="fgo">${o ? 'Chia lại lịch' : 'Lập lịch ôn'}</button>${o ? '<button type="button" data-a="formx">Hủy</button>' : ''}</div></form></div>`;
  check();
}
function check() {
  const o = formNow(), m = $('#fmsg'), n = Object.keys(o.subs).length, live = Object.values(o.subs).filter(d => d > o.start).length;
  $('#fgo').disabled = !live; m.className = '';
  if (!live) { m.textContent = n ? 'Các môn đã chọn đều thi trước hoặc đúng ngày bắt đầu. Kiểm tra lại ngày thi.' : 'Chọn ít nhất một môn.'; return; }
  const {p} = build(o), late = n - Object.values(o.subs).filter(d => d >= o.start).length;
  m.innerHTML = `Cần khoảng <b>${Math.round(p.need)} giờ</b> để học hết phần còn lại. ` + (p.rate > 4 ? 'Thời gian quá ít, có ngày sẽ vượt số giờ bạn chọn. Nên tăng số giờ hoặc bớt ngày nghỉ.' : p.rate > .88 ? 'Bạn chưa đủ giờ trước một số buổi thi nên thời lượng từng việc sẽ được rút ngắn cho vừa.' : 'Bạn đủ giờ, lịch sẽ có khoảng trống để ôn lại.') + (late ? ` Có ${late} môn đã qua ngày thi nên không xếp lịch.` : '');
  m.className = p.rate > .88 ? 'warn' : '';
}
app.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'add') { setTasks([...TASKS, {id: 'c:' + Date.now(), s: '', d: $('#ad').value, h: Math.max(5, +$('#ah').value || 30) / 60, t: $('#at').value.trim() || 'Việc riêng', g: ''}]); render(true); $('#at').focus(); return; } if (e.target.id !== 'form') return; const o = formNow(); if ($('#fgo').disabled) return; const {l} = build(o); put('cfg', 'o', o); setTasks(l); UI.form = false; saveUI(); render(); });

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
  const n = D[s].q.filter(q => get(s, q.n)?.l === 1).length; return [n, D[s].q.length, `${n}/${D[s].q.length} câu làm đúng`];
}

/* ---------- LỊCH ÔN ---------- */
const taskHTML = (t, p = 'a') => {
  const on = !!get('plan', t.id), id = esc(t.id);
  if (p === 'a' && UI.edit) return `<div class="task ed"><input type="text" maxlength="300" data-a="ed" data-f="t" data-k="${id}" aria-label="Nội dung việc" value="${esc(t.t)}"><input type="date" data-a="ed" data-f="d" data-k="${id}" aria-label="Ngày học" value="${esc(t.d)}"><label class="mn"><input type="number" min="5" max="600" step="5" data-a="ed" data-f="h" data-k="${id}" aria-label="Số phút" value="${Math.round(t.h * 60)}"> phút</label><button data-a="del" data-k="${id}">Xóa</button></div>`;
  return `<div class="task"><input type="checkbox" id="${p}-${id}" data-a="tick" data-k="${id}" ${on ? 'checked' : ''}><label for="${p}-${id}"><span class="${on ? 'done' : ''}">${esc(t.t)}</span><small>${SUB[t.s] ? SUB[t.s].s + ' · ' : ''}${hrs(t.h)}</small></label>${t.g ? `<button data-a="go" data-go="${esc(t.g)}">Mở</button>` : ''}</div>`;
};
function vLich() {
  if (UI.wait) { app.innerHTML = '<p class="in load">Đang tải lộ trình của bạn…</p>'; return; }
  if (!ORDER.length || UI.form) return vForm();
  const nx = ORDER.find(s => left(SUB[s].d) >= 0);
  const cd = ORDER.map(s => {
    const n = left(SUB[s].d), [a, b, t] = prog(s), x = SUB[s];
    return `<div class="${s === nx ? 'next' : ''}"><span class="tile">${T.i[s]}</span><div><h2>${x.s}</h2><p>${WD[day(x.d).getDay()]}, ${dm(x.d)} · ${x.f.split(',')[0]}</p></div><b>${n > 0 ? `${n}<small>ngày</small>` : `<small>${n ? 'Đã thi' : 'Hôm nay'}</small>`}</b><div class="bar"><i style="width:${a / b * 100}%"></i></div><p class="pt">${t}</p></div>`;
  }).join('');
  let ti = PLAN.findIndex(p => left(p[0]) >= 0 && p[1].length); const T0 = PLAN[ti], n = T0 ? left(T0[0]) : 0;
  const debt = PLAN.filter(p => left(p[0]) < 0).flatMap(p => p[1]).filter(t => !get('plan', t.id) && !(SUB[t.s] && left(SUB[t.s].d) < 0));
  const logs = Object.entries(ST.log).filter(e => e[1][0]).sort((a, b) => b[0] - a[0]).slice(0, 5);
  const nn = nx ? left(SUB[nx].d) : -1, td = T0 ? T0[1] : [], dn = td.filter(t => get('plan', t.id)).length, nt = td.find(t => !get('plan', t.id) && t.g);
  app.innerHTML = `<div class="in pad home">${banner()}<section class="hero"><div><p class="hi">${ME?.displayName ? 'Chào ' + esc(ME.displayName.split(' ').pop()) + '!' : 'Chào bạn!'}</p><h1>${!nx ? 'Bạn đã thi xong hết rồi' : nn ? `Còn ${nn} ngày tới buổi thi ${SUB[nx].s}` : `Hôm nay thi ${SUB[nx].s}`}</h1>
  ${nt ? `<p class="nt">Tiếp theo: ${esc(nt.t)}</p><div class="row"><button class="wh" data-a="go" data-go="${esc(nt.g)}">Học tiếp</button><button class="ol" data-a="tolich">Xem cả lịch</button></div>` : `<p class="nt">${td.length && n === 0 ? 'Bạn đã xong hết việc hôm nay.' : 'Nghỉ ngơi một chút nhé.'}</p><div class="row"><button class="ol" data-a="tolich">Xem cả lịch</button></div>`}
  ${td.length ? `<div class="hp"><div class="bar"><i id="hpb" style="width:${dn / td.length * 100}%"></i></div><span id="hpt">${dn}/${td.length} việc ${n === 0 ? 'hôm nay' : 'ngày ' + dm(T0[0])}</span></div>` : ''}</div>${T.cua}</section>
  <div class="two"><section class="card"><h2>${!T0 ? 'Đã xong lịch ôn' : n === 0 ? 'Việc hôm nay' : n === 1 ? 'Bắt đầu từ ngày mai' : 'Việc tiếp theo, ' + dm(T0[0])}</h2>${T0 ? T0[1].map(t => taskHTML(t, 'b')).join('') : '<p>Chúc bạn nghỉ ngơi thật tốt.</p>'}
  ${debt.length ? `<h3>Còn nợ từ hôm trước (${debt.length})</h3>${debt.slice(-6).map(t => taskHTML(t, 'c')).join('')}<button data-a="redo-plan" style="margin-top:12px">Chia lại từ hôm nay</button>` : ''}</section>
  <div class="side"><section class="card cd"><h2 class="hd">Lịch thi</h2>${cd}</section><section class="card"><h2>Cần chú ý</h2>
  ${ORDER.includes('xh') ? `<div class="stat"><b>${allXh().filter(q => get('xh', q.n) != null && get('xh', q.n) < 2).length}</b><span>câu vấn đáp ở mức Chưa hoặc Tạm<br><button class="txt" data-a="go" data-go="boc:yeu">Bốc câu chưa thuộc</button></span></div>` : ''}
  ${['kh', 'tl'].filter(s => ORDER.includes(s)).map(s => `<div class="stat"><b>${wrong(s).length}</b><span>câu ${SUB[s].s} từng sai, chưa làm lại đúng<br><button class="txt" data-a="go" data-go="sai:${s}" ${wrong(s).length ? '' : 'disabled'}>Làm lại câu sai</button></span></div>`).join('')}
  ${logs.length ? `<h3>Lượt thi gần đây</h3>${logs.map(([k, [v]]) => { const t = new Date(+k); return `<p class="sm">${t.getDate()}/${t.getMonth() + 1} · ${esc(v.t)}: <b>${+v.r}/${+v.n}</b></p>`; }).join('')}` : ''}</section></div></div>
  <section class="card" id="ca-lich"><div class="row sp"><h2>Cả lịch ôn</h2><div class="row"><button data-a="edit" aria-pressed="${!!UI.edit}">${UI.edit ? 'Xong' : 'Sửa từng việc'}</button><button data-a="form">Đổi môn, ngày thi, số giờ</button></div></div>
  ${UI.edit ? `<form id="add" class="task ed"><input type="text" id="at" maxlength="300" placeholder="Thêm việc của bạn" aria-label="Việc mới" required><input type="date" id="ad" aria-label="Ngày học" value="${T0 ? T0[0] : iso(today())}" required><label class="mn"><input type="number" id="ah" min="5" max="600" step="5" value="30" aria-label="Số phút"> phút</label><button class="pri">Thêm</button></form>` : ''}${PLAN.map(([d, l]) => { const e = ORDER.filter(s => SUB[s].d === d), k = left(d); const dn = l.filter(t => get('plan', t.id)).length; return `<details class="day ${k < 0 ? 'past' : k === 0 ? 'now' : ''}" ${UI.edit || (T0 && d === T0[0]) ? 'open' : ''}><summary><b>${dm(d)}</b><span>${k === 0 ? 'Hôm nay' : WD[day(d).getDay()]}${l.length ? `<small>${l.length} việc · ${hrs(l.reduce((a, t) => a + t.h, 0))}</small>` : ''}</span>${e.length ? `<em class="ex">Thi ${e.map(s => SUB[s].s).join(', ')}</em>` : l.length ? `<em>${dn}/${l.length}</em>` : ''}</summary><div class="body">${e.map(s => `<p class="exam">Thi ${SUB[s].t}, ${SUB[s].f.toLowerCase()}</p>`).join('')}${l.map(t => taskHTML(t)).join('')}</div></details>`; }).join('')}</section></div>`;
}
function go(g) {
  const [a, b, c] = g.split(':');
  if (a === 'vd') learn(+b);
  if (a === 'gap') nav('hoc-gap');
  if (a === 'cau') { UI.hoc = +b; nav('van-dap'); }
  if (a === 'boc') { UI.hoc = 0; UI.scope = b === 'yeu' ? 'yeu' : 'all'; doDraw(); nav('van-dap'); }
  if (a === 'on') { UI.on = b; UI.onI = +(c || 0); nav('on-nhanh'); }
  if (a === 'bai') { UI.es = +b; UI.tab = 'dan'; nav('tu-luan'); }
  if (a === 'tn') startChapter(b, +c);
  if (a === 'sai') startQuiz(b, shuffle(wrong(b)).slice(0, 50), 'Câu từng sai, ' + SUB[b].s, 'luyen');
  if (a === 'de') b === 'tl' ? mock() : startQuiz('kh', D.kh.exams[+b], 'Đề thi thử số ' + (+b + 1), 'thi');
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
    if (w && UI.wend) { const s = (UI.wend - Date.now()) / 1000; w.textContent = s > 0 ? mmss(s) : 'Hết giờ'; w.classList.toggle('low', s < 300); }
    if (d && UI.quiz?.end && !UI.quiz.done) { const s = (UI.quiz.end - Date.now()) / 1000; d.textContent = mmss(s); d.classList.toggle('low', s < 300); if (s <= 0) finish(); }
  };
  f(); clock = setInterval(f, 500);
}

/* ---------- TRẮC NGHIỆM ---------- */
const wrong = s => D[s].q.filter(q => get(s, q.n)?.l === 0).map(q => q.n);
function startQuiz(s, ids, t, mode) {
  if (!ids.length) return;
  UI.quiz = {s, ids, t, mode, ord: ids.map(n => qOf(s, n).f ? [0, 1, 2, 3] : shuffle([0, 1, 2, 3])), ans: ids.map(() => null), i: 0, end: mode === 'thi' ? Date.now() + ids.length * 6e4 : 0, done: false}; saveUI(); nav('trac-nghiem');
}
function startChapter(s, c) {
  const n = UI.cnt ?? 20, q = D[s].q.filter(x => x.c === c), pr = x => { const r = get(s, x.n); return !r ? 1 : r.l === 0 ? 0 : 2; };
  const ids = q.map(x => [pr(x), x.n]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[1]);
  startQuiz(s, n ? ids.slice(0, n) : ids, D[s].ch[c].split('. ')[0] + ', ' + SUB[s].s, UI.mode || 'luyen');
}
function mock() {
  const q = D.tl.q, N = 50; let ids = [];
  D.tl.ch.forEach((_, c) => { const l = q.filter(x => x.c === c).map(x => x.n); ids.push(...shuffle(l).slice(0, Math.round(l.length / q.length * N))); });
  const rest = shuffle(q.map(x => x.n).filter(n => !ids.includes(n))); while (ids.length < N) ids.push(rest.pop());
  startQuiz('tl', shuffle(ids).slice(0, N), 'Đề ngẫu nhiên 50 câu', 'thi');
}
function vTrac() {
  if (UI.quiz) return UI.quiz.done ? vDone() : vQuiz();
  const m = UI.mode || 'luyen', n = UI.cnt ?? 20;
  app.innerHTML = `<div class="in pad"><h1>Trắc nghiệm</h1><div class="row set"><div class="row"><span>Cách làm</span><button data-a="mode" data-v="luyen" aria-pressed="${m === 'luyen'}">Luyện, xem đáp án ngay</button><button data-a="mode" data-v="thi" aria-pressed="${m === 'thi'}">Thi, chấm ở cuối</button></div><div class="row"><label for="cnt-q">Số câu mỗi lượt</label><select id="cnt-q">${[10, 20, 40, 0].map(v => `<option value="${v}" ${v === n ? 'selected' : ''}>${v || 'Tất cả'}</option>`).join('')}</select></div></div>
  <div class="subs">${['kh', 'tl'].map(s => { const w = wrong(s), nw = D[s].q.filter(q => !get(s, q.n)).length; return `<section class="card"><h2>${SUB[s].t}</h2><p class="mut">${ORDER.includes(s) ? `Thi ${dm(SUB[s].d)} · ` : ''}${D[s].q.length} câu · còn ${nw} câu chưa làm</p>
  ${D[s].ch.map((c, i) => { const q = D[s].q.filter(x => x.c === i), g = q.filter(x => get(s, x.n)?.l === 1).length, b = q.filter(x => get(s, x.n)?.l === 0).length; return `<div class="ch"><div><b>${esc(c)}</b><div class="sm mut">${g} đúng, ${b} sai trên ${q.length} câu</div></div><button data-a="chap" data-s="${s}" data-c="${i}" aria-label="Làm ${esc(c)}">Làm</button><div class="pb"><i style="width:${g / q.length * 100}%"></i><u style="width:${b / q.length * 100}%"></u></div></div>`; }).join('')}
  <div class="row" style="margin-top:18px">${s === 'kh' ? '<button class="pri" data-a="go" data-go="de:0">Đề thi thử số 1</button><button class="pri" data-a="go" data-go="de:1">Đề thi thử số 2</button>' : '<button class="pri" data-a="go" data-go="de:tl">Đề ngẫu nhiên 50 câu</button>'}<button data-a="go" data-go="sai:${s}" ${w.length ? '' : 'disabled'}>Câu sai (${w.length})</button></div></section>`; }).join('')}</div></div>`;
}
const qOf = (s, n) => D[s].q[n % 1000 - 1];
function vQuiz() {
  const z = UI.quiz, q = qOf(z.s, z.ids[z.i]), a = z.ans[z.i], show = z.mode === 'luyen' && a != null, N = z.ids.length, dn = z.ans.filter(x => x != null).length;
  app.innerHTML = `<div class="in pad"><div class="quiz"><div class="row sp"><button class="txt" data-a="quit">Thoát</button><span class="mut">${esc(z.t)}</span>${z.end ? '<span class="clock" id="qclock"></span>' : `<b>${z.i + 1}/${N}</b>`}</div><div class="prog"><i style="width:${dn / N * 100}%"></i></div>
  <p class="qs" id="qs" tabindex="-1">${z.i + 1}. ${esc(q.s)}</p>
  ${z.ord[z.i].map((o, k) => `<button class="opt ${show ? (o === q.a ? 'good' : o === a ? 'bad' : '') : o === a ? 'sel' : ''}" data-a="pick" data-o="${o}" ${show ? 'disabled' : ''}><b>${'ABCD'[k]}</b><span>${esc(q.o[o])}</span>${show && o === q.a ? '<i>Đúng</i>' : show && o === a ? '<i>Bạn chọn</i>' : ''}</button>`).join('')}
  ${show ? `<div class="exp" role="status"><b>${a === q.a ? 'Đúng.' : 'Chưa đúng.'}</b> ${q.w ? '<b class="warn">Đáp án trong file khác giáo trình, xem kỹ:</b> ' : ''}${esc(q.e)}</div>` : ''}
  <div class="row sp" style="margin-top:16px"><button data-a="prev" ${z.i ? '' : 'disabled'}>Câu trước</button>${z.i < N - 1 ? `<button class="pri" data-a="next">Câu sau</button>` : `<button class="pri" data-a="end">Xem kết quả</button>`}</div>
  ${z.mode === 'thi' ? `<div class="grid">${z.ids.map((_, i) => `<button data-a="jump" data-i="${i}" class="${z.ans[i] != null ? 'has' : ''} ${i === z.i ? 'cur' : ''}" aria-label="Câu ${i + 1}">${i + 1}</button>`).join('')}</div><div class="row" style="margin-top:18px"><button data-a="end" class="yel">Nộp bài (${dn}/${N} câu đã làm)</button></div><p id="warn" role="status" class="sm"></p>` : '<p class="sm mut kbd" style="margin-top:20px">Trên máy tính: phím A–D để chọn, Enter để sang câu.</p>'}</div></div>`;
  tickClock();
}
const mark = (s, n, ok) => { const o = get(s, n) || {r: 0, w: 0}; put(s, n, {r: o.r + (ok ? 1 : 0), w: o.w + (ok ? 0 : 1), l: ok ? 1 : 0}); };
function pick(o) {
  const z = UI.quiz, n = z.ids[z.i]; if (z.mode === 'luyen' && z.ans[z.i] != null) return;
  z.ans[z.i] = o; if (z.mode === 'luyen') mark(z.s, n, o === qOf(z.s, n).a);
  saveUI(); vQuiz();
}
function step(d) { const z = UI.quiz; z.i = Math.max(0, Math.min(z.ids.length - 1, z.i + d)); saveUI(); vQuiz(); scrollTo(0, 0); $('#qs').focus({preventScroll: true}); }
function finish() {
  const z = UI.quiz; if (z.done) return; z.done = true;
  if (z.mode === 'thi') z.ids.forEach((n, i) => { if (z.ans[i] != null) mark(z.s, n, z.ans[i] === qOf(z.s, n).a); });
  const r = z.ids.filter((n, i) => z.ans[i] === qOf(z.s, n).a).length;
  if (z.mode === 'thi') put('log', Date.now(), {t: z.t, r, n: z.ids.length});
  saveUI(); if (route() === 'trac-nghiem') { vDone(); scrollTo(0, 0); }
}
function vDone() {
  const z = UI.quiz, did = z.mode === 'thi' ? z.ids.map((_, i) => i) : z.ids.map((_, i) => i).filter(i => z.ans[i] != null), r = did.filter(i => z.ans[i] === qOf(z.s, z.ids[i]).a).length, bad = did.filter(i => z.ans[i] !== qOf(z.s, z.ids[i]).a);
  const p = did.length ? r / did.length * 10 : 0;
  app.innerHTML = `<div class="in pad"><div class="quiz"><p class="mut">${esc(z.t)}</p><h1 class="score">${r}<small>/${did.length} câu đúng</small></h1><p>${z.mode === 'thi' ? `Tương đương ${p.toFixed(1).replace('.', ',')} điểm. ${p >= 9 ? 'Đã đạt mục tiêu 9 điểm.' : `Cần đúng từ ${Math.ceil(did.length * .9)} câu để đạt 9 điểm.`}` : bad.length ? 'Các câu sai đã được lưu để bạn làm lại.' : did.length ? 'Đúng hết các câu đã làm.' : 'Bạn chưa trả lời câu nào.'}</p>
  <div class="row" style="margin:18px 0 26px">${bad.length ? '<button class="pri" data-a="redo">Làm lại câu sai</button>' : ''}<button data-a="quit">Về danh sách</button></div>
  ${bad.length ? '<h2>Xem lại câu sai</h2>' : ''}${bad.map(i => { const q = qOf(z.s, z.ids[i]); return `<div class="rev"><p><b>${esc(q.s)}</b></p>${z.ans[i] == null ? '<p class="mut">Bạn bỏ trống câu này.</p>' : `<p style="color:var(--red)">Bạn chọn: ${esc(q.o[z.ans[i]])}</p>`}<p style="color:var(--ok)">Đáp án: ${esc(q.o[q.a])}</p><p class="mut">${esc(q.e)}</p></div>`; }).join('')}</div></div>`;
}

/* ---------- TỰ LUẬN ---------- */
function vLuan() {
  const q = D.cs.qs.find(x => x.n === UI.es);
  if (!q) {
    app.innerHTML = `<div class="in pad"><div class="two"><section><h1>Tự luận</h1><p class="mut" style="margin:10px 0 18px">${SUB.cs.t}${ORDER.includes('cs') ? ', thi ' + dm(SUB.cs.d) : ''}</p>${D.cs.qs.map(x => `<button class="es" data-a="es" data-n="${x.n}"><b>${x.n}</b><span>${esc(x.t)}</span>${tag('cs', x.n)}</button>`).join('')}</section><section class="card"><h2>Một bài 9 điểm cần có gì</h2>${doc(D.cs.intro)}</section></div></div>`; return;
  }
  const t = UI.tab || 'dan', TB = {dan: 'Dàn ý', viet: 'Viết thử', mau: 'Bài mẫu'};
  const own = get('nhap', 'c' + q.n) || '', ck = get('nhap', 'k' + q.n) || {}, pts = q.ol.flatMap(b => b.k === 'li' || b.k === 'n' ? [b] : b.k === 't' ? b.r.slice(1).flatMap(r => r.slice(1).map((c, i) => ({h: `<b>${r[0].replace(/<.*?>/g, '')}, ${b.r[0][i + 1].replace(/<.*?>/g, '').toLowerCase()}:</b> ${c}`}))) : []);
  const words = s => s.trim() ? s.trim().split(/\s+/).length : 0;
  let b = '';
  if (t === 'dan') b = tools() + `<p class="key">${esc(q.key)}</p>${doc(q.ol)}<h3>Lỗi hay mất điểm</h3><p class="doc">${q.err}</p>`;
  if (t === 'mau') b = tools() + doc(q.b) + `<h3>Lỗi hay mất điểm</h3><p class="doc">${q.err}</p>`;
  if (t === 'viet') b = `<div class="row" style="margin-bottom:12px"><label for="mins">Thời gian</label><select id="mins">${[5, 30, 45, 60].map(v => `<option value="${v}" ${v === (UI.mins || 45) ? 'selected' : ''}>${v} phút</option>`).join('')}</select><button data-a="wclock" class="yel">${UI.wend ? 'Dừng giờ' : 'Bắt đầu'}</button><span class="clock" id="wclock"></span></div><label for="nhap" class="sm mut">Viết dàn ý hoặc cả bài, không nhìn tài liệu. Bài tự lưu khi bạn gõ.</label><textarea id="nhap" data-n="${q.n}">${esc(own)}</textarea><p class="sm mut" id="wc">${words(own)} chữ</p>
  <h3>Chấm theo dàn ý</h3><p class="mut">Mở phần này sau khi viết xong, tick những ý bài bạn đã có.</p>${UI.cham ? (pts.length ? pts.map((p, i) => `<label class="chk"><input type="checkbox" data-a="ck" data-i="${i}" id="ck${i}" ${ck[i] ? 'checked' : ''}><span>${p.h}</span></label>`).join('') : doc(q.ol)) + (pts.length ? `<p style="margin-top:12px"><b id="ckn">${pts.filter((_, i) => ck[i]).length}/${pts.length} ý</b></p>` : '') : '<button data-a="cham">Mở dàn ý để chấm</button>'}`;
  app.innerHTML = `<div class="in pad"><button class="txt" data-a="es" data-n="0">Danh sách 9 câu</button><h1 style="font-size:clamp(23px,3.4vw,32px);line-height:1.3;max-width:26em">Câu ${q.n}. ${esc(q.t)}</h1><p style="max-width:760px;margin-top:12px" class="mut">${q.an}</p><div class="card"><div class="tabs" style="margin-top:0">${Object.entries(TB).map(([k, v]) => `<button data-a="tab" data-v="${k}" aria-pressed="${k === t}">${v}</button>`).join('')}</div>${b}<p style="margin:26px 0 8px">Mức thuộc câu này</p>${rateBtns('cs', q.n)}</div></div>`;
  tickClock();
}

/* ---------- ÔN NHANH ---------- */
function vNhanh() {
  const s = UI.on || ORDER.find(x => left(SUB[x].d) >= 0) || ALL[0], i = UI.onI || 0; let tabs = [], b = '';
  if (s === 'xh') {
    const weak = allXh().filter(q => !q.old && get('xh', q.n) !== 2), k = D.xh.clusters[i - 1], qs = k ? k.qs : weak;
    tabs = [`Chưa thuộc (${weak.length})`, ...D.xh.clusters.map(ck), 'Cách làm tình huống'];
    b = i > D.xh.clusters.length ? `<h2>Cách làm câu tình huống</h2>${doc(D.xh.guide)}` : `<h2>${k ? `${ck(k)}. ${esc(k.name)}` : 'Các câu chưa thuộc'}</h2>${k?.note ? `<p class="sm mut">${k.note}</p>` : ''}${qs.map(q => `<section class="rev"><h2 style="font-size:20px">${nm(q)}. ${esc(q.t)}${q.tag ? ` <span class="sm mut">[${esc(q.tag)}]</span>` : ''}</h2>${de(q)}${doc(q.b)}${rateBtns('xh', q.n)}</section>`).join('') || '<p>Bạn đã thuộc hết các câu.</p>'}`;
  }
  else if (s === 'cs') b = D.cs.qs.map(q => `<section style="margin-bottom:34px"><h2>Câu ${q.n}. ${esc(q.t)}</h2><p class="key" style="max-width:760px">${esc(q.key)}</p>${doc(q.ol)}</section>`).join('');
  else { tabs = ['Tổng ôn', ...D[s].th.map(t => t.t.split('. ')[0].replace('CHƯƠNG', 'Chương').replace(' lý thuyết', ''))]; b = i ? `<h2>${esc(D[s].th[i - 1].t)}</h2>` + doc(D[s].th[i - 1].b) : D[s].sum.map(x => `<h2 style="margin-top:22px">${esc(x.t)}</h2>${doc(x.b)}`).join(''); }
  app.innerHTML = `<div class="in pad"><h1>Ôn nhanh</h1><div class="tabs" role="group" aria-label="Môn">${ALL.map(x => `<button data-a="on" data-v="${x}" aria-pressed="${x === s}">${SUB[x].s}</button>`).join('')}</div>${tabs.length ? `<div class="tabs" role="group" aria-label="Phần" style="margin-top:-8px">${tabs.map((t, k) => `<button data-a="oni" data-i="${k}" aria-pressed="${k === i}">${esc(t)}</button>`).join('')}</div>` : ''}<div class="card">${tools()}${b}</div></div>`;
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
  const i = UI.gl || 0; if (auL !== i || auM !== m) { auL = i; auM = m; AU.src = `audio/${m}${i + 1}.mp3?v=12`; }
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

/* ---------- điều hướng và sự kiện ---------- */
const V = {'lich': vLich, 'van-dap': vVan, 'trac-nghiem': vTrac, 'tu-luan': vLuan, 'on-nhanh': vNhanh, 'hoc-gap': vGap}; if (!SUB.xh) { delete V['van-dap']; delete V['hoc-gap']; }
const route = () => { const h = location.hash.slice(1); return V[h] ? h : 'lich'; };
function render(keep) {
  const y = scrollY, r = route(); clearInterval(clock);
  $$('#nav a').forEach(a => a.getAttribute('href') === '#' + r ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  app.classList.toggle('mask', !!UI.mask && r !== 'lich' && r !== 'trac-nghiem'); app.style.setProperty('--fs', 16.5 + (UI.fs || 0) * 1.5 + 'px');
  V[r](); scrollTo(0, keep ? y : 0);
  $$('.tabs [aria-pressed=true]').forEach(b => { const p = b.parentNode; p.scrollLeft = b.offsetLeft - p.offsetLeft - 16; });
}
let skip = false;
function nav(r) { if (route() !== r || !location.hash) { skip = true; location.hash = r; } saveUI(); render(); }
addEventListener('hashchange', () => { if (skip) { skip = false; return; } render(); });
$('#nav').addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.hasAttribute('aria-current')) { const r = route(); if (r === 'van-dap') UI.hoc = 0; if (r === 'tu-luan') UI.es = 0; if (r === 'trac-nghiem' && UI.quiz?.done) UI.quiz = null; saveUI(); render(); } });
app.addEventListener('click', e => {
  const w = e.target.closest('.mask .kw'); if (w) { w.classList.toggle('on'); return; }
  const b = e.target.closest('[data-a]'); if (!b || b.type === 'checkbox') return; const d = b.dataset, z = UI.quiz;
  if (GA[d.a]) return GA[d.a](d);
  ({
    form: () => { UI.form = true; UI.edit = false; saveUI(); render(); }, formx: () => { UI.form = false; saveUI(); render(); }, edit: () => { UI.edit = !UI.edit; saveUI(); render(true); },
    del: () => { setTasks(TASKS.filter(t => t.id !== d.k)); render(true); },
    'redo-plan': () => { const o = {...get('cfg', 'o'), start: iso(today())}, {l} = build(o); put('cfg', 'o', o); setTasks(l); render(); },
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
    es: () => { UI.es = +d.n; UI.tab = 'dan'; UI.cham = false; UI.wend = 0; saveUI(); render(); }, tab: () => { UI.tab = d.v; saveUI(); render(true); }, cham: () => { UI.cham = true; saveUI(); render(true); },
    wclock: () => { UI.wend = UI.wend ? 0 : Date.now() + (UI.mins || 45) * 6e4; saveUI(); b.textContent = UI.wend ? 'Dừng giờ' : 'Bắt đầu'; if (!UI.wend) $('#wclock').textContent = ''; tickClock(); },
    on: () => { UI.on = d.v; UI.onI = 0; saveUI(); render(); }, oni: () => { UI.onI = +d.i; saveUI(); render(); }
  })[d.a]?.();
});
app.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (t.closest('#form')) check();
  if (d.a === 'ed') { const v = d.f === 'h' ? Math.min(600, Math.max(5, +t.value || 30)) / 60 : t.value.trim(); if (v) setTasks(TASKS.map(x => x.id === d.k ? {...x, [d.f]: v} : x)); if (d.f === 'd' || !v) render(true); }
  if (d.a === 'tick') { put('plan', d.k, t.checked ? 1 : null); $$(`[data-a=tick]`).filter(x => x.dataset.k === d.k).forEach(x => { x.checked = t.checked; $('span', x.nextElementSibling).className = t.checked ? 'done' : ''; }); if ($('#hpb')) { const l = PLAN.find(p => left(p[0]) >= 0 && p[1].length)[1], k = l.filter(x => get('plan', x.id)).length; $('#hpb').style.width = k / l.length * 100 + '%'; $('#hpt').textContent = $('#hpt').textContent.replace(/^\d+/, k); } }
  if (d.a === 'gt') { put('xh', d.k, t.checked ? 1 : null); $('span', t.nextElementSibling).className = t.checked ? 'done' : ''; }
  if (d.a === 'ck') { const k = 'k' + UI.es, o = {...get('nhap', k)}; o[d.i] = t.checked; put('nhap', k, o); const c = $$('[data-a=ck]'); $('#ckn').textContent = `${c.filter(x => x.checked).length}/${c.length} ý`; }
  if (t.id === 'scope') { UI.scope = t.value; saveUI(); } if (t.id === 'cnt-q') { UI.cnt = +t.value; saveUI(); } if (t.id === 'mins') { UI.mins = +t.value; saveUI(); }
});
app.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'find') { UI.find = t.value; list(); }
  if (t.id === 'nhap') { put('nhap', 'c' + t.dataset.n, t.value); $('#wc').textContent = (t.value.trim() ? t.value.trim().split(/\s+/).length : 0) + ' chữ'; }
});
app.addEventListener('toggle', e => { const d = e.target; if (d.dataset?.q && d.open && !$('.body', d)) { const q = allXh().find(x => x.n === +d.dataset.q); d.insertAdjacentHTML('beforeend', `<div class="body">${q.tag ? `<p class="sm mut">Phần này ${esc(q.tag.replace('phần lớn', 'phần lớn là'))}, nên đối chiếu vở ghi.</p>` : ''}${de(q)}${doc(q.b)}${rateBtns('xh', q.n)}</div>`); } }, true);
addEventListener('keydown', e => {
  if (route() !== 'trac-nghiem' || !UI.quiz || UI.quiz.done || e.ctrlKey || e.metaKey || e.altKey) return; const i = 'abcd'.indexOf(e.key.toLowerCase()), z = UI.quiz;
  if (e.key.length === 1 && i >= 0) pick(z.ord[z.i][i]);
  if (e.key === 'Enter' && z.ans[z.i] != null && !e.target.closest('button,a')) { e.preventDefault(); z.i < z.ids.length - 1 ? step(1) : z.mode === 'luyen' && finish(); }
});
/* sang ngày mới khi trang vẫn mở */
let dk = today().getTime(); document.addEventListener('visibilitychange', () => { if (!document.hidden && today().getTime() !== dk) { dk = today().getTime(); if (!busy()) render(true); } });

(async () => {
  try {
    const f = async n => { const r = await fetch(`data/${n}.json?v=12`); if (!r.ok) throw r.status; return r.json(); };
    const [cs, kh, tl] = await Promise.all(['cs', 'kh', 'tl'].map(f)); D = {cs, kh, tl};
    if (SUB.xh) { const [xh, th, giang] = await Promise.all(['xh', 'th', 'giang'].map(f)); xh.clusters.forEach(c => { c.qs = c.qs.filter(q => !BO.includes(q.n)); }); xh.clusters = [...xh.clusters.filter(c => c.qs.length), ...th.clusters]; xh.guide = th.guide; Object.assign(D, {xh, giang}); }
    load(); render(); connect();
  } catch (e) { app.innerHTML = '<p class="in load">Không tải được tài liệu ôn. Hãy tải lại trang.</p>'; console.error(e); }
})();
}

/* Gửi thông báo nhắc học khi web đã đóng. Chạy bằng GitHub Actions (.github/workflows/nhac.yml).
   Khóa nằm trong GitHub Secrets, tên FIREBASE_SERVICE_ACCOUNT. Nhật ký của kho là công khai nên chỉ in số lượng, không in tên, lịch hay mã thiết bị. */
import {createSign, createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const MON = {kh: 'Khoa học nhận thức', cs: 'Sinh lý thần kinh', tl: 'Tâm lý học nhân cách'};
const hm = m => Math.floor(m / 60) % 24 + ':' + String(m % 60).padStart(2, '0');
const yen = (m, [a, b]) => a === b ? false : a < b ? m >= a && m < b : m >= a || m < b;
export const bam = t => createHash('sha256').update(t).digest('hex').slice(0, 16);

/* giờ trên đồng hồ của người học; z là getTimezoneOffset của máy, Việt Nam là -420 */
export const gio = (t, z = -420) => { const d = new Date(t - z * 6e4); return {d: d.toISOString().slice(0, 10), m: d.getUTCHours() * 60 + d.getUTCMinutes()}; };

/* Chọn nhiều nhất một lời nhắc cho lần chạy này. sent là các lời đã gửi hôm nay, tối đa 3. */
export function chon(cfg, plan, sent, t, z) {
  const N = gio(t, z), o = cfg.o?.[0], q = cfg.nhac?.[0] || [1350, 420];
  if (!o?.subs || yen(N.m, q) || sent.length >= 3) return null;
  const xong = i => !!plan[i]?.[0], het = x => x.a + Math.round(x.h * 60);
  const T = (cfg.tasks?.[0] || []).filter(x => x.d === N.d && x.a != null && x.s !== 'xh' && (!o.subs[x.s] || o.subs[x.s] >= N.d)), ch = T.filter(x => !xong(x.id));
  const toi = N.m >= 1230;
  /* trước 20:30 chỉ dùng 2 lời, để dành 1 lời cho buổi tối */
  if (toi || sent.length < 2) {
    /* GitHub thường chạy cách nhau 40–45 phút, nên khoảng nhắc phải rộng hơn thế */
    const a = ch.filter(x => x.a - N.m <= 30 && N.m - x.a <= 30 && N.m < het(x) && !sent.includes('a' + x.id) && !T.some(y => y !== x && het(y) <= x.a && het(y) > x.a - 20)).sort((x, y) => x.a - y.a)[0];
    if (a) return {id: 'a' + a.id, t: a.a > N.m ? 'Sắp đến giờ học' : 'Đến giờ học rồi', b: `${hm(a.a)} · ${MON[a.s] ? MON[a.s] + ': ' : ''}${a.t}`, go: 'tiep'};
  }
  /* vừa tick việc gì trong 90 phút qua thì người học đang học, không nhắc nữa */
  if (Object.values(plan).some(x => x?.[0] && t - x[1] < 54e5)) return null;
  const lo = ch.filter(x => het(x) + 30 <= N.m);
  if (!lo.length) return null;
  if (toi) return sent.includes('c') ? null : {id: 'c', t: `Hôm nay còn ${lo.length} việc chưa tick`, b: 'Học rồi thì tick, chưa kịp thì mở web để dời sang giờ khác.', go: 'lich'};
  if (sent.length < 2 && !sent.some(i => i[0] === 'b')) { const x = lo.find(x => N.m - het(x) <= 240); if (x) return {id: 'b' + x.id, t: 'Bạn có quên việc này không?', b: `${x.t}. Học rồi thì tick, chưa kịp thì mở web để dời sang giờ khác.`, go: 'lich'}; }
  return null;
}

/* gửi thử: việc kế tiếp trong lịch, không tính vào 3 lời mỗi ngày */
export function thu(cfg, plan, t, z) {
  const N = gio(t, z), x = (cfg.tasks?.[0] || []).filter(x => x.d && x.a != null && x.s !== 'xh' && !plan[x.id]?.[0] && (x.d > N.d || (x.d === N.d && x.a + Math.round(x.h * 60) > N.m))).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.a - b.a)[0];
  return {t: 'Gửi thử: lời nhắc học', b: x ? `${hm(x.a)} ${x.d === N.d ? 'hôm nay' : 'ngày ' + +x.d.slice(8) + '/' + +x.d.slice(5, 7)} · ${MON[x.s] ? MON[x.s] + ': ' : ''}${x.t}` : 'Lịch của bạn không còn việc nào sắp tới.', go: x?.d === N.d ? 'tiep' : 'lich', tag: 'thu'};
}
class Loi extends Error {} /* câu báo lỗi tự viết, in ra nhật ký được */
const b64 = x => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
async function goi(url, o = {}) {
  for (let i = 0; ; i++) {
    let r; try { r = await fetch(url, {...o, signal: AbortSignal.timeout(20000)}); } catch (e) { if (i < 2) { await new Promise(z => setTimeout(z, 1500 * (i + 1))); continue; } throw new Loi('Không kết nối được máy chủ Google'); }
    if ((r.status === 429 || r.status >= 500) && i < 2) { await new Promise(z => setTimeout(z, 1500 * (i + 1))); continue; }
    return r;
  }
}
async function quyen(k) {
  const n = Math.floor(Date.now() / 1000), h = b64({alg: 'RS256', typ: 'JWT'}) + '.' + b64({iss: k.client_email, aud: 'https://oauth2.googleapis.com/token', iat: n, exp: n + 3600, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging'});
  const s = createSign('RSA-SHA256').update(h).sign(k.private_key, 'base64url');
  const r = await goi('https://oauth2.googleapis.com/token', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams({grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: h + '.' + s})});
  if (!r.ok) throw new Loi(`Google không nhận khóa (mã ${r.status}). Hãy tạo khóa mới và dán lại toàn bộ tệp JSON.`);
  return (await r.json()).access_token;
}

export async function chay({P, tk, FS = 'https://firestore.googleapis.com', FCM = 'https://fcm.googleapis.com', t = Date.now(), THU = false}) {
  const H = {Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json'}, R = `projects/${P}/databases/(default)/documents`, dem = {nguoi: 0, bat: 0, gui: 0, hong: 0, loi: 0};
  const ids = []; let pt = '';
  do {
    const r = await goi(`${FS}/v1/${R}/users?showMissing=true&pageSize=300${pt ? '&pageToken=' + encodeURIComponent(pt) : ''}`, {headers: H}); if (!r.ok) throw new Loi('Không đọc được Firestore, mã ' + r.status);
    const j = await r.json(); (j.documents || []).forEach(x => ids.push(x.name.split('/').pop())); pt = j.nextPageToken || '';
  } while (pt);
  dem.nguoi = ids.length;
  const lay = async l => { const o = {}; for (let i = 0; i < l.length; i += 100) { const r = await goi(`${FS}/v1/${R}:batchGet`, {method: 'POST', headers: H, body: JSON.stringify({documents: l.slice(i, i + 100).map(x => `${R}/${x}`)})}); if (!r.ok) throw new Loi('Không đọc được Firestore, mã ' + r.status); for (const x of await r.json()) if (x.found) { try { o[x.found.name.split('/documents/')[1]] = JSON.parse(x.found.fields?.j?.stringValue || '{}'); } catch {} } } return o; };
  const C = await lay(ids.map(u => `users/${u}/data/cfg`));
  const on = ids.map(u => [u, Object.entries(C[`users/${u}/data/cfg`] || {}).filter(([k, v]) => k.startsWith('tk:') && typeof v?.[0]?.t === 'string').map(([, v]) => v[0])]).filter(x => x[1].length);
  const X = on.length ? await lay(on.flatMap(([u]) => [`users/${u}/data/plan`, `nhac/${u}`])) : {};
  for (const [u, dv] of on) {
    try {
      const cfg = C[`users/${u}/data/cfg`], s = X[`nhac/${u}`] || {}, z = Number.isFinite(dv[0].z) ? dv[0].z : -420, N = gio(t, z), st = {d: N.d, ids: s.d === N.d ? s.ids || [] : [], chao: s.chao || [], chet: s.chet || []}, truoc = JSON.stringify(st);
      const song = dv.filter(x => !st.chet.includes(bam(x.t))); if (!song.length) continue; dem.bat++;
      const gui = async (x, m) => {
        const r = await goi(`${FCM}/v1/projects/${P}/messages:send`, {method: 'POST', headers: H, body: JSON.stringify({message: {token: x.t, data: {t: m.t, b: m.b, go: m.go, tag: m.tag || 'hoc'}, webpush: {headers: {TTL: '1800', Urgency: 'high'}}}})});
        if (r.ok) { dem.gui++; return true; }
        const e = await r.text(); if (r.status === 404 || /UNREGISTERED|SENDER_ID_MISMATCH/.test(e)) { st.chet.push(bam(x.t)); dem.hong++; } else { dem.loi++; console.log(`FCM từ chối, mã ${r.status} ${/"status": *"([A-Z_]+)"/.exec(e)?.[1] || ''}`); } return false;
      };
      /* lời chào xác nhận, mỗi thiết bị một lần, không tính vào 3 lời mỗi ngày */
      for (const x of song) if (!st.chao.includes(bam(x.t)) && (t - x.l < 36e5 || !yen(N.m, cfg.nhac?.[0] || [1350, 420])) && await gui(x, {t: 'Đã bật nhắc học', b: 'Từ giờ bạn sẽ được nhắc cả khi web đã đóng.', go: 'lich', tag: 'chao'})) st.chao.push(bam(x.t));
      if (THU) { await Promise.all(song.map(x => gui(x, thu(cfg, X[`users/${u}/data/plan`] || {}, t, z)))); }
      const m = chon(cfg, X[`users/${u}/data/plan`] || {}, st.ids, t, z);
      if (m) { const k = await Promise.all(song.filter(x => !st.chet.includes(bam(x.t))).map(x => gui(x, m))); if (k.some(Boolean)) st.ids.push(m.id); }
      const con = new Set(dv.map(x => bam(x.t))); st.chao = st.chao.filter(h => con.has(h)); st.chet = st.chet.filter(h => con.has(h));
      if (JSON.stringify(st) !== truoc) { const r = await goi(`${FS}/v1/${R}/nhac/${u}`, {method: 'PATCH', headers: H, body: JSON.stringify({fields: {j: {stringValue: JSON.stringify(st)}}})}); if (!r.ok) { dem.loi++; console.log('Không ghi được trạng thái, mã ' + r.status); } }
    } catch { dem.loi++; console.log('Bỏ qua một người học vì lỗi dữ liệu hoặc mạng'); }
  }
  return dem;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const v = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!v) console.log('CHƯA CÓ KHÓA: thêm FIREBASE_SERVICE_ACCOUNT trong Settings, Secrets and variables, Actions. Chưa gửi gì.');
  else {
    try {
      let k; try { k = JSON.parse(v); } catch { throw new Loi('Khóa không phải JSON đầy đủ. Hãy dán lại toàn bộ tệp, từ dấu { đầu tiên đến dấu } cuối cùng.'); }
      if (!k.private_key || !k.client_email || !k.project_id) throw new Loi('Tệp JSON thiếu private_key, client_email hoặc project_id.');
      const d = await chay({P: k.project_id, tk: await quyen(k), THU: process.env.THU === 'true'});
      console.log(`KHÓA DÙNG ĐƯỢC. Người học: ${d.nguoi}, đang bật nhắc: ${d.bat}, đã gửi: ${d.gui}, thiết bị hết hạn: ${d.hong}, lỗi: ${d.loi}`); if (d.loi) process.exitCode = 1;
    } catch (e) { console.log('LỖI: ' + (e instanceof Loi ? e.message : 'khóa không đọc được, hãy tạo khóa mới và dán lại toàn bộ tệp JSON')); process.exitCode = 1; }
  }
}

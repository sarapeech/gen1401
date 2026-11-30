'use strict';
/* ===== helpers ===== */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl2br = s => esc(s).replace(/\n/g, '<br>').replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
const f1 = x => x == null ? '–' : (Math.round(x * 10) / 10).toString();
const f2 = x => x == null ? '–' : (Math.round(x * 100) / 100).toString();
const dt = ms => ms ? new Date(ms).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : '–';
const dd = ms => ms ? new Date(ms).toLocaleDateString('th-TH', { dateStyle: 'medium' }) : '–';
const toLocalInput = ms => { if (!ms) return ''; const d = new Date(ms - new Date().getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
const fromLocalInput = v => v ? new Date(v).getTime() : null;
const TOPICS = ['', 'แนะนำรายวิชา / บทที่ 1 เทคโนโลยีดิจิทัลในปัจจุบัน', 'บทที่ 1 (ต่อ) ปฏิบัติการ: การใช้งาน Social Network', 'บทที่ 2 เทคโนโลยีดิจิทัลรอบตัว', 'บทที่ 2 (ต่อ) ปฏิบัติการ: การสืบค้นด้วย AI', 'บทที่ 3 การสร้างดิจิทัลคอนเทนต์', 'บทที่ 3 (ต่อ) ปฏิบัติการ: สร้างและเผยแพร่เนื้อหาดิจิทัล', 'บทที่ 4 รู้ทันภัยไซเบอร์', 'บทที่ 4 (ต่อ) ปฏิบัติการ: ปกป้องข้อมูลและทรัพย์สินดิจิทัล', 'บทที่ 5 จริยธรรมทางเทคโนโลยีดิจิทัล', 'บทที่ 5 (ต่อ) กรณีศึกษาจริยธรรม', 'บทที่ 6 กฎหมายเทคโนโลยีดิจิทัล', 'บทที่ 6 (ต่อ) กรณีศึกษา พ.ร.บ.คอมพิวเตอร์', 'บทที่ 7 ผลกระทบของเทคโนโลยีดิจิทัล', 'บทที่ 7 (ต่อ) ผลกระทบด้านต่าง ๆ และการป้องกัน', 'รายงาน/โครงงานสร้างรายได้ และการนำเสนอ', 'นำเสนอโครงงาน และสรุปเนื้อหา'];
const CAT = { worksheet: 'ใบงาน', report: 'รายงาน/โครงงาน', presentation: 'การนำเสนอ', activity: 'กิจกรรมในชั้นเรียน' };
const COMP = { attendance: 'เข้าเรียน/มีส่วนร่วม', quiz: 'ทดสอบย่อย', activity: 'กิจกรรมในชั้นเรียน', worksheet: 'ใบงาน', report: 'รายงาน/โครงงาน', presentation: 'นำเสนอ', midterm: 'สอบกลางภาค', final: 'สอบปลายภาค' };
const QCAT = { quiz: 'ทดสอบย่อย', midterm: 'สอบกลางภาค', final: 'สอบปลายภาค', practice: 'แบบฝึกหัด (ไม่นับคะแนน)' };
const SCHEME_NAME = { obe68: 'OBE (รหัส 68 ขึ้นไป)', tqf3: 'มคอ.3 เดิม (รหัส 67 ลงไป)' };
const ST = { present: ['มา', 'ok'], late: ['สาย', 'warn'], leave: ['ลา', 'blue'], absent: ['ขาด', 'bad'] };
const RISK = [['ปกติ', 'ok'], ['เฝ้าระวัง', 'warn'], ['เสี่ยง', 'bad'], ['เสี่ยงสูง', 'bad']];

let toastT;
function toast(msg, bad) { const t = $('#toast'); t.textContent = msg; t.className = 'show' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 3200); }
// ---- การเชื่อมต่อ: หน้าเว็บอยู่บน GitHub Pages, API อยู่บน Supabase Edge Function (ตั้งค่าใน config.js) ----
const CFG = window.CFG || {};
const API = String(CFG.API_BASE || '').replace(/\/$/, '');
const tk = { get: () => { try { return localStorage.getItem('tk'); } catch { return null; } }, set: v => { try { v ? localStorage.setItem('tk', v) : localStorage.removeItem('tk'); } catch { } } };
let TICKET = '';
async function refreshTicket() { try { if (tk.get()) TICKET = (await api('POST', '/api/ticket', {})).t; } catch { } }
setInterval(refreshTicket, 8 * 60e3);
// ลิงก์ดาวน์โหลด/ส่งออก/ไฟล์ฝัง: แนบตั๋วชั่วคราว (อายุ 10 นาที ใช้ได้เฉพาะลิงก์ไฟล์) เพราะลิงก์ธรรมดาส่ง header ไม่ได้
const FU = p => `${API}${p}${p.includes('?') ? '&' : '?'}t=${encodeURIComponent(TICKET)}`;
async function api(method, url, body) {
  const o = { method, headers: {} };
  if (tk.get()) o.headers['X-Session'] = tk.get();
  if (body !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
  let r; try { r = await fetch(API + url, o); } catch { throw new Error('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่'); }
  if (r.status === 401 && url !== '/api/login') { tk.set(null); S.me = null; render(); throw new Error('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'เกิดข้อผิดพลาด');
  if (url === '/api/login' && j.token) tk.set(j.token);
  return j;
}
// อัปโหลดไฟล์ตรงเข้า Supabase Storage: ขอลิงก์ชั่วคราวจากระบบ (ตรวจชนิด/ขนาดแล้ว) → ส่งไฟล์ → ได้เส้นทางไฟล์
let _sb;
async function uploadFile(signPath, file) {
  if (!window.supabase || !CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY) throw new Error('ยังไม่ได้ตั้งค่า Supabase ใน config.js');
  const u = await api('POST', signPath, { name: file.name, size: file.size });
  _sb ||= window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await _sb.storage.from('gen1401').uploadToSignedUrl(u.path, u.token, file, { contentType: file.type || 'application/octet-stream' });
  if (error) throw new Error('อัปโหลดไฟล์ไม่สำเร็จ: ' + (error.message || 'ตรวจสอบอินเทอร์เน็ต/ขนาดไฟล์'));
  return { path: u.path, name: file.name };
}
const GET = u => api('GET', u), POST = (u, b) => api('POST', u, b ?? {}), PUT = (u, b) => api('PUT', u, b), DEL = u => api('DELETE', u);
async function safe(fn) { try { return await fn(); } catch (e) { toast(e.message, true); } }

const S = { me: null, section: null, sections: [], sel: Number(localStorage.getItem('sel') || 0) || null, timers: [] };
const clearTimers = () => { S.timers.forEach(clearInterval); S.timers = []; };
const every = (fn, ms) => S.timers.push(setInterval(fn, ms));
const isT = () => S.me && S.me.role === 'teacher';

function modal(html, onMount) {
  closeModal();
  const bg = document.createElement('div'); bg.className = 'modal-bg'; bg.id = 'modal';
  bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  bg.addEventListener('mousedown', e => { if (e.target === bg) closeModal(); });
  document.body.appendChild(bg); if (onMount) onMount(bg);
}
function closeModal() { const m = $('#modal'); if (m) m.remove(); }
function secSelect() {
  if (!S.sections.length) return '';
  if (S.sections.length > 8) return `<select class="sel-sec" data-act="selsec" aria-label="เลือกกลุ่มเรียน">${S.sections.map(s => `<option value="${s.id}" ${s.id === S.sel ? 'selected' : ''}>กลุ่ม ${esc(s.code)}${s.name ? ' · ' + esc(s.name) : ''} (${s.students} คน)</option>`).join('')}</select>`;
  return `<div class="secpick" role="group" aria-label="เลือกกลุ่มเรียน">${S.sections.map(s => `<button type="button" class="${s.id === S.sel ? 'on' : ''}" data-act="selsec2" data-id="${s.id}" title="${s.students} คน">กลุ่ม ${esc(s.code)}<small>${s.students} คน</small></button>`).join('')}</div>`;
}
const noSection = () => `<div class="card empty">ยังไม่มีกลุ่มเรียน — ไปที่แท็บ <a href="#/settings">ตั้งค่า</a> เพื่อสร้างกลุ่มเรียนและนำเข้ารายชื่อนักศึกษา</div>`;

/* ===== event delegation ===== */
const A = {};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  if (el.tagName === 'SELECT' || (el.tagName === 'INPUT' && el.type === 'file')) return; // ให้ทำงานตอน change เท่านั้น ไม่งั้นเมนูจะเด้งปิดตอนกด
  const fn = A[el.dataset.act]; if (fn) { if (el.tagName === 'A') e.preventDefault(); fn(el, e); }
});
document.addEventListener('change', e => { const el = e.target.closest('select[data-act],input[type=file][data-act]'); if (el && A[el.dataset.act]) A[el.dataset.act](el, e); });
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault();
  const fn = F[f.dataset.form]; if (fn) { const b = f.querySelector('button[type=submit]'); if (b) b.disabled = true; Promise.resolve(fn(f, e)).finally(() => { if (b && b.isConnected) b.disabled = false; }); }
});
const F = {};
A.selsec2 = el => { S.sel = Number(el.dataset.id); localStorage.setItem('sel', S.sel); render(); };
A.selsec = el => { S.sel = Number(el.value); localStorage.setItem('sel', S.sel); render(); };
A.close = closeModal;
A.logout = async () => { await POST('/api/logout').catch(() => { }); tk.set(null); TICKET = ''; S.me = null; location.hash = ''; render(); };
A.reload = () => render();

/* ===== routing ===== */
const TEACHER_TABS = [['', 'ภาพรวม'], ['attendance', 'เช็คชื่อ'], ['assignments', 'งาน'], ['quizzes', 'แบบทดสอบ'], ['projects', 'โครงงาน'], ['grades', 'คะแนน'], ['news', 'ประกาศ'], ['settings', 'ตั้งค่า']];
const STUDENT_TABS = [['', 'หน้าแรก'], ['checkin', 'เช็คชื่อ'], ['assignments', 'งาน'], ['quizzes', 'แบบทดสอบ'], ['project', 'โครงงาน'], ['scores', 'คะแนน']];
const route = () => { const h = location.hash.replace(/^#\/?/, ''); const [a, ...b] = h.split('/'); return { page: a || '', args: b }; };
window.addEventListener('hashchange', () => { if (S.me) render(); });

async function boot() {
  if (!API || /YOUR-/.test(API)) { $('#app').innerHTML = '<div class="login"><div class="card"><h2>ยังไม่ได้ตั้งค่าการเชื่อมต่อ</h2><p class="mute">เปิดไฟล์ <b>docs/config.js</b> แล้วใส่ค่า API_BASE, SUPABASE_URL และ SUPABASE_ANON_KEY ของโปรเจกต์ Supabase ของคุณ (ดูขั้นตอนใน README)</p></div></div>'; return; }
  try { if (!tk.get()) throw 0; const r = await GET('/api/me'); S.me = r.user; S.section = r.section; await refreshTicket(); } catch { S.me = null; }
  render();
}
async function render() {
  clearTimers(); closeModal(); document.body.classList.remove('proj');
  const app = $('#app');
  document.body.classList.remove('stu');
  if (!S.me) return renderLogin(app);
  if (S.me.must_change) return renderChangePw(app);
  if (isT()) { S.sections = await GET('/api/sections').catch(() => []); if (!S.sections.find(s => s.id === S.sel)) S.sel = S.sections[0] ? S.sections[0].id : null; }
  const { page, args } = route();
  const tabs = isT() ? TEACHER_TABS : STUDENT_TABS;
  document.body.classList.add('stu'); document.body.classList.toggle('tch', isT());
  app.innerHTML = `<div class="top"><div class="brand"><span class="b1">GEN1401</span> <span class="b2">Classroom</span></div><div class="who">${esc(S.me.name)}<br><span style="opacity:.8">${isT() ? 'อาจารย์' : 'กลุ่ม ' + esc(S.section ? S.section.code : '-')}</span></div><button data-act="logout">ออกจากระบบ</button></div>
  <nav class="tabs">${tabs.map(([k, l]) => `<a href="#/${k}" class="${(page === k || (k === 'attendance' && page === 'session') || (k === 'checkin' && page === 'checkin')) ? 'on' : ''}">${l}</a>`).join('')}</nav>
  <main id="view"><div class="empty">กำลังโหลด…</div></main>`;
  const v = $('#view');
  const views = isT() ? TV : SV;
  const fn = views[page] || views[''];
  try { await fn(v, args); } catch (e) { v.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
}

/* ===== login ===== */
function renderLogin(app) {
  app.innerHTML = `<div class="login"><div class="card"><h1>📘 GEN1401 Classroom</h1><p class="center mute">เทคโนโลยีดิจิทัลเพื่อชีวิตวิถีใหม่<br>มหาวิทยาลัยราชภัฏสงขลา</p>
  <form data-form="login"><label>รหัสนักศึกษา / รหัสอาจารย์</label><input name="code" autocomplete="username" required autofocus inputmode="text">
  <label>รหัสผ่าน</label><input name="password" type="password" autocomplete="current-password" required>
  <div id="lerr"></div><button class="btn block mt" type="submit">เข้าสู่ระบบ</button></form>
  <p class="small mute center mt">เข้าครั้งแรก: นักศึกษาใช้รหัสนักศึกษาเป็นรหัสผ่าน แล้วระบบจะให้ตั้งรหัสผ่านใหม่</p></div></div>`;
}
F.login = async f => {
  try { await POST('/api/login', { code: f.code.value, password: f.password.value }); await boot(); }
  catch (e) { $('#lerr').innerHTML = `<div class="err">${esc(e.message)}</div>`; }
};
function renderChangePw(app) {
  app.innerHTML = `<div class="login"><div class="card"><h2>ตั้งรหัสผ่านใหม่</h2><p class="mute">เพื่อความปลอดภัย กรุณาตั้งรหัสผ่านใหม่ก่อนใช้งาน (อย่างน้อย 8 ตัวอักษร และไม่ซ้ำกับรหัสผู้ใช้)</p>
  <form data-form="pw"><label>รหัสผ่านเดิม</label><input name="old" type="password" required autocomplete="current-password">
  <label>รหัสผ่านใหม่</label><input name="next" type="password" minlength="8" required autocomplete="new-password">
  <label>ยืนยันรหัสผ่านใหม่</label><input name="again" type="password" minlength="8" required autocomplete="new-password">
  <div id="perr"></div><button class="btn block mt" type="submit">บันทึก</button></form></div></div>`;
}
F.pw = async f => {
  if (f.next.value !== f.again.value) { $('#perr').innerHTML = '<div class="err">รหัสผ่านใหม่ไม่ตรงกัน</div>'; return; }
  try { await POST('/api/password', { old: f.old.value, next: f.next.value }); toast('เปลี่ยนรหัสผ่านแล้ว'); await boot(); }
  catch (e) { $('#perr').innerHTML = `<div class="err">${esc(e.message)}</div>`; }
};

/* ===================== TEACHER VIEWS ===================== */
const TV = {};

TV[''] = async v => {
  if (!S.sel) { v.innerHTML = noSection(); return; }
  const [g, asg, ann] = await Promise.all([GET('/api/grades?section=' + S.sel), GET('/api/assignments?section=' + S.sel), GET('/api/announcements?section=' + S.sel)]);
  const rows = g.rows, n = rows.length;
  const withAtt = rows.filter(r => r.att.pct != null);
  const avgAtt = withAtt.length ? withAtt.reduce((a, r) => a + r.att.pct, 0) / withAtt.length : null;
  const pending = asg.reduce((a, x) => a + (x.submitted - x.graded), 0);
  const risky = rows.filter(r => r.risk >= 1).sort((a, b) => b.risk - a.risk);
  v.innerHTML = `<div class="row sp"><h2>ภาพรวมรายวิชา</h2>${secSelect()}</div>
  <div class="grid g4"><div class="stat"><b>${n}</b><span>นักศึกษาในกลุ่ม</span></div><div class="stat"><b>${g.sessions}</b><span>คาบที่เปิดเช็คชื่อแล้ว</span></div>
  <div class="stat"><b>${avgAtt == null ? '–' : f1(avgAtt) + '%'}</b><span>เข้าเรียนเฉลี่ย</span></div><div class="stat"><b>${pending}</b><span>งานที่รอตรวจ</span></div></div>
  <div class="card mt"><h3>นักศึกษาที่ควรติดตาม (${risky.length})</h3>
  <p class="small mute">ตรวจจากการเข้าเรียนต่ำกว่า ${g.grading.riskAttendance}% และงานที่เลยกำหนดแต่ยังไม่ส่ง — อาจารย์เป็นผู้ตัดสินใจเสมอ</p>
  ${risky.length ? `<div class="tw"><table><tr><th>รหัส</th><th>ชื่อ</th><th class="n">เข้าเรียน</th><th class="n">ค้างส่ง</th><th>ระดับ</th></tr>${risky.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td class="n">${r.att.pct == null ? '–' : f1(r.att.pct) + '%'}</td><td class="n">${r.overdue}</td><td><span class="chip ${RISK[r.risk][1]}">${RISK[r.risk][0]}</span></td></tr>`).join('')}</table></div>` : '<div class="empty">ไม่พบนักศึกษาที่มีความเสี่ยง 🎉</div>'}</div>
  <div class="card"><h3>ประกาศล่าสุด</h3>${ann.slice(0, 3).map(a => `<p><b>${esc(a.title)}</b> <span class="small mute">${dt(a.created_at)} · อ่านแล้ว ${a.reads}</span></p>`).join('') || '<div class="empty">ยังไม่มีประกาศ</div>'}</div>`;
};

/* ---- attendance ---- */
TV.attendance = async v => {
  if (!S.sel) { v.innerHTML = noSection(); return; }
  const list = await GET('/api/class-sessions?section=' + S.sel);
  const nextWeek = Math.min(16, (list.reduce((m, s) => Math.max(m, s.week), 0)) + 1 || 1);
  v.innerHTML = `<div class="row sp"><h2>เช็คชื่อ</h2>${secSelect()}</div>
  <div class="card"><h3>เปิดคาบเรียนใหม่</h3><form data-form="newsession"><div class="grid g2">
  <div><label>สัปดาห์ที่</label><select name="week">${TOPICS.slice(1).map((t, i) => `<option value="${i + 1}" ${i + 1 === nextWeek ? 'selected' : ''}>สัปดาห์ ${i + 1} — ${esc(t)}</option>`).join('')}</select></div>
  <div><label>หมายเหตุ (ไม่บังคับ)</label><input name="title" placeholder="เช่น คาบบรรยาย / คาบปฏิบัติการ"></div>
  <div><label>เปิดให้เช็คชื่อนาน (นาที)</label><input name="minutes" type="number" min="1" max="240" value="20"></div>
  <div><label>ถือว่า “สาย” หลังผ่านไป (นาที)</label><input name="late" type="number" min="0" max="240" value="10"></div></div>
  <button class="btn mt" type="submit">เปิดคาบและแสดงรหัสเช็คชื่อ</button></form></div>
  <div class="card flat"><div class="tw"><table><tr><th>สัปดาห์</th><th>วันที่</th><th class="n">เช็คแล้ว</th><th>สถานะ</th><th></th></tr>
  ${list.map(s => { const open = !s.closed && Date.now() < s.ends_at; return `<tr><td>สัปดาห์ ${s.week}${s.title ? ' · ' + esc(s.title) : ''}</td><td>${dt(s.started_at)}</td><td class="n">${s.checked}/${S.sections.find(x => x.id === S.sel).students}</td><td><span class="chip ${open ? 'ok' : ''}">${open ? 'เปิดอยู่' : 'ปิดแล้ว'}</span></td><td class="nowrap"><a class="btn sm" href="#/session/${s.id}">${open ? 'เปิดหน้าจอ' : 'ดู/แก้ไข'}</a> <button class="btn sm bad" data-act="delsession" data-id="${s.id}">ลบ</button></td></tr>`; }).join('') || '<tr><td colspan="5" class="empty">ยังไม่มีคาบเรียน</td></tr>'}</table></div></div>
  <div class="row"><a class="btn sec" href="${FU('/api/export/attendance?section=' + S.sel)}">⬇ ส่งออกเช็คชื่อ (CSV)</a></div>`;
};
F.newsession = async f => safe(async () => {
  const r = await POST('/api/class-sessions', { section_id: S.sel, week: f.week.value, title: f.title.value, minutes: f.minutes.value, late_after_min: f.late.value });
  location.hash = '#/session/' + r.id;
});
A.delsession = el => { if (confirm('ลบคาบเรียนนี้และข้อมูลการเช็คชื่อของคาบนี้ทั้งหมด?')) safe(async () => { await DEL('/api/class-sessions/' + el.dataset.id); toast('ลบแล้ว'); render(); }); };

TV.session = async (v, [id]) => {
  let qrKey = '';
  v.innerHTML = `<div class="row sp"><a href="#/attendance">← กลับ</a><div class="row"><button class="btn sec sm" data-act="proj">🖥 โหมดฉายจอ</button><button class="btn sec sm" data-act="reopen" data-id="${id}">เปิดรับเพิ่ม 10 นาที</button><button class="btn bad sm" data-act="closesession" data-id="${id}">ปิดรับเช็คชื่อ</button></div></div>
  <div class="card center" id="sbox"></div><div class="card flat" id="roster"></div>`;
  const draw = async () => {
    if (!$('#sbox')) return;
    const s = await GET('/api/class-sessions/' + id);
    const present = s.roster.filter(r => r.status === 'present' || r.status === 'late').length;
    let qr = '';
    if (s.open && typeof qrcode === 'function') { const q = qrcode(0, 'M'); q.addData(location.href.split('#')[0] + '#/checkin/' + s.code); q.make(); qr = q.createSvgTag({ scalable: true, margin: 2 }); }
    $('#sbox').innerHTML = `<div class="small mute">สัปดาห์ ${s.week}${s.title ? ' · ' + esc(s.title) : ''} · เช็คชื่อแล้ว <b>${present}</b>/${s.roster.length} คน</div>
    ${s.open ? `<div class="mt small mute">รหัสเช็คชื่อ (เปลี่ยนทุก 30 วินาที — เปลี่ยนใน <b id="cd">${s.next_in}</b> วิ)</div><div class="codebox">${s.code.slice(0, 3)} ${s.code.slice(3)}</div><div class="qrw">${qr}</div><div class="small mute mt">นักศึกษาสแกน QR หรือพิมพ์รหัสในหน้า “เช็คชื่อ” · หมดเวลา ${dt(s.ends_at)}</div>` : `<div class="empty">ปิดรับเช็คชื่อแล้ว — แก้ไขสถานะรายคนได้ด้านล่าง</div>`}`;
    $('#roster').innerHTML = `<div class="tw"><table><tr><th>รหัส</th><th>ชื่อ</th><th>เวลา</th><th>สถานะ</th></tr>${s.roster.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td class="small mute">${r.checked_at && r.status !== 'absent' ? new Date(r.checked_at).toLocaleTimeString('th-TH', { timeStyle: 'short' }) + (r.method === 'manual' ? ' (อาจารย์)' : '') : ''}</td>
    <td><div class="seg">${['present', 'late', 'leave', 'absent'].map(k => `<button class="${(r.status || 'absent') === k ? 'on ' + k : ''}" data-act="mark" data-sid="${id}" data-uid="${r.id}" data-st="${k}">${ST[k][0]}</button>`).join('')}</div></td></tr>`).join('')}</table></div>`;
  };
  await draw();
  every(() => safe(draw), 3000);
};
A.mark = el => safe(async () => { await POST(`/api/class-sessions/${el.dataset.sid}/mark`, { user_id: Number(el.dataset.uid), status: el.dataset.st }); const row = el.closest('.seg'); row.querySelectorAll('button').forEach(b => b.className = b === el ? 'on ' + el.dataset.st : ''); });
A.closesession = el => safe(async () => { await POST(`/api/class-sessions/${el.dataset.id}/close`); toast('ปิดรับเช็คชื่อแล้ว'); render(); });
A.reopen = el => safe(async () => { await POST(`/api/class-sessions/${el.dataset.id}/reopen`, { minutes: 10 }); toast('เปิดรับเพิ่มอีก 10 นาที'); render(); });
A.proj = () => { document.body.classList.toggle('proj'); if (document.body.classList.contains('proj') && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => { }); };

/* ---- assignments ---- */
TV.assignments = async (v, [id]) => {
  if (id) return gradingView(v, id);
  if (!S.sel) { v.innerHTML = noSection(); return; }
  const list = await GET('/api/assignments?section=' + S.sel);
  v.innerHTML = `<div class="row sp"><h2>งานและการส่งงาน</h2><div class="row">${secSelect()}<button class="btn" data-act="asgform">+ สร้างงานใหม่</button></div></div>
  <div class="card flat"><div class="tw"><table><tr><th>งาน</th><th>ประเภท</th><th>กำหนดส่ง</th><th class="n">เต็ม</th><th class="n">ส่งแล้ว</th><th class="n">ตรวจแล้ว</th><th></th></tr>
  ${list.map(a => `<tr><td><b>${esc(a.title)}</b>${a.week ? `<div class="small mute">สัปดาห์ ${a.week}</div>` : ''}</td><td><span class="chip">${CAT[a.category]}</span></td><td>${dt(a.due_at)}</td><td class="n">${a.max_score}</td><td class="n">${a.submitted}</td><td class="n">${a.graded}</td>
  <td class="nowrap"><a class="btn sm" href="#/assignments/${a.id}">ตรวจงาน</a> <button class="btn sm sec" data-act="asgform" data-id="${a.id}">แก้ไข</button> <button class="btn sm bad" data-act="delasg" data-id="${a.id}">ลบ</button></td></tr>`).join('') || '<tr><td colspan="7" class="empty">ยังไม่มีงาน กด “สร้างงานใหม่”</td></tr>'}</table></div></div>
  <div class="note">คะแนนของแต่ละประเภทคิดจากคะแนนรวมของงานทุกชิ้นในประเภทนั้น ตามสัดส่วนของเกณฑ์ที่กลุ่มเรียนใช้ (ดู/ปรับที่แท็บตั้งค่า) · ประเภท “กิจกรรมในชั้นเรียน” ไม่นับเป็นงานค้างส่ง</div>`;
  S.asg = list;
};
A.asgform = el => {
  const a = el.dataset.id ? S.asg.find(x => x.id === Number(el.dataset.id)) : {};
  modal(`<h2>${a.id ? 'แก้ไขงาน' : 'สร้างงานใหม่'}</h2><form data-form="asg" data-id="${a.id || ''}">
  <label>ชื่องาน</label><input name="title" required value="${esc(a.title || '')}">
  <label>รายละเอียด / คำสั่งงาน</label><textarea name="description">${esc(a.description || '')}</textarea>
  <div class="grid g2"><div><label>ประเภท (ตามสัดส่วนคะแนนของเกณฑ์ที่ใช้)</label><select name="category">${Object.entries(CAT).map(([k, l]) => `<option value="${k}" ${a.category === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div><label>คะแนนเต็ม</label><input name="max" type="number" min="1" step="0.5" value="${a.max_score || 10}"></div>
  <div><label>สัปดาห์ที่</label><input name="week" type="number" min="1" max="16" value="${a.week || ''}"></div>
  <div><label>กำหนดส่ง</label><input name="due" type="datetime-local" value="${toLocalInput(a.due_at)}"></div>
  <div><label>วิธีส่ง</label><select name="mode">${[['both', 'ลิงก์หรือไฟล์'], ['link', 'ลิงก์เท่านั้น'], ['file', 'ไฟล์เท่านั้น']].map(([k, l]) => `<option value="${k}" ${(a.mode || 'both') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
  <label>เกณฑ์การให้คะแนน (Rubric) — นักศึกษาไม่เห็น ใช้ให้ AI ช่วยตรวจ</label><textarea name="rubric" placeholder="เช่น ตรงโจทย์ 4 · เนื้อหาถูกต้องครบถ้วน 4 · การเรียบเรียง 2">${esc(a.rubric || '')}</textarea>
  <div class="row mt"><button class="btn" type="submit">บันทึก</button><button class="btn sec" type="button" data-act="close">ยกเลิก</button></div></form>`);
};
F.asg = f => safe(async () => {
  const b = { section_id: S.sel, title: f.title.value, description: f.description.value, category: f.category.value, max_score: f.max.value, week: f.week.value, due_at: fromLocalInput(f.due.value), mode: f.mode.value, rubric: f.rubric.value };
  if (f.dataset.id) await PUT('/api/assignments/' + f.dataset.id, b); else await POST('/api/assignments', b);
  toast('บันทึกแล้ว'); render();
});
A.delasg = el => { if (confirm('ลบงานนี้และงานที่นักศึกษาส่งทั้งหมด?')) safe(async () => { await DEL('/api/assignments/' + el.dataset.id); render(); }); };
async function gradingView(v, id) {
  const d = await GET(`/api/assignments/${id}/submissions`); const a = d.assignment; S.gradeA = a;
  const CONF = { high: ['มั่นใจสูง', 'ok'], medium: ['ปานกลาง', 'warn'], low: ['ไม่มั่นใจ', 'bad'], none: ['AI อ่านไม่ได้', ''] };
  v.innerHTML = `<a href="#/assignments">← กลับ</a><div class="row sp"><div><h2 class="mt">${esc(a.title)}</h2><p class="mute">${CAT[a.category]} · เต็ม ${a.max_score} · กำหนดส่ง ${dt(a.due_at)}</p></div>
  <div class="row"><button class="btn sec" data-act="aigrade" data-aid="${a.id}">✨ ให้ AI ร่างคะแนนที่ยังไม่ตรวจ</button></div></div>
  <div class="note">AI อ่านได้เฉพาะไฟล์ที่แนบ (PDF, รูป, Word, PowerPoint, ข้อความ) — งานที่ส่งเป็นลิงก์ AI เปิดดูไม่ได้ · AI เสนอคะแนนเป็นร่างเท่านั้น อาจารย์ต้องกด “ใช้คำแนะนำ” หรือกรอกเองจึงจะบันทึก · ไม่ส่งชื่อ/รหัสนักศึกษาให้ AI</div>
  <div class="card flat"><div class="tw"><table><tr><th>รหัส</th><th>ชื่อ</th><th>งานที่ส่ง</th><th>ส่งเมื่อ</th><th>คะแนน (เต็ม ${a.max_score})</th><th>ข้อเสนอแนะ</th><th></th></tr>
  ${d.rows.map(r => `<tr data-uid="${r.user_id}"><td>${esc(r.code)}</td><td>${esc(r.name)}</td>
  <td>${r.sub_id ? `${r.link ? `<a href="${esc(r.link)}" target="_blank" rel="noopener">ลิงก์</a> ` : ''}${r.file_name ? `<a href="${FU('/api/files/' + a.id + '/' + r.user_id)}">${esc(r.file_name)}</a>` : ''}${r.note ? `<div class="small mute">${esc(r.note)}</div>` : ''}` : '<span class="chip bad">ยังไม่ส่ง</span>'}</td>
  <td class="small">${r.submitted_at ? dt(r.submitted_at) : ''}${r.late ? ' <span class="chip warn">ส่งช้า</span>' : ''}</td>
  <td><input class="sc" type="number" min="0" max="${a.max_score}" step="0.5" value="${r.score ?? ''}" style="width:80px">${r.ai_assisted ? '<div class="small"><span class="chip blue">AI ช่วย</span></div>' : ''}
  ${r.ai_confidence ? `<div class="aibox small" data-ai-score="${r.ai_score ?? ''}">✨ ${r.ai_score != null ? `เสนอ <b>${r.ai_score}</b>` : ''} <span class="chip ${CONF[r.ai_confidence][1]}">${CONF[r.ai_confidence][0]}</span>${r.ai_note ? `<div class="mute">${esc(r.ai_note)}</div>` : ''}${r.ai_score != null ? ` <button class="btn sm sec" data-act="aiuse" data-fb="${esc(r.ai_feedback || '')}">ใช้คำแนะนำ</button>` : ''}</div>` : ''}</td>
  <td><input class="fb" value="${esc(r.feedback || '')}" placeholder="ข้อเสนอแนะ"></td>
  <td><button class="btn sm" data-act="gradesave" data-aid="${a.id}">บันทึก</button></td></tr>`).join('')}</table></div></div>`;
}
A.aiuse = el => { const tr = el.closest('tr'); tr.querySelector('.sc').value = el.closest('.aibox').dataset.aiScore; tr.querySelector('.fb').value = el.dataset.fb; tr.dataset.ai = '1'; toast('ใส่คำแนะนำของ AI แล้ว — ตรวจสอบแล้วกด “บันทึก”'); };
A.aigrade = el => safe(async () => {
  el.disabled = true; toast('AI กำลังอ่านงาน… อาจใช้เวลาครู่หนึ่ง');
  try { const r = await POST('/api/ai/grade', { assignment_id: Number(el.dataset.aid) }); toast(`AI ร่างแล้ว ${r.done} ชิ้น${r.failed ? ' · ไม่สำเร็จ ' + r.failed : ''}${r.remaining ? ' · เหลืออีก ' + r.remaining + ' ชิ้น กดปุ่มอีกครั้งเพื่อทำต่อ' : ''}`, !!r.failed && !r.done); render(); } finally { el.disabled = false; }
});
A.gradesave = el => safe(async () => {
  const tr = el.closest('tr'); const sc = tr.querySelector('.sc').value;
  if (sc === '') return toast('กรุณากรอกคะแนน', true);
  await POST(`/api/assignments/${el.dataset.aid}/grade`, { user_id: Number(tr.dataset.uid), score: sc, feedback: tr.querySelector('.fb').value, ai: tr.dataset.ai === '1' });
  toast('บันทึกคะแนนแล้ว');
});

/* ---- quizzes ---- */
function parseQuizText(t) {
  const qs = []; let cur = null; const idx = { 'ก': 0, 'ข': 1, 'ค': 2, 'ง': 3, 'จ': 4, a: 0, b: 1, c: 2, d: 3, e: 4 };
  for (let line of t.split(/\r?\n/)) {
    line = line.trim(); if (!line) continue;
    let m;
    if ((m = line.match(/^(?:เฉลย|คำตอบ|ans(?:wer)?)\s*[:：]?\s*([ก-จa-eA-E1-5])/i))) { if (cur) { const k = m[1].toLowerCase(); cur.answer = /\d/.test(k) ? Number(k) - 1 : idx[k]; } continue; }
    if ((m = line.match(/^([ก-จ]|[a-eA-E])[.)]\s*(.+)$/)) && cur) { cur.choices.push(m[2].trim()); continue; }
    if ((m = line.match(/^(?:ข้อ\s*)?\d+[.)]\s*(.+)$/))) { cur = { text: m[1].trim(), choices: [], answer: -1, points: 1 }; qs.push(cur); continue; }
    if (cur && !cur.choices.length) cur.text += ' ' + line;
  }
  return qs.filter(q => q.choices.length >= 2 && q.answer >= 0 && q.answer < q.choices.length);
}
TV.quizzes = async (v, [id]) => {
  if (id) return quizResults(v, id);
  const list = await GET('/api/quizzes'); S.quizzes = list;
  v.innerHTML = `<div class="row sp"><h2>แบบทดสอบ</h2><button class="btn" data-act="quizform">+ สร้างแบบทดสอบ</button></div>
  <div class="card flat"><div class="tw"><table><tr><th>ชื่อ</th><th>ประเภท</th><th class="n">ข้อ</th><th>เวลา</th><th class="n">ทำแล้ว</th><th>สถานะ</th><th></th></tr>
  ${list.map(q => `<tr><td><b>${esc(q.title)}</b>${q.week ? `<div class="small mute">สัปดาห์ ${q.week}</div>` : ''}</td><td>${QCAT[q.category] || 'ทดสอบย่อย'}</td><td class="n">${q.questions.length}</td><td>${q.duration_min} นาที</td><td class="n">${q.attempts}</td><td><span class="chip ${q.published ? 'ok' : ''}">${q.published ? 'เผยแพร่' : 'ฉบับร่าง'}</span></td>
  <td class="nowrap"><a class="btn sm" href="#/quizzes/${q.id}">ผลสอบ</a> <button class="btn sm sec" data-act="quizform" data-id="${q.id}">แก้ไข</button> <button class="btn sm bad" data-act="delquiz" data-id="${q.id}">ลบ</button></td></tr>`).join('') || '<tr><td colspan="7" class="empty">ยังไม่มีแบบทดสอบ</td></tr>'}</table></div></div>
  <div class="note">ทดสอบย่อยทุกชุดเฉลี่ยเป็นคะแนน “ทดสอบย่อย” · “สอบกลางภาค” เป็นคะแนนหมวดแยกในเกณฑ์ OBE (ถ้าใช้เกณฑ์ มคอ.3 เดิมจะนับรวมในทดสอบย่อย) · “แบบฝึกหัด” ไม่นับคะแนน · ระบบตรวจอัตโนมัติที่ฝั่งเซิร์ฟเวอร์ นักศึกษาไม่เห็นเฉลยระหว่างทำ</div>`;
};
A.quizform = async el => {
  if (!S.docOpts) S.docOpts = await GET('/api/activities').then(l => l.filter(x => x.has_file)).catch(() => []);
  const q = el.dataset.id ? S.quizzes.find(x => x.id === Number(el.dataset.id)) : { questions: [] };
  S.draftQs = JSON.parse(JSON.stringify(q.questions || []));
  modal(`<h2>${q.id ? 'แก้ไขแบบทดสอบ' : 'สร้างแบบทดสอบ'}</h2><form data-form="quiz" data-id="${q.id || ''}">
  <label>ชื่อ</label><input name="title" required value="${esc(q.title || '')}">
  <div class="grid g2"><div><label>ประเภท</label><select name="category">${Object.entries(QCAT).map(([k, l]) => `<option value="${k}" ${(q.category || 'quiz') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div><label>สัปดาห์ที่</label><input name="week" type="number" min="1" max="17" value="${q.week || ''}"></div>
  <div><label>เวลาทำ (นาที)</label><input name="dur" type="number" min="1" value="${q.duration_min || 15}"></div>
  <div><label>ทำได้กี่ครั้ง (คิดคะแนนครั้งที่ดีที่สุด)</label><input name="att" type="number" min="1" value="${q.max_attempts || 1}"></div>
  <div><label>เปิดทำได้ตั้งแต่</label><input name="open" type="datetime-local" value="${toLocalInput(q.open_at)}"></div>
  <div><label>ปิดรับเมื่อ</label><input name="close" type="datetime-local" value="${toLocalInput(q.close_at)}"></div></div>
  <div class="row mt"><label class="row" style="margin:0"><input type="checkbox" name="shuffle" ${q.shuffle !== 0 ? 'checked' : ''}> สลับลำดับข้อและตัวเลือก</label><label class="row" style="margin:0"><input type="checkbox" name="show" ${q.show_answers ? 'checked' : ''}> แสดงเฉลยหลังส่ง</label><label class="row" style="margin:0"><input type="checkbox" name="pub" ${q.published ? 'checked' : ''}> เผยแพร่ให้นักศึกษา</label></div>
  <h3 class="mt">ข้อสอบ (<span id="qcount">${S.draftQs.length}</span> ข้อ)</h3>
  <div class="note"><b>✨ ให้ AI ร่างข้อสอบ</b> — ใส่หัวข้อ/เนื้อหา หรือเลือกเอกสารที่อัปโหลดไว้ แล้วตรวจทานก่อนใช้เสมอ
  <div class="grid g2"><div><label>หัวข้อ/เนื้อหาอ้างอิง</label><textarea id="aiq-topic" style="min-height:60px" placeholder="เช่น บทที่ 4 รู้ทันภัยไซเบอร์ — ฟิชชิง มัลแวร์ รหัสผ่าน"></textarea></div>
  <div><label>เอกสารอ้างอิง (ไม่บังคับ)</label><select id="aiq-act"><option value="">— ไม่ใช้ —</option>${(S.docOpts || []).map(x => `<option value="${x.id}">${esc(x.title)}</option>`).join('')}</select>
  <div class="grid g2"><div><label>จำนวนข้อ</label><input id="aiq-n" type="number" min="1" max="20" value="5"></div><div><label>ระดับ</label><select id="aiq-lv"><option value="easy">ง่าย</option><option value="medium" selected>ปานกลาง</option><option value="hard">ยาก</option></select></div></div></div></div>
  <button class="btn sm sec mt" type="button" data-act="aiquiz">✨ ร่างข้อสอบด้วย AI</button></div>
  <details class="note"><summary><b>วางข้อสอบเป็นข้อความ</b> (เช่น ที่ให้ AI ช่วยร่าง) — กดเพื่อเปิด</summary>
  <p class="small">รูปแบบ: ขึ้นต้นข้อด้วย “1.” ตามด้วยตัวเลือก ก. ข. ค. ง. และบรรทัด “เฉลย: ข”</p>
  <textarea id="qpaste" placeholder="1. ข้อใดคือรหัสผ่านที่ปลอดภัยที่สุด&#10;ก. 12345678&#10;ข. P@ssw0rd!x9Lm&#10;ค. ชื่อ-วันเกิด&#10;ง. password&#10;เฉลย: ข"></textarea><button class="btn sm mt" type="button" data-act="qparse">เพิ่มข้อสอบจากข้อความ</button></details>
  <div id="qlist"></div><button class="btn sec sm" type="button" data-act="qadd">+ เพิ่มข้อสอบทีละข้อ</button>
  <div class="row mt"><button class="btn" type="submit">บันทึก</button><button class="btn sec" type="button" data-act="close">ยกเลิก</button></div></form>`, () => drawQs());
};
function drawQs() {
  const el = $('#qlist'); if (!el) return; $('#qcount').textContent = S.draftQs.length;
  el.innerHTML = S.draftQs.map((q, i) => `<div class="q" data-i="${i}"><div class="row sp"><b>ข้อ ${i + 1}</b><button type="button" class="btn sm bad" data-act="qdel" data-i="${i}">ลบ</button></div>
  <textarea class="qt" style="min-height:60px" placeholder="โจทย์">${esc(q.text)}</textarea>
  ${q.choices.map((c, j) => `<div class="row" style="margin:.25rem 0"><input type="radio" name="ans${i}" ${q.answer === j ? 'checked' : ''} title="เฉลย"><input class="qc" value="${esc(c)}" placeholder="ตัวเลือก ${'กขคง'[j] || j + 1}"></div>`).join('')}
  <div class="row small"><span class="mute">เลือกวงกลมหน้าตัวเลือกที่เป็นเฉลย</span><span class="grow"></span><label style="margin:0">คะแนน</label><input class="qp" type="number" min="0" step="0.5" value="${q.points}" style="width:70px"></div></div>`).join('');
}
function syncQs() { document.querySelectorAll('#qlist .q').forEach(el => { const i = Number(el.dataset.i), q = S.draftQs[i]; q.text = el.querySelector('.qt').value; q.choices = [...el.querySelectorAll('.qc')].map(x => x.value); const r = [...el.querySelectorAll('input[type=radio]')].findIndex(x => x.checked); q.answer = r; q.points = Number(el.querySelector('.qp').value) || 1; }); }
A.aiquiz = el => safe(async () => {
  syncQs(); el.disabled = true; toast('AI กำลังร่างข้อสอบ…');
  try { const r = await POST('/api/ai/quiz', { topic: $('#aiq-topic').value, activity_id: $('#aiq-act').value || null, count: $('#aiq-n').value, level: $('#aiq-lv').value }); S.draftQs.push(...r.questions); drawQs(); toast(`AI ร่างข้อสอบ ${r.questions.length} ข้อ — กรุณาตรวจเฉลยก่อนบันทึก`); } finally { el.disabled = false; }
});
A.qadd = () => { syncQs(); S.draftQs.push({ text: '', choices: ['', '', '', ''], answer: 0, points: 1 }); drawQs(); };
A.qdel = el => { syncQs(); S.draftQs.splice(Number(el.dataset.i), 1); drawQs(); };
A.qparse = () => { syncQs(); const q = parseQuizText($('#qpaste').value); if (!q.length) return toast('อ่านข้อสอบไม่ได้ ตรวจรูปแบบอีกครั้ง', true); S.draftQs.push(...q); $('#qpaste').value = ''; drawQs(); toast(`เพิ่ม ${q.length} ข้อ`); };
F.quiz = f => safe(async () => {
  syncQs();
  const qs = S.draftQs.filter(q => q.text.trim() && q.choices.filter(c => c.trim()).length >= 2);
  if (qs.some(q => q.answer < 0 || !q.choices[q.answer] || !q.choices[q.answer].trim())) throw new Error('บางข้อยังไม่ได้เลือกเฉลย');
  const b = { section_id: null, title: f.title.value, category: f.category.value, week: f.week.value, duration_min: f.dur.value, max_attempts: f.att.value, open_at: fromLocalInput(f.open.value), close_at: fromLocalInput(f.close.value), shuffle: f.shuffle.checked, show_answers: f.show.checked, published: f.pub.checked, questions: qs };
  if (b.published && !qs.length) throw new Error('ต้องมีข้อสอบอย่างน้อย 1 ข้อก่อนเผยแพร่');
  if (f.dataset.id) await PUT('/api/quizzes/' + f.dataset.id, b); else await POST('/api/quizzes', b);
  toast('บันทึกแล้ว'); render();
});
A.delquiz = el => { if (confirm('ลบแบบทดสอบนี้และผลการทำทั้งหมด?')) safe(async () => { await DEL('/api/quizzes/' + el.dataset.id); render(); }); };
async function quizResults(v, id) {
  const d = await GET(`/api/quizzes/${id}/results`);
  const kr = d.kr20;
  v.innerHTML = `<a href="#/quizzes">← กลับ</a><h2 class="mt">${esc(d.quiz.title)}</h2>
  <div class="grid g4"><div class="stat"><b>${d.n}</b><span>ผู้ทำแล้ว</span></div><div class="stat"><b>${kr == null ? '–' : kr}</b><span>ความเชื่อมั่น KR-20 ${kr == null ? '(ต้องมีผู้ทำ ≥ 3 คน)' : kr >= .7 ? '(ดี)' : '(ควรปรับข้อสอบ)'}</span></div></div>
  <div class="card mt flat"><h3 style="padding:1rem 1rem 0">วิเคราะห์รายข้อ</h3><div class="tw"><table><tr><th>ข้อ</th><th>โจทย์</th><th class="n">ความยาก (p)</th><th class="n">อำนาจจำแนก (D)</th><th>ข้อสังเกต</th></tr>
  ${d.items.map(i => { const w = i.p != null && (i.p > .8 || i.p < .2) ? 'ยาก/ง่ายเกินไป' : (i.d != null && i.d < .2 ? 'อำนาจจำแนกต่ำ' : ''); return `<tr><td>${i.no}</td><td>${esc(i.text)}</td><td class="n">${f2(i.p)}</td><td class="n">${f2(i.d)}</td><td>${w ? `<span class="chip warn">${w}</span>` : ''}</td></tr>`; }).join('')}</table></div></div>
  <div class="card flat"><h3 style="padding:1rem 1rem 0">คะแนนรายคน (ครั้งที่ดีที่สุด)</h3><div class="tw"><table><tr><th>รหัส</th><th>ชื่อ</th><th class="n">คะแนน</th></tr>${d.rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td class="n">${r.best == null ? '<span class="chip bad">ยังไม่ทำ</span>' : r.best + ' / ' + r.max}</td></tr>`).join('')}</table></div></div>`;
}

/* ---- projects ---- */
TV.projects = async v => {
  if (!S.sel) { v.innerHTML = noSection(); return; }
  const rows = await GET('/api/projects?section=' + S.sel); S.projRows = rows;
  v.innerHTML = `<div class="row sp"><h2>โครงงานสร้างรายได้</h2>${secSelect()}</div>
  <div class="card flat"><div class="tw"><table><tr><th>รหัส</th><th>ชื่อ</th><th>โครงงาน</th><th>ช่องทาง</th><th class="n">เป้า (บาท)</th><th class="n">รายได้ที่รายงาน</th><th class="n">บันทึก</th><th></th></tr>
  ${rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td>${r.title ? esc(r.title) : '<span class="chip bad">ยังไม่เริ่ม</span>'}</td><td>${esc(r.channel || '')}</td><td class="n">${r.target_income ?? ''}</td><td class="n">${f1(r.income)}</td><td class="n">${r.n_logs}</td><td>${r.title ? `<button class="btn sm" data-act="projview" data-uid="${r.user_id}">ดู/ให้ความเห็น</button>` : ''}</td></tr>`).join('')}</table></div></div>`;
};
A.projview = el => safe(async () => {
  const uid = Number(el.dataset.uid), p = S.projRows.find(x => x.user_id === uid); const logs = await GET(`/api/projects/${uid}/logs`);
  modal(`<h2>${esc(p.title)}</h2><p class="mute">${esc(p.name)} (${esc(p.code)}) · ช่องทาง: ${esc(p.channel || '-')} · สมาชิก: ${esc(p.team || '-')}</p><p>${nl2br(p.description)}</p>
  <h3>ความคืบหน้า</h3>${logs.map(l => `<div class="q"><div class="small mute">สัปดาห์ ${l.week || '-'} · ${dt(l.created_at)} · รายได้ ${l.income} บาท</div>${nl2br(l.text)}${l.link ? `<div><a href="${esc(l.link)}" target="_blank" rel="noopener">${esc(l.link)}</a></div>` : ''}</div>`).join('') || '<div class="empty">ยังไม่มีบันทึก</div>'}
  <form data-form="projcomment" data-uid="${uid}"><div class="row sp"><label>ความเห็นอาจารย์</label><button class="btn sm sec" type="button" data-act="aiproj" data-uid="${uid}">✨ ร่างด้วย AI</button></div><textarea name="c">${esc(p.teacher_comment || '')}</textarea><div class="row mt"><button class="btn" type="submit">บันทึกความเห็น</button><button class="btn sec" type="button" data-act="close">ปิด</button></div></form>`);
});
A.aiproj = el => safe(async () => { el.disabled = true; toast('AI กำลังร่างความเห็น…'); try { const r = await POST('/api/ai/project', { user_id: Number(el.dataset.uid) }); el.closest('form').c.value = r.text; toast('AI ร่างให้แล้ว — แก้ไขตามต้องการแล้วกดบันทึก'); } finally { el.disabled = false; } });
F.projcomment = f => safe(async () => { await POST(`/api/projects/${f.dataset.uid}/comment`, { comment: f.c.value }); toast('บันทึกแล้ว'); closeModal(); });

/* ---- grades ---- */
TV.grades = async v => {
  if (!S.sel) { v.innerHTML = noSection(); return; }
  const g = await GET('/api/grades?section=' + S.sel);
  const W = g.grading.weights, ck = Object.keys(COMP).filter(k => W[k] > 0);
  const man = ['midterm', 'final'].filter(k => W[k] > 0);
  const mdata = {}; for (const k of man) mdata[k] = await GET(`/api/manual/${k}?section=${S.sel}`);
  const course = await GET('/api/course'); const secCur = S.sections.find(x => x.id === S.sel);
  const gradeOrder = [...new Set(g.grading.cutoffs.map(c => c[1]))]; const dist = {}; gradeOrder.forEach(x => dist[x] = 0); let nog = 0;
  g.rows.forEach(r => { if (r.grade && r.grade in dist) dist[r.grade]++; else nog++; });
  const tiles = `<div class="tiles">${gradeOrder.map(x => `<div class="tile"><b>${dist[x]}</b><span>เกรด ${esc(x)}</span></div>`).join('')}${nog ? `<div class="tile"><b>${nog}</b><span>ไม่มีเกรด</span></div>` : ''}<div class="tile all"><b>${g.rows.length}</b><span>ทั้งหมด</span></div></div>`;
  const phead = `<div class="print-only phead"><b>${esc(course.org)}</b><div>${esc(course.code)} ${esc(course.name)} · ภาคเรียน ${esc(course.term)} · กลุ่ม ${esc(secCur ? secCur.code : '')}</div><div>อาจารย์ผู้สอน ${esc(course.teacher)} · เกณฑ์: ${esc(g.grading.schemeName)} · พิมพ์เมื่อ ${new Date().toLocaleDateString('th-TH')}</div></div>`;
  v.innerHTML = `${phead}<div class="row sp"><h2>คะแนนและการตัดเกรด</h2>${secSelect()}</div>${tiles}
  <div class="note">เกณฑ์ที่ใช้: <b>${esc(g.grading.schemeName)}</b> · เกรดที่แสดงเป็น “เกรดตามคะแนนสะสมปัจจุบัน” (${g.grading.cutoffs.map(c => c[1] + ' ≥ ' + c[0]).join(', ')}) — ยังไม่ใช่เกรดสุดท้ายจนกว่าจะครบทุกงานและการสอบ</div>
  <div class="card flat"><div class="tw"><table><tr><th>รหัส</th><th>ชื่อ</th>${ck.map(k => `<th class="n">${COMP[k]}<br>/${W[k]}</th>`).join('')}${g.grading.cloDefs.map(c => `<th class="n">${c.key}<br>/${c.max}</th>`).join('')}<th class="n">รวม<br>/100</th><th>เกรด</th><th>ติดตาม</th></tr>
  ${g.rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td>${ck.map(k => `<td class="n">${f1(r.comp[k].got)}</td>`).join('')}${g.grading.cloDefs.map(c => `<td class="n">${f1(r.clo[c.key])}</td>`).join('')}<td class="n"><b>${f1(r.total)}</b></td><td><b>${r.grade}</b></td><td><span class="chip ${RISK[r.risk][1]}">${RISK[r.risk][0]}</span></td></tr>`).join('')}</table></div></div>
  <div class="row noprint"><a class="btn sec" href="${FU('/api/export/grades?section=' + S.sel)}">⬇ ส่งออกคะแนน (CSV สำหรับ Excel)</a><button class="btn sec" data-act="printpage">🖨 พิมพ์รายงาน / บันทึกเป็น PDF</button></div>
  ${man.map(k => `<div class="card mt noprint"><h3>กรอกคะแนน${COMP[k]} (เต็ม ${mdata[k].max})</h3><p class="small mute">ใช้เมื่อสอบบนกระดาษหรือระบบอื่น — ถ้าเว้นว่างและมีแบบทดสอบประเภท “${COMP[k]}” ระบบจะใช้คะแนนจากแบบทดสอบแทน</p>
  <form data-form="manual" data-key="${k}"><div class="tw"><table><tr><th>รหัส</th><th>ชื่อ</th><th>คะแนน</th></tr>${mdata[k].rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td><input type="number" min="0" max="${mdata[k].max}" step="0.5" data-uid="${r.id}" value="${r.score ?? ''}" style="width:90px"></td></tr>`).join('')}</table></div><button class="btn mt" type="submit">บันทึกคะแนน${COMP[k]}</button></form></div>`).join('')}`;
};
A.printpage = () => window.print();
F.manual = f => safe(async () => {
  const scores = [...f.querySelectorAll('input[data-uid]')].map(i => ({ user_id: Number(i.dataset.uid), score: i.value === '' ? null : Number(i.value) }));
  await PUT('/api/manual/' + f.dataset.key, { section_id: S.sel, scores }); toast('บันทึกแล้ว'); render();
});

/* ---- announcements ---- */
TV.news = async v => {
  const list = await GET('/api/announcements' + (S.sel ? '?section=' + S.sel : ''));
  v.innerHTML = `<h2>ประกาศถึงนักศึกษา</h2><div class="card"><form data-form="news"><div class="row"><input id="ai-intent" placeholder="✨ บอก AI สั้น ๆ เช่น แจ้งเลื่อนคาบวันพุธ เรียนออนไลน์" style="flex:1"><button class="btn sm sec" type="button" data-act="ainews">ให้ AI ร่าง</button></div><label>หัวข้อ</label><input name="title" required><label>รายละเอียด</label><textarea name="body"></textarea>
  <label>ส่งถึง</label><select name="to"><option value="${S.sel || ''}">เฉพาะกลุ่มที่เลือก</option><option value="">ทุกกลุ่ม</option></select><button class="btn mt" type="submit">ประกาศ</button></form></div>
  ${list.map(a => `<div class="card"><div class="row sp"><b>${esc(a.title)}</b><button class="btn sm bad" data-act="delnews" data-id="${a.id}">ลบ</button></div><div class="small mute">${dt(a.created_at)} · ${a.section_id ? 'เฉพาะกลุ่ม' : 'ทุกกลุ่ม'} · อ่านแล้ว ${a.reads} คน</div><p>${nl2br(a.body)}</p></div>`).join('') || '<div class="empty">ยังไม่มีประกาศ</div>'}`;
};
A.ainews = el => safe(async () => { const t = $('#ai-intent').value.trim(); if (!t) return toast('พิมพ์สิ่งที่ต้องการประกาศก่อน', true); el.disabled = true; try { const r = await POST('/api/ai/announce', { intent: t }); const f = el.closest('form'); f.title.value = r.title; f.body.value = r.body; toast('AI ร่างให้แล้ว — ตรวจทานก่อนกดประกาศ'); } finally { el.disabled = false; } });
F.news = f => safe(async () => { await POST('/api/announcements', { title: f.title.value, body: f.body.value, section_id: f.to.value || null }); toast('ประกาศแล้ว'); render(); });
A.delnews = el => { if (confirm('ลบประกาศนี้?')) safe(async () => { await DEL('/api/announcements/' + el.dataset.id); render(); }); };

/* ---- settings ---- */
TV.settings = async v => {
  const [st, setg] = await Promise.all([GET('/api/students' + (S.sel ? '?section=' + S.sel : '')), GET('/api/settings')]);
  const course = await GET('/api/course');
  const cur = S.sections.find(x => x.id === S.sel);
  const schemeForm = k => { const g = setg.schemes[k], W = g.weights; return `<div class="card"><h3>สัดส่วนคะแนน — ${SCHEME_NAME[k]}</h3><form data-form="grading" data-scheme="${k}"><div class="grid g4">${Object.keys(COMP).map(c => `<div><label>${COMP[c]}</label><input name="w_${c}" type="number" min="0" step="0.5" value="${W[c]}"></div>`).join('')}</div>
  <div class="grid g4"><div><label>น้ำหนักเมื่อ “มาสาย” (0–1)</label><input name="late" type="number" min="0" max="1" step="0.1" value="${g.lateWeight}"></div><div><label>แจ้งเตือนเมื่อเข้าเรียนต่ำกว่า (%)</label><input name="risk" type="number" min="0" max="100" value="${g.riskAttendance}"></div></div>
  <label>เกณฑ์เกรด (คะแนนขั้นต่ำ:เกรด คั่นด้วยจุลภาค)</label><input name="cut" value="${g.cutoffs.map(c => c[0] + ':' + c[1]).join(', ')}"><div class="small mute">ต้องรวมน้ำหนักให้ได้ 100 · ${k === 'obe68' ? 'ค่าเริ่มต้นตามเอกสาร OBE3 ปี 2568 (CLO1 = สอบกลางภาค+ปลายภาค; CLO2–3 = ที่เหลือ)' : 'ค่าเริ่มต้นตาม มคอ.3 เดิม'}</div><button class="btn mt" type="submit">บันทึก</button></form></div>`; };
  v.innerHTML = `<h2>ตั้งค่า</h2>
  <div class="card"><h3>กลุ่มเรียน</h3><div class="row">${S.sections.map(s => `<span class="chip blue">กลุ่ม ${esc(s.code)} (${s.students}) · ${s.scheme === 'tqf3' ? 'มคอ.3' : 'OBE'}</span>`).join('') || '<span class="mute">ยังไม่มี</span>'}</div>
  <form data-form="sec" class="row mt"><input name="code" placeholder="รหัสกลุ่ม เช่น 09" required style="max-width:160px"><input name="name" placeholder="ชื่อกลุ่ม/คณะ (ไม่บังคับ)" style="max-width:260px"><select name="scheme" style="max-width:260px"><option value="obe68">เกณฑ์ OBE (รหัส 68 ขึ้นไป)</option><option value="tqf3">เกณฑ์ มคอ.3 เดิม (รหัส 67 ลงไป)</option></select><button class="btn" type="submit">+ เพิ่มกลุ่ม</button></form>
  ${cur ? `<div class="row mt"><span>กลุ่ม ${esc(cur.code)} ใช้เกณฑ์:</span><select data-act="setscheme" style="max-width:280px"><option value="obe68" ${cur.scheme !== 'tqf3' ? 'selected' : ''}>OBE (รหัส 68 ขึ้นไป)</option><option value="tqf3" ${cur.scheme === 'tqf3' ? 'selected' : ''}>มคอ.3 เดิม (รหัส 67 ลงไป)</option></select></div>` : ''}</div>
  <div class="card"><div class="row sp"><h3>นำเข้ารายชื่อนักศึกษา</h3>${secSelect()}</div>
  <p class="small mute">วางข้อมูลจากไฟล์ทะเบียนหรือ Excel แบบ <b>รหัสนักศึกษา, ชื่อ-สกุล, อีเมล(ไม่บังคับ)</b> บรรทัดละ 1 คน (คั่นด้วยจุลภาคหรือแท็บ) · รหัสผ่านเริ่มต้น = รหัสนักศึกษา และระบบบังคับให้เปลี่ยนเมื่อเข้าครั้งแรก · <a href="${FU('/api/export/template')}">ดาวน์โหลดแม่แบบ</a></p>
  <div class="note"><b>นำเข้าจากไฟล์ทะเบียน:</b> เลือกไฟล์ .xls รายชื่อนักศึกษาลงทะเบียน (StuEnrollList) หรือ .csv/.txt ระบบอ่านรหัสและชื่อ ตัดข้อความ “(มีหนี้ค้างชำระ)” ออก แล้วใส่ในช่องด้านล่างให้ตรวจก่อนกดนำเข้า <input type="file" id="enrollfile" accept=".xls,.xlsx,.csv,.txt,.html,.htm" data-act="enrollfile" style="margin-top:.4rem"></div><div id="enrollmsg"></div>
  <form data-form="import"><textarea name="text" placeholder="6812345678, สมชาย ใจดี&#10;6812345679, สมหญิง รักเรียน"></textarea><button class="btn mt" type="submit" ${S.sel ? '' : 'disabled'}>นำเข้าเข้ากลุ่มที่เลือก</button></form></div>
  <div class="card flat"><h3 style="padding:1rem 1rem 0">นักศึกษาในกลุ่มที่เลือก (${st.length})</h3><div class="tw"><table><tr><th>รหัส</th><th>ชื่อ</th><th>รหัสผ่าน</th><th></th></tr>${st.map(s => `<tr><td>${esc(s.code)}</td><td>${esc(s.name)}</td><td>${s.must_change ? '<span class="chip warn">ยังไม่เปลี่ยน</span>' : '<span class="chip ok">เปลี่ยนแล้ว</span>'}</td><td class="nowrap"><button class="btn sm sec" data-act="resetpw" data-id="${s.id}">รีเซ็ตรหัสผ่าน</button> <button class="btn sm bad" data-act="delstu" data-id="${s.id}">ลบ</button></td></tr>`).join('')}</table></div></div>
  ${schemeForm('obe68')}${schemeForm('tqf3')}
  <div id="aiset"></div>
  <div class="card"><h3>ชื่อของฉัน (แสดงที่มุมขวาบน)</h3><form data-form="profile" class="row"><input name="name" value="${esc(S.me.name)}" maxlength="100" required style="max-width:360px"><button class="btn" type="submit">บันทึกชื่อ</button></form></div>
  <div class="card"><h3>ข้อมูลรายวิชา (ใช้เป็นหัวรายงานที่พิมพ์)</h3><form data-form="course" class="grid g2">${[['org','หน่วยงาน/มหาวิทยาลัย'],['code','รหัสวิชา'],['name','ชื่อวิชา'],['term','ภาคเรียน เช่น 2/2569'],['teacher','อาจารย์ผู้สอน']].map(([k,l]) => `<div><label>${l}</label><input name="${k}" value="${esc(course[k])}"></div>`).join('')}<div style="align-self:end"><button class="btn" type="submit">บันทึก</button></div></form></div>
  <div class="card"><h3>สำรอง / กู้คืนข้อมูลทั้งระบบ (ไฟล์ JSON)</h3><p class="small mute">ระบบฟรีไม่มีการสำรองอัตโนมัติ — แนะนำให้ดาวน์โหลดไฟล์สำรองเป็นระยะ (เช่น ทุกสัปดาห์และก่อนสอบ) ไฟล์มีรายชื่อ รหัสนักศึกษา และคะแนน จึง<b>ต้องเก็บเป็นความลับ</b> ไฟล์แนบ (เอกสาร/งานที่ส่ง) ไม่รวมอยู่ในไฟล์สำรอง และคีย์ AI ไม่ถูกรวม</p>
  <div class="row"><a class="btn sec" href="${FU('/api/backup')}">⬇ ดาวน์โหลดไฟล์สำรอง (.json)</a><label class="btn bad" style="cursor:pointer">⬆ กู้คืนจากไฟล์สำรอง<input type="file" accept=".json,application/json" data-act="restorefile" style="display:none"></label></div><div id="restoremsg"></div></div>
  <div class="card"><h3>เพิ่มอาจารย์ผู้สอนร่วม</h3><form data-form="teacher" class="grid g2"><div><label>รหัสผู้ใช้</label><input name="code" required></div><div><label>ชื่อ</label><input name="name" required></div><div><label>รหัสผ่านเริ่มต้น (≥ 8 ตัว)</label><input name="pw" type="password" minlength="8" required></div><div style="align-self:end"><button class="btn" type="submit">เพิ่มอาจารย์</button></div></form></div>`;
  if (window.drawAiSettings) window.drawAiSettings($('#aiset'));
};
F.profile = f => safe(async () => { const r = await PUT('/api/profile', { name: f.name.value }); S.me.name = r.name; toast('บันทึกชื่อแล้ว'); render(); });
F.course = f => safe(async () => { await PUT('/api/course', Object.fromEntries(new FormData(f))); toast('บันทึกข้อมูลรายวิชาแล้ว'); });
A.restorefile = el => safe(async () => {
  const file = el.files[0]; el.value = ''; if (!file) return;
  let data; try { data = JSON.parse(await file.text()); } catch { return toast('ไฟล์ไม่ใช่ JSON ที่ถูกต้อง', true); }
  const n = data && data.tables && data.tables.users ? data.tables.users.length : 0;
  if (!confirm(`กู้คืนจากไฟล์ที่สำรองเมื่อ ${data.exported_at ? new Date(data.exported_at).toLocaleString('th-TH') : '-'} (ผู้ใช้ ${n} บัญชี)?\n\nข้อมูลปัจจุบันทั้งหมดจะถูกแทนที่ด้วยข้อมูลในไฟล์ และไม่สามารถยกเลิกได้ (แนะนำให้ดาวน์โหลดไฟล์สำรองปัจจุบันไว้ก่อน)`)) return;
  await POST('/api/restore', { data }); toast('กู้คืนข้อมูลสำเร็จ — กำลังรีเฟรช'); setTimeout(() => location.reload(), 900);
});
A.enrollfile = el => safe(async () => {
  const f = el.files[0]; if (!f) return; const buf = await f.arrayBuffer(); const msg = $('#enrollmsg'), ta = $('form[data-form=import] textarea');
  let head = new TextDecoder('utf-8').decode(buf.slice(0, 400)); const isHtml = /<html|<table/i.test(head);
  if (!isHtml) { ta.value = new TextDecoder('utf-8').decode(buf).replace(/^\uFEFF/, ''); msg.innerHTML = `<div class="note">อ่านไฟล์ข้อความแล้ว ${ta.value.split(/\r?\n/).filter(x => x.trim()).length} บรรทัด</div>`; return; }
  const doc = new DOMParser().parseFromString(new TextDecoder('windows-874').decode(buf), 'text/html'); const out = []; let debt = 0;
  doc.querySelectorAll('tr').forEach(tr => {
    const c = [...tr.children].map(x => x.textContent.replace(/\s+/g, ' ').trim());
    if (c.length >= 3 && /^\d{9,13}$/.test(c[1])) { const raw = c[2]; const name = raw.replace(/\s*\(มีหนี้[^)]*\)/g, '').trim(); if (name !== raw) debt++; out.push(`${c[1]}, ${name}`); }
  });
  const sec = ((doc.body.textContent.match(/Sec\.?\s*(\d+)/) || [])[1]) || '';
  if (!out.length) { msg.innerHTML = '<div class="err">ไม่พบรายชื่อในไฟล์นี้ — ไฟล์อาจเป็นไฟล์ Excel แบบหลายชีต ให้เปิดใน Excel แล้วบันทึกเป็น .xlsx/.csv หรือส่งออกใหม่ทีละกลุ่ม</div>'; return; }
  ta.value = out.join('\n');
  const exists = S.sections.find(x => x.code === sec);
  msg.innerHTML = `<div class="note">พบ <b>${out.length}</b> คน${sec ? ' จากกลุ่ม (Sec.) <b>' + esc(sec) + '</b>' : ''} · ${exists ? `ตรวจว่าช่องเลือกกลุ่มด้านขวาเป็นกลุ่ม ${esc(sec)} แล้วกด “นำเข้า”` : `ยังไม่มีกลุ่ม ${esc(sec)} — กด “+ เพิ่มกลุ่ม” ในกล่อง “กลุ่มเรียน” ก่อน (ใส่รหัสกลุ่มให้แล้ว) แล้วจึงนำเข้า`}${debt ? ' · ระบบตัดข้อความหมายเหตุการเงินท้ายชื่อออกและไม่เก็บไว้' : ''}</div>`;
  const sc = $('form[data-form=sec] input[name=code]'); if (sc && !exists && sec) sc.value = sec;
});
A.setscheme = el => safe(async () => { await PUT(`/api/sections/${S.sel}/scheme`, { scheme: el.value }); toast('เปลี่ยนเกณฑ์ของกลุ่มแล้ว'); render(); });
F.sec = f => safe(async () => { const r = await POST('/api/sections', { code: f.code.value, name: f.name.value, scheme: f.scheme.value }); S.sel = r.id; localStorage.setItem('sel', r.id); toast('เพิ่มกลุ่มแล้ว'); render(); });
F.import = f => safe(async () => { const r = await POST('/api/students/import', { section_id: S.sel, text: f.text.value }); toast(`เพิ่ม ${r.added} คน · อัปเดต ${r.updated} คน${r.errors.length ? ' · ข้าม ' + r.errors.length : ''}`); if (r.errors.length) alert('รายการที่ข้าม:\n' + r.errors.join('\n')); render(); });
A.resetpw = el => { if (confirm('รีเซ็ตรหัสผ่านเป็นรหัสนักศึกษา?')) safe(async () => { await POST(`/api/students/${el.dataset.id}/reset`); toast('รีเซ็ตแล้ว'); render(); }); };
A.delstu = el => { if (confirm('ลบนักศึกษาคนนี้และข้อมูลทั้งหมดของเขา?')) safe(async () => { await DEL('/api/students/' + el.dataset.id); render(); }); };
F.grading = f => safe(async () => {
  const weights = {}; Object.keys(COMP).forEach(k => weights[k] = Number(f['w_' + k].value));
  const cutoffs = f.cut.value.split(',').map(x => x.trim().split(':')).filter(x => x.length === 2).map(([a, b]) => [Number(a), b.trim()]);
  await PUT('/api/settings', { scheme: f.dataset.scheme, weights, lateWeight: f.late.value, riskAttendance: f.risk.value, cutoffs }); toast('บันทึกแล้ว'); render();
});
F.teacher = f => safe(async () => { await POST('/api/teachers', { code: f.code.value, name: f.name.value, password: f.pw.value }); toast('เพิ่มอาจารย์แล้ว'); f.reset(); });

/* ===================== STUDENT VIEWS ===================== */
const SV = {};
const pct = (g, m) => m ? Math.round(g / m * 100) : 0;

SV[''] = async v => {
  const [sum, ann, asg, qz] = await Promise.all([GET('/api/my/summary'), GET('/api/announcements'), GET('/api/assignments'), GET('/api/quizzes')]);
  if (sum.none) { v.innerHTML = '<div class="card empty">ยังไม่ได้ถูกจัดเข้ากลุ่มเรียน กรุณาติดต่ออาจารย์ผู้สอน</div>'; return; }
  const me = sum.me, now = Date.now();
  const due = asg.filter(a => !a.mine && (!a.due_at || a.due_at > now)).slice(0, 4);
  const late = asg.filter(a => !a.mine && a.due_at && a.due_at <= now);
  const openQ = qz.filter(q => q.attempts_used < q.max_attempts && (!q.close_at || q.close_at > now) && (!q.open_at || q.open_at <= now));
  v.innerHTML = `<h2>สวัสดี ${esc(S.me.name)}</h2>
  <div class="grid g4"><div class="stat"><b>${me.att.pct == null ? '–' : f1(me.att.pct) + '%'}</b><span>การเข้าเรียน (${me.att.present + me.att.late}/${me.att.total} คาบ)</span></div><div class="stat"><b>${f1(me.total)}</b><span>คะแนนสะสม / 100</span></div><div class="stat"><b>${me.grade}</b><span>เกรดตามคะแนนปัจจุบัน</span></div><div class="stat"><b>${me.missing}</b><span>งานที่ยังไม่ส่ง</span></div></div>
  ${me.att.pct != null && me.att.pct < sum.grading.riskAttendance ? `<div class="err mt">⚠ การเข้าเรียนของคุณต่ำกว่า ${sum.grading.riskAttendance}% — กรุณาติดต่ออาจารย์ที่ปรึกษา/อาจารย์ผู้สอน</div>` : ''}
  ${late.length ? `<div class="err mt">⏰ มีงานเลยกำหนด ${late.length} ชิ้น: ${late.map(a => esc(a.title)).join(', ')} — <a href="#/assignments">ส่งงาน</a></div>` : ''}
  <div class="grid g2 mt"><div class="card"><h3>งานที่ต้องส่ง</h3>${due.map(a => `<p><a href="#/assignments/${a.id}"><b>${esc(a.title)}</b></a><br><span class="small mute">กำหนดส่ง ${dt(a.due_at)}</span></p>`).join('') || '<div class="empty">ไม่มีงานค้าง 🎉</div>'}</div>
  <div class="card"><h3>แบบทดสอบที่เปิดอยู่</h3>${openQ.map(q => `<p><a href="#/quizzes"><b>${esc(q.title)}</b></a><br><span class="small mute">${q.duration_min} นาที${q.close_at ? ' · ปิด ' + dt(q.close_at) : ''}</span></p>`).join('') || '<div class="empty">ไม่มี</div>'}</div></div>
  <div class="card"><div class="row sp"><h3>ประกาศ</h3><a class="btn sm" href="#/checkin">เช็คชื่อเข้าเรียน</a></div>${ann.slice(0, 5).map(a => `<div style="margin:.6rem 0"><b>${a.read ? '' : '<span class="chip blue">ใหม่</span> '}${esc(a.title)}</b> <span class="small mute">${dt(a.created_at)}</span><div>${nl2br(a.body)}</div></div>`).join('') || '<div class="empty">ยังไม่มีประกาศ</div>'}</div>`;
  ann.filter(a => !a.read).forEach(a => POST(`/api/announcements/${a.id}/read`).catch(() => { }));
};

SV.checkin = async (v, [code]) => {
  const list = await GET('/api/class-sessions');
  const done = list.filter(s => s.status !== 'absent').length;
  v.innerHTML = `<h2>เช็คชื่อเข้าเรียน</h2><div class="card"><p>พิมพ์รหัส 6 หลักที่อาจารย์แสดงบนหน้าจอ หรือสแกน QR Code (รหัสเปลี่ยนทุก 30 วินาที)</p>
  <form data-form="checkin"><input class="codein" name="code" inputmode="numeric" maxlength="7" placeholder="000000" autocomplete="one-time-code" value="${esc(code || '')}" required><button class="btn block mt" type="submit">เช็คชื่อ</button></form><div id="cires"></div></div>
  <div class="card flat"><h3 style="padding:1rem 1rem 0">ประวัติการเข้าเรียนของฉัน (${done}/${list.length} คาบ)</h3><div class="tw"><table><tr><th>สัปดาห์</th><th>วันที่</th><th>สถานะ</th></tr>${list.map(s => `<tr><td>สัปดาห์ ${s.week}${s.title ? ' · ' + esc(s.title) : ''}</td><td>${dt(s.started_at)}</td><td><span class="chip ${ST[s.status][1]}">${ST[s.status][0]}</span></td></tr>`).join('') || '<tr><td colspan="3" class="empty">ยังไม่มีคาบเรียน</td></tr>'}</table></div></div>`;
  if (code) { history.replaceState(null, '', '#/checkin'); F.checkin($('form[data-form=checkin]')); }
};
F.checkin = async f => {
  try {
    const r = await POST('/api/checkin', { code: f.code.value });
    $('#cires').innerHTML = `<div class="note" style="background:var(--ok-l);color:var(--ok)">✓ ${r.already ? 'คุณเช็คชื่อคาบนี้ไปแล้ว' : 'เช็คชื่อสำเร็จ'} — สัปดาห์ ${r.week} (${ST[r.status][0]})</div>`;
    f.code.value = ''; setTimeout(() => { if (location.hash.startsWith('#/checkin')) render(); }, 1500);
  } catch (e) { $('#cires').innerHTML = `<div class="err">${esc(e.message)}</div>`; }
};

SV.assignments = async (v, [id]) => {
  const list = await GET('/api/assignments'); const now = Date.now();
  if (id) {
    const a = list.find(x => x.id === Number(id)); if (!a) { v.innerHTML = '<div class="err">ไม่พบงาน</div>'; return; }
    const m = a.mine, locked = m && m.score != null;
    v.innerHTML = `<a href="#/assignments">← งานทั้งหมด</a><div class="card mt"><h2>${esc(a.title)}</h2><p class="mute">${CAT[a.category]} · เต็ม ${a.max_score} คะแนน · กำหนดส่ง ${dt(a.due_at)}</p><p>${nl2br(a.description)}</p></div>
    ${m && m.score != null ? `<div class="card"><h3>ผลการตรวจ: ${m.score} / ${a.max_score}</h3>${m.feedback ? `<p>${nl2br(m.feedback)}</p>` : ''}</div>` : ''}
    <div class="card"><h3>${m ? 'งานที่ส่งแล้ว' : 'ส่งงาน'}</h3>${m ? `<p>ส่งเมื่อ ${dt(m.submitted_at)} ${m.late ? '<span class="chip warn">ส่งช้า</span>' : '<span class="chip ok">ตรงเวลา</span>'}<br>${m.link ? `ลิงก์: <a href="${esc(m.link)}" target="_blank" rel="noopener">${esc(m.link)}</a><br>` : ''}${m.file_name ? `ไฟล์: <a href="/api/files/${a.id}/${S.me.id}">${esc(m.file_name)}</a>` : ''}</p>` : ''}
    ${locked ? '<div class="note">งานนี้ตรวจให้คะแนนแล้ว ไม่สามารถแก้ไขได้</div>' : `<form data-form="submit" data-id="${a.id}">
    ${a.mode !== 'file' ? `<label>ลิงก์งาน (Canva / Google Drive / YouTube / Facebook ฯลฯ — ตั้งสิทธิ์ให้เปิดดูได้)</label><input name="link" type="url" placeholder="https://" value="${esc(m && m.link || '')}">` : ''}
    ${a.mode !== 'link' ? `<label>แนบไฟล์ (pdf, doc, ppt, xls, รูป, zip, mp4 ไม่เกิน 20MB)</label><input name="file" type="file">` : ''}
    <label>หมายเหตุถึงอาจารย์ (ไม่บังคับ)</label><textarea name="note" style="min-height:60px">${esc(m && m.note || '')}</textarea>
    ${a.due_at && now > a.due_at ? '<div class="note">เลยกำหนดส่งแล้ว — ระบบจะบันทึกว่าส่งช้า</div>' : ''}<button class="btn mt" type="submit">${m ? 'ส่งใหม่ (แทนที่งานเดิม)' : 'ส่งงาน'}</button></form>`}</div>`;
    return;
  }
  v.innerHTML = `<h2>งานของฉัน</h2><div class="card flat"><div class="tw"><table><tr><th>งาน</th><th>กำหนดส่ง</th><th>สถานะ</th><th class="n">คะแนน</th></tr>
  ${list.map(a => { const m = a.mine; const st = m ? (m.late ? '<span class="chip warn">ส่งช้า</span>' : '<span class="chip ok">ส่งแล้ว</span>') : (a.due_at && a.due_at < now ? '<span class="chip bad">เลยกำหนด</span>' : '<span class="chip">ยังไม่ส่ง</span>'); return `<tr><td><a href="#/assignments/${a.id}"><b>${esc(a.title)}</b></a><div class="small mute">${CAT[a.category]}</div></td><td>${dt(a.due_at)}</td><td>${st}</td><td class="n">${m && m.score != null ? m.score + '/' + a.max_score : '–'}</td></tr>`; }).join('') || '<tr><td colspan="4" class="empty">ยังไม่มีงาน</td></tr>'}</table></div></div>`;
};
F.submit = f => safe(async () => {
  const body = { link: f.link ? f.link.value : '', note: f.note.value };
  if (f.file && f.file.files[0]) { toast('กำลังอัปโหลดไฟล์…'); body.file = await uploadFile(`/api/assignments/${f.dataset.id}/upload-url`, f.file.files[0]); }
  const r = await api('POST', `/api/assignments/${f.dataset.id}/submit`, body);
  toast(r.late ? 'ส่งงานแล้ว (ส่งช้า)' : 'ส่งงานเรียบร้อย'); render();
});

SV.quizzes = async v => {
  const list = await GET('/api/quizzes'); const now = Date.now();
  v.innerHTML = `<h2>แบบทดสอบ</h2><div class="card flat"><div class="tw"><table><tr><th>ชื่อ</th><th>เวลา</th><th>ทำแล้ว</th><th class="n">คะแนนที่ดีที่สุด</th><th></th></tr>
  ${list.map(q => { const can = q.attempts_used < q.max_attempts && (!q.open_at || q.open_at <= now) && (!q.close_at || q.close_at > now); return `<tr><td><b>${esc(q.title)}</b><div class="small mute">${q.n_questions} ข้อ${q.close_at ? ' · ปิด ' + dt(q.close_at) : ''}</div></td><td>${q.duration_min} นาที</td><td>${q.attempts_used}/${q.max_attempts}</td><td class="n">${q.best == null ? '–' : q.best + '/' + q.max}</td><td>${can ? `<a class="btn sm" href="#/quiz/${q.id}">${q.attempts_used ? 'ทำอีกครั้ง' : 'เริ่มทำ'}</a>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="5" class="empty">ยังไม่มีแบบทดสอบ</td></tr>'}</table></div></div>`;
};
SV.quiz = async (v, [id]) => {
  if (!confirmedQuiz[id] && !confirm('เริ่มทำแบบทดสอบ? เมื่อเริ่มแล้วเวลาจะเดินต่อเนื่องแม้ปิดหน้าเว็บ')) { location.hash = '#/quizzes'; return; }
  confirmedQuiz[id] = true;
  let d; try { d = await POST(`/api/quizzes/${id}/start`); } catch (e) { toast(e.message, true); location.hash = '#/quizzes'; return; }
  const offset = d.now - Date.now(); const ans = {}; (d.saved || []).forEach((c, i) => { if (c != null) ans[i] = c; });
  let saveT, submitted = false;
  v.innerHTML = `<h2>${esc(d.title)}</h2><div class="timer" id="tm"></div><form data-form="noop" id="qf">${d.questions.map((q, n) => `<div class="q"><b>ข้อ ${n + 1}.</b> ${esc(q.text)} <span class="small mute">(${q.points} คะแนน)</span>${q.choices.map((c, k) => `<label class="opt ${ans[q.qi] === c.ci ? 'sel' : ''}"><input type="radio" name="q${q.qi}" value="${c.ci}" data-qi="${q.qi}" ${ans[q.qi] === c.ci ? 'checked' : ''}><span>${esc(c.text)}</span></label>`).join('')}</div>`).join('')}
  <button class="btn block" type="button" data-act="qsubmit" id="qsub">ส่งคำตอบ</button></form>`;
  const doSubmit = async auto => {
    if (submitted) return; if (!auto && !confirm(`ส่งคำตอบ? (ตอบแล้ว ${Object.keys(ans).length}/${d.questions.length} ข้อ)`)) return;
    submitted = true; clearTimers();
    try {
      const r = await POST(`/api/attempts/${d.attempt_id}/submit`, { answers: ans });
      v.innerHTML = `<div class="card center"><h2>${r.too_late ? 'หมดเวลา — ส่งหลังกำหนด' : 'ส่งคำตอบเรียบร้อย'}</h2><div class="codebox" style="font-size:3.5rem">${r.score} / ${r.max}</div><a class="btn mt" href="#/quizzes">กลับไปรายการแบบทดสอบ</a></div>${r.review ? `<div class="card"><h3>เฉลย</h3>${r.review.map((x, i) => `<div class="q"><b>ข้อ ${i + 1}.</b> ${esc(x.text)}<br>คำตอบของคุณ: ${x.yours == null ? '<i>ไม่ได้ตอบ</i>' : esc(x.yours)} ${x.ok ? '✅' : '❌'}<br>เฉลย: <b>${esc(x.correct)}</b></div>`).join('')}</div>` : ''}`;
    } catch (e) { submitted = false; toast(e.message, true); }
  };
  A.qsubmit = () => doSubmit(false);
  $('#qf').addEventListener('change', e => {
    const r = e.target; if (!r.dataset.qi) return; ans[r.dataset.qi] = Number(r.value);
    r.closest('.q').querySelectorAll('.opt').forEach(o => o.classList.toggle('sel', o.contains(r)));
    clearTimeout(saveT); saveT = setTimeout(() => POST(`/api/attempts/${d.attempt_id}/save`, { answers: ans }).catch(() => { }), 700);
  });
  const tick = () => {
    const left = Math.max(0, Math.round((d.deadline - (Date.now() + offset)) / 1000)); const tm = $('#tm'); if (!tm) return;
    tm.textContent = `เวลาที่เหลือ ${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`; tm.classList.toggle('low', left <= 60);
    if (left <= 0) doSubmit(true);
  };
  tick(); every(tick, 1000);
};
const confirmedQuiz = {};
F.noop = () => { };

SV.project = async v => {
  const d = await GET('/api/project'); const p = d.project || {};
  const tot = d.logs.reduce((a, l) => a + (l.income || 0), 0);
  v.innerHTML = `<h2>โครงงานสร้างรายได้</h2><p class="mute">วางแผนและรายงานความคืบหน้าของโครงงานสร้างรายได้บนฐานเศรษฐกิจดิจิทัล (ลงชื่อโครงงานภายในสัปดาห์ 7 · บันทึกทุกสัปดาห์ · สัปดาห์ 15 นำเสนอ)</p>
  <a class="pbrief" href="img/project-brief.jpg?v=320" target="_blank" rel="noopener"><img src="img/project-brief.jpg?v=320" alt="สรุปโจทย์และกำหนดการโครงงานสร้างรายได้" loading="lazy"></a>
  ${p.teacher_comment ? `<div class="note"><b>ความเห็นอาจารย์:</b> ${nl2br(p.teacher_comment)}</div>` : ''}
  <div class="card"><form data-form="proj"><label>ชื่อโครงงาน</label><input name="title" required value="${esc(p.title || '')}">
  <label>รายละเอียด / กลุ่มลูกค้า / สินค้า-บริการ</label><textarea name="description">${esc(p.description || '')}</textarea>
  <div class="grid g2"><div><label>ช่องทาง (TikTok, Facebook, Shopee ฯลฯ)</label><input name="channel" value="${esc(p.channel || '')}"></div><div><label>เป้าหมายรายได้ (บาท)</label><input name="target" type="text" inputmode="decimal" autocomplete="off" value="${p.target_income ?? ''}"></div></div>
  <label>สมาชิกกลุ่ม (ถ้ามี)</label><input name="team" value="${esc(p.team || '')}"><button class="btn mt" type="submit">บันทึกโครงงาน</button></form></div>
  ${p.title ? `<div class="card"><div class="row sp"><h3>บันทึกความคืบหน้า</h3><span class="chip ok">รายได้รวม ${f1(tot)} บาท</span></div>
  <form data-form="plog"><div class="grid g2"><div><label>สัปดาห์ที่</label><input name="week" type="text" inputmode="numeric" autocomplete="off" placeholder="เช่น 7 (ใส่ได้ทีละสัปดาห์)"></div><div><label>รายได้ที่ได้รับ (บาท)</label><input name="income" type="text" inputmode="decimal" autocomplete="off" value="0"></div></div>
  <label>ทำอะไรไปบ้าง</label><textarea name="text" required style="min-height:70px"></textarea><label>ลิงก์หลักฐานผลงาน (ไม่บังคับ)</label><input name="link" type="url" placeholder="https://"><button class="btn mt" type="submit">เพิ่มบันทึก</button></form>
  ${d.logs.map(l => `<div class="q mt"><div class="row sp"><span class="small mute">สัปดาห์ ${l.week || '-'} · ${dt(l.created_at)} · ${l.income} บาท</span><button class="btn sm bad" data-act="dellog" data-id="${l.id}">ลบ</button></div>${nl2br(l.text)}${l.link ? `<div><a href="${esc(l.link)}" target="_blank" rel="noopener">${esc(l.link)}</a></div>` : ''}</div>`).join('')}</div>` : ''}`;
};
/* แปลงตัวเลขไทย/ช่องว่าง/คอมมา ให้เป็นตัวเลข (รองรับคีย์บอร์ดไทย) */
const numTH = v => { const t = String(v ?? '').replace(/[๐-๙]/g, d => String(d.charCodeAt(0) - 0x0E50)).replace(/[,\s]/g, '').replace(/บาท/g, ''); return /^\d+(\.\d+)?$/.test(t) ? Number(t) : (t === '' ? null : NaN); };
F.proj = f => safe(async () => { const tg = numTH(f.target.value); if (Number.isNaN(tg)) throw new Error('เป้าหมายรายได้ต้องเป็นตัวเลข เช่น 5000'); await PUT('/api/project', { title: f.title.value, description: f.description.value, channel: f.channel.value, team: f.team.value, target_income: tg == null ? 0 : tg, status: 'draft' }); toast('บันทึกแล้ว'); render(); });
F.plog = f => safe(async () => { const wk = numTH(f.week.value), inc = numTH(f.income.value); if (wk != null && (Number.isNaN(wk) || wk < 1 || wk > 16)) throw new Error('สัปดาห์ที่ต้องเป็นตัวเลข 1–16'); if (Number.isNaN(inc)) throw new Error('รายได้ต้องเป็นตัวเลข เช่น 150 (ถ้ายังไม่มีรายได้ใส่ 0)'); await POST('/api/project/logs', { week: wk == null ? '' : wk, income: inc == null ? 0 : inc, text: f.text.value, link: f.link.value }); toast('เพิ่มบันทึกแล้ว'); render(); });
A.dellog = el => { if (confirm('ลบบันทึกนี้?')) safe(async () => { await DEL('/api/project/logs/' + el.dataset.id); render(); }); };

SV.scores = async v => {
  const s = await GET('/api/my/summary'); if (s.none) { v.innerHTML = '<div class="card empty">ยังไม่ได้ถูกจัดเข้ากลุ่มเรียน</div>'; return; }
  const me = s.me, W = s.grading.weights, cd = s.grading.cloDefs;
  const cloOf = k => (cd.find(c => c.comps.includes(k)) || {}).key || '';
  v.innerHTML = `<h2>คะแนนของฉัน</h2><div class="grid g4"><div class="stat"><b>${f1(me.total)}</b><span>คะแนนรวม / 100</span></div><div class="stat"><b>${me.grade}</b><span>เกรดตามคะแนนสะสม (ยังไม่ใช่เกรดสุดท้าย)</span></div></div>
  <div class="card mt">${Object.keys(COMP).filter(k => W[k] > 0).map(k => { const c = me.comp[k]; return `<div style="margin:.8rem 0"><div class="row sp"><span>${COMP[k]} <span class="chip">${cloOf(k)}</span></span><b>${f1(c.got)} / ${c.max}</b></div><div class="bar"><i style="width:${pct(c.got, c.max)}%"></i></div></div>`; }).join('')}
  <p class="small mute">เกณฑ์ที่ใช้: ${esc(s.grading.schemeName)} · คะแนนงานคิดเทียบกับคะแนนเต็มของงานทุกชิ้นในหมวด งานที่ยังไม่ส่ง/ยังไม่ตรวจนับเป็น 0 ชั่วคราว</p></div>
  <div class="card"><h3>ผลลัพธ์การเรียนรู้ (CLO)</h3><div class="grid g4">${cd.map(c => `<div class="stat"><b>${f1(me.clo[c.key])}</b><span>${esc(c.label)} (เต็ม ${c.max})</span></div>`).join('')}</div></div>
  <div class="card"><h3>การเข้าเรียน</h3><p>มา ${me.att.present} · สาย ${me.att.late} · ลา ${me.att.leave} · ขาด ${me.att.absent} จาก ${me.att.total} คาบ</p></div>`;
};


/* ---- ปุ่มรูปตา แสดง/ซ่อนรหัสผ่าน (ใส่ให้ทุกช่อง type=password อัตโนมัติ) ---- */
(function () {
  const EYE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.9 10.9 0 0 1 12 19c-7 0-11-7-11-7a19.8 19.8 0 0 1 5.06-5.94M9.9 4.24A10.9 10.9 0 0 1 12 5c7 0 11 7 11 7a19.7 19.7 0 0 1-3.17 4.19M1 1l22 22"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/></svg>';
  function enhance(root) {
    root.querySelectorAll('input[type=password]:not([data-eye])').forEach(inp => {
      inp.dataset.eye = '1';
      const wrap = document.createElement('div'); wrap.className = 'pw-wrap';
      inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pw-eye'; b.innerHTML = EYE;
      b.setAttribute('aria-label', 'แสดงรหัสผ่าน'); b.title = 'แสดง/ซ่อนรหัสผ่าน';
      b.addEventListener('click', () => {
        const show = inp.type === 'password'; inp.type = show ? 'text' : 'password';
        b.innerHTML = show ? EYE_OFF : EYE; b.setAttribute('aria-label', show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน');
        inp.focus();
      });
      wrap.appendChild(b);
    });
  }
  const start = () => { enhance(document.body); new MutationObserver(() => enhance(document.body)).observe(document.body, { childList: true, subtree: true }); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();

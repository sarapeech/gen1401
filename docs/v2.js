'use strict';
/* ===== เวอร์ชัน 2: เนื้อหา/เกม/กิจกรรม + ผู้ช่วย AI ===== */
const ACT = { video: ['🎬', 'คลิปวิดีโอ'], document: ['📄', 'เอกสารประกอบการสอน'], link: ['🔗', 'ลิงก์/แหล่งเรียนรู้'], reading: ['📖', 'บทเรียนอ่านในเว็บ'], match: ['🧩', 'เกมจับคู่'], flash: ['🗂', 'บัตรคำ'], sort: ['🧺', 'เกมจัดหมวดหมู่'], speed: ['⚡', 'ควิซจริง/เท็จ แข่งความเร็ว'] };
const GAMES = ['match', 'flash', 'sort', 'speed'];
const CONTENT_TYPES = ['reading', ...GAMES];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
TEACHER_TABS.splice(2, 0, ['content', 'เนื้อหา']);
TEACHER_TABS.splice(3, 0, ['progress', 'ความคืบหน้า']);
TEACHER_TABS.splice(TEACHER_TABS.length - 2, 0, ['ai', '✨ ผู้ช่วย AI']);
STUDENT_TABS.splice(1, 0, ['learn', 'เรียนรู้']);
{ const IC = { '': '🏠', learn: '📖', checkin: '✅', assignments: '📋', quizzes: '☑️', project: '🚀', scores: '⭐' }; STUDENT_TABS.forEach(t => { if (IC[t[0]]) t[1] = IC[t[0]] + ' ' + t[1]; }); }
{ const IT = { '': '📊', attendance: '✅', content: '📚', progress: '📈', assignments: '📋', quizzes: '☑️', projects: '🚀', grades: '⭐', news: '📢', settings: '⚙️' }; TEACHER_TABS.forEach(t => { if (IT[t[0]]) t[1] = IT[t[0]] + ' ' + t[1]; }); }

/* ---------- ตัวช่วยแสดงคลิป/เอกสาร ---------- */
function embedUrl(u) {
  let m;
  if ((m = u.match(/(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([\w-]{11})/))) return `https://www.youtube.com/embed/${m[1]}`;
  if ((m = u.match(/drive\.google\.com\/file\/d\/([\w-]+)/))) return `https://drive.google.com/file/d/${m[1]}/preview`;
  if ((m = u.match(/(?:facebook\.com|fb\.watch)\/.*video/i))) return null;
  return null;
}
function viewer(a) {
  if (a.type === 'reading') return readingHtml(a.content);
  const file = a.has_file ? FU(`/api/activities/${a.id}/file`) : null, mime = a.file_mime || '';
  if (a.url) { const e = embedUrl(a.url); return (e ? `<div class="vwrap"><iframe src="${esc(e)}" allowfullscreen loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="${esc(a.title)}"></iframe></div>` : '') + `<p><a class="btn sec" href="${esc(a.url)}" target="_blank" rel="noopener">เปิดลิงก์ในแท็บใหม่ ↗</a></p>`; }
  if (!file) return '';
  if (mime.startsWith('video/')) return `<video class="vid" controls preload="metadata" src="${file}"></video>`;
  if (mime.startsWith('audio/')) return `<audio controls src="${file}" style="width:100%"></audio>`;
  if (mime.startsWith('image/')) return `<img src="${file}" alt="${esc(a.title)}" style="max-width:100%">`;
  if (mime === 'application/pdf') return `<iframe class="pdf" src="${file}" title="${esc(a.title)}"></iframe><p><a class="btn sec" href="${file}&download=1">⬇ ดาวน์โหลด ${esc(a.file_name || '')}</a></p>`;
  return `<p><a class="btn" href="${file}&download=1">⬇ ดาวน์โหลด ${esc(a.file_name || 'ไฟล์')}</a></p><p class="small mute">ไฟล์ชนิดนี้เปิดในเว็บไม่ได้ ให้ดาวน์โหลดไปเปิดในเครื่อง</p>`;
}

/* ---------- แปลงข้อความ <-> เนื้อหาเกม (สำหรับฟอร์มอาจารย์) ---------- */
const splitL = t => t.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
const pipe = l => l.split(/\s*[|｜\t]\s*/);
const GAME_HELP = {
  match: ['คำศัพท์ | ความหมาย', 'บรรทัดละ 1 คู่ คั่นด้วย | เช่น\nPhishing | หลอกให้กรอกข้อมูลส่วนตัว\nMalware | โปรแกรมประสงค์ร้าย', 'อย่างน้อย 2 คู่'],
  flash: ['ด้านหน้า | ด้านหลัง', 'บรรทัดละ 1 ใบ เช่น\nPDPA | พ.ร.บ.คุ้มครองข้อมูลส่วนบุคคล', 'อย่างน้อย 1 ใบ'],
  sort: ['รายการ | หมวด', 'บรรทัดแรกของช่อง “หมวด” ใส่ชื่อหมวดคั่นด้วยจุลภาค แล้วใส่รายการบรรทัดละ 1 อัน คั่นด้วย | ตามด้วยชื่อหมวดหรือเลขหมวด เช่น\nฟิชชิง | ภัยคุกคาม\nเปิด 2FA | การป้องกัน', '2–5 หมวด'],
  speed: ['ข้อความ | จริง/เท็จ | คำอธิบาย', 'บรรทัดละ 1 ข้อ เช่น\nควรใช้รหัสผ่านเดียวกันทุกเว็บ | เท็จ | ควรใช้รหัสผ่านไม่ซ้ำกัน', 'อย่างน้อย 2 ข้อ']
};
function rdBlock(b) {
  const lab = b.l ? `<div class="rdl">${esc(b.l)}</div>` : '';
  if (b.k === 'def') return `<div class="rdc">${lab}<p>${esc(b.t)}</p></div>`;
  if (b.k === 'tip') return `<div class="rdc tip">${lab || '<div class="rdl">💡 ข้อสังเกต</div>'}<p>${esc(b.t)}</p></div>`;
  if (b.k === 'table') return `<div class="rdt">${b.l ? `<h4>${esc(b.l)}</h4>` : ''}<div class="tw"><table><tr>${b.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${b.rows.map(r => `<tr>${r.map((x, i) => i ? `<td>${esc(x)}</td>` : `<td><b>${esc(x)}</b></td>`).join('')}</tr>`).join('')}</table></div></div>`;
  if (b.k === 'flow') return `<div class="rdw">${b.l ? `<h4>${esc(b.l)}</h4>` : ''}<div class="flow">${b.steps.map((x, i) => `${i ? '<span class="arr">→</span>' : ''}<span class="fs${i === b.steps.length - 1 ? ' last' : ''}">${esc(x)}</span>`).join('')}</div></div>`;
  if (b.k === 'cards') return `<div class="rdw">${b.l ? `<h4>${esc(b.l)}</h4>` : ''}<div class="kcards">${b.items.map(x => `<div class="kc">${x[2] ? `<span class="kb">${esc(x[2])}</span>` : ''}<b>${esc(x[0])}</b><p>${esc(x[1])}</p></div>`).join('')}</div></div>`;
  if (b.k === 'lab') return `<div class="lab"><div class="rdl">🧪 ${esc(b.l || 'ปฏิบัติการ')}</div><ol>${b.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>${b.submit ? `<p class="small"><b>ส่งงาน:</b> ${esc(b.submit)}</p>` : ''}</div>`;
  return '';
}
function readingHtml(c) {
  const H = c && c.hero, secs = (c && c.sections) || [], id = 'rd' + Math.random().toString(36).slice(2, 7);
  const split = h => { const m = /^(\d+\.\d+)\s+(.*)$/.exec(h || ''); return m ? [m[1], m[2]] : /^ปฏิบัติการที่/.test(h || '') ? ['Lab', h] : ['', h || '']; };
  const body = secs.map((x, i) => { const [n, t] = split(x.h);
    return `<section class="rd" id="${id}-${i}">${x.h ? `<h3 class="rdh">${n ? `<span class="rdnum">${esc(n)}</span>` : ''}<span>${esc(t)}</span></h3>` : ''}${(x.p || []).map(t => /^• /.test(t) ? `<p class="rdb">${esc(t)}</p>` : `<p${x.h ? '' : ' class="rdintro"'}>${esc(t)}</p>`).join('')}${(x.b || []).map(rdBlock).join('')}${(x.img || []).map(i => `<figure class="rdf"><img src="${esc(i[0])}" alt="${esc(i[1])}" loading="lazy" onerror="this.closest('figure').remove()"><figcaption>${esc(i[1])}</figcaption></figure>`).join('')}</section>`; }).join('');
  if (!H) return body;
  const toc = secs.map((x, i) => [x, i]).filter(([x]) => x.h).map(([x, i]) => { const [n, t] = split(x.h); return `<a href="#" onclick="event.preventDefault();document.getElementById('${id}-${i}').scrollIntoView({behavior:'smooth',block:'start'})"><i>${esc(n)}</i>${esc(t)}</a>`; }).join('');
  return `<div class="rdpage"><header class="rdhero"><div class="rdn">${esc(H.n)}</div><div><h2>${esc(H.title)}</h2>${H.sub ? `<p>${esc(H.sub)}</p>` : ''}</div></header><div class="rdcols"><nav class="rdside"><b>ในบทนี้</b>${toc}</nav><div class="rdmain">${body}</div></div></div>`;
}
function contentToText(type, c) {
  if (!c) return '';
  if (type === 'reading') return c.sections.map(x => `## ${x.h}\n${x.p.join('\n')}`).join('\n\n');
  if (type === 'match') return c.pairs.map(p => `${p.a} | ${p.b}`).join('\n');
  if (type === 'flash') return c.cards.map(p => `${p.front} | ${p.back}`).join('\n');
  if (type === 'sort') return c.items.map(i => `${i.text} | ${c.categories[i.cat]}`).join('\n');
  if (type === 'speed') return c.items.map(i => `${i.text} | ${i.answer ? 'จริง' : 'เท็จ'} | ${i.explain || ''}`).join('\n');
}
function textToContent(type, text, extra) {
  if (type === 'reading') return { sections: String(text).split(/^## /m).map(b => b.trim()).filter(Boolean).map(b => { const L = b.split('\n').map(x => x.trim()).filter(Boolean); return { h: L[0], p: L.slice(1) }; }) };
  const L = splitL(text).map(pipe);
  if (type === 'match') return { pairs: L.filter(x => x[0] && x[1]).map(x => ({ a: x[0], b: x[1] })) };
  if (type === 'flash') return { cards: L.filter(x => x[0] && x[1]).map(x => ({ front: x[0], back: x[1] })) };
  if (type === 'sort') {
    const cats = (extra.cats || '').split(',').map(x => x.trim()).filter(Boolean);
    return { categories: cats, items: L.filter(x => x[0] && x[1]).map(x => { const n = Number(x[1]); const i = Number.isInteger(n) && n >= 1 && n <= cats.length ? n - 1 : cats.indexOf(x[1]); return { text: x[0], cat: i }; }) };
  }
  if (type === 'speed') return { seconds: Number(extra.seconds) || 10, items: L.filter(x => x[0] && x[1]).map(x => ({ text: x[0], answer: /^(จริง|true|ถูก|t|1)$/i.test(x[1]), explain: x[2] || '' })) };
}

/* =================== TEACHER: เนื้อหา/กิจกรรม =================== */
TV.contentTable = async v => {
  if (!S.sel) { v.innerHTML = noSection(); return; }
  const list = await GET('/api/activities?section=' + S.sel); S.acts = list;
  v.innerHTML = `<div class="row sp"><h2>เนื้อหาและกิจกรรมการเรียนรู้</h2><div class="row">${secSelect()}<button class="btn sec" data-act="actpack">📚 นำเข้าเนื้อหา 7 บท + แบบทดสอบ</button><button class="btn" data-act="actform">+ เพิ่มเนื้อหา/กิจกรรม</button></div></div>
  <div class="note">นักศึกษาเข้าดูคลิป เอกสารประกอบการสอน ลิงก์ และเล่นเกมได้ในแท็บ “เรียนรู้” · กิจกรรมที่เลือก “ทุกกลุ่ม” จะแสดงให้ทุกกลุ่มเรียน · เกมและแบบฝึกหัดเป็นการฝึก ไม่นับคะแนนเข้าเกรดโดยอัตโนมัติ (ส่วนแบบทดสอบที่นับคะแนนอยู่ในแท็บแบบทดสอบ)</div>
  <div class="card flat"><div class="tw"><table><tr><th>สัปดาห์</th><th>เนื้อหา/กิจกรรม</th><th>ชนิด</th><th class="n">ทำแล้ว</th><th class="n">คะแนนเกมเฉลี่ย</th><th>สถานะ</th><th></th></tr>
  ${list.map(a => `<tr><td>${a.week || '–'}</td><td><b>${esc(a.title)}</b>${a.section_id ? '' : ' <span class="chip">ทุกกลุ่ม</span>'}<div class="small mute">${esc(a.file_name || a.url || '')}</div></td><td>${ACT[a.type][0]} ${ACT[a.type][1]}</td><td class="n">${a.done}/${a.total}</td><td class="n">${a.avg == null ? '–' : f1(a.avg)}</td><td><span class="chip ${a.published ? 'ok' : ''}">${a.published ? 'เผยแพร่' : 'ฉบับร่าง'}</span></td>
  <td class="nowrap">${a.type === 'reading' ? `<button class="btn sm sec" data-act="actview" data-id="${a.id}">ดูตัวอย่าง</button> ` : ''}<button class="btn sm" data-act="actprog" data-id="${a.id}">ความคืบหน้า</button> <button class="btn sm sec" data-act="actform" data-id="${a.id}">แก้ไข</button> <button class="btn sm bad" data-act="actdel" data-id="${a.id}">ลบ</button></td></tr>`).join('') || '<tr><td colspan="7" class="empty">ยังไม่มีเนื้อหา กด “เพิ่มเนื้อหา/กิจกรรม”</td></tr>'}</table></div></div>`;
};

/* ---- v357: มุมมองการ์ดต่อบท (จัดกลุ่มจากข้อมูลเดิม ไม่แก้ฐานข้อมูล) ---- */
const CH_RE = /บทที่\s*(\d+)/;
const chNum = t => { const m = CH_RE.exec(String(t || '')); return m ? Number(m[1]) : null; };
const chTitle = t => { const m = /บทที่\s*\d+\s*(.*?)(?:\s*[—–-]\s*(?:เอกสารประกอบการสอน|สไลด์).*)?$/.exec(String(t || '')); return m ? m[1].trim() : ''; };
const CHIP = {
  reading: ['📘', 'เนื้อหา', n => `${n} ตอน`], slide: ['🖥️', 'สไลด์', n => `${n} ไฟล์`], document: ['📄', 'เอกสาร', n => `${n} ไฟล์`],
  video: ['🎬', 'วิดีโอ', n => `${n} เรื่อง`], link: ['🔗', 'ลิงก์', n => `${n} ลิงก์`], flash: ['🗂️', 'บัตรคำ', n => `${n} ใบ`],
  game: ['🎮', 'เกมฝึก', n => `${n} เกม`], asg: ['🛠️', 'ใบงานปฏิบัติ', () => ''], quiz: ['📝', 'แบบทดสอบท้ายบท', () => '']
};
const chPalette = ['#e5484d', '#30a46c', '#8e4ec6', '#3e63dd', '#f76b15', '#0d9ba8', '#d6409f'];
function buildChapters(acts, quizzes, asgs) {
  const map = new Map(); const other = [];
  const get = n => { if (!map.has(n)) map.set(n, { n, title: '', weeks: [], acts: [], quizzes: [], asgs: [] }); return map.get(n); };
  acts.forEach(a => { const n = chNum(a.title); if (n == null) { other.push(a); return; } const c = get(n); c.acts.push(a); if (a.week) c.weeks.push(a.week); if (!c.title) { const t = chTitle(a.title.replace(/^[^\wก-๙]+/, '').replace(/^(บทเรียน|บัตรคำทบทวน|แบบทดสอบท้ายบท)\s*/, '')); if (t) c.title = t; } });
  quizzes.forEach(q => { const n = chNum(q.title); if (n != null) { const c = get(n); c.quizzes.push(q); if (!c.title) c.title = chTitle(q.title.replace(/^แบบทดสอบท้ายบท\s*/, '')); } });
  asgs.forEach(x => { const n = chNum(x.title); if (n != null && /^(ใบงาน|แบบฝึกหัด)/.test(x.title)) { const c = get(n); c.asgs.push(x); if (!c.title) c.title = chTitle(x.title.replace(/^(ใบงาน|แบบฝึกหัด)/, '').replace(/^:/, '')); } });
  const list = [...map.values()].sort((a, b) => a.n - b.n);
  list.forEach(c => { c.weeks = [...new Set(c.weeks)].sort((a, b) => a - b); });
  return { list, other };
}
const chChips = c => {
  const cnt = { reading: 0, slide: 0, document: 0, video: 0, link: 0, flash: 0, game: 0 }; let cards = 0;
  c.acts.forEach(a => {
    if (a.type === 'document' && /สไลด์/.test(a.title)) cnt.slide++; else if (a.type === 'flash') { cnt.flash++; cards += ((a.content && a.content.cards) || []).length; }
    else if (['match', 'sort', 'speed'].includes(a.type)) cnt.game++; else if (a.type === 'reading') cnt.reading += Math.max(1, ((a.content && a.content.sections) || []).filter(x => x.h).length); else if (cnt[a.type] != null) cnt[a.type]++;
  });
  const out = [];
  [['reading'], ['slide'], ['document'], ['video'], ['link'], ['flash'], ['game']].forEach(([k]) => { const n = k === 'flash' ? cards : cnt[k]; if (cnt[k]) out.push(CHIP[k]); if (cnt[k]) out[out.length - 1] = [CHIP[k][0], CHIP[k][1], CHIP[k][2](n)]; });
  if (c.asgs.length) out.push([CHIP.asg[0], c.asgs.length > 1 ? `${CHIP.asg[1]} (${c.asgs.length})` : CHIP.asg[1], '']);
  if (c.quizzes.length) out.push([CHIP.quiz[0], CHIP.quiz[1], '']);
  return out.map(([i, l, n]) => `<span class="chcp"><span class="chi">${i}</span><span><b>${l}</b>${n ? `<small>${n}</small>` : ''}</span></span>`).join('');
};
const chStep = a => `<div class="chstep"><div class="grow"><b>${ACT[a.type] ? ACT[a.type][0] : '•'} ${esc(a.title)}</b>${a.section_id ? '' : ' <span class="chip">ทุกกลุ่ม</span>'}<div class="small mute">${ACT[a.type] ? ACT[a.type][1] : a.type} · ทำแล้ว ${a.done}/${a.total} · <span class="chip ${a.published ? 'ok' : ''}">${a.published ? 'เผยแพร่' : 'ฉบับร่าง'}</span></div></div>
  <div class="nowrap">${a.type === 'reading' ? `<button class="btn sm sec" data-act="actview" data-id="${a.id}">ดูตัวอย่าง</button> ` : ''}<button class="btn sm" data-act="actprog" data-id="${a.id}">ความคืบหน้า</button> <button class="btn sm sec" data-act="actform" data-id="${a.id}">แก้ไข</button> <button class="btn sm bad" data-act="actdel" data-id="${a.id}">ลบ</button></div></div>`;
TV.content = async v => {
  if (!S.sel) { v.innerHTML = noSection(); return; }
  const [list, quizzes, asgs] = await Promise.all([GET('/api/activities?section=' + S.sel), GET('/api/quizzes').catch(() => []), GET('/api/assignments?section=' + S.sel).catch(() => [])]);
  S.acts = list;
  const qz = quizzes.filter(q => !q.section_id || q.section_id === S.sel);
  const { list: chs, other } = buildChapters(list, qz, asgs);
  const cardHtml = (c, i) => {
    const color = chPalette[(c.n - 1) % chPalette.length];
    const wk = c.weeks.length ? (c.weeks[0] === c.weeks[c.weeks.length - 1] ? `สัปดาห์ที่ ${c.weeks[0]}` : `สัปดาห์ที่ ${c.weeks[0]}–${c.weeks[c.weeks.length - 1]}`) : 'ยังไม่ระบุสัปดาห์';
    const reading = c.acts.find(a => a.type === 'reading');
    const nSteps = c.acts.length + c.quizzes.length + c.asgs.length;
    const draft = c.acts.filter(a => !a.published).length;
    return `<div class="chcard" style="--chc:${color}"><div class="chhead"><div class="chnum">${c.n}</div><div class="grow"><h3>บทที่ ${c.n} ${esc(c.title)}</h3><div class="small mute">${wk}${draft ? ` · <span class="chip warn">ฉบับร่าง ${draft}</span>` : ''}</div></div>
    <div class="row"><button class="btn sm sec" ${reading ? `data-act="actform" data-id="${reading.id}"` : 'disabled title="ยังไม่มีบทเรียนอ่านในเว็บ"'}>แก้ไขบท</button><button class="btn sm" data-act="actform" data-week="${c.weeks[0] || ''}">เพิ่มขั้น</button></div></div>
    <div class="chbody"><div class="chchips">${chChips(c) || '<span class="mute small">ยังไม่มีเนื้อหาในบทนี้</span>'}</div>
    <div class="chbtns"><button class="btn sec" ${reading ? `data-act="actview" data-id="${reading.id}"` : 'disabled'}>👁 ดูหน้าเนื้อหา</button><button class="btn sec" data-act="chtoggle" data-n="${c.n}">จัดการขั้น (${nSteps}) ▾</button></div></div>
    <div class="chsteps" id="chs-${c.n}" hidden>${c.acts.map(chStep).join('')}${c.asgs.map(x => `<div class="chstep"><div class="grow"><b>🛠️ ${esc(x.title)}</b><div class="small mute">ใบงาน · ส่งแล้ว ${x.submitted || 0} · ตรวจแล้ว ${x.graded || 0}</div></div><a class="btn sm" href="#/assignments">ไปที่แท็บงาน</a></div>`).join('')}${c.quizzes.map(q => `<div class="chstep"><div class="grow"><b>📝 ${esc(q.title)}</b><div class="small mute">แบบทดสอบ · ${(q.questions || []).length || q.n_questions || 0} ข้อ · ทำแล้ว ${q.attempts || 0} คน</div></div><a class="btn sm" href="#/quizzes">ไปที่แท็บแบบทดสอบ</a></div>`).join('') || ''}</div></div>`;
  };
  v.innerHTML = `<div class="row sp"><h2>📖 บทเรียน ${chs.length} บท</h2><div class="row">${secSelect()}<button class="btn sec" data-act="actpack">📚 นำเข้าเนื้อหา 7 บท + แบบทดสอบ</button><button class="btn" data-act="actform">+ เพิ่มเนื้อหา/กิจกรรม</button><button class="btn sec" data-act="chtable">มุมมองตาราง</button></div></div>
  <div class="note">เส้นทางการเรียนรู้ที่นักศึกษาเห็น แก้ไขเนื้อหา แนบสไลด์/เอกสาร เพิ่มขั้น และจัดการลำดับได้ · จัดกลุ่มบทจากชื่อรายการ “บทที่ N” โดยอัตโนมัติ · เกมและแบบฝึกหัดเป็นการฝึก ไม่นับคะแนนเข้าเกรด</div>
  ${chs.map(cardHtml).join('') || '<div class="card empty">ยังไม่มีเนื้อหา กด “นำเข้าเนื้อหา 7 บท” หรือ “เพิ่มเนื้อหา/กิจกรรม”</div>'}
  ${other.length ? `<div class="chcard" style="--chc:#8b8d98"><div class="chhead"><div class="chnum">•</div><div class="grow"><h3>รายการอื่น ๆ (ไม่ระบุบท)</h3><div class="small mute">${other.length} รายการ</div></div></div><div class="chsteps">${other.map(chStep).join('')}</div></div>` : ''}`;
};
A.chtoggle = el => { const box = document.getElementById('chs-' + el.dataset.n); if (!box) return; box.hidden = !box.hidden; el.textContent = el.textContent.replace(/[▾▴]/, box.hidden ? '▾' : '▴'); };
A.chtable = () => safe(() => TV.contentTable(document.getElementById('view')));
A.actpack = () => { if (confirm('นำเข้าเนื้อหาบทที่ 1–7 ให้กลุ่มที่เลือก: ลิงก์เอกสาร/สไลด์ + บทเรียนอ่านในเว็บ + บัตรคำ + แบบทดสอบท้ายบท (แบบฝึกหัด ไม่นับคะแนน)\n\nรายการที่มีอยู่แล้วจะถูกอัปเดตเนื้อหาเป็นเวอร์ชันล่าสุด (แบบทดสอบที่มีคนทำแล้วจะไม่ถูกแก้)')) safe(async () => { const r = await POST('/api/activities/import-pack', { section_id: S.sel, refresh: true }); toast(`เพิ่มแล้ว: บทเรียน ${r.reading} · บัตรคำ ${r.cards} · แบบทดสอบ ${r.quizzes} · อัปเดต ${r.updated || 0} รายการ`); render(); }); };
A.actseed = () => { if (confirm('เพิ่มเอกสารประกอบการสอนและสไลด์ 7 บท (เป็นลิงก์ไปยังไฟล์ใน Drive ของรายวิชา) ให้กลุ่มที่เลือก?\nรายการที่มีชื่อซ้ำจะไม่ถูกเพิ่มซ้ำ')) safe(async () => { const r = await POST('/api/activities/seed-gen1401', { section_id: S.sel }); toast(`เพิ่ม ${r.added} รายการ`); render(); }); };
A.actform = el => {
  const a = el.dataset.id ? S.acts.find(x => x.id === Number(el.dataset.id)) : { type: 'video', published: 1, week: el.dataset.week ? Number(el.dataset.week) : undefined };
  const docs = S.acts.filter(x => x.has_file && x.id !== a.id);
  modal(`<h2>${a.id ? 'แก้ไข' : 'เพิ่ม'}เนื้อหา/กิจกรรม</h2><form data-form="act" data-id="${a.id || ''}">
  <div class="grid g2"><div><label>ชนิด</label><select name="type" data-act="acttype" ${a.id ? 'disabled' : ''}>${Object.entries(ACT).map(([k, [i, l]]) => `<option value="${k}" ${a.type === k ? 'selected' : ''}>${i} ${l}</option>`).join('')}</select></div>
  <div><label>สัปดาห์ที่</label><input name="week" type="number" min="1" max="17" value="${a.week || ''}"></div></div>
  <label>ชื่อ</label><input name="title" required value="${esc(a.title || '')}">
  <label>คำอธิบาย/คำสั่ง (ไม่บังคับ)</label><textarea name="description" style="min-height:60px">${esc(a.description || '')}</textarea>
  <div id="actbody"></div>
  <div class="grid g2"><div><label>แสดงให้</label><select name="scope"><option value="sec" ${a.section_id !== null || !a.id ? 'selected' : ''}>เฉพาะกลุ่มที่เลือก</option><option value="all" ${a.id && a.section_id == null ? 'selected' : ''}>ทุกกลุ่มเรียน</option></select></div>
  <div><label>สถานะ</label><select name="published"><option value="1" ${a.published ? 'selected' : ''}>เผยแพร่ให้นักศึกษา</option><option value="0" ${a.published ? '' : 'selected'}>ฉบับร่าง</option></select></div></div>
  <div class="row mt"><button class="btn" type="submit">บันทึก</button><button class="btn sec" type="button" data-act="close">ยกเลิก</button></div></form>`, () => { S.actDraft = { a, docs }; drawActBody(a.type); });
};
A.acttype = el => drawActBody(el.value);
function drawActBody(type) {
  const { a, docs } = S.actDraft, box = $('#actbody'); if (!box) return;
  if (['video', 'document', 'link'].includes(type)) {
    box.innerHTML = `${type !== 'link' ? `<label>${type === 'video' ? 'อัปโหลดไฟล์วิดีโอ (mp4/webm ไม่เกิน 300MB)' : 'อัปโหลดเอกสาร (PDF แสดงในเว็บได้ · Word/PowerPoint ให้ดาวน์โหลด)'}${a.file_name ? ` — ปัจจุบัน: ${esc(a.file_name)}` : ''}</label><input type="file" name="file">` : ''}
    <label>${type === 'link' ? 'ลิงก์' : 'หรือใส่ลิงก์'} ${type === 'video' ? '(YouTube / Google Drive)' : ''}</label><input name="url" type="url" placeholder="https://" value="${esc(a.url || '')}">
    ${type === 'video' ? '<div class="small mute">คลิปไฟล์ใหญ่แนะนำให้อัปโหลดขึ้น YouTube (ไม่ระบุรายการ) แล้ววางลิงก์ เพื่อประหยัดพื้นที่และให้เล่นได้ลื่นบนมือถือ</div>' : ''}`;
    return;
  }
  if (type === 'reading') { const c = a.type === type ? a.content : null; box.innerHTML = `<label>เนื้อหาบทเรียน <span class="mute">(ขึ้นบรรทัดใหม่ด้วย ## ตามด้วยหัวข้อ · บรรทัดถัดไปเป็นย่อหน้า · ขึ้นต้นด้วย "• " เพื่อทำเป็นข้อย่อย)</span></label><textarea name="gtext" style="min-height:260px" placeholder="## หัวข้อ&#10;ย่อหน้าที่ 1&#10;• ข้อย่อย">${esc(contentToText('reading', c))}</textarea>`; return; }
  const h = GAME_HELP[type], c = a.type === type ? a.content : null;
  box.innerHTML = `<div class="note"><b>✨ ให้ AI ร่างเกมนี้</b>
  <div class="grid g2"><div><label>หัวข้อ/เนื้อหา</label><input id="aig-topic" placeholder="เช่น บทที่ 4 ภัยไซเบอร์"></div><div><label>เอกสารอ้างอิง (ไม่บังคับ)</label><select id="aig-act"><option value="">— ไม่ใช้ —</option>${docs.map(x => `<option value="${x.id}">${esc(x.title)}</option>`).join('')}</select></div></div>
  <button class="btn sm sec mt" type="button" data-act="aigame">✨ ร่างด้วย AI</button> <span class="small mute">ตรวจทานก่อนเผยแพร่เสมอ</span></div>
  ${type === 'sort' ? `<label>ชื่อหมวด (คั่นด้วยจุลภาค 2–5 หมวด)</label><input name="cats" value="${esc(c ? c.categories.join(', ') : '')}" placeholder="ภัยคุกคาม, การป้องกัน">` : ''}
  ${type === 'speed' ? `<label>เวลาต่อข้อ (วินาที)</label><input name="seconds" type="number" min="5" max="60" value="${c ? c.seconds : 10}" style="max-width:120px">` : ''}
  <label>รายการ — ${h[0]} <span class="mute">(${h[2]})</span></label><textarea name="gtext" style="min-height:150px" placeholder="${esc(h[1])}">${esc(contentToText(type, c))}</textarea>`;
}
A.aigame = el => safe(async () => {
  const f = el.closest('form'), type = f.type ? f.type.value : S.actDraft.a.type;
  el.disabled = true; toast('AI กำลังร่างเกม…');
  try {
    const r = await POST('/api/ai/game', { type, topic: $('#aig-topic').value, activity_id: $('#aig-act').value || null });
    f.gtext.value = contentToText(type, r.content); if (f.cats) f.cats.value = (r.content.categories || []).join(', '); if (f.seconds && r.content.seconds) f.seconds.value = r.content.seconds;
    toast('AI ร่างให้แล้ว — ตรวจทานก่อนบันทึก');
  } finally { el.disabled = false; }
});
F.act = f => safe(async () => {
  const type = f.type.value;
  const body = { type, title: f.title.value, description: f.description.value, week: f.week.value, published: f.published.value, section_id: f.scope.value === 'all' ? null : S.sel, url: f.url ? f.url.value : '' };
  if (CONTENT_TYPES.includes(type)) {
    const cc = textToContent(type, f.gtext.value, { cats: f.cats && f.cats.value, seconds: f.seconds && f.seconds.value });
    if (type === 'reading' && S.actDraft.a.content) { const keep = Object.fromEntries((S.actDraft.a.content.sections || []).map(x => [x.h, x])); cc.sections.forEach(x => { const k = keep[x.h] || {}; x.img = k.img || []; x.b = k.b || []; }); if (S.actDraft.a.content.hero) cc.hero = S.actDraft.a.content.hero; }
    body.content = JSON.stringify(cc);
  }
  if (f.file && f.file.files[0]) { toast('กำลังอัปโหลดไฟล์… (ไฟล์ใหญ่อาจใช้เวลาสักครู่)'); body.file = await uploadFile('/api/activities/upload-url', f.file.files[0]); }
  if (f.dataset.id) await api('PUT', '/api/activities/' + f.dataset.id, body); else await api('POST', '/api/activities', body);
  toast('บันทึกแล้ว'); render();
});
A.actdel = el => { if (confirm('ลบรายการนี้ (รวมไฟล์และความคืบหน้าของนักศึกษา)?')) safe(async () => { await DEL('/api/activities/' + el.dataset.id); render(); }); };
A.actview = el => { const a = S.acts.find(x => x.id === Number(el.dataset.id)); modal(`<div class="row sp"><span class="mute small">ตัวอย่างหน้าที่นักศึกษาเห็น</span><button class="btn sm sec" data-act="close">ปิด</button></div>${readingHtml(a.content)}`, bg => { bg.querySelector('.modal').style.maxWidth = '1040px'; }); };
A.actprog = el => safe(async () => {
  const a = S.acts.find(x => x.id === Number(el.dataset.id)); const rows = await GET(`/api/activities/${a.id}/progress`);
  modal(`<h2>ความคืบหน้า: ${esc(a.title)}</h2><div class="tw"><table><tr><th>รหัส</th><th>ชื่อ</th><th>สถานะ</th><th class="n">คะแนนดีที่สุด</th><th class="n">ครั้ง</th></tr>${rows.map(r => `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td>${r.completed_at ? '<span class="chip ok">ทำแล้ว</span>' : '<span class="chip">ยังไม่ทำ</span>'}</td><td class="n">${r.best_score ?? '–'}</td><td class="n">${r.attempts || 0}</td></tr>`).join('')}</table></div><div class="row mt"><button class="btn sec" data-act="close">ปิด</button></div>`);
});

/* =================== TEACHER: ผู้ช่วย AI =================== */
const md = t => {
  const lines = esc(t).split('\n'); let out = '', inList = false;
  for (let l of lines) {
    l = l.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    let m;
    if ((m = l.match(/^\s*[-*•]\s+(.*)$/)) || (m = l.match(/^\s*\d+[.)]\s+(.*)$/))) { if (!inList) { out += '<ul>'; inList = true; } out += `<li>${m[1]}</li>`; continue; }
    if (inList) { out += '</ul>'; inList = false; }
    if ((m = l.match(/^#{1,4}\s+(.*)$/))) out += `<h3>${m[1]}</h3>`; else if (l.trim()) out += `<p>${l}</p>`;
  }
  return out + (inList ? '</ul>' : '');
};
const AIFOCUS = [['overview', '📊 ภาพรวมกลุ่ม'], ['risk', '⚠ นักศึกษาที่ควรติดตาม'], ['projects', '💡 โครงงานสร้างรายได้'], ['quizzes', '📝 ผลแบบทดสอบ/ข้อสอบ'], ['activities', '🎮 กิจกรรมและความคืบหน้า']];
S.aiChat = S.aiChat || [];
TV.ai = async v => {
  const conf = await GET('/api/ai/settings');
  v.innerHTML = `<div class="row sp"><h2>✨ ผู้ช่วย AI ของอาจารย์</h2>${secSelect()}</div>
  ${conf.ready ? `<div class="small mute">ใช้ ${conf.provider === 'gemini' ? 'Gemini' : 'Claude'} (${esc(conf.models[conf.provider])}) · ข้อมูลที่ส่งให้ AI ใช้รหัสลับแทนชื่อ/รหัสนักศึกษา และแปลงกลับเป็นชื่อเฉพาะในหน้านี้ · AI เป็นผู้ช่วยร่าง อาจารย์เป็นผู้ตัดสินใจ</div>` : `<div class="err">ยังไม่ได้ตั้งค่า AI — ไปที่ <a href="#/settings">ตั้งค่า</a> เพื่อใส่ API key ของ Gemini หรือ Claude</div>`}
  <div class="card"><h3>วิเคราะห์ข้อมูลกลุ่มเรียนนี้</h3><div class="row">${AIFOCUS.map(([k, l]) => `<button class="btn sec sm" data-act="aian" data-focus="${k}" ${conf.ready && S.sel ? '' : 'disabled'}>${l}</button>`).join('')}</div>
  <div class="row mt"><input id="ai-q" placeholder="หรือถามเจาะจง เช่น ใครควรได้รับการช่วยเหลือก่อน เพราะอะไร" style="flex:1"><button class="btn sm" data-act="aian" data-focus="overview" data-ask="1" ${conf.ready && S.sel ? '' : 'disabled'}>ถาม</button></div>
  <div id="ai-out" class="aiout"></div></div>
  <div class="card"><div class="row sp"><h3>แชตกับผู้ช่วย</h3><button class="btn sm sec" data-act="aiclear">ล้างแชต</button></div>
  <p class="small mute">ใช้ช่วยคิดกิจกรรม ใบงาน เกณฑ์ประเมิน แผนการสอน หรือวิเคราะห์ข้อมูลห้องเรียน (เปิดใช้ข้อมูลกลุ่มที่เลือกโดยอัตโนมัติ)</p>
  <div id="ai-chat">${S.aiChat.map(m => `<div class="msg ${m.role}">${m.role === 'user' ? nl2br(m.text) : md(m.text)}</div>`).join('')}</div>
  <form data-form="aichat" class="row mt"><textarea name="t" style="min-height:60px;flex:1" placeholder="พิมพ์คำถาม…" ${conf.ready ? '' : 'disabled'}></textarea><button class="btn" type="submit" ${conf.ready ? '' : 'disabled'}>ส่ง</button></form></div>`;
};
A.aian = el => safe(async () => {
  const out = $('#ai-out'); document.querySelectorAll('[data-act=aian]').forEach(b => b.disabled = true);
  out.innerHTML = '<div class="empty">AI กำลังวิเคราะห์… (10–40 วินาที)</div>';
  try { const r = await POST('/api/ai/analyze', { section_id: S.sel, focus: el.dataset.focus, question: el.dataset.ask ? $('#ai-q').value : '' }); out.innerHTML = md(r.text) + '<p class="small mute">คำตอบจาก AI ใช้ประกอบการตัดสินใจ ควรตรวจสอบกับข้อมูลจริงก่อนนำไปใช้</p>'; }
  catch (e) { out.innerHTML = ''; throw e; } finally { document.querySelectorAll('[data-act=aian]').forEach(b => b.disabled = false); }
});
F.aichat = f => safe(async () => {
  const t = f.t.value.trim(); if (!t) return; S.aiChat.push({ role: 'user', text: t }); f.t.value = '';
  const box = $('#ai-chat'); box.insertAdjacentHTML('beforeend', `<div class="msg user">${nl2br(t)}</div><div class="msg assistant mute" id="ai-wait">กำลังคิด…</div>`);
  try { const r = await POST('/api/ai/chat', { messages: S.aiChat.slice(-14), section_id: S.sel }); S.aiChat.push({ role: 'assistant', text: r.text }); $('#ai-wait').outerHTML = `<div class="msg assistant">${md(r.text)}</div>`; }
  catch (e) { S.aiChat.pop(); const w = $('#ai-wait'); if (w) w.remove(); throw e; }
});
A.aiclear = () => { S.aiChat = []; render(); };

/* ---------- ตั้งค่า AI (ในหน้าตั้งค่า) ---------- */
window.drawAiSettings = async box => {
  if (!box) return; const c = await GET('/api/ai/settings');
  const keyRow = (p, name, link) => `<div><label>${name} API key ${c.hasKey[p] ? '<span class="chip ok">ตั้งไว้แล้ว</span>' : '<span class="chip warn">ยังไม่ตั้ง</span>'}${c.fromEnv[p] ? ' <span class="chip blue">จากตัวแปรเซิร์ฟเวอร์</span>' : ''}</label><input name="k_${p}" type="password" autocomplete="off" placeholder="${c.hasKey[p] ? 'เว้นว่าง = คงค่าเดิม' : 'วาง key ที่นี่'}"><div class="small mute">${link}</div></div>`;
  box.innerHTML = `<div class="card"><h3>✨ ผู้ช่วย AI</h3><p class="small mute">key เก็บบนเซิร์ฟเวอร์เท่านั้น ไม่ส่งกลับมาที่เบราว์เซอร์ และนักศึกษาเรียกใช้ AI ไม่ได้ · แนะนำให้ตั้งเป็นตัวแปรสภาพแวดล้อม GEMINI_API_KEY / ANTHROPIC_API_KEY ตอนรันเซิร์ฟเวอร์ (ดู README)</p>
  <form data-form="aiconf"><label>ผู้ให้บริการที่ใช้</label><select name="provider"><option value="gemini" ${c.provider === 'gemini' ? 'selected' : ''}>Gemini (Google)</option><option value="anthropic" ${c.provider === 'anthropic' ? 'selected' : ''}>Claude (Anthropic)</option></select>
  <div class="grid g2">${keyRow('gemini', 'Gemini', 'สร้างได้ที่ aistudio.google.com/apikey')}${keyRow('anthropic', 'Claude', 'สร้างได้ที่ console.anthropic.com')}
  <div><label>ชื่อรุ่น Gemini</label><input name="m_gemini" value="${esc(c.models.gemini)}"></div><div><label>ชื่อรุ่น Claude</label><input name="m_anthropic" value="${esc(c.models.anthropic)}"></div>
  <div><label>ชื่อรุ่นของเมนู Tutor (ใช้ Gemini)</label><input name="m_tutor" value="${esc(c.tutorModel || 'gemini-flash-latest')}"></div></div>
  <div class="small mute">ถ้าผู้ให้บริการเปลี่ยนชื่อรุ่น ให้แก้ช่องชื่อรุ่นให้ตรงกับที่เปิดให้ใช้</div>
  <div class="row mt"><button class="btn" type="submit">บันทึก</button><button class="btn sec" type="button" data-act="aitest">ทดสอบการเชื่อมต่อ</button><span id="aitr" class="small"></span></div></form></div>`;
};
F.aiconf = f => safe(async () => {
  await PUT('/api/ai/settings', { provider: f.provider.value, tutorModel: f.m_tutor.value, models: { gemini: f.m_gemini.value, anthropic: f.m_anthropic.value }, keys: { gemini: f.k_gemini.value, anthropic: f.k_anthropic.value } });
  toast('บันทึกการตั้งค่า AI แล้ว'); window.drawAiSettings($('#aiset'));
});
A.aitest = el => safe(async () => { el.disabled = true; $('#aitr').textContent = 'กำลังทดสอบ…'; try { await POST('/api/ai/test'); $('#aitr').innerHTML = '<span class="chip ok">เชื่อมต่อสำเร็จ</span>'; } catch (e) { $('#aitr').innerHTML = `<span class="chip bad">${esc(e.message)}</span>`; } finally { el.disabled = false; } });



/* =================== v3.49 นักศึกษาดูประวัติเข้าเรียนรายสัปดาห์ (มา/สาย/ลา/ขาด และสัปดาห์ที่ไม่ได้เปิดเช็คชื่อ) =================== */
{
  const orig = SV.checkin;
  SV.checkin = async (v, a) => {
    await orig(v, a);
    const list = await GET('/api/class-sessions').catch(() => null); const old = v.querySelector('.card.flat'); if (!list || !old) return;
    const cnt = { present: 0, late: 0, leave: 0, absent: 0 }; list.forEach(s => cnt[s.status] = (cnt[s.status] || 0) + 1);
    const total = list.length, att = cnt.present + cnt.late, pct = total ? Math.round(att * 1000 / total) / 10 : 0;
    const maxW = list.reduce((m, s) => Math.max(m, s.week || 0), 0), by = {};
    list.forEach(s => (by[s.week] = by[s.week] || []).push(s));
    const rows = [], an = list.slice().sort((x, y) => y.started_at - x.started_at)[0];
    // คาดการณ์วันที่ของแต่ละสัปดาห์จากคาบล่าสุด (สัปดาห์ละ 7 วัน) — สัปดาห์ที่ถึงแล้วแต่ไม่เปิดเช็คชื่อ = วันหยุด/ไปราชการ, ที่ยังไม่ถึง = รอ
    const past = w => an ? an.started_at + (w - an.week) * 7 * 864e5 < Date.now() - 864e5 : false;
    for (let w = 1; w <= Math.max(16, maxW); w++) {
      if (by[w]) by[w].slice().sort((x, y) => x.started_at - y.started_at).forEach(s => rows.push(`<tr${s.status === 'absent' ? ' style="background:var(--bad-l,#fdecea)"' : ''}><td>สัปดาห์ ${w}${s.title ? ' · ' + esc(s.title) : ''}</td><td>${dt(s.started_at)}</td><td><span class="chip ${ST[s.status][1]}">${ST[s.status][0]}</span></td></tr>`));
      else if (past(w) === false) rows.push(`<tr style="opacity:.6"><td>สัปดาห์ ${w}</td><td class="mute">–</td><td><span class="chip">ยังไม่ถึง</span></td></tr>`);
      else rows.push(`<tr><td>สัปดาห์ ${w}</td><td class="mute">–</td><td><span class="chip">ไม่มีการเช็คชื่อ</span> <span class="small mute">(วันหยุดราชการ หรืออาจารย์ไปราชการ — ไม่นับเป็นขาด)</span></td></tr>`);
    }
    const absW = list.filter(s => s.status === 'absent').sort((x, y) => x.started_at - y.started_at);
    const warn = cnt.absent >= 3 || (total >= 4 && pct < 60);
    old.outerHTML = `<div class="card"><h3>สรุปการเข้าเรียนของฉัน</h3>
      <div class="row" style="gap:.5rem;flex-wrap:wrap"><span class="chip ok">มา ${cnt.present}</span><span class="chip warn">สาย ${cnt.late}</span><span class="chip blue">ลา ${cnt.leave}</span><span class="chip bad">ขาด ${cnt.absent}</span><span class="chip">เปิดเช็คชื่อแล้ว ${total} คาบ</span><span class="chip ${pct >= 60 ? 'ok' : 'bad'}">เข้าเรียน ${pct}%</span></div>
      ${absW.length ? `<p class="mt"><b>ที่ขาด:</b> ${absW.map(s => `สัปดาห์ ${s.week} (${dt(s.started_at)})`).join(' · ')}</p>` : '<p class="mt">ยังไม่มีคาบที่ขาด 🎉</p>'}
      ${warn ? '<div class="err mt">⚠ ขาดเรียน 3 คาบขึ้นไป หรือเข้าเรียนต่ำกว่า 60% เสี่ยงได้ มส. — หากลาจริงให้ยื่น <a href="#/leave">ใบลา</a> พร้อมหลักฐาน</div>' : ''}</div>
    <div class="card flat"><h3 style="padding:1rem 1rem 0">ประวัติรายสัปดาห์</h3><div class="tw"><table><tr><th>สัปดาห์</th><th>วันที่</th><th>สถานะ</th></tr>${rows.join('') || '<tr><td colspan="3" class="empty">ยังไม่มีคาบเรียน</td></tr>'}</table></div></div>`;
  };
}


/* =================== v3.50 ประเมินการสอนของอาจารย์ (นักศึกษา) + ผลประเมินและ log (อาจารย์) =================== */
{
  if (!STUDENT_TABS.some(t => t[0] === 'evaluate')) { const i = STUDENT_TABS.findIndex(t => t[0] === 'scores'); STUDENT_TABS.splice(i < 0 ? STUDENT_TABS.length : i + 1, 0, ['evaluate', '⭐ ประเมินการสอน']); }
  if (!TEACHER_TABS.some(t => t[0] === 'evalres')) { const i = TEACHER_TABS.findIndex(t => t[0] === 'grades'); TEACHER_TABS.splice(i < 0 ? TEACHER_TABS.length - 2 : i + 1, 0, ['evalres', '⭐ ผลประเมินการสอน']); }
  const SC = [[5, 'มากที่สุด'], [4, 'มาก'], [3, 'ปานกลาง'], [2, 'น้อย'], [1, 'น้อยที่สุด']];
  SV.evaluate = async v => {
    const f = await GET('/api/eval/form');
    if (f.done) { v.innerHTML = `<h2>⭐ ประเมินการสอน</h2><div class="card"><div class="note" style="background:var(--ok-l);color:var(--ok)">✓ คุณประเมินการสอนแล้วเมื่อ ${dt(f.submitted_at)} — ขอบคุณที่สละเวลาค่ะ</div><p class="small mute">ผลประเมินเก็บแบบไม่ระบุตัวตน อาจารย์เห็นเพียงว่านักศึกษาประเมินแล้วหรือยัง แต่ไม่ทราบว่าใครตอบอะไร</p></div>`; return; }
    if (!f.open) { v.innerHTML = '<h2>⭐ ประเมินการสอน</h2><div class="card"><div class="empty">ขณะนี้ยังไม่เปิดรับการประเมิน</div></div>'; return; }
    v.innerHTML = `<h2>⭐ ประเมินการสอนของอาจารย์</h2>
    <div class="card"><p>รายวิชา GEN1401 เทคโนโลยีดิจิทัลเพื่อชีวิตวิถีใหม่ · กรุณาประเมินตามความเป็นจริง <b>ผลประเมินไม่ระบุตัวตน</b> อาจารย์ไม่ทราบว่าใครตอบอะไร (ระบบจดแค่ว่าใครประเมินแล้ว) และส่งได้ <b>ครั้งเดียว</b> ตรวจให้แน่ใจก่อนกดส่ง</p>
    <p class="small mute">เกณฑ์: ${SC.map(x => `${x[0]} = ${x[1]}`).join(' · ')}</p></div>
    <form data-form="evalsub">${f.sections.map(sec => `<div class="card"><h3>${esc(sec.title)}</h3>${sec.items.map((t, i) => `<div class="evq" data-q="${sec.key}_${i}" style="padding:.6rem 0;border-top:1px solid #e6eaf0"><div>${i + 1}. ${esc(t)}</div>
      <div class="row" style="gap:.4rem;flex-wrap:wrap;margin-top:.3rem">${SC.map(([n, l]) => `<label style="display:inline-flex;align-items:center;gap:.25rem;padding:.25rem .6rem;border:1px solid #cfd8e3;border-radius:999px;cursor:pointer"><input type="radio" name="${sec.key}_${i}" value="${n}"> ${n} <span class="small mute">${l}</span></label>`).join('')}</div></div>`).join('')}</div>`).join('')}
      <div class="card"><h3>ความคิดเห็นเพิ่มเติม (ไม่บังคับ)</h3><textarea name="comment" maxlength="1000" rows="4" placeholder="ข้อเสนอแนะต่อการเรียนการสอน"></textarea>
      <div id="evmsg"></div><button class="btn mt" type="submit">ส่งแบบประเมิน</button></div></form>`;
    v._evSecs = f.sections;
  };
  F.evalsub = f => safe(async () => {
    const secs = (await GET('/api/eval/form')).sections, answers = {}; let miss = null;
    secs.forEach(sec => { answers[sec.key] = sec.items.map((_, i) => { const c = f.querySelector(`input[name=${sec.key}_${i}]:checked`); if (!c && !miss) miss = `${sec.key}_${i}`; return c ? Number(c.value) : 0; }); });
    if (miss) { const q = f.querySelector(`[data-q=${miss}]`); q.scrollIntoView({ block: 'center', behavior: 'smooth' }); q.style.background = '#fdecea'; $('#evmsg').innerHTML = '<div class="err">กรุณาตอบให้ครบทุกข้อ (ข้อที่ยังไม่ตอบถูกไฮไลต์ไว้)</div>'; return; }
    if (!confirm('ยืนยันส่งแบบประเมิน? ส่งแล้วแก้ไขไม่ได้')) return;
    await POST('/api/eval', { answers, comment: f.comment.value }); toast('ส่งแบบประเมินแล้ว ขอบคุณค่ะ'); render();
  });

  const lvCls = m => m == null ? '' : m >= 4.51 ? 'ok' : m >= 3.51 ? 'blue' : m >= 2.51 ? 'warn' : 'bad';
  const csv = (name, rows) => { const q = x => '"' + String(x ?? '').replace(/"/g, '""') + '"'; const b = new Blob(['﻿' + rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
  S.evalAll = S.evalAll == null ? true : S.evalAll; S.evalFilter = S.evalFilter || 'all';
  const stamp = t => t ? new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : '–';
  TV.evalres = async v => {
    const q = S.evalAll ? '' : '?section=' + S.sel;
    const [r, lg] = await Promise.all([GET('/api/eval/results' + q), GET('/api/eval/log' + q)]);
    S.evalLog = lg.rows;
    const done = lg.rows.filter(x => x.done).length, tot = lg.rows.length;
    v.innerHTML = `<div class="row sp"><h2>⭐ ผลประเมินการสอน</h2>${S.evalAll ? '' : secSelect()}</div>
    <div class="card"><div class="row sp"><label><input type="checkbox" id="ev-all" ${S.evalAll ? 'checked' : ''} data-act="evall"> รวมทุกกลุ่ม</label>
      <div><span class="chip ${lg.open ? 'ok' : 'bad'}">${lg.open ? 'เปิดรับการประเมิน' : 'ปิดรับการประเมิน'}</span> <button class="btn sm sec" data-act="evtoggle" data-open="${lg.open ? 0 : 1}">${lg.open ? 'ปิดรับการประเมิน' : 'เปิดรับการประเมิน'}</button></div></div>
      <p>ประเมินแล้ว <b>${done}</b> จาก <b>${tot}</b> คน (${tot ? Math.round(done * 1000 / tot) / 10 : 0}%) · ผลประเมินไม่ระบุตัวตน (เก็บเฉพาะวันที่ ไม่เก็บชื่อ)</p></div>
    ${r.n ? r.sections.map(sec => `<div class="card flat"><div class="row sp" style="padding:1rem 1rem 0"><h3>${esc(sec.title)}</h3><span>ค่าเฉลี่ย <b>${sec.mean ?? '–'}</b> <span class="chip ${lvCls(sec.mean)}">${sec.level}</span></span></div>
      <div class="tw"><table><tr><th>ข้อ</th><th>รายการ</th><th class="n">Mean</th><th class="n">SD</th><th class="n">5</th><th class="n">4</th><th class="n">3</th><th class="n">2</th><th class="n">1</th><th>ระดับ</th></tr>
      ${sec.items.map((it, i) => `<tr><td>${i + 1}</td><td>${esc(it.text)}</td><td class="n"><b>${it.mean ?? '–'}</b></td><td class="n">${it.sd ?? '–'}</td>${[4, 3, 2, 1, 0].map(k => `<td class="n">${it.dist[k]}</td>`).join('')}<td><span class="chip ${lvCls(it.mean)}">${it.level}</span></td></tr>`).join('')}
      <tr style="font-weight:700"><td></td><td>รวม</td><td class="n">${sec.mean ?? '–'}</td><td class="n">${sec.sd ?? '–'}</td><td colspan="5"></td><td><span class="chip ${lvCls(sec.mean)}">${sec.level}</span></td></tr></table></div></div>`).join('') : '<div class="card"><div class="empty">ยังไม่มีผู้ตอบแบบประเมิน</div></div>'}
    ${r.n ? `<div class="card"><h3>ความคิดเห็นเพิ่มเติม (${r.comments.length})</h3>${r.comments.map(c => `<div class="msg assistant">${nl2br(c)}</div>`).join('') || '<div class="empty">ไม่มี</div>'}</div>` : ''}
    <div class="card"><div class="row sp"><h3>log การเข้าประเมิน</h3><button class="btn sm" data-act="evcsv">⬇ ดาวน์โหลด log (CSV)</button></div>
      <div class="row" style="gap:.4rem;margin:.4rem 0">${[['all', 'ทั้งหมด'], ['done', 'ประเมินแล้ว'], ['todo', 'ยังไม่ประเมิน']].map(([k, l]) => `<button class="btn sm ${S.evalFilter === k ? '' : 'sec'}" data-act="evfilter" data-k="${k}">${l} (${k === 'all' ? tot : k === 'done' ? done : tot - done})</button>`).join('')}</div>
      <div class="tw"><table><tr><th>กลุ่ม</th><th>รหัสนักศึกษา</th><th>ชื่อ</th><th>สถานะ</th><th>เวลาที่ประเมิน</th></tr>
      ${lg.rows.filter(x => S.evalFilter === 'all' || (S.evalFilter === 'done') === x.done).map(x => `<tr><td>${esc(x.section || '')}</td><td>${esc(x.code || '')}</td><td>${esc(x.name || '')}</td><td><span class="chip ${x.done ? 'ok' : 'bad'}">${x.done ? 'ประเมินแล้ว' : 'ยังไม่ประเมิน'}</span></td><td>${stamp(x.submitted_at)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">ไม่มีรายการ</td></tr>'}</table></div></div>`;
  };
  A.evall = el => { S.evalAll = el.checked; render(); };
  A.evfilter = el => { S.evalFilter = el.dataset.k; render(); };
  A.evtoggle = el => safe(async () => { await PUT('/api/eval/settings', { open: el.dataset.open === '1' }); render(); });
  A.evcsv = () => csv('log-ประเมินการสอน.csv', [['กลุ่ม', 'รหัสนักศึกษา', 'ชื่อ-สกุล', 'สถานะ', 'เวลาที่ประเมิน']].concat((S.evalLog || []).map(x => [x.section, x.code, x.name, x.done ? 'ประเมินแล้ว' : 'ยังไม่ประเมิน', x.submitted_at ? new Date(x.submitted_at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'medium' }) : ''])));
}

/* =================== Tutor: ถามตอบทุกเรื่อง =================== */
{
  if (!STUDENT_TABS.some(t => t[0] === 'tutor')) { const i = STUDENT_TABS.findIndex(t => t[0] === 'learn'); STUDENT_TABS.splice(i + 1, 0, ['tutor', '🎓 Tutor']); }
  if (!TEACHER_TABS.some(t => t[0] === 'tutor')) { const i = TEACHER_TABS.findIndex(t => t[0] === 'ai'); TEACHER_TABS.splice(i + 1, 0, ['tutor', '🎓 Tutor']); }
  S.tutorChat = S.tutorChat || [];
  const tutorView = async v => {
    const st = await GET('/api/tutor/status').catch(() => ({ ready: false }));
    v.innerHTML = `<div class="row sp"><h2>🎓 Tutor</h2><button class="btn sm sec" data-act="tutorclear">เริ่มคุยใหม่</button></div>
    <div class="card"><p class="small mute">ถามได้ทุกเรื่อง ทั้งเนื้อหาในรายวิชาและความรู้ทั่วไป · Tutor จะอธิบายเป็นขั้นตอนและช่วยให้เข้าใจ ไม่ทำการบ้านแทน · คำตอบจาก AI อาจคลาดเคลื่อน ควรตรวจสอบกับแหล่งที่เชื่อถือได้ · อย่าพิมพ์รหัสผ่านหรือข้อมูลส่วนตัว</p>
    ${st.ready ? '' : '<div class="chip warn">Tutor ยังไม่พร้อมใช้งาน — อาจารย์ต้องตั้ง Gemini API key ที่ ตั้งค่า &gt; ผู้ช่วย AI</div>'}
    <div id="tu-chat" class="tuchat">${S.tutorChat.length ? S.tutorChat.map(m => `<div class="msg ${m.role}">${m.role === 'user' ? nl2br(m.text) : md(m.text)}</div>`).join('') : '<div class="msg assistant">สวัสดีค่ะ ฉันคือ Tutor อยากรู้เรื่องอะไร ถามได้เลย เช่น “อธิบายภัยฟิชชิ่งให้เข้าใจง่าย ๆ” หรือ “พ.ร.บ.คอมพิวเตอร์ ห้ามอะไรบ้าง”</div>'}</div>
    <form data-form="tutor" class="row mt"><textarea name="t" style="min-height:60px;flex:1" placeholder="พิมพ์คำถามที่นี่…" maxlength="3000" ${st.ready ? '' : 'disabled'}></textarea><button class="btn" type="submit" ${st.ready ? '' : 'disabled'}>ส่ง</button></form></div>`;
    const b = $('#tu-chat'); if (b) b.scrollTop = b.scrollHeight;
  };
  SV.tutor = tutorView; TV.tutor = tutorView;
  F.tutor = f => safe(async () => {
    const t = f.t.value.trim(); if (!t) return; S.tutorChat.push({ role: 'user', text: t }); f.t.value = '';
    const box = $('#tu-chat'); box.insertAdjacentHTML('beforeend', `<div class="msg user">${nl2br(t)}</div><div class="msg assistant mute" id="tu-wait">กำลังคิด…</div>`); box.scrollTop = box.scrollHeight;
    try { const r = await POST('/api/tutor/chat', { messages: S.tutorChat.slice(-12) }); S.tutorChat.push({ role: 'assistant', text: r.text }); $('#tu-wait').outerHTML = `<div class="msg assistant">${md(r.text)}</div>`; box.scrollTop = box.scrollHeight; }
    catch (e) { S.tutorChat.pop(); const w = $('#tu-wait'); if (w) w.remove(); throw e; }
  });
  A.tutorclear = () => { S.tutorChat = []; render(); };
}

/* =================== STUDENT: เรียนรู้ =================== */

SV.learn = async (v, [id]) => {
  const list = await GET('/api/activities'); S.learn = list;
  if (id) return learnItem(v, list.find(x => x.id === Number(id)));
  const chapOf = a => { const m = /บทที่\s*(\d+)/.exec(a.title); return m ? Number(m[1]) : 0; };
  const order = { reading: 0, flash: 1, match: 2, sort: 2, speed: 2, video: 3, document: 4, link: 4 };
  const chs = {}; list.forEach(a => (chs[chapOf(a)] ||= []).push(a));
  const isDone = a => !!(a.progress && a.progress.done);
  const core = a => ['reading', 'flash', 'match', 'sort', 'speed', 'video'].includes(a.type);
  const done = list.filter(a => core(a) && isDone(a)).length, totalCore = list.filter(core).length;
  const xp = done * 10, level = Math.floor(done / 4) + 1;
  const keys = Object.keys(chs).map(Number).sort((a, b) => (a || 99) - (b || 99));
  let firstOpen = null;
  const cards = keys.map(n => {
    const items = chs[n].slice().sort((a, b) => (order[a.type] ?? 5) - (order[b.type] ?? 5) || a.id - b.id);
    const cc = items.filter(core), cd = cc.filter(isDone).length, full = cc.length > 0 && cd === cc.length;
    if (!full && firstOpen === null && n) firstOpen = n;
    const rd = items.find(a => a.type === 'reading');
    const title = n ? (rd ? rd.title.replace(/^📖\s*บทเรียน\s*/, '') : 'บทที่ ' + n) : 'เอกสารและกิจกรรมทั่วไป';
    const kind = a => a.type === 'reading' ? 'reading' : a.type === 'flash' ? 'flash' : /สไลด์/.test(a.title) ? 'slide' : ['document', 'link'].includes(a.type) ? 'doc' : 'game';
    const stepName = a => a.type === 'reading' ? (/^📖/.test(a.title) ? 'อ่านบทเรียน' : esc(a.title.replace(/^[🛠️🗂📖\s]+/u, '').replace(/^บทที่\s*\d+\s*(\(ต่อ\))?\s*/, ''))) : a.type === 'flash' ? 'ทบทวนบัตรคำ' : esc(a.title.replace(/^บทที่\s*\d+\s*[^—]*—\s*/, '').replace(/^[🗂📖]\s*/, ''));
    const steps = items.map(a => `<a class="mstep t-${kind(a)} ${isDone(a) ? 'ok' : ''}" href="#/learn/${a.id}"><span class="ico">${isDone(a) ? '✅' : ACT[a.type][0]}</span><span class="grow"><b>${stepName(a)}</b><span class="small mute">${ACT[a.type][1]}${a.progress && a.progress.best != null ? ' · ' + a.progress.best + '%' : ''}</span></span></a>`).join('') + (n ? '<a class="mstep t-quiz" href="#/quizzes"><span class="ico">📝</span><span class="grow"><b>ทำแบบทดสอบท้ายบท</b><span class="small mute">ไปที่แท็บแบบทดสอบ</span></span></a>' : '');
    return `<div class="mission ${full ? 'done' : ''}" data-n="${n}"><div class="mhead"><div class="mnum c${((n || 1) - 1) % 7}">${n ? n : '★'}</div><h3>${n ? 'ภารกิจที่ ' + n + ' · ' : ''}${esc(title)}</h3><div class="mprog"><div class="bar"><i style="width:${pct(cd, cc.length)}%"></i></div><span class="small">${full ? '🎉 ' : ''}${cd}/${cc.length} ขั้น</span></div></div><div class="msteps">${steps}</div></div>`;
  }).join('');
  const left = totalCore - done;
  const say = !done ? 'สวัสดีจ้า! เริ่มจากภารกิจแรกกันเลย' : !left ? 'สุดยอด! ผ่านครบทุกภารกิจแล้ว 🎉' : `เก่งมาก! อีก ${left} ขั้นก็ครบแล้ว สู้ๆ นะ`;
  const nextRd = firstOpen && (chs[firstOpen] || []).find(a => a.type === 'reading' && !isDone(a)) || (chs[firstOpen] || []).find(a => core(a) && !isDone(a));
  v.innerHTML = `<div class="lgrid"><aside class="lside"><div class="lbox"><img class="lhero" src="img/hero-digi.jpg" alt="น้องดิจิ มาสคอตประจำวิชา"><div class="lribbon">🧭 เส้นทางการเรียนรู้</div><p class="lsub">ทำภารกิจทีละบท: อ่าน → ทบทวน → ทดสอบ</p><div class="lsay">${esc(say)}</div><div class="lstats"><div><span class="e">⭐</span><b>${xp}</b><span>XP</span></div><div><span class="e">🏆</span><b>${level}</b><span>เลเวล</span></div><div><span class="e">🏁</span><b>${done}/${totalCore}</b><span>ขั้นที่ผ่าน</span></div></div><div class="bar big"><i style="width:${pct(done, totalCore)}%"></i></div></div>${firstOpen ? `<div class="lnext"><span>🎯 ภารกิจถัดไปของคุณ</span><b>ภารกิจที่ ${firstOpen}</b>${nextRd ? `<a class="btn" href="#/learn/${nextRd.id}">เริ่มเลย ›</a>` : ''}</div>` : ''}</aside><section class="lmain">${cards || '<div class="card empty">อาจารย์ยังไม่ได้เพิ่มเนื้อหา</div>'}</section></div>`;
};
async function learnItem(v, a) {
  if (!a) { v.innerHTML = '<div class="err">ไม่พบรายการ</div>'; return; }
  const prog = a.progress;
  let subBox = '';
  if (a.type === 'reading' && /เวิร์กชอป|แบบฝึกหัดในชั้นเรียน/.test(a.title)) {
    try {
      const n = (/บทที่\s*(\d+)/.exec(a.title) || [])[1];
      const asg = n ? (await GET('/api/assignments')).find(x => new RegExp('(ใบงาน|แบบฝึกหัด)บทที่\\s*' + n + '(?!\\d)').test(x.title)) : null;
      if (asg) {
        const m = asg.mine, late = asg.due_at && asg.due_at < Date.now();
        const st = m ? (m.score != null ? `ตรวจแล้ว ได้ ${m.score}/${asg.max_score} คะแนน` : 'ส่งแล้ว รออาจารย์ตรวจ') : (late ? 'เลยกำหนดส่งแล้ว (ส่งได้ แต่จะถูกบันทึกว่าส่งช้า)' : 'ยังไม่ส่ง');
        subBox = `<div class="subbox ${m ? 'ok' : ''}"><div><b>${m ? '✅' : '📤'} ${esc(asg.title)}</b><span>${st} · เต็ม ${asg.max_score} คะแนน · กำหนดส่ง ${dt(asg.due_at)}</span></div><a class="btn" href="#/assignments/${asg.id}">${m ? 'ดู/แก้ไขงานที่ส่ง ›' : 'ไปส่งใบงานตรงนี้ ›'}</a></div>`;
      }
    } catch (e) { /* ไม่มีปุ่มก็ใช้งานต่อได้ */ }
  }
  v.innerHTML = `<a href="#/learn">← เรียนรู้ทั้งหมด</a>${subBox}<div class="card mt"><div class="row sp"><h2>${ACT[a.type][0]} ${esc(a.title)}</h2>${prog && prog.done ? '<span class="chip ok">✓ ทำแล้ว</span>' : ''}</div>${a.description ? `<p>${nl2br(a.description)}</p>` : ''}
  <div id="lbody">${GAMES.includes(a.type) ? '' : viewer(a)}</div></div>${subBox}`;
  if (!GAMES.includes(a.type)) {
    $('#lbody').insertAdjacentHTML('beforeend', `<button class="btn" data-act="lmark" data-id="${a.id}">${prog && prog.done ? 'ทบทวนแล้ว' : '✓ ฉันเรียนรู้เนื้อหานี้แล้ว'}</button>`);
    return;
  }
  const box = $('#lbody'); const report = async score => { try { const r = await POST(`/api/activities/${a.id}/progress`, { score }); } catch (e) { toast(e.message, true); } };
  ({ match: gMatch, flash: gFlash, sort: gSort, speed: gSpeed })[a.type](box, a.content, report, () => learnItem(v, { ...a }));
}
A.lmark = el => safe(async () => { await POST(`/api/activities/${el.dataset.id}/progress`, {}); toast('บันทึกความคืบหน้าแล้ว'); el.textContent = '✓ บันทึกแล้ว'; el.disabled = true; });
const endCard = (score, again) => `<div class="center"><div class="codebox" style="font-size:3.5rem">${score}%</div><p>${score >= 80 ? 'เยี่ยมมาก! 🎉' : score >= 50 ? 'ดีแล้ว ลองทบทวนอีกครั้งเพื่อให้ได้คะแนนดีขึ้น' : 'ไม่เป็นไร ทบทวนเนื้อหาแล้วลองอีกครั้ง'}</p><button class="btn" data-act="gagain">เล่นอีกครั้ง</button> <a class="btn sec" href="#/learn">กลับ</a></div>`;
let _again = null; A.gagain = () => _again && _again();

function gMatch(box, c, report, restart) {
  _again = restart; const L = shuffle(c.pairs.map((p, i) => ({ i, t: p.a }))), R = shuffle(c.pairs.map((p, i) => ({ i, t: p.b })));
  let sel = null, ok = 0, miss = 0; const doneSet = new Set();
  const draw = () => {
    box.innerHTML = `<p class="small mute">แตะคำทางซ้าย แล้วแตะความหมายที่ตรงกันทางขวา · จับคู่แล้ว ${ok}/${c.pairs.length} · พลาด ${miss}</p><div class="mgrid"><div>${L.map(x => `<button class="mbtn ${doneSet.has(x.i) ? 'ok' : ''} ${sel === x.i ? 'sel' : ''}" data-s="L" data-i="${x.i}" ${doneSet.has(x.i) ? 'disabled' : ''}>${esc(x.t)}</button>`).join('')}</div><div>${R.map(x => `<button class="mbtn ${doneSet.has(x.i) ? 'ok' : ''}" data-s="R" data-i="${x.i}" ${doneSet.has(x.i) ? 'disabled' : ''}>${esc(x.t)}</button>`).join('')}</div></div>`;
    box.querySelectorAll('.mbtn').forEach(b => b.onclick = () => {
      const i = Number(b.dataset.i);
      if (b.dataset.s === 'L') { sel = sel === i ? null : i; return draw(); }
      if (sel == null) return toast('เลือกคำทางซ้ายก่อน');
      if (sel === i) { doneSet.add(i); ok++; sel = null; if (ok === c.pairs.length) { const sc = Math.round(100 * c.pairs.length / (c.pairs.length + miss)); report(sc); box.innerHTML = endCard(sc); return; } }
      else { miss++; b.classList.add('shake'); sel = null; return setTimeout(draw, 350); }
      draw();
    });
  }; draw();
}
function gFlash(box, c, report, restart) {
  _again = restart; let deck = shuffle(c.cards), i = 0, flip = false, known = 0, total = deck.length, round = [];
  const draw = () => {
    if (i >= deck.length) { const sc = Math.round(100 * known / total); if (round.length) { deck = shuffle(round); round = []; i = 0; return draw(); } report(100); box.innerHTML = endCard(100); return; }
    const k = deck[i];
    box.innerHTML = `<p class="small mute">ใบที่ ${i + 1}/${deck.length} · จำได้แล้ว ${known}/${total}</p><div class="fcard ${flip ? 'back' : ''}" data-act="fflip" role="button" tabindex="0"><div>${flip ? esc(k.back) : esc(k.front)}</div><small>${flip ? 'คำตอบ' : 'แตะเพื่อดูคำตอบ'}</small></div>
    ${flip ? '<div class="row mt" style="justify-content:center"><button class="btn sec" id="fno">ยังไม่แน่ใจ (ทบทวนอีกรอบ)</button><button class="btn" id="fyes">จำได้แล้ว ✓</button></div>' : ''}`;
    if (flip) { $('#fyes').onclick = () => { known++; i++; flip = false; draw(); }; $('#fno').onclick = () => { round.push(k); i++; flip = false; draw(); }; }
  };
  A.fflip = () => { flip = true; draw(); }; draw();
}
function gSort(box, c, report, restart) {
  _again = restart; const items = shuffle(c.items); let i = 0, ok = 0, fb = null;
  const draw = () => {
    if (i >= items.length) { const sc = Math.round(100 * ok / items.length); report(sc); box.innerHTML = endCard(sc); return; }
    const it = items[i];
    box.innerHTML = `<p class="small mute">รายการที่ ${i + 1}/${items.length} · ถูก ${ok}</p><div class="sortitem">${esc(it.text)}</div><p class="center small mute">เลือกหมวดที่ถูกต้อง</p><div class="row" style="justify-content:center">${c.categories.map((cat, k) => `<button class="btn sec" data-k="${k}">${esc(cat)}</button>`).join('')}</div>${fb ? `<div class="${fb.ok ? 'note' : 'err'} mt">${fb.ok ? '✓ ถูกต้อง' : '✗ ไม่ถูก — ที่ถูกคือ “' + esc(c.categories[fb.right]) + '”'}</div>` : ''}`;
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const good = Number(b.dataset.k) === it.cat; if (good) ok++; fb = { ok: good, right: it.cat }; box.querySelectorAll('[data-k]').forEach(x => x.disabled = true); box.insertAdjacentHTML('beforeend', `<div class="${good ? 'note' : 'err'} mt">${good ? '✓ ถูกต้อง' : '✗ ที่ถูกคือ “' + esc(c.categories[it.cat]) + '”'}</div>`); setTimeout(() => { i++; fb = null; draw(); }, good ? 700 : 1600); });
  }; draw();
}
function gSpeed(box, c, report, restart) {
  _again = restart; const items = shuffle(c.items); let i = 0, ok = 0, streak = 0, best = 0, left = c.seconds, locked = false;
  const draw = () => {
    clearTimers(); locked = false; left = c.seconds;
    if (i >= items.length) { const sc = Math.round(100 * ok / items.length); report(sc); box.innerHTML = endCard(sc) + `<p class="center small mute">ตอบถูกติดต่อกันสูงสุด ${best} ข้อ</p>`; return; }
    const it = items[i];
    box.innerHTML = `<div class="row sp small"><span>ข้อ ${i + 1}/${items.length} · ถูก ${ok}</span><span>🔥 ต่อเนื่อง ${streak}</span></div><div class="bar"><i id="sbar" style="width:100%;transition:width ${c.seconds}s linear"></i></div><div class="sortitem">${esc(it.text)}</div><div class="row" style="justify-content:center"><button class="btn big" data-a="1">จริง</button><button class="btn big bad" data-a="0">เท็จ</button></div><div id="sfb"></div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => { const b = $('#sbar'); if (b) b.style.width = '0%'; }));
    const fin = ans => { if (locked) return; locked = true; clearTimers(); const good = ans === it.answer; if (good) { ok++; streak++; best = Math.max(best, streak); } else streak = 0; $('#sfb').innerHTML = `<div class="${good ? 'note' : 'err'} mt">${ans == null ? '⏱ หมดเวลา — ' : good ? '✓ ถูกต้อง — ' : '✗ ไม่ถูก — '}คำตอบคือ <b>${it.answer ? 'จริง' : 'เท็จ'}</b>${it.explain ? '<br>' + esc(it.explain) : ''}</div>`; box.querySelectorAll('[data-a]').forEach(x => x.disabled = true); setTimeout(() => { i++; draw(); }, it.explain ? 2200 : 1100); };
    box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => fin(b.dataset.a === '1'));
    S.timers.push(setTimeout(() => fin(null), c.seconds * 1000 + 100));
  }; draw();
}

boot();


/* =================== TEACHER: ตารางความคืบหน้า =================== */
TV.progress = async v => {
  if (!S.sections.length) return v.innerHTML = '<div class="card empty">ยังไม่มีกลุ่มเรียน</div>';
  const d = await GET('/api/progress-matrix?section=' + S.sel);
  const chapOf = a => { const m = /บทที่\s*(\d+)/.exec(a.title); return m ? Number(m[1]) : 0; };
  const core = a => ['reading', 'flash', 'match', 'sort', 'speed', 'video'].includes(a.type);
  const acts = d.acts.filter(core), chs = {};
  acts.forEach(a => (chs[chapOf(a)] ||= []).push(a.id));
  const keys = Object.keys(chs).map(Number).sort((a, b) => (a || 99) - (b || 99));
  const cell = (st, n) => { const ids = chs[n], c = ids.filter(i => st.done[i]).length, p = pct(c, ids.length); return `<td class="n"><span class="pc ${p >= 100 ? 'ok' : p > 0 ? 'mid' : ''}">${c}/${ids.length}</span></td>`; };
  v.innerHTML = `<div class="row sp"><h2>ความคืบหน้าการเรียนรู้</h2><div class="row">${secSelect()}</div></div>
  <div class="note">แสดงจำนวนขั้นที่นักศึกษาทำแล้วในแต่ละบท (บทเรียนอ่าน บัตรคำ เกม คลิป) · เขียวคือครบทุกขั้น</div>
  <div class="card flat"><div class="tw"><table><tr><th>รหัส</th><th>ชื่อ</th>${keys.map(n => `<th class="n">${n ? 'บท ' + n : 'อื่นๆ'}</th>`).join('')}<th class="n">รวม</th></tr>
  ${d.students.map(st => { const all = acts.filter(a => st.done[a.id]).length; return `<tr><td>${esc(st.code)}</td><td>${esc(st.name)}</td>${keys.map(n => cell(st, n)).join('')}<td class="n"><b>${pct(all, acts.length)}%</b></td></tr>`; }).join('') || `<tr><td colspan="${keys.length + 3}" class="empty">ยังไม่มีนักศึกษา</td></tr>`}</table></div></div>`;
};

/* =================== STUDENT: หน้าแรกแบบแบนเนอร์ + การ์ดสรุป =================== */
SV[''] = async v => {
  const [sum, ann, asg, qz] = await Promise.all([GET('/api/my/summary'), GET('/api/announcements'), GET('/api/assignments'), GET('/api/quizzes')]);
  if (sum.none) { v.innerHTML = '<div class="card empty">ยังไม่ได้ถูกจัดเข้ากลุ่มเรียน กรุณาติดต่ออาจารย์ผู้สอน</div>'; return; }
  const me = sum.me, now = Date.now();
  const dueList = asg.filter(a => !a.mine || (a.due_at && a.due_at > now - 864e5)).sort((x, y) => (x.mine ? 1 : 0) - (y.mine ? 1 : 0) || (x.due_at || 9e15) - (y.due_at || 9e15));
  const dueAll = dueList.filter(a => !a.mine ? true : true); const due = dueAll.slice(0, 4);
  const late = asg.filter(a => !a.mine && a.due_at && a.due_at <= now);
  const openQ = qz.filter(q => q.category !== 'practice' && q.attempts_used < q.max_attempts && (!q.close_at || q.close_at > now) && (!q.open_at || q.open_at <= now));
  const stat = (ico, cls, big, small) => `<div class="hst"><div class="hico ${cls}">${ico}</div><div><b>${big}</b><span>${small}</span></div></div>`;
  v.innerHTML = `<div class="hbwrap"><img class="hbanner" src="img/banner-home.jpg" alt="GEN1401 Classroom เรียนรู้ สนุกไปด้วยกัน สู่โลกดิจิทัล"><div class="hteach"><img src="img/teacher-portrait.jpg" alt="ผศ.สารภี จุลแก้ว"><div class="tr"><small>ผู้สอน</small><b>ผศ.สารภี จุลแก้ว</b></div></div></div>
  <p class="hhello">สวัสดี <b>${esc(S.me.name)}</b></p>
  <div class="hstats4">${stat('🏆', 'i1', me.att.pct == null ? '–' : f1(me.att.pct) + '%', `การเข้าเรียน (${me.att.present + me.att.late}/${me.att.total} คาบ)`)}${stat('📊', 'i2', f1(me.total), 'คะแนนสะสม / 100')}${stat('🏅', 'i3', me.total > 0 ? esc(me.grade) : '–', me.total > 0 ? 'เกรดตามคะแนนปัจจุบัน' : 'ยังไม่มีคะแนน')}${stat('📅', 'i4', me.missing, 'งานที่ยังไม่ส่ง')}</div>
  ${me.att.pct != null && me.att.pct < sum.grading.riskAttendance ? `<div class="err mt">⚠ การเข้าเรียนของคุณต่ำกว่า ${sum.grading.riskAttendance}% — กรุณาติดต่ออาจารย์ที่ปรึกษา/อาจารย์ผู้สอน</div>` : ''}
  ${late.length ? `<div class="err mt">⏰ มีงานเลยกำหนด ${late.length} ชิ้น: ${late.map(a => esc(a.title)).join(', ')} — <a href="#/assignments">ส่งงาน</a></div>` : ''}
  <div class="hpanels"><section class="hpanel"><header><h3>งานที่ต้องส่ง</h3><span>🔔</span></header><div class="hbody">${due.length ? due.map(a => `<a class="hrow" href="#/assignments/${a.id}"><span class="grow"><b>${esc(a.title)}</b><span class="small mute">กำหนดส่ง ${dt(a.due_at)}</span></span>${asgChip(a)}<span class="chev">›</span></a>`).join('') : `<div class="hempty"><img src="img/empty-tasks.jpg" alt=""><b>ไม่มีงานค้าง 🎉</b><p>เยี่ยมมาก! คุณทำได้ดีมาก</p><div class="htip">💡 ตั้งใจเรียนต่อไปนะ 💗</div></div>`}${dueAll.length > 4 ? `<a class="hmore" href="#/assignments">ดูงานทั้งหมด (${dueAll.length} ชิ้น) ›</a>` : ''}</div></section>
  <div class="hcol"><section class="hpanel"><header><h3>📝 แบบทดสอบที่เปิดอยู่</h3><a href="#/quizzes">ดูทั้งหมด →</a></header><div class="hbody">${openQ.length ? openQ.slice(0, 7).map((q, i) => `<a class="hrow" href="#/quizzes"><span class="hn n${i % 7}">${i + 1}</span><span class="grow"><b>${esc(q.title)}</b></span><span class="small mute">⏱ ${q.duration_min} นาที${q.close_at ? ' · ปิด ' + dt(q.close_at) : ''}</span><span class="chev">›</span></a>`).join('') : '<div class="hempty"><b>ตอนนี้ยังไม่มีแบบทดสอบที่เปิด</b><p>อาจารย์จะเปิดให้ตามกำหนดการ ระหว่างนี้ทบทวนบทเรียนและทำแบบฝึกหัดท้ายบทได้เลย</p><a class="btn sm" href="#/learn">ไปหน้าเรียนรู้ ›</a></div>'}</div></section>${timelineHtml(asg, qz)}</div></div>
  <section class="hpanel mt"><header><h3>📢 ประกาศ</h3><a href="#/checkin">เช็คชื่อเข้าเรียน ›</a></header><div class="hbody">${ann.slice(0, 5).map(a => `<div class="hann"><b>${a.read ? '' : '<span class="chip blue">ใหม่</span> '}${esc(a.title)}</b> <span class="small mute">${dt(a.created_at)}</span>${String(a.body || '').length > 170 ? `<div>${nl2br(annPreview(a.body))}</div><details class="hdet"><summary>อ่านทั้งหมด</summary><div>${nl2br(a.body)}</div></details>` : `<div>${nl2br(a.body)}</div>`}</div>`).join('') || '<div class="hempty"><b>ยังไม่มีประกาศ</b></div>'}</div></section>`;
  ann.filter(a => !a.read).forEach(a => POST(`/api/announcements/${a.id}/read`).catch(() => { }));
};

/* =================== หัวหน้าเพจสไตล์เดียวกันทุกหน้า (นักศึกษา + อาจารย์) =================== */
const PHEAD = {
  s: { checkin: ['✅', 'เช็คชื่อเข้าเรียน', 'ใส่รหัสที่อาจารย์แจ้งในคาบ เพื่อบันทึกการเข้าเรียน'], assignments: ['📋', 'งานที่ได้รับมอบหมาย', 'ดูรายละเอียดและส่งงานให้ทันกำหนด'], quizzes: ['☑️', 'แบบทดสอบ', 'ทบทวนความรู้และทำแบบทดสอบท้ายบท'], quiz: ['☑️', 'ทำแบบทดสอบ', 'อ่านโจทย์ให้ดี แล้วเลือกคำตอบที่ถูกที่สุด'], project: ['🚀', 'โครงงาน', 'บันทึกความก้าวหน้าและส่งโครงงานของกลุ่ม'], scores: ['⭐', 'คะแนนของฉัน', 'สรุปคะแนนสะสมและเกรดตามเกณฑ์รายวิชา'] },
  t: { '': ['📊', 'ภาพรวมรายวิชา', 'สรุปสถานะของกลุ่มเรียนที่เลือก'], attendance: ['✅', 'เช็คชื่อ', 'เปิดคาบเรียนและดูสถิติการเข้าเรียน'], session: ['🖥️', 'ห้องเช็คชื่อ', 'แสดงรหัสให้นักศึกษาและติดตามผลแบบเรียลไทม์'], assignments: ['📋', 'งาน', 'สร้างงาน ตรวจ และให้คะแนน'], quizzes: ['☑️', 'แบบทดสอบ', 'สร้างและจัดการแบบทดสอบ'], projects: ['🚀', 'โครงงาน', 'ติดตามความก้าวหน้าโครงงานของนักศึกษา'], grades: ['🏅', 'คะแนน', 'สรุปคะแนนและเกรดทั้งกลุ่ม'], news: ['📢', 'ประกาศ', 'ประกาศข่าวสารถึงนักศึกษา'], settings: ['⚙️', 'ตั้งค่า', 'นักศึกษา เกณฑ์คะแนน และสำรองข้อมูล'], content: ['📚', 'เนื้อหาบทเรียน', 'บทเรียน บัตรคำ เอกสาร สไลด์ และแบบทดสอบท้ายบท'], progress: ['📈', 'ความคืบหน้า', 'ดูว่านักศึกษาเรียนถึงไหนแล้ว'], ai: ['✨', 'ผู้ช่วย AI', 'ช่วยร่างประกาศ ข้อสอบ และตรวจงาน'] }
};
function decorateView() {
  const v = document.getElementById('view');
  if (!v || !S.me || S.me.must_change || v.querySelector('.phead,.hbanner')) return;
  const t = isT(), { page } = route();
  v.querySelectorAll('table').forEach(tb => { if (!tb.parentElement.classList.contains('tw')) { const w = document.createElement('div'); w.className = 'tw'; tb.replaceWith(w); w.appendChild(tb); } });
  if (!t && (page === '' || page === 'learn')) return;
  if (t && page === '') { v.insertAdjacentHTML('afterbegin', '<div class="hbwrap"><img class="hbanner" src="img/banner-home.jpg" alt="GEN1401 Classroom"><div class="hteach"><img src="img/teacher-portrait.jpg" alt="ผศ.สารภี จุลแก้ว"><div class="tr"><small>ผู้สอน</small><b>ผศ.สารภี จุลแก้ว</b></div></div></div><p class="hhello">สวัสดี <b>' + esc(S.me.name) + '</b> — ภาพรวมรายวิชา</p>'); return; }
  const m = (t ? PHEAD.t : PHEAD.s)[page]; if (!m) return;
  v.insertAdjacentHTML('afterbegin', `<div class="phead"><div class="pico">${m[0]}</div><div class="ptxt"><h2>${m[1]}</h2><p>${m[2]}</p></div><img src="img/head-chars.jpg" alt=""></div>`);
}
{
  const _render = render;
  render = async function () { await _render.apply(this, arguments); try { decorateTop(); decorateView(); } catch (e) { } };
}


/* =================== v3.16: ป้ายสถานะ · ไทม์ไลน์ · เมนูโปรไฟล์ · กระดิ่ง · งานที่ต้องทำ (ฝั่งอาจารย์) =================== */
const DAY = 864e5;
function asgChip(a) {
  const now = Date.now();
  if (a.mine) return '<span class="chip st ok">✓ ส่งแล้ว</span>';
  if (!a.due_at) return '<span class="chip st blue">ยังไม่ส่ง</span>';
  const d = a.due_at - now;
  if (d <= 0) return '<span class="chip st red">เลยกำหนด</span>';
  const days = Math.ceil(d / DAY);
  if (d <= DAY) return '<span class="chip st red">ส่งภายในวันนี้</span>';
  if (days <= 2) return `<span class="chip st red">ต้องส่งภายใน ${days} วัน</span>`;
  if (days <= 7) return `<span class="chip st amber">อีก ${days} วัน</span>`;
  return `<span class="chip st blue">อีก ${days} วัน</span>`;
}
function dayLabel(ms) {
  const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const d0 = new Date(ms); d0.setHours(0, 0, 0, 0);
  const diff = Math.round((d0 - t0) / DAY);
  const base = new Date(ms).toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short' });
  return diff === 0 ? 'วันนี้ · ' + base : diff === 1 ? 'พรุ่งนี้ · ' + base : base;
}
function annPreview(b) { const paras = String(b || '').trim().split(/\n\s*\n/); let t = paras[0], k = 1; while (k < paras.length && t.length < 70) t += '\n' + paras[k++]; if (t.length > 160) return t.slice(0, 160).replace(/\s+\S*$/, '') + '…'; return k < paras.length ? t + ' …' : t; }
function timelineHtml(asg, qz) {
  const now = Date.now(), end = now + 14 * DAY, ev = [];
  asg.forEach(a => { if (a.due_at && a.due_at <= end && (a.due_at > now - DAY || !a.mine)) ev.push({ at: a.due_at, ico: '📋', kind: 'งาน', t: a.title, href: '#/assignments/' + a.id, chip: asgChip(a), past: a.due_at < now }); });
  qz.forEach(q => { if (q.category !== 'practice' && q.close_at && q.close_at > now && q.close_at <= end) ev.push({ at: q.close_at, ico: '📝', kind: 'ปิดรับแบบทดสอบ', t: q.title, href: '#/quizzes', chip: q.attempts_used ? '<span class="chip st ok">ทำแล้ว</span>' : '<span class="chip st amber">ยังไม่ทำ</span>' }); });
  ev.sort((a, b) => a.at - b.at);
  const groups = []; ev.forEach(e => { const k = dayLabel(e.at); let g = groups.find(x => x.k === k); if (!g) groups.push(g = { k, items: [] }); g.items.push(e); });
  const tm = ms => new Date(ms).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  return `<section class="hpanel mt tl"><header><h3>📅 กำหนดการที่จะถึง (14 วัน)</h3><a href="#/assignments">ดูงานทั้งหมด →</a></header><div class="hbody">${groups.length ? groups.map(g => `<div class="tlday">${esc(g.k)}</div>${g.items.map(e => `<a class="hrow${e.past ? ' past' : ''}" href="${e.href}"><span class="tlico">${e.ico}</span><span class="grow"><b>${esc(e.t)}</b><span class="small mute">${e.kind} · ${tm(e.at)} น.</span></span>${e.chip}<span class="chev">›</span></a>`).join('')}`).join('') : '<div class="hempty"><b>ไม่มีกำหนดส่งใน 14 วันข้างหน้า 🎉</b><p>ใช้เวลานี้ทบทวนบทเรียนในหน้า "เรียนรู้" ได้เลย</p></div>'}</div></section>`;
}

/* ----- ฝั่งอาจารย์: กล่อง "ต้องทำวันนี้" + ปุ่มลัด ----- */
{
  const _home = TV[''];
  TV[''] = async v => {
    await _home(v);
    if (!S.sel || !v.isConnected) return;
    try {
      const [asg, g] = await Promise.all([GET('/api/assignments?section=' + S.sel), GET('/api/grades?section=' + S.sel)]);
      const now = Date.now();
      const pend = asg.filter(a => a.submitted - a.graded > 0);
      const pendN = pend.reduce((n, a) => n + a.submitted - a.graded, 0);
      const soon = asg.filter(a => a.due_at && a.due_at > now && a.due_at <= now + DAY);
      const risky = g.rows.filter(r => r.risk >= 1).length;
      const row = (ico, cls, text, href) => `<a class="hrow" href="${href}"><span class="tlico">${ico}</span><span class="grow"><b>${text}</b></span><span class="chip st ${cls}">${cls === 'ok' ? 'เรียบร้อย' : 'ต้องทำ'}</span><span class="chev">›</span></a>`;
      const html = `<section class="hpanel mt todo"><header><h3>✅ ต้องทำวันนี้</h3><span class="small">${new Date().toLocaleDateString('th-TH', { dateStyle: 'long' })}</span></header><div class="hbody">
      ${row('📥', pendN ? 'red' : 'ok', pendN ? `มีงานรอตรวจ ${pendN} ชิ้น (${pend.map(a => esc(a.title)).slice(0, 2).join(', ')}${pend.length > 2 ? ' …' : ''})` : 'ไม่มีงานรอตรวจ', '#/assignments')}
      ${row('⏳', soon.length ? 'amber' : 'ok', soon.length ? `งานที่จะหมดเขตภายใน 24 ชม.: ${soon.map(a => esc(a.title)).join(', ')}` : 'ไม่มีงานที่จะหมดเขตภายใน 24 ชม.', '#/assignments')}
      ${row('⚠️', risky ? 'red' : 'ok', risky ? `นักศึกษาที่ควรติดตาม ${risky} คน` : 'ไม่มีนักศึกษาที่ควรติดตาม', '#/')}
      </div><div class="quick"><a class="btn sm" href="#/attendance">▶ เปิดคาบเช็คชื่อ</a><a class="btn sm sec" href="#/assignments">+ สร้างงาน</a><a class="btn sm sec" href="#/quizzes">+ แบบทดสอบ</a><a class="btn sm sec" href="#/content">+ เนื้อหา/เอกสาร</a><a class="btn sm sec" href="#/news">+ ประกาศ</a></div></section>`;
      const anchor = v.querySelector('.grid.g4');
      if (anchor) anchor.insertAdjacentHTML('afterend', html);
    } catch (e) { }
  };
}

/* ----- เมนูโปรไฟล์ + กระดิ่งแจ้งเตือน ----- */
const BELL = { at: 0, items: [] };
async function loadBell(force) {
  if (!force && Date.now() - BELL.at < 45e3) return BELL.items;
  const now = Date.now(), it = [];
  try {
    if (isT()) {
      if (S.sel) {
        const asg = await GET('/api/assignments?section=' + S.sel);
        asg.forEach(a => { const n = a.submitted - a.graded; if (n > 0) it.push({ ico: '📥', t: `งานรอตรวจ ${n} ชิ้น: ${a.title}`, href: '#/assignments' }); if (a.due_at && a.due_at > now && a.due_at <= now + DAY) it.push({ ico: '⏳', t: `หมดเขตภายใน 24 ชม.: ${a.title}`, href: '#/assignments' }); });
      }
    } else {
      const [ann, asg, qz] = await Promise.all([GET('/api/announcements'), GET('/api/assignments'), GET('/api/quizzes')]);
      ann.filter(a => !a.read).forEach(a => it.push({ ico: '📢', t: 'ประกาศใหม่: ' + a.title, href: '#/' }));
      asg.filter(a => !a.mine && a.due_at && a.due_at <= now).forEach(a => it.push({ ico: '⏰', t: 'เลยกำหนดส่ง: ' + a.title, href: '#/assignments/' + a.id }));
      asg.filter(a => !a.mine && a.due_at && a.due_at > now && a.due_at <= now + 3 * DAY).forEach(a => it.push({ ico: '📋', t: `ใกล้ถึงกำหนด (${dt(a.due_at)}): ${a.title}`, href: '#/assignments/' + a.id }));
      qz.filter(q => q.category !== 'practice' && q.attempts_used < q.max_attempts && (!q.close_at || q.close_at > now) && (!q.open_at || q.open_at <= now)).forEach(q => it.push({ ico: '📝', t: 'แบบทดสอบเปิดอยู่: ' + q.title, href: '#/quizzes' }));
    }
  } catch (e) { }
  BELL.at = Date.now(); BELL.items = it; return it;
}
function paintBell(items) {
  const b = document.querySelector('.bellwrap'); if (!b) return;
  const n = items.length;
  b.querySelector('.bdot').textContent = n > 9 ? '9+' : n; b.querySelector('.bdot').style.display = n ? '' : 'none';
  b.querySelector('.bpanel').innerHTML = `<div class="bhead">การแจ้งเตือน</div>${n ? items.slice(0, 12).map(i => `<a href="${i.href}"><span>${i.ico}</span><span>${esc(i.t)}</span></a>`).join('') : '<div class="bempty">ไม่มีการแจ้งเตือนใหม่ 🎉</div>'}`;
}
function decorateTop() {
  const top = document.querySelector('.top');
  if (!top || top.querySelector('.pmenu') || !S.me || S.me.must_change) return;
  const t = isT(), nm = esc(S.me.name), sub = t ? 'อาจารย์ผู้สอน' : 'กลุ่ม ' + esc(S.section ? S.section.code : '-');
  const avatar = t ? '<img src="img/teacher-portrait.jpg" alt="">' : `<span>${esc([...(S.me.name || '?').replace(/^(นางสาว|นาย|นาง)/, '')][0] || '?')}</span>`;
  top.querySelector('.who')?.remove(); top.querySelector('[data-act=logout]')?.remove();
  top.insertAdjacentHTML('beforeend', `<div class="bellwrap"><button type="button" class="ibtn" data-act="bell" aria-label="การแจ้งเตือน">🔔<i class="bdot" style="display:none">0</i></button><div class="bpanel"></div></div>
  <div class="pmenu"><button type="button" class="pbtn" data-act="pmenu" aria-label="เมนูผู้ใช้"><span class="av">${avatar}</span><span class="pname"><b>${nm}</b><small>${sub}</small></span><span class="car">▾</span></button>
  <div class="pdrop"><div class="phd"><b>${nm}</b><small>${sub}</small></div><button type="button" data-act="pwmodal">🔑 เปลี่ยนรหัสผ่าน</button>${t ? '<a href="#/settings">⚙️ ตั้งค่าระบบ</a>' : ''}<button type="button" class="out" data-act="logout">⏻ ออกจากระบบ</button></div></div>`);
  loadBell().then(paintBell);
}
A.pmenu = () => { const m = document.querySelector('.pmenu'); document.querySelector('.bellwrap')?.classList.remove('open'); m && m.classList.toggle('open'); };
A.bell = async () => { const w = document.querySelector('.bellwrap'); if (!w) return; document.querySelector('.pmenu')?.classList.remove('open'); w.classList.toggle('open'); if (w.classList.contains('open')) paintBell(await loadBell(true)); };
document.addEventListener('click', e => { if (!e.target.closest('.pmenu,.bellwrap') || e.target.closest('.pdrop a,.bpanel a')) { document.querySelector('.pmenu')?.classList.remove('open'); document.querySelector('.bellwrap')?.classList.remove('open'); } });
A.pwmodal = () => { document.querySelector('.pmenu')?.classList.remove('open'); modal(`<h2>เปลี่ยนรหัสผ่าน</h2><form data-form="pw2"><label>รหัสผ่านเดิม</label><input name="old" type="password" required autocomplete="current-password"><label>รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)</label><input name="next" type="password" minlength="8" required autocomplete="new-password"><label>ยืนยันรหัสผ่านใหม่</label><input name="again" type="password" minlength="8" required autocomplete="new-password"><div id="perr2"></div><div class="row mt"><button class="btn" type="submit">บันทึก</button><button class="btn sec" type="button" data-act="close">ยกเลิก</button></div></form>`); };
F.pw2 = async f => {
  if (f.next.value !== f.again.value) { $('#perr2').innerHTML = '<div class="err">รหัสผ่านใหม่ไม่ตรงกัน</div>'; return; }
  try { await POST('/api/password', { old: f.old.value, next: f.next.value }); closeModal(); toast('เปลี่ยนรหัสผ่านแล้ว'); }
  catch (e) { $('#perr2').innerHTML = `<div class="err">${esc(e.message)}</div>`; }
};

/* =================== v3.23 STUDENT: การ์ด "สัปดาห์นี้" + เส้นทาง 16 สัปดาห์ =================== */
const _homeV322 = SV[''];
SV[''] = async v => {
  await _homeV322(v);
  try { await weekCard(v); } catch (e) { }
};
async function weekCard(v) {
  const [ss, acts, asg] = await Promise.all([GET('/api/class-sessions'), GET('/api/activities'), GET('/api/assignments')]);
  // สัปดาห์ปัจจุบัน = ตามปฏิทินเรียน (สัปดาห์ที่ 1 เริ่มวันจันทร์ 23 พ.ย. 2569) หรือคาบล่าสุดที่เปิดเช็คชื่อ แล้วแต่อย่างใดมากกว่า
  const TERM_START = Date.UTC(2026, 10, 23);
  const calWeek = Math.floor((Date.now() + 7 * 3600e3 - TERM_START) / (7 * 864e5)) + 1;
  const cur = Math.min(16, Math.max(1, calWeek, ss.reduce((m, s) => Math.max(m, Number(s.week) || 0), 0) || 1));
  const topic = TOPICS[cur] || '';
  const chapN = ((/บทที่\s*(\d+)/.exec(topic) || [])[1]) || null;
  const isLab = /ปฏิบัติการ|กรณีศึกษา/.test(topic);
  const isProj = cur >= 15;
  const readingOf = n => acts.find(a => a.type === 'reading' && /^📖/.test(a.title) && new RegExp('บทที่\\s*' + n + '\\b').test(a.title));
  const workshop = acts.find(a => a.type === 'reading' && /เวิร์กชอป/.test(a.title) && Number(a.week) === cur);
  const rd = chapN ? readingOf(chapN) : null;
  const doneOf = a => !!(a && a.progress && a.progress.done);
  const now = Date.now();
  const nextAsg = asg.filter(a => !a.mine).sort((x, y) => (x.due_at || 9e15) - (y.due_at || 9e15))[0];
  const dueTxt = a => a && a.due_at ? 'กำหนดส่ง ' + dt(a.due_at) : 'ยังไม่กำหนดวันส่ง';
  const step = (n, ico, title, sub, href, st) => `<a class="wkstep ${st || ''}" href="${href}"><span class="wkn">${n}</span><span class="wkico">${ico}</span><span class="grow"><b>${title}</b><span class="small">${sub}</span></span><span class="chev">›</span></a>`;
  const learnHref = rd ? '#/learn/' + rd.id : '#/learn';
  const s1 = isProj ? step(1, '📊', 'สรุปผลโครงงานของคุณ', 'รายได้ ตัวเลขการเข้าถึง สิ่งที่เรียนรู้', '#/project', '')
    : step(1, '📖', isLab ? 'ทบทวนบทเรียน' : 'อ่านบทเรียน', rd ? (doneOf(rd) ? 'ทำแล้ว ✓' : 'ยังไม่ได้อ่าน · ใช้เวลาไม่นาน') : 'เปิดเมนู "เรียนรู้"', learnHref, doneOf(rd) ? 'ok' : '');
  const doHref = workshop ? '#/learn/' + workshop.id : (isProj ? '#/project' : learnHref);
  const doTitle = cur === 6 ? 'ทำเวิร์กชอปโครงงานสร้างรายได้' : isProj ? 'เตรียมนำเสนอและรายงาน' : isLab ? (workshop ? 'ทำเวิร์กชอปในคาบ' : 'ทำปฏิบัติการในคาบ') : 'เล่นเกม/ทบทวนบัตรคำ';
  const doSub = cur === 6 ? 'ทำตามใบงาน 6 ขั้น แล้วบันทึกหลักฐานในเมนู "โครงงาน"' : isProj ? 'ตามหัวข้อในหน้า "โครงงาน"' : isLab ? (workshop ? 'ทำตามขั้นตอน แล้วส่งใบงานในเมนู "งาน"' : 'ทำตามใบงานในบทเรียน') : 'จำให้ได้ก่อนเข้าคาบถัดไป';
  const s2 = step(2, workshop ? '🛠️' : isProj ? '🎤' : '✍️', doTitle, doSub, doHref, workshop && doneOf(workshop) ? 'ok' : '');
  const s3 = nextAsg ? step(3, '📤', 'ส่งงาน: ' + esc(nextAsg.title), dueTxt(nextAsg), '#/assignments/' + nextAsg.id, nextAsg.due_at && nextAsg.due_at < now ? 'late' : '')
    : step(3, '🎉', 'ไม่มีงานค้าง', 'เยี่ยมมาก! รอประกาศงานใหม่ได้เลย', '#/assignments', 'ok');
  const dots = Array.from({ length: 16 }, (_, i) => {
    const n = i + 1, st = n < cur ? 'past' : n === cur ? 'now' : '';
    return `<span class="wkdot ${st}" title="สัปดาห์ ${n}: ${esc(TOPICS[n] || '')}">${n < cur ? '✓' : n}</span>`;
  }).join('');
  const html = `<section class="wkcard"><div class="wkhead"><div class="wkpin">📍</div><div class="grow"><small>สัปดาห์นี้</small><h3>สัปดาห์ที่ ${cur} · ${esc(topic)}</h3></div></div>
  <div class="wksteps">${s1}${s2}${s3}</div>
  <div class="wkroad" aria-label="เส้นทาง 16 สัปดาห์">${dots}</div>
  <div class="small mute">นับสัปดาห์ตามปฏิทินเรียน (สัปดาห์ที่ 1 เริ่ม 23 พ.ย. 2569)</div>${cur > 1 ? `<a class="wkcatch" href="#/learn">📚 ยังเรียนไม่ครบสัปดาห์ก่อนหน้า? ไปที่ “เรียนรู้” เพื่อทำย้อนหลัง ›</a>` : ''}</section>`;
  const hello = v.querySelector('.hhello');
  if (hello) hello.insertAdjacentHTML('afterend', html); else v.insertAdjacentHTML('afterbegin', html);
}

/* ============ v3.34 เรียนทีละบท: เรียงเมนูใหม่ · ล็อกบท · ถัดไป/ก่อนหน้า ============ */
{
  const chapOf = a => { const m = /บทที่\s*(\d+)/.exec(a.title || ''); return m ? Number(m[1]) : 0; };
  const isDone = a => !!(a.progress && a.progress.done);
  const isWork = a => a.type === 'reading' && /เวิร์กชอป|แบบฝึกหัดในชั้นเรียน/.test(a.title);
  // ลำดับขั้นในบท: เนื้อหา → เอกสาร → สไลด์ → วิดีโอ → บัตรคำ/เกม → งาน → (แบบทดสอบ)
  const stage = a => isWork(a) ? 6 : a.type === 'reading' ? 1 : /สไลด์/.test(a.title) && ['document', 'link'].includes(a.type) ? 3 : ['document', 'link'].includes(a.type) ? 2 : a.type === 'video' ? 4 : 5;
  const READ_FIRST = 2;
  const REQ = a => stage(a) === 1 || stage(a) === 6; // ต้องทำ: เนื้อหา, งาน (+ แบบทดสอบ)
  const quizOf = (qz, n) => (qz || []).find(q => new RegExp('^แบบทดสอบท้ายบท\\s*บทที่\\s*' + n + '(?!\\d)').test(q.title));

  // สรุปสถานะทุกบท: ใครจบบทไหน บทไหนล็อก
  function chapState(acts, qz) {
    const chs = {};
    acts.forEach(a => (chs[chapOf(a)] ||= []).push(a));
    (qz || []).forEach(q => { const m = /^แบบทดสอบท้ายบท\s*บทที่\s*(\d+)/.exec(q.title); if (m) (chs[Number(m[1])] ||= []); });
    const nums = Object.keys(chs).map(Number).filter(Boolean).sort((a, b) => a - b);
    const st = {};
    nums.forEach((n, i) => {
      const items = (chs[n] || []).slice().sort((a, b) => stage(a) - stage(b) || a.id - b.id);
      const q = quizOf(qz, n), rd = items.find(a => stage(a) === 1);
      const quizDone = !!(q && q.attempts_used >= 1);
      const complete = q ? quizDone : (rd ? isDone(rd) : items.length > 0 && items.every(isDone));
      const touched = items.some(isDone) || quizDone;       // เคยเรียนแล้ว → ไม่ล็อกย้อนหลัง
      const prev = i ? st[nums[i - 1]] : null;
      const needRead = n >= READ_FIRST && !!rd && !isDone(rd);   // บทที่ 2 ขึ้นไป: ต้องอ่านเนื้อหาก่อนทำใบงาน/แบบทดสอบ
      st[n] = { n, items, q, rd, quizDone, complete, needRead, locked: !!prev && !prev.complete && !touched, prevN: i ? nums[i - 1] : null };
    });
    return { chs, nums, st };
  }
  S.chapState = chapState;

  async function loadAll() {
    const [acts, qz] = await Promise.all([GET('/api/activities'), GET('/api/quizzes').catch(() => [])]);
    S.learn = acts; S.lqz = qz; return { acts, qz, cs: chapState(acts, qz) };
  }

  // รายการขั้นทั้งหมดตามลำดับ (ใช้ทำปุ่มถัดไป/ก่อนหน้า) เฉพาะบทที่ไม่ล็อก
  function flatSteps(cs) {
    const out = [];
    cs.nums.forEach(n => { const c = cs.st[n]; if (c.locked) return; c.items.forEach(a => out.push({ href: '#/learn/' + a.id, id: a.id, name: stepLabel(a) })); if (c.q) out.push({ href: '#/quiz/' + c.q.id, id: 'q' + c.q.id, name: 'แบบทดสอบท้ายบท ' + n }); });
    return out;
  }
  function stepLabel(a) {
    const n = stage(a);
    return n === 1 ? 'เนื้อหาบทเรียน' : n === 2 ? 'เอกสารประกอบการสอน' : n === 3 ? 'สไลด์' : n === 4 ? 'วิดีโอ' : n === 5 ? (a.type === 'flash' ? 'บัตรคำทบทวน' : 'เกมทบทวน') : 'งานประจำบท';
  }
  const ICON = { 1: 'read', 2: 'doc', 3: 'slide', 4: 'video', 5: 'flash', 6: 'work' };
  const SUB = { 1: 'อ่านในเว็บ', 2: 'ไฟล์เอกสาร', 3: 'ไฟล์สไลด์', 4: 'ดูคลิปประกอบ', 5: 'พลิกบัตรทบทวน', 6: 'ทำแล้วส่งใบงาน' };
  const icoHtml = (key, dn) => `<span class="ico"><img src="img/ic-${key}.png" alt="" loading="lazy">${dn ? '<i class="ck">✓</i>' : ''}</span>`;

  SV.learn = async (v, [id]) => {
    const { acts, qz, cs } = await loadAll();
    if (id) return learnItem(v, acts.find(x => x.id === Number(id)), cs);
    const xpDone = acts.filter(a => stage(a) !== 2 && stage(a) !== 3 && isDone(a)).length;
    const cur = cs.nums.find(n => !cs.st[n].complete && !cs.st[n].locked);
    const doneCh = cs.nums.filter(n => cs.st[n].complete).length;
    const cards = cs.nums.map(n => {
      const c = cs.st[n], rd = c.rd;
      const title = (rd ? rd.title.replace(/^📖\s*บทเรียน\s*/, '') : 'บทที่ ' + n).replace(/^บทที่\s*\d+\s*/, '') || 'บทที่ ' + n;
      const stepHtml = (a, i) => {
        const req = REQ(a), dn = isDone(a);
        const tag = `<em class="stag ${req ? 'req' : 'rec'}">${req ? 'ต้องทำ' : 'แนะนำ'}</em>`;
        const gameKind = a.type === 'match' ? 'เกมจับคู่' : a.type === 'sort' ? 'เกมจัดหมวดหมู่' : a.type === 'speed' ? 'ควิซจริง/เท็จ' : null;
        const body = `${icoHtml(ICON[stage(a)], dn)}<span class="grow"><b>${stage(a) === 6 ? esc(a.title.replace(/^[🛠️✍️\s]+/u, '').replace(/^บทที่\s*\d+\s*(\(ต่อ\))?\s*/, '')) : gameKind ? gameKind : stepLabel(a)}</b><span class="small mute">${tag}${SUB[stage(a)]}${a.progress && a.progress.best != null ? ' · ได้ ' + a.progress.best + '%' : ''}</span></span><span class="chev">›</span>`;
        const cls = `t-${stage(a) === 1 ? 'reading' : stage(a) === 5 ? 'game' : 'doc'} ${dn ? 'ok' : ''}`;
        if (c.needRead && !c.locked && (stage(a) === 6 || stage(a) === 5)) return `<a class="mstep ${cls} islocked" href="#" data-act="lockhint" data-n="${n}" data-read="1">${body}</a>`;
        return c.locked && ![2, 3, 4].includes(stage(a)) ? `<a class="mstep ${cls} islocked" href="#" data-act="lockhint" data-n="${n}">${body}</a>` : `<a class="mstep ${cls}" href="#/learn/${a.id}">${body}</a>`;
      };
      let steps = c.items.map(stepHtml).join('');
      if (c.q) {
        const q = c.q, once = q.max_attempts === 1, can = q.attempts_used < q.max_attempts;
        const info = q.attempts_used ? (q.best != null ? `ส่งแล้ว · ได้ ${q.best}/${q.max}` : 'ส่งแล้ว') : (once ? 'ทำได้ครั้งเดียว · นับคะแนน' : q.category === 'practice' ? 'แบบฝึกหัด ไม่นับคะแนน' : 'ทำแล้วนับคะแนน');
        const body = `${icoHtml('quiz', !!q.attempts_used)}<span class="grow"><b>แบบทดสอบท้ายบท</b><span class="small mute"><em class="stag req">ต้องทำ</em>${info}</span></span><span class="chev">›</span>`;
        steps += c.needRead && !c.locked ? `<a class="mstep t-quiz islocked" href="#" data-act="lockhint" data-n="${n}" data-read="1">${body}</a>` : c.locked ? `<a class="mstep t-quiz islocked" href="#" data-act="lockhint" data-n="${n}">${body}</a>` : `<a class="mstep t-quiz ${q.attempts_used ? 'ok' : ''}" href="#/${can || !q.attempts_used ? 'quiz/' + q.id : 'quizzes'}">${body}</a>`;
      }
      const total = c.items.filter(a => stage(a) !== 2 && stage(a) !== 3).length + (c.q ? 1 : 0);
      const dn = c.items.filter(a => stage(a) !== 2 && stage(a) !== 3 && isDone(a)).length + (c.q && c.q.attempts_used ? 1 : 0);
      const lockMsg = '';
      return `<div class="mission ${c.complete ? 'done' : ''} ${c.locked ? 'locked' : ''} ${n === cur ? 'now' : ''}" data-n="${n}"><div class="mhead"><div class="mnum c${(n - 1) % 7}">${n}</div><h3>บทที่ ${n} · ${esc(title)}${c.locked ? ' <span class="chip lockchip">🔒 ทำบทที่ ' + c.prevN + ' ให้จบก่อน</span>' : ''}${n === cur ? ' <span class="chip ok">กำลังเรียน</span>' : ''}</h3><div class="mprog"><div class="bar"><i style="width:${pct(dn, total)}%"></i></div><span class="small">${c.complete ? '🎉 จบบทแล้ว' : dn + '/' + total + ' ขั้น'}</span></div></div>${lockMsg}<div class="msteps">${steps}</div></div>`;
    }).join('');
    const gen = (acts.filter(a => !chapOf(a))); // เอกสารทั่วไป
    const genHtml = gen.length ? `<div class="mission"><div class="mhead"><div class="mnum">★</div><h3>เอกสารและกิจกรรมทั่วไป</h3></div><div class="msteps">${gen.map(a => `<a class="mstep t-doc ${isDone(a) ? 'ok' : ''}" href="#/learn/${a.id}">${icoHtml(a.type === 'video' ? 'video' : 'doc', isDone(a))}<span class="grow"><b>${esc(a.title)}</b><span class="small mute"><em class="stag rec">แนะนำ</em>${ACT[a.type][1]}</span></span><span class="chev">›</span></a>`).join('')}</div></div>` : '';
    const nextStep = cur ? (() => { const c = cs.st[cur]; const a = c.items.find(x => REQ(x) && !isDone(x)); return a ? '#/learn/' + a.id : c.q && !c.quizDone ? '#/quiz/' + c.q.id : null; })() : null;
    const say = !doneCh ? 'สวัสดีจ้า! เริ่มจากบทที่ 1 กันเลย' : doneCh === cs.nums.length ? 'สุดยอด! จบครบทุกบทแล้ว 🎉' : `เก่งมาก! จบแล้ว ${doneCh} บท เหลืออีก ${cs.nums.length - doneCh} บท`;
    v.innerHTML = `<div class="lgrid"><aside class="lside lban"><div class="lbanner"><div class="lbcard"><div class="lribbon"><span>🎯 เส้นทางการเรียนรู้</span><i class="lrchev">›</i></div><p class="lsub">เรียนทีละบท: อ่านเนื้อหา → ทำงาน → ทำแบบทดสอบท้ายบท แล้วบทถัดไปจะเปิดเอง</p><div class="lsay">${esc(say)}</div><div class="lstats"><div><span class="e">⭐</span><b>${xpDone * 10}</b><span>XP</span></div><div><span class="e">📚</span><b>${doneCh}/${cs.nums.length}</b><span>บทที่จบ</span></div></div><div class="bar big"><i style="width:${pct(doneCh, cs.nums.length)}%"></i></div></div>${cur ? `<div class="lnext"><span>🎯 ทำต่อที่นี่</span><b>บทที่ ${cur}</b>${nextStep ? `<a class="btn" href="${nextStep}">เริ่มเลย ›</a>` : ''}</div>` : ''}</div><div class="lkey"><span><em class="stag req">ต้องทำ</em> ต้องทำให้ครบ</span><span><em class="stag rec">แนะนำ</em> ช่วยให้เข้าใจ ไม่บังคับ</span></div></aside><section class="lmain">${cards + genHtml || '<div class="card empty">อาจารย์ยังไม่ได้เพิ่มเนื้อหา</div>'}</section></div>`;
  };

  // หน้าบทเรียนรายขั้น: ตรวจล็อก + ปุ่มก่อนหน้า/ถัดไป/หน้าแรก
  const _li = learnItem;

  // v3.45 เช็คความเข้าใจก่อนกด “เรียนรู้แล้ว”: สุ่ม 5 ข้อจากคลังคำถามของบทนั้น ต้องถูกอย่างน้อย 4 ข้อ (เซิร์ฟเวอร์ตรวจเอง)
  function readCheckGate(btn, a) {
    if (btn._chk) return; btn._chk = true;
    let panel = document.getElementById('rchk');
    if (!panel) { panel = document.createElement('div'); panel.id = 'rchk'; btn.insertAdjacentElement('afterend', panel); }
    const say = (h, cls) => { panel.innerHTML = `<div class="card mt" style="border-left:6px solid ${cls || '#ffc21a'}">${h}</div>`; };
    btn.addEventListener('click', async e => {
      if (btn._pass) return;
      e.stopImmediatePropagation(); e.preventDefault();
      btn.disabled = true;
      let r; try { r = await GET(`/api/activities/${a.id}/check`); } catch (er) { btn.disabled = false; say('<p>โหลดคำถามไม่สำเร็จ ลองกดอีกครั้งนะ</p>'); return; }
      btn.disabled = false;
      if (!r.required) { btn._pass = true; panel.innerHTML = ''; btn.click(); return; }
      if (r.wait > 0) { say(`<p>ยังอ่านไม่ครบเวลาขั้นต่ำ รออีกประมาณ ${Math.ceil(r.wait / 60)} นาที</p>`); return; }
      if (r.cool > 0) { say(`<p>ตอบยังไม่ผ่านในรอบก่อน กรุณากลับไปอ่านทบทวน แล้วลองใหม่ได้ในอีก ${r.cool} วินาที</p>`); return; }
      const qs = r.questions || [];
      say(`<h3>📝 เช็คความเข้าใจ ${qs.length} ข้อ</h3><p class="small mute">ต้องตอบถูกอย่างน้อย ${r.need} ข้อ จึงจะกด “เรียนรู้แล้ว” ได้ (ตอบจากเนื้อหาที่เพิ่งอ่าน)</p>` +
        qs.map((x, j) => `<div class="mt"><b>${j + 1}. ${esc(x.q)}</b>${x.c.map((t, k) => `<label style="display:block;margin:.3rem 0"><input type="radio" name="rc${j}" value="${k}"> ${esc(t)}</label>`).join('')}</div>`).join('') +
        `<button class="btn mt" id="rcsend">ส่งคำตอบ</button><div id="rcmsg" class="small mt"></div>`);
      document.getElementById('rcsend').onclick = async () => {
        const ans = qs.map((x, j) => { const el = panel.querySelector(`input[name="rc${j}"]:checked`); return el ? Number(el.value) : null; });
        const m = document.getElementById('rcmsg');
        if (ans.some(x => x === null)) { m.textContent = 'กรุณาตอบให้ครบทุกข้อก่อนส่ง'; return; }
        let g; try { g = await POST(`/api/activities/${a.id}/check`, { answers: ans }); } catch (er) { m.textContent = 'ส่งไม่สำเร็จ: ' + (er.message || er); return; }
        if (g.ok) { say(`<p>✅ ผ่านแล้ว ถูก ${g.correct} จาก ${g.total} ข้อ กำลังบันทึกว่าเรียนรู้แล้ว…</p>`, '#2e9e5b'); btn._pass = true; btn.click(); }
        else say(`<p>ถูก ${g.correct} จาก ${g.total} ข้อ ต้องถูกอย่างน้อย ${g.need} ข้อ</p><p>กลับไปอ่านเนื้อหาทบทวน แล้วกดปุ่ม “ฉันเรียนรู้เนื้อหานี้แล้ว” ใหม่ได้ในอีก ${g.cool} วินาที จะได้ชุดคำถามชุดใหม่</p>`, '#d9534f');
      };
    }, true);
  }
  async function learnItem2(v, a, cs) {
    if (!a) return _li(v, a);
    cs = cs || (await loadAll()).cs;
    const n = chapOf(a), c = n ? cs.st[n] : null;
    if (c && c.locked && ![2, 3, 4].includes(stage(a))) { v.innerHTML = `<a href="#/learn">← เรียนรู้ทั้งหมด</a><div class="card mt center"><h2>🔒 บทที่ ${n} ยังไม่เปิด</h2><p>ต้องทำบทที่ ${c.prevN} ให้จบก่อน (อ่านเนื้อหาและส่งแบบทดสอบท้ายบท) บทนี้จึงจะเปิดให้เรียน</p><a class="btn" href="#/learn">กลับไปที่เส้นทางการเรียนรู้</a></div>`; return; }
    if (c && c.needRead && (stage(a) === 6 || stage(a) === 5)) { v.innerHTML = `<a href="#/learn">← เรียนรู้ทั้งหมด</a><div class="card mt center"><h2>📖 อ่านเนื้อหาบทที่ ${n} ก่อน</h2><p>ต้องอ่านเนื้อหาบทที่ ${n} แล้วกด “ฉันเรียนรู้เนื้อหานี้แล้ว” จึงจะเล่นบัตรคำ/เกม ทำงานประจำบท ส่งใบงาน และทำแบบทดสอบได้</p><a class="btn" href="#/learn/${c.rd.id}">▶ ไปอ่านเนื้อหาบทที่ ${n}</a></div>`; return; }
    await _li(v, a);
    if (c && stage(a) === 1 && n >= READ_FIRST && !isDone(a)) {   // ต้องอ่านอย่างน้อย 5 นาทีก่อนกดปุ่ม (เซิร์ฟเวอร์ตรวจซ้ำ)
      const btn = v.querySelector('[data-act="lmark"]');
      if (btn) {
        btn.disabled = true; btn.textContent = '⏳ กำลังเริ่มจับเวลาอ่าน…';
        let left = 300; try { left = (await POST(`/api/activities/${a.id}/open`, {})).wait; } catch (e) { /* ใช้ค่าเริ่มต้น */ }
        const fmt = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
        const tick = () => {
          if (!document.body.contains(btn)) return;
          if (left <= 0) { btn.disabled = false; btn.textContent = '✓ ฉันเรียนรู้เนื้อหานี้แล้ว'; readCheckGate(btn, a); return; }
          btn.textContent = `📖 อ่านเนื้อหาให้ละเอียด… ปุ่มจะกดได้ในอีก ${fmt(left)} นาที`; left--; setTimeout(tick, 1000);
        };
        tick();
      }
    }
    const flat = flatSteps(cs), i = flat.findIndex(x => x.id === a.id);
    const prev = i > 0 ? flat[i - 1] : null, next = i >= 0 && i < flat.length - 1 ? flat[i + 1] : null;
    v.insertAdjacentHTML('beforeend', `<div class="lnav">${prev ? `<a class="btn sec" href="${prev.href}">‹ ก่อนหน้า<small>${esc(prev.name)}</small></a>` : '<span></span>'}<a class="btn sec" href="#/learn">🏠 หน้าแรกบทเรียน</a>${next ? `<a class="btn" href="${next.href}">ถัดไป ›<small>${esc(next.name)}</small></a>` : '<span></span>'}</div>`);
  }
  learnItem = learnItem2; // eslint-disable-line no-func-assign

  // ครู: ปุ่มตั้งแบบทดสอบท้ายบทให้นับคะแนนและทำได้ครั้งเดียว (เฉพาะที่ยังไม่มีใครทำ)
  const _tq = TV.quizzes;
  TV.quizzes = async (v, args) => {
    await _tq(v, args);
    if (args && args[0]) return;
    v.insertAdjacentHTML('afterbegin', `<div class="card" style="border-left:6px solid #ffc21a"><h3>📝 แบบทดสอบท้ายบท: ให้นับคะแนน (ทำได้ครั้งเดียว)</h3><p class="small mute">เปลี่ยนแบบทดสอบท้ายบทที่ยังไม่มีนักศึกษาคนใดส่ง จากแบบฝึกหัดไม่นับคะแนน เป็นแบบทดสอบนับคะแนนที่ทำได้ครั้งเดียว ระบบเฉลี่ยทุกบทเป็น “ทดสอบย่อย” 20 คะแนน · ชุดที่มีคนทำแล้วจะไม่ถูกแก้ (คะแนนเดิมอยู่ครบ)</p><button class="btn" data-act="qconv">ตั้งค่าแบบทดสอบท้ายบททั้งหมด</button></div>`);
  };
  A.qconv = () => safe(async () => {
    const all = await GET('/api/quizzes');
    const tgt = all.filter(q => /^แบบทดสอบท้ายบท/.test(q.title));
    const todo = tgt.filter(q => !q.attempts && (q.category !== 'quiz' || q.max_attempts !== 1));
    const used = tgt.filter(q => q.attempts);
    if (!todo.length) { toast(tgt.length ? 'ตั้งค่าครบแล้ว หรือมีนักศึกษาทำแล้วจึงไม่แก้' : 'ไม่พบแบบทดสอบท้ายบท', !tgt.length); return; }
    if (!confirm(`จะเปลี่ยน ${todo.length} ชุด เป็น “นับคะแนน · ทำได้ครั้งเดียว”${used.length ? `\n(ข้ามอีก ${used.length} ชุดที่มีนักศึกษาทำแล้ว)` : ''}\n\nดำเนินการต่อ?`)) return;
    for (const q of todo) await api('PUT', `/api/quizzes/${q.id}`, { section_id: q.section_id, title: q.title, category: 'quiz', week: q.week, duration_min: q.duration_min, max_attempts: 1, shuffle: q.shuffle, show_answers: q.show_answers, published: q.published, open_at: q.open_at, close_at: q.close_at, questions: q.questions });
    toast(`ตั้งค่าแล้ว ${todo.length} ชุด`); render();
  });
}

{
  const _sq = SV.quiz;
  SV.quiz = async (v, args) => {
    const id = args && args[0], q = (S.lqz || []).find(x => x.id === Number(id));
    if (q) { const m = /^แบบทดสอบท้ายบท\s*บทที่\s*(\d+)/.exec(q.title), cs = m && S.chapState(S.learn || [], S.lqz || []), c = cs && cs.st[Number(m[1])]; if (c && c.needRead && c.rd) { v.innerHTML = `<a href="#/learn">← เรียนรู้ทั้งหมด</a><div class="card mt center"><h2>📖 อ่านเนื้อหาบทที่ ${m[1]} ก่อน</h2><p>ต้องอ่านเนื้อหาบทนี้แล้วกด “ฉันเรียนรู้เนื้อหานี้แล้ว” จึงจะทำแบบทดสอบท้ายบทได้</p><a class="btn" href="#/learn/${c.rd.id}">▶ ไปอ่านเนื้อหา</a></div>`; return; } }
    if (q && q.max_attempts === 1 && !q.attempts_used && !confirmedQuiz[id]) {
      if (!confirm('แบบทดสอบนี้ “ทำได้ครั้งเดียว” และนับเป็นคะแนน\nเมื่อกดตกลงแล้วจะเริ่มจับเวลาทันที (' + q.duration_min + ' นาที) แม้ปิดหน้าเว็บเวลาก็เดินต่อ\n\nพร้อมเริ่มทำใช่ไหม?')) { location.hash = '#/learn'; return; }
      confirmedQuiz[id] = true;
    }
    return _sq(v, args);
  };
}

{
  function nextTodo(cs, n) {
    const c = cs.st[n]; if (!c) return null;
    const rd = c.rd && !(c.rd.progress && c.rd.progress.done) ? c.rd : null;
    if (c.q && !c.quizDone) { if (rd) return { href: '#/learn/' + rd.id, what: 'อ่านเนื้อหาบทที่ ' + n }; return { href: '#/quiz/' + c.q.id, what: 'ทำแบบทดสอบท้ายบทที่ ' + n }; }
    if (rd) return { href: '#/learn/' + rd.id, what: 'อ่านเนื้อหาบทที่ ' + n };
    return { href: '#/learn', what: 'กลับหน้าเรียนรู้' };
  }
  A.lockhint = el => {
    const n = Number(el.dataset.n), cs = S.chapState(S.learn || [], S.lqz || []), c = cs.st[n]; if (!c) return;
    if (el.dataset.read && c.rd) { modal(`<div class="center"><div style="font-size:3rem">📖</div><h2>อ่านเนื้อหาบทที่ ${n} ก่อนนะ</h2><p>ใบงานและแบบทดสอบท้ายบทจะเปิดเมื่อคุณ<b>อ่านเนื้อหา</b>บทที่ ${n} แล้วกด “ฉันเรียนรู้เนื้อหานี้แล้ว”</p><div class="row" style="justify-content:center;gap:.6rem"><a class="btn" href="#/learn/${c.rd.id}" onclick="closeModal()">▶ ไปอ่านเนื้อหา</a><button class="btn sec" type="button" data-act="close">ไว้ก่อน</button></div></div>`); return; }
    const t = nextTodo(cs, c.prevN);
    modal(`<div class="center"><div style="font-size:3rem">🔒</div><h2>ทำบทที่ ${c.prevN} ให้จบก่อนนะ</h2><p>บทที่ ${n} จะเปิดให้เรียนเมื่อคุณ<b>อ่านเนื้อหา</b>และ<b>ส่งแบบทดสอบท้ายบท</b>ของบทที่ ${c.prevN} เรียบร้อยแล้ว</p><div class="row" style="justify-content:center;gap:.6rem"><a class="btn" href="${t.href}" onclick="closeModal()">▶ ${esc(t.what)}</a><button class="btn sec" type="button" data-act="close">ไว้ก่อน</button></div></div>`);
  };
}

/* v3.42 นักศึกษา: ใบงานบทที่ 2 ขึ้นไปต้องอ่านเนื้อหาบทก่อน (เซิร์ฟเวอร์ตรวจซ้ำอีกชั้น) */
{
  const _sa = SV.assignments;
  SV.assignments = async (v, args) => {
    try {
      const [acts, qz, asg] = await Promise.all([GET('/api/activities'), GET('/api/quizzes').catch(() => []), GET('/api/assignments')]);
      const cs = S.chapState(acts, qz);
      const blocked = asg.filter(a => { const m = /^(?:ใบงาน|แบบฝึกหัด)บทที่\s*(\d+)(?!\d)/.exec(a.title || ''); const c = m && cs.st[Number(m[1])]; return c && c.needRead && c.rd; })
        .map(a => { const n = Number((/บทที่\s*(\d+)/.exec(a.title) || [])[1]); return { a, n, c: cs.st[n] }; });
      const hit = args && args[0] ? blocked.find(x => x.a.id === Number(args[0])) : null;
      if (hit) { v.innerHTML = `<a href="#/assignments">← งานทั้งหมด</a><div class="card mt center"><h2>📖 อ่านเนื้อหาบทที่ ${hit.n} ก่อน</h2><p>ต้องอ่านเนื้อหาบทที่ ${hit.n} อย่างน้อย 5 นาที แล้วกด “ฉันเรียนรู้เนื้อหานี้แล้ว” จึงจะดูใบงานและส่งงานได้</p><a class="btn" href="#/learn/${hit.c.rd.id}">▶ ไปอ่านเนื้อหาบทที่ ${hit.n}</a></div>`; return; }
      await _sa(v, args);
      if (!blocked.length) return;
      const note = `<div class="note" style="border-left:6px solid #ffc21a">📖 ต้องอ่านเนื้อหาก่อนส่งใบงาน: ${blocked.map(x => `<a href="#/learn/${x.c.rd.id}">${esc(x.a.title)}</a>`).join(' · ')}</div>`;
      v.insertAdjacentHTML('afterbegin', note);
    } catch (e) { return _sa(v, args); }
  };
}

// v3.47 ครู: ตารางสรุปการเข้าเรียนรายคน (มา/สาย/ลา/ขาด) ต่อท้ายหน้า “เช็คชื่อ” เรียงคนที่ขาดมากสุดก่อน
if (typeof TV !== 'undefined' && TV.attendance) {
  const _tatt = TV.attendance;
  TV.attendance = async v => {
    await _tatt(v);
    if (!S.sel) return;
    try {
      const g = await GET('/api/grades?section=' + S.sel);
      const rows = (g.rows || []).slice().sort((a, b) => b.att.absent - a.att.absent || (a.att.pct ?? 101) - (b.att.pct ?? 101) || String(a.code).localeCompare(String(b.code)));
      const total = g.sessions || (rows[0] ? rows[0].att.total : 0), limit = g.grading.riskAttendance;
      const lvl = r => r.att.absent >= 3 || (r.att.pct != null && r.att.pct < 60) ? ['bad', 'ควรติดตาม'] : (r.att.absent >= 1 || (r.att.pct != null && r.att.pct < limit)) ? ['warn', 'เฝ้าระวัง'] : ['ok', 'ปกติ'];
      const body = rows.map(r => { const [c, t] = lvl(r); return `<tr><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td class="n">${r.att.present}</td><td class="n">${r.att.late}</td><td class="n">${r.att.leave}</td><td class="n"><b>${r.att.absent}</b></td><td class="n">${r.att.pct == null ? '–' : f1(r.att.pct) + '%'}</td><td><span class="chip ${c}">${t}</span></td></tr>`; }).join('');
      v.insertAdjacentHTML('beforeend', `<div class="card mt"><h3>สรุปการเข้าเรียนรายคน (เปิดคาบแล้ว ${total} คาบ)</h3>
      <p class="small mute">“ขาด” = ไม่มีบันทึกเช็คชื่อในคาบที่เปิดแล้ว · เรียงคนที่ขาดมากสุดไว้บนสุด · ควรติดตาม = ขาด ≥ 3 คาบ หรือเข้าเรียนต่ำกว่า 60% · เฝ้าระวัง = ขาด 1–2 คาบ หรือต่ำกว่าเกณฑ์เตือน ${limit}% — อาจารย์เป็นผู้ตัดสินใจเสมอ</p>
      ${rows.length ? `<div class="tw"><table><tr><th>รหัส</th><th>ชื่อ</th><th class="n">มา</th><th class="n">สาย</th><th class="n">ลา</th><th class="n">ขาด</th><th class="n">เข้าเรียน</th><th>ระดับ</th></tr>${body}</table></div>` : '<div class="empty">ยังไม่มีนักศึกษาในกลุ่มนี้</div>'}</div>`);
    } catch (e) { /* ไม่กระทบหน้าเช็คชื่อเดิม */ }
  };
}

// v3.48 ระบบขอลา: นักศึกษากรอกข้อมูล เหตุผล แนบหลักฐาน → ครูอนุมัติ/ไม่อนุมัติ (อนุมัติแล้วคาบในช่วงวันลาถูกบันทึกเป็น “ลา”)
{
  const LT = { sick: 'ลาป่วย', personal: 'ลากิจ', other: 'อื่น ๆ' }, LK = { class: 'การเรียน', lab: 'การฝึกปฏิบัติการ', exam: 'การสอบ' };
  const LS = { pending: ['รอพิจารณา', 'warn'], approved: ['อนุมัติแล้ว', 'ok'], rejected: ['ไม่อนุมัติ', 'bad'] };
  const dth = d => { try { return new Date(d + 'T00:00:00').toLocaleDateString('th-TH', { dateStyle: 'medium' }); } catch (e) { return d; } };
  const range = r => r.date_from === r.date_to ? dth(r.date_from) : dth(r.date_from) + ' – ' + dth(r.date_to);
  const fileLinks = r => r.files.map((f, i) => `<a href="${FU(`/api/leaves/${r.id}/file/${i}`)}" target="_blank" rel="noopener">📎 ${esc(f.name)}</a>`).join('<br>');
  if (!STUDENT_TABS.some(t => t[0] === 'leave')) { const i = STUDENT_TABS.findIndex(t => t[0] === 'checkin'); STUDENT_TABS.splice(i + 1, 0, ['leave', '📝 ใบลา']); }
  if (!TEACHER_TABS.some(t => t[0] === 'leaves')) { const i = TEACHER_TABS.findIndex(t => t[0] === 'attendance'); TEACHER_TABS.splice(i + 1, 0, ['leaves', '📝 ใบลา']); }

  SV.leave = async v => {
    const list = await GET('/api/leaves'), last = list[0] || {};
    v.innerHTML = `<h2>📝 ใบลา</h2>
    <div class="card" style="border-left:6px solid #ffc21a"><h3>กติกาการลา</h3>
      <p><b>ขาดเรียน 3 คาบขึ้นไป หรือเข้าเรียนต่ำกว่า 60% จะได้ มส.</b> การลาต้องมี <b>ใบลาพร้อมหลักฐานประกอบ</b> และได้รับอนุมัติจากอาจารย์ผู้สอน</p>
      <ul><li>ลาป่วย: ต้องแนบสำเนาใบรับรองแพทย์</li><li>ลากิจในวันที่มีการสอบ: ต้องมีเหตุผลอันสมควรหรือจำเป็น</li><li>กรอกข้อมูลด้านล่าง แล้วกด <b>“พิมพ์ใบลา”</b> ในรายการใบลาของฉัน ระบบจะสร้างใบลาที่กรอกข้อมูลครบให้ ลงชื่อแล้วถ่ายรูป/สแกนมาแนบ</li></ul>
      <p><a class="btn sec" href="leave-form.pdf" target="_blank" rel="noopener">⬇ แบบฟอร์มเปล่า (PDF)</a></p></div>
    <div class="card"><h3>กรอกข้อมูลการลา</h3>
    <form data-form="leave"><div class="grid g2">
      <div><label>ชื่อ-สกุล</label><input value="${esc(S.me.name)}" disabled></div>
      <div><label>รหัสนักศึกษา</label><input value="${esc(S.me.code || S.me.username || '')}" disabled></div>
      <div><label>สาขาวิชา *</label><input name="major" required maxlength="100" value="${esc(last.major || '')}" placeholder="เช่น วิทยาการคอมพิวเตอร์"></div>
      <div><label>คณะ *</label><input name="faculty" required maxlength="100" value="${esc(last.faculty || '')}" placeholder="เช่น วิทยาศาสตร์และเทคโนโลยี"></div>
      <div><label>ชั้นปีที่ *</label><input name="year_level" required maxlength="2" inputmode="numeric" value="${esc(last.year_level || '')}" placeholder="เช่น 1"></div>
      <div><label>ประเภทการลา *</label><select name="type"><option value="sick">ลาป่วย</option><option value="personal">ลากิจ</option><option value="other">อื่น ๆ</option></select></div>
      <div><label>เบอร์โทรติดต่อ</label><input name="phone" inputmode="tel" placeholder="เช่น 0812345678"></div>
      <div><label>ลาตั้งแต่วันที่ *</label><input name="date_from" type="date" required></div>
      <div><label>ถึงวันที่ *</label><input name="date_to" type="date" required></div></div>
      <label class="mt">ในวันดังกล่าวมี (เลือกได้หลายข้อ)</label>
      <div class="row"><label><input type="checkbox" name="k" value="class"> การเรียน</label> <label><input type="checkbox" name="k" value="lab"> การฝึกปฏิบัติการ</label> <label><input type="checkbox" name="k" value="exam"> การสอบ</label></div>
      <label class="mt">เหตุผลการลา * (อธิบายให้ชัดเจน)</label><textarea name="reason" rows="3" required placeholder="เช่น เป็นไข้หวัดใหญ่ แพทย์ให้พักรักษาตัว 3 วัน"></textarea>
      <label class="mt">หลักฐานที่แนบ (ระบุชื่อเอกสาร เช่น ใบรับรองแพทย์)</label><input name="evidence_note" maxlength="300" placeholder="เช่น ใบรับรองแพทย์ โรงพยาบาล...">
      <label class="mt">ไฟล์หลักฐาน * (ใบลาที่เซ็นแล้ว และใบรับรองแพทย์ถ้าลาป่วย · สูงสุด 3 ไฟล์ ไฟล์ละไม่เกิน 10MB · PDF/รูปภาพ)</label>
      <input type="file" name="files" multiple accept=".pdf,.png,.jpg,.jpeg,.doc,.docx">
      <p class="small mute">ข้อมูลที่ยื่นเป็นความจริงทุกประการ หากพบว่าเป็นเท็จถือเป็นการทุจริต</p>
      <button class="btn mt" type="submit">ส่งใบลา</button></form></div>
    <div class="card"><h3>ใบลาของฉัน</h3>${list.length ? `<div class="tw"><table><tr><th>ส่งเมื่อ</th><th>ประเภท</th><th>วันที่ลา</th><th>เหตุผล</th><th>หลักฐาน</th><th>สถานะ</th><th></th></tr>${list.map(r => `<tr><td>${dt(r.created_at)}</td><td>${LT[r.type] || ''}</td><td>${range(r)}</td><td>${esc(r.reason)}</td><td class="small">${fileLinks(r)}</td><td><span class="chip ${LS[r.status][1]}">${LS[r.status][0]}</span>${r.comment ? `<div class="small mute">${esc(r.comment)}</div>` : ''}</td><td><button class="btn s sec" data-act="leaveprint" data-id="${r.id}">🖨 พิมพ์ใบลา</button></td></tr>`).join('')}</table></div>` : '<div class="empty">ยังไม่มีใบลา</div>'}</div>`;
  };
  const FC = '<span style="display:inline-block;width:1em;height:1em;border:1px solid #000;text-align:center;line-height:1em;font-size:.8em">', ck = on => FC + (on ? '✓' : '&nbsp;') + '</span>';
  const ul = t => `<span style="border-bottom:1px dotted #000;padding:0 .4em">${esc(t || '') || '&emsp;&emsp;&emsp;&emsp;'}</span>`;
  A.leaveprint = el => safe(async () => {
    const r = (await GET('/api/leaves')).find(x => x.id == el.dataset.id); if (!r) throw new Error('ไม่พบใบลา');
    const w = window.open('', '_blank'); if (!w) throw new Error('เบราว์เซอร์บล็อกหน้าต่างใหม่ กรุณาอนุญาต pop-up แล้วลองอีกครั้ง');
    const sub = r.date_from === r.date_to ? dth(r.date_from) : dth(r.date_from) + ' ถึง ' + dth(r.date_to);
    const lines = n => '<div style="border-bottom:1px dotted #000;height:1.9em"></div>'.repeat(n);
    w.document.write(`<!doctype html><html lang="th"><meta charset="utf-8"><title>ใบลา</title><style>@page{size:A4;margin:18mm}body{font:16pt/1.6 'TH Sarabun New','Sarabun',Tahoma,sans-serif;color:#000}h3{text-align:center;margin:0}p{margin:.2em 0}.r{text-align:right}.i{text-indent:2em}.s{margin-top:1.2em;text-align:right}small{font-size:13pt}</style><body>
    <h3>แบบฟอร์มใบลา สำหรับนักศึกษา</h3><h3>มหาวิทยาลัยราชภัฏสงขลา</h3>
    <p class="r">วันที่ ${ul(dth(new Date(r.created_at).toISOString().slice(0, 10)))}</p>
    <p>เรียน อาจารย์ผู้สอนวิชา ${ul('GEN1401 เทคโนโลยีดิจิทัลเพื่อชีวิตวิถีใหม่')}</p>
    <p class="i">ด้วยข้าพเจ้า ${ul(S.me.name)} รหัสนักศึกษา ${ul(S.me.code || S.me.username || '')} สาขาวิชา ${ul(r.major)} คณะ ${ul(r.faculty)} ชั้นปีที่ ${ul(r.year_level)} มีความประสงค์ขออนุญาต ${ck(r.type === 'sick')} ลาป่วย ${ck(r.type === 'personal')} ลากิจ ${ck(r.type === 'other')} อื่น ๆ เนื่องจาก ${ul(r.reason)}</p>
    <p class="i">ข้าพเจ้าจึงขอลาตั้งแต่วันที่ ${ul(sub)} ซึ่งในวันดังกล่าวมี ${ck(r.kinds.includes('class'))} การเรียน ${ck(r.kinds.includes('lab'))} การฝึกปฏิบัติการ ${ck(r.kinds.includes('exam'))} การสอบ รายวิชา ${ul('GEN1401 เทคโนโลยีดิจิทัลเพื่อชีวิตวิถีใหม่')} และเมื่อครบกำหนดแล้วข้าพเจ้าจะมาเรียนตามปกติ</p>
    <p class="i">ข้าพเจ้าขอรับรองว่า ข้อความดังกล่าวข้างต้นเป็นความจริงทุกประการและได้แนบหลักฐานเพื่อประกอบการพิจารณา ดังนี้ ${ul(r.evidence_note || (r.files || []).map(f => f.name).join(', '))}</p>
    <p class="s">ด้วยความเคารพอย่างสูง</p><p class="s" style="margin-top:2em">(ลงชื่อ) ………………………………………… นักศึกษาผู้ยื่นคำร้อง<br>เบอร์โทร ${ul(r.phone)}</p>
    <p style="margin-top:1em"><b>ความเห็นของอาจารย์ที่ปรึกษา</b></p>${lines(2)}<p class="s">(ลงชื่อ) …………………………………………<br>( …………………………………………  )</p>
    <p><b>ความเห็นของอาจารย์ผู้รับผิดชอบรายวิชา</b> ${ul('ผศ.สารภี จุลแก้ว')}</p>${lines(2)}<p class="s">(ลงชื่อ) …………………………………………<br>( …………………………………………  )</p>
    <p><small>***หมายเหตุ หากเป็นการลาป่วย ต้องแนบสำเนาใบรับรองแพทย์<br>หากเป็นการลากิจในวันที่มีการสอบ ต้องมีเหตุผลอันสมควรหรือจำเป็น</small></p>
    <script>onload=()=>setTimeout(()=>print(),400)<\/script></body></html>`);
    w.document.close();
  });
  F.leave = async f => safe(async () => {
    const files = [...(f.files.files || [])];
    if (!files.length) throw new Error('กรุณาแนบหลักฐานอย่างน้อย 1 ไฟล์');
    if (files.length > 3) throw new Error('แนบได้สูงสุด 3 ไฟล์');
    if (files.some(x => x.size > 10 * 1024 * 1024)) throw new Error('มีไฟล์ใหญ่เกิน 10MB');
    toast('กำลังอัปโหลดหลักฐาน…');
    const up = []; for (const x of files) up.push(await uploadFile('/api/leaves/upload-url', x));
    await POST('/api/leaves', { major: f.major.value, faculty: f.faculty.value, year_level: f.year_level.value, evidence_note: f.evidence_note.value, type: f.type.value, date_from: f.date_from.value, date_to: f.date_to.value, phone: f.phone.value, reason: f.reason.value, kinds: [...f.querySelectorAll('input[name=k]:checked')].map(x => x.value), files: up });
    toast('ส่งใบลาแล้ว รออาจารย์พิจารณา'); render();
  });

  TV.leaves = async v => {
    if (!S.sel) { v.innerHTML = noSection(); return; }
    const list = await GET('/api/leaves?section=' + S.sel), wait = list.filter(r => r.status === 'pending').length;
    v.innerHTML = `<div class="row sp"><h2>📝 ใบลา</h2>${secSelect()}</div>
    <p class="small mute">รอพิจารณา ${wait} ใบ · อนุมัติแล้ว คาบที่เปิดเช็คชื่อในช่วงวันลาจะถูกบันทึกเป็น “ลา” (ไม่ทับคาบที่นักศึกษาเช็คชื่อมา/สายแล้ว) · ถ้า <b>ไม่อนุมัติ</b> จะนับเป็น <b>ขาดเรียน</b> · คาบที่เปิดหลังอนุมัติให้กดอนุมัติซ้ำหรือบันทึกลาเองในหน้าห้องเช็คชื่อ</p>
    <div class="card flat">${list.length ? `<div class="tw"><table><tr><th>ส่งเมื่อ</th><th>รหัส</th><th>ชื่อ</th><th>ประเภท</th><th>วันที่ลา</th><th>วันนั้นมี</th><th>เหตุผล</th><th>หลักฐาน</th><th>สถานะ</th><th></th></tr>${list.map(r => `<tr><td>${dt(r.created_at)}</td><td>${esc(r.code)}</td><td>${esc(r.name)}</td><td>${LT[r.type] || ''}</td><td>${range(r)}</td><td class="small">${r.kinds.map(k => LK[k]).join(', ') || '–'}</td><td>${esc(r.reason)}${r.phone ? `<div class="small mute">โทร ${esc(r.phone)}</div>` : ''}</td><td class="small">${fileLinks(r)}</td><td><span class="chip ${LS[r.status][1]}">${LS[r.status][0]}</span>${r.comment ? `<div class="small mute">${esc(r.comment)}</div>` : ''}</td><td class="nowrap">${r.status !== 'approved' ? `<button class="btn s" data-act="leaveok" data-id="${r.id}">อนุมัติ</button> ` : ''}${r.status !== 'rejected' ? `<button class="btn s sec" data-act="leaveno" data-id="${r.id}">ไม่อนุมัติ</button>` : ''}</td></tr>`).join('')}</table></div>` : '<div class="empty">ยังไม่มีใบลาในกลุ่มนี้</div>'}</div>`;
  };
  A.leaveok = el => safe(async () => { const r = await PUT('/api/leaves/' + el.dataset.id, { status: 'approved' }); toast(`อนุมัติแล้ว (บันทึกลา ${r.marked} คาบ)`); render(); });
  A.leaveno = el => safe(async () => { const c = prompt('เหตุผลที่ไม่อนุมัติ (นักศึกษาจะเห็นข้อความนี้)'); if (c === null) return; const r = await PUT('/api/leaves/' + el.dataset.id, { status: 'rejected', comment: c }); toast('ไม่อนุมัติ — นับเป็นขาดเรียน' + (r.unmarked ? ` (ปรับ ${r.unmarked} คาบจาก “ลา” เป็น “ขาด”)` : '')); render(); });
}

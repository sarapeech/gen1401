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
TV.content = async v => {
  if (!S.sel) { v.innerHTML = noSection(); return; }
  const list = await GET('/api/activities?section=' + S.sel); S.acts = list;
  v.innerHTML = `<div class="row sp"><h2>เนื้อหาและกิจกรรมการเรียนรู้</h2><div class="row">${secSelect()}<button class="btn sec" data-act="actpack">📚 นำเข้าเนื้อหา 7 บท + แบบทดสอบ</button><button class="btn" data-act="actform">+ เพิ่มเนื้อหา/กิจกรรม</button></div></div>
  <div class="note">นักศึกษาเข้าดูคลิป เอกสารประกอบการสอน ลิงก์ และเล่นเกมได้ในแท็บ “เรียนรู้” · กิจกรรมที่เลือก “ทุกกลุ่ม” จะแสดงให้ทุกกลุ่มเรียน · เกมและแบบฝึกหัดเป็นการฝึก ไม่นับคะแนนเข้าเกรดโดยอัตโนมัติ (ส่วนแบบทดสอบที่นับคะแนนอยู่ในแท็บแบบทดสอบ)</div>
  <div class="card flat"><div class="tw"><table><tr><th>สัปดาห์</th><th>เนื้อหา/กิจกรรม</th><th>ชนิด</th><th class="n">ทำแล้ว</th><th class="n">คะแนนเกมเฉลี่ย</th><th>สถานะ</th><th></th></tr>
  ${list.map(a => `<tr><td>${a.week || '–'}</td><td><b>${esc(a.title)}</b>${a.section_id ? '' : ' <span class="chip">ทุกกลุ่ม</span>'}<div class="small mute">${esc(a.file_name || a.url || '')}</div></td><td>${ACT[a.type][0]} ${ACT[a.type][1]}</td><td class="n">${a.done}/${a.total}</td><td class="n">${a.avg == null ? '–' : f1(a.avg)}</td><td><span class="chip ${a.published ? 'ok' : ''}">${a.published ? 'เผยแพร่' : 'ฉบับร่าง'}</span></td>
  <td class="nowrap">${a.type === 'reading' ? `<button class="btn sm sec" data-act="actview" data-id="${a.id}">ดูตัวอย่าง</button> ` : ''}<button class="btn sm" data-act="actprog" data-id="${a.id}">ความคืบหน้า</button> <button class="btn sm sec" data-act="actform" data-id="${a.id}">แก้ไข</button> <button class="btn sm bad" data-act="actdel" data-id="${a.id}">ลบ</button></td></tr>`).join('') || '<tr><td colspan="7" class="empty">ยังไม่มีเนื้อหา กด “เพิ่มเนื้อหา/กิจกรรม”</td></tr>'}</table></div></div>`;
};
A.actpack = () => { if (confirm('นำเข้าเนื้อหาบทที่ 1–7 ให้กลุ่มที่เลือก: ลิงก์เอกสาร/สไลด์ + บทเรียนอ่านในเว็บ + บัตรคำ + แบบทดสอบท้ายบท (แบบฝึกหัด ไม่นับคะแนน)\n\nรายการที่มีอยู่แล้วจะถูกอัปเดตเนื้อหาเป็นเวอร์ชันล่าสุด (แบบทดสอบที่มีคนทำแล้วจะไม่ถูกแก้)')) safe(async () => { const r = await POST('/api/activities/import-pack', { section_id: S.sel, refresh: true }); toast(`เพิ่มแล้ว: บทเรียน ${r.reading} · บัตรคำ ${r.cards} · แบบทดสอบ ${r.quizzes} · อัปเดต ${r.updated || 0} รายการ`); render(); }); };
A.actseed = () => { if (confirm('เพิ่มเอกสารประกอบการสอนและสไลด์ 7 บท (เป็นลิงก์ไปยังไฟล์ใน Drive ของรายวิชา) ให้กลุ่มที่เลือก?\nรายการที่มีชื่อซ้ำจะไม่ถูกเพิ่มซ้ำ')) safe(async () => { const r = await POST('/api/activities/seed-gen1401', { section_id: S.sel }); toast(`เพิ่ม ${r.added} รายการ`); render(); }); };
A.actform = el => {
  const a = el.dataset.id ? S.acts.find(x => x.id === Number(el.dataset.id)) : { type: 'video', published: 1 };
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
  <div><label>ชื่อรุ่น Gemini</label><input name="m_gemini" value="${esc(c.models.gemini)}"></div><div><label>ชื่อรุ่น Claude</label><input name="m_anthropic" value="${esc(c.models.anthropic)}"></div></div>
  <div class="small mute">ถ้าผู้ให้บริการเปลี่ยนชื่อรุ่น ให้แก้ช่องชื่อรุ่นให้ตรงกับที่เปิดให้ใช้</div>
  <div class="row mt"><button class="btn" type="submit">บันทึก</button><button class="btn sec" type="button" data-act="aitest">ทดสอบการเชื่อมต่อ</button><span id="aitr" class="small"></span></div></form></div>`;
};
F.aiconf = f => safe(async () => {
  await PUT('/api/ai/settings', { provider: f.provider.value, models: { gemini: f.m_gemini.value, anthropic: f.m_anthropic.value }, keys: { gemini: f.k_gemini.value, anthropic: f.k_anthropic.value } });
  toast('บันทึกการตั้งค่า AI แล้ว'); window.drawAiSettings($('#aiset'));
});
A.aitest = el => safe(async () => { el.disabled = true; $('#aitr').textContent = 'กำลังทดสอบ…'; try { await POST('/api/ai/test'); $('#aitr').innerHTML = '<span class="chip ok">เชื่อมต่อสำเร็จ</span>'; } catch (e) { $('#aitr').innerHTML = `<span class="chip bad">${esc(e.message)}</span>`; } finally { el.disabled = false; } });

/* =================== STUDENT: เรียนรู้ =================== */

/* ===== ภาพประกอบ (SVG วาดเอง ตัวละครต้นฉบับ "น้องดิจิ") ===== */
function mascot(mood) {
  const eyes = mood === 'party' ? '<path d="M0-9l2.6 6 6.4.6-4.8 4.3 1.5 6.3L0 4.8l-5.7 3.4 1.5-6.3-4.8-4.3 6.4-.6z" fill="#ffd23f" transform="translate(43 56)"/><path d="M0-9l2.6 6 6.4.6-4.8 4.3 1.5 6.3L0 4.8l-5.7 3.4 1.5-6.3-4.8-4.3 6.4-.6z" fill="#ffd23f" transform="translate(77 56)"/>'
    : mood === 'cheer' ? '<path d="M36 60q7-10 14 0M70 60q7-10 14 0" stroke="#5ef0ff" stroke-width="4" fill="none" stroke-linecap="round"/>'
    : '<circle cx="43" cy="57" r="6" fill="#5ef0ff"/><circle cx="77" cy="57" r="6" fill="#5ef0ff"/><circle cx="45" cy="55" r="2" fill="#fff"/><circle cx="79" cy="55" r="2" fill="#fff"/>';
  return `<svg class="mascot" viewBox="0 0 120 130" role="img" aria-label="น้องดิจิ มาสคอตประจำวิชา"><line x1="60" y1="14" x2="60" y2="28" stroke="#2b1d0a" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="12" r="7" fill="#e8620f" stroke="#2b1d0a" stroke-width="3"/><rect x="18" y="28" width="84" height="66" rx="22" fill="#fff" stroke="#2b1d0a" stroke-width="4"/><rect x="28" y="38" width="64" height="44" rx="14" fill="#1e2a44"/>${eyes}<path d="M50 72q10 9 20 0" stroke="#5ef0ff" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="31" cy="76" r="4" fill="#ff9aa8" opacity=".9"/><circle cx="89" cy="76" r="4" fill="#ff9aa8" opacity=".9"/><rect x="30" y="98" width="60" height="26" rx="12" fill="#e8620f" stroke="#2b1d0a" stroke-width="4"/><circle cx="60" cy="111" r="6" fill="#ffd23f" stroke="#2b1d0a" stroke-width="3"/><path class="wave" d="M102 104q14-4 12-22" stroke="#2b1d0a" stroke-width="5" fill="none" stroke-linecap="round"/><circle class="wave" cx="113" cy="80" r="6" fill="#fff" stroke="#2b1d0a" stroke-width="3"/><path d="M18 104q-12-4-10-18" stroke="#2b1d0a" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`;
}
const CHART = [
  '<rect x="26" y="12" width="28" height="52" rx="7" fill="#fff" stroke="#2b1d0a" stroke-width="3.5"/><rect x="31" y="20" width="18" height="30" rx="3" fill="#5ef0ff"/><circle cx="40" cy="57" r="2.5" fill="#2b1d0a"/><path d="M58 22q8 6 0 14M64 16q14 12 0 26" stroke="#e8620f" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
  '<rect x="14" y="18" width="52" height="34" rx="5" fill="#fff" stroke="#2b1d0a" stroke-width="3.5"/><rect x="20" y="24" width="40" height="22" rx="2" fill="#5ef0ff"/><path d="M8 58h64l-6 8H14z" fill="#ffd23f" stroke="#2b1d0a" stroke-width="3.5" stroke-linejoin="round"/><circle cx="40" cy="35" r="6" fill="#e8620f"/>',
  '<rect x="10" y="20" width="60" height="40" rx="9" fill="#fff" stroke="#2b1d0a" stroke-width="3.5"/><path d="M34 31l16 9-16 9z" fill="#e8620f" stroke="#2b1d0a" stroke-width="3" stroke-linejoin="round"/><path d="M62 10l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffd23f" stroke="#2b1d0a" stroke-width="2"/>',
  '<path d="M40 8l26 9v20c0 16-11 26-26 32C25 63 14 53 14 37V17z" fill="#fff" stroke="#2b1d0a" stroke-width="3.5" stroke-linejoin="round"/><rect x="29" y="34" width="22" height="18" rx="4" fill="#ffd23f" stroke="#2b1d0a" stroke-width="3"/><path d="M33 34v-5a7 7 0 0114 0v5" stroke="#2b1d0a" stroke-width="3.5" fill="none"/><circle cx="40" cy="43" r="2.5" fill="#2b1d0a"/>',
  '<path d="M40 12v50M22 62h36" stroke="#2b1d0a" stroke-width="4" stroke-linecap="round"/><path d="M14 26h52" stroke="#2b1d0a" stroke-width="4" stroke-linecap="round"/><path d="M14 26l-7 18h14zM66 26l-7 18h14z" fill="#fff" stroke="#2b1d0a" stroke-width="3" stroke-linejoin="round"/><path d="M7 44q7 8 14 0M59 44q7 8 14 0" fill="#ffd23f" stroke="#2b1d0a" stroke-width="3"/><circle cx="40" cy="12" r="5" fill="#e8620f" stroke="#2b1d0a" stroke-width="3"/>',
  '<path d="M18 10h34l10 10v46H18z" fill="#fff" stroke="#2b1d0a" stroke-width="3.5" stroke-linejoin="round"/><path d="M26 28h28M26 38h28M26 48h16" stroke="#9aa3b5" stroke-width="3.5" stroke-linecap="round"/><circle cx="54" cy="56" r="10" fill="#e8620f" stroke="#2b1d0a" stroke-width="3"/><path d="M49 56l4 4 7-8" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  '<path d="M40 66S10 48 10 30a15 15 0 0130-6 15 15 0 0130 6c0 18-30 36-30 36z" fill="#ff9aa8" stroke="#2b1d0a" stroke-width="3.5" stroke-linejoin="round"/><path d="M14 40h14l5-10 8 18 5-8h22" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
];
const TILE = ['#ffe3b8', '#d6f1ff', '#ffe0ec', '#dcf5df', '#fff0b8', '#e6dcff', '#ffd9d0'];
function chapArt(n, size) { const i = ((Number(n) || 1) - 1) % 7; return `<svg class="chart" width="${size || 64}" height="${size || 64}" viewBox="0 0 80 80" aria-hidden="true"><rect width="80" height="80" rx="20" fill="${TILE[i]}"/>${CHART[i]}</svg>`; }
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
    const steps = items.map(a => `<a class="mstep ${isDone(a) ? 'ok' : ''}" href="#/learn/${a.id}"><span class="ico">${isDone(a) ? '✅' : ACT[a.type][0]}</span><span class="grow">${a.type === 'reading' ? 'อ่านบทเรียน' : a.type === 'flash' ? 'ทบทวนบัตรคำ' : esc(a.title.replace(/^บทที่\s*\d+\s*[^—]*—\s*/, '').replace(/^[🗂📖]\s*/, ''))}<span class="small mute"> · ${ACT[a.type][1]}${a.progress && a.progress.best != null ? ' · ' + a.progress.best + '%' : ''}</span></span></a>`).join('') + (n ? '<a class="mstep" href="#/quizzes"><span class="ico">📝</span><span class="grow">ทำแบบทดสอบท้ายบท<span class="small mute"> · ไปที่แท็บแบบทดสอบ</span></span></a>' : '');
    return `<div class="mission ${full ? 'done' : ''}" data-n="${n}"><div class="mhead"><div class="mnum">${n ? n : '★'}</div>${n ? chapArt(n, 56) : ''}<div class="grow"><h3>${n ? 'ภารกิจที่ ' + n + ' · ' : ''}${esc(title)}</h3><div class="bar"><i style="width:${pct(cd, cc.length)}%"></i></div><span class="small mute">${cd}/${cc.length} ขั้น ${full ? '· สำเร็จแล้ว 🎉' : ''}</span></div></div><div class="msteps">${steps}</div></div>`;
  }).join('');
  const left = totalCore - done, mood = totalCore && !left ? 'party' : done ? 'cheer' : 'hi';
  const say = !done ? `สวัสดีจ้า! เริ่มจาก ${firstOpen ? 'ภารกิจที่ ' + firstOpen : 'ภารกิจแรก'} กันเลย` : !left ? 'สุดยอด! ผ่านครบทุกภารกิจแล้ว 🎉' : `เก่งมาก! อีก ${left} ขั้นก็ครบแล้ว สู้ๆ นะ`;
  v.innerHTML = `<div class="hero"><div class="hmas">${mascot(mood)}</div><div class="grow"><h2>เส้นทางการเรียนรู้</h2><p>ทำภารกิจทีละบท: อ่าน → ทบทวน → ทดสอบ</p><div class="bubble">${esc(say)}</div></div><div class="hstats"><div><b>${xp}</b><span>XP</span></div><div><b>${level}</b><span>เลเวล</span></div><div><b>${done}/${totalCore}</b><span>ขั้นที่ผ่าน</span></div></div></div>
  <div class="bar big" style="margin-bottom:1rem"><i style="width:${pct(done, totalCore)}%"></i></div>
  ${firstOpen ? `<p class="mute">ภารกิจถัดไปของคุณ: <b>ภารกิจที่ ${firstOpen}</b></p>` : ''}
  ${cards || '<div class="card empty">อาจารย์ยังไม่ได้เพิ่มเนื้อหา</div>'}`;
};
async function learnItem(v, a) {
  if (!a) { v.innerHTML = '<div class="err">ไม่พบรายการ</div>'; return; }
  const prog = a.progress;
  v.innerHTML = `<a href="#/learn">← เรียนรู้ทั้งหมด</a><div class="card mt"><div class="row sp"><h2>${ACT[a.type][0]} ${esc(a.title)}</h2>${prog && prog.done ? '<span class="chip ok">✓ ทำแล้ว</span>' : ''}</div>${a.description ? `<p>${nl2br(a.description)}</p>` : ''}
  <div id="lbody">${GAMES.includes(a.type) ? '' : viewer(a)}</div></div>`;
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

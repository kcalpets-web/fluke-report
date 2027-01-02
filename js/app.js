(function () {
  'use strict';
  const VER = '1.9.0', KEY = 'fr_v1', PREV = 'fr_prev', C = Core, $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'], DOW = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัส', 'ศุกร์', 'เสาร์'];
  const today = () => C.iso(new Date()), dow = d => C.parse(d).getDay();
  const dm = d => Number(d.slice(8)) + ' ' + MON[+d.slice(5, 7) - 1], dmy = d => dm(d) + ' ' + (+d.slice(2, 4) + 43) % 100, mName = m => MON[+m.slice(5) - 1] + ' ' + (+m.slice(2, 4) + 43) % 100;
  const hm = t => t ? Number(t.split(':')[0]) + ':' + t.split(':')[1] : 'ใส่เวลา';

  let st = null, broken = false;
  try { const raw = localStorage.getItem(KEY); if (raw) { st = C.restore(JSON.parse(raw)); broken = !st; } } catch (e) { broken = true; }
  if (broken) try { localStorage.setItem(PREV + '_broken', localStorage.getItem(KEY)); } catch (e) { /* ไม่มีที่เก็บ */ }
  if (!st) st = C.fresh(today());
  let tab = 4, scope = 'today', date = today(), month = C.ym(date), showInc = false, q = '', dayWas = today();

  const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2800); };
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); return true; } catch (e) { toast('บันทึกไม่สำเร็จ พื้นที่ในเครื่องเต็มหรือถูกปิด'); return false; } }
  const D = () => st.days[date] = st.days[date] || C.emptyDay();
  const box = s => (s || scope) === 'tmr' ? D().tmr : D();
  const forDate = () => scope === 'tmr' ? C.add(date, 1) : date;
  const mem = id => st.members.find(m => m.id === id);
  const pkgOf = id => { for (const m of st.members) for (const p of m.pkgs) if (p.id === id) return p; return null; };
  const done = msg => { save(); close(); render(); if (msg) toast(msg); };

  // ---------- หน้าจอ ----------
  const NAV = [['งานวันนี้', '<path d="M8 6h12M8 12h12M8 18h12M3.500 6l.800.800L6 5M3.500 12l.800.800L6 11M3.500 18l.800.800L6 17"/>'], ['ส่ง', '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>'], ['ภาพรวม', '<path d="M4 20V11M10 20V4M16 20v-7M21 20H3"/>'], ['เมมเบอร์', '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 5a3.500 3.500 0 010 6.500M18 14.500c2.200.800 3.500 2.700 3.500 5.500"/>'], ['หน้าแรก', '<path d="M3 11l9-8 9 8M5.500 9.500V20h13V9.500M10 20v-6h4v6"/>']];
  const pick = () => `<div class="pill">${dm(date)}<input type="date" id="date" aria-label="เลือกวันที่" value="${date}" max="${today()}"></div>`;
  const head = (t, s, r) => { $('#hd').innerHTML = `<div><h1>${t}</h1><p>${s}</p></div>${r || ''}`; };
  function render() {
    const y = $('#view').scrollTop;
    $('#nav').innerHTML = [4, 0, 1, 2, 3].map(i => [NAV[i], i]).map(([n, i]) => `<button data-a="tab" data-v="${i}" class="${i === tab ? 'on' : ''}"${i === tab ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${n[1]}</svg>${n[0]}</button>`).join('');
    const ph = Scene.phase(new Date().getHours()), home = tab === 4;
    $('#app').className = home ? 'home ' + ph : ''; $('#hd').hidden = home;
    const top = home ? Scene.P[ph].sky[0] : '#f4f6f3'; document.body.style.background = top; $('meta[name=theme-color]').content = top;
    $('#view').innerHTML = [vDay, vSend, vSum, vMem, vHome][tab](); $('#view').scrollTop = y;
  }

  const IC = {
    water: '<path d="M12 3s6.500 7 6.500 11.500a6.500 6.500 0 01-13 0C5.500 10 12 3 12 3z"/><path d="M9 15a3 3 0 003 3"/>', gym: '<path d="M3 9v6M6 6.500v11M18 6.500v11M21 9v6M6 12h12"/>',
    body: '<circle cx="12" cy="4.500" r="2"/><path d="M4 9.500l8-1.500 8 1.500M12 8v6l-4 7M12 14l4 7"/>', book: '<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>',
    moon: '<path d="M20 14.500A8.500 8.500 0 119.500 4a7 7 0 0010.500 10.500z"/>', food: '<path d="M12 8c-3-3-8-1-8 5 0 4 3 8 5 8 1 0 2-1 3-1s2 1 3 1c2 0 5-4 5-8 0-6-5-8-8-5zM12 8c0-3 1-5 4-5"/>', heart: '<path d="M12 20S3.500 15 3.500 9A4.500 4.500 0 0112 7a4.500 4.500 0 018.500 2c0 6-8.500 11-8.500 11z"/>', star: '<path d="M12 3.500l2.600 5.500 6 .800-4.400 4.200 1.100 6L12 17l-5.300 3 1.100-6-4.400-4.200 6-.800z"/>'
  };
  const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k] || IC.star}</svg>`;
  function vHome() {
    const now = new Date(), T = today(), ph = Scene.phase(now.getHours()), o = C.overview(st, C.ym(T), T), sh = C.shiftOf(st, T), x = C.day(st, T), ag = C.agenda(st, T), k = C.streak(st, T), log = st.hlog[T] || [];
    const hi = { dawn: 'อรุณสวัสดิ์', day: 'สวัสดีครับ', dusk: 'เย็นแล้ว อีกนิดเดียว', night: 'พักผ่อนได้แล้ว' }, clock = C.pad(now.getHours()) + ':' + C.pad(now.getMinutes()), nx = ag.list.findIndex(a => a.time && a.time >= clock);
    const off = x.off || sh.off, greet = ph === 'night' && nx >= 0 ? (now.getHours() < 5 ? hi.dawn : hi.dusk) : hi[ph], from = Math.max(0, Math.min(nx < 0 ? (ag.list.some(a => a.time) ? 99 : 0) : nx - 1, ag.list.length - 4)), show = ag.list.slice(from, from + 4), climb = o.con.target ? Math.min(100, o.con.pct) : 0, done = st.habits.filter(h => log.includes(h.id)).length;
    return `<section class="hero" style="color:${Scene.P[ph].ink}">${Scene.draw(ph, climb)}<div class="hi"><p>${DOW[dow(T)]} ${dm(T)}</p><h1>${greet}</h1><p>${x.off ? 'ลา/หยุด' : sh.off ? esc(sh.text) : sh.text ? 'กะ ' + esc(sh.text) : ''}</p></div></section><div class="hb">` +
      (!st.members.length && !Object.keys(st.days).length && !Object.keys(st.months).length ? startCard() : '') +
      `<button class="box climb" data-a="${o.con.target ? 'tab' : 'bg0'}" data-v="2"><span class="row"><span><b>${o.con.target ? (o.con.rem ? 'ปีนถึง ' + Math.round(climb) + '% ของเดือนนี้' : 'ถึงยอดเขาแล้ว ครบเป้าเดือนนี้') : 'ตั้งเป้าชั่วโมงสอน แล้วเริ่มปีน'}</b><br><span class="mut">${o.con.target ? 'สอนแล้ว ' + C.fmt(o.con.done) + ' จาก ' + (o.con.est ? '~' : '') + C.fmt(o.con.target) + ' ชม.' + (o.con.rem && o.work ? ' · วันละ ' + C.fmt(Math.ceil(o.con.rem / o.work * 10) / 10) : '') : 'สอนแล้ว ' + C.fmt(o.con.done) + ' ชม. · ยังไม่ได้ใส่ Con BG'}</span></span><span class="go" aria-hidden="true">›</span></span></button>` +
      `<h2>ตารางวันนี้ <span>${ag.list.length ? ag.list.length + ' รายการ' + (ag.plan ? ' · ตามแผน' : '') : ''}</span></h2><div class="box ag">${show.map((a, i) => `<div class="ar${from + i === nx ? ' nx' : a.time && a.time < clock ? ' ps' : ''}"><b>${hm(a.time)}</b><span>${esc(a.name)}</span><i>${from + i === nx ? 'ถัดไป' : a.tag}</i></div>`).join('') || `<p class="mut" style="padding:4px 0 8px">${off ? 'พักให้เต็มที่ครับ' : 'ยังไม่มีนัดที่จดไว้'}</p>`}${ag.list.length > show.length ? `<p class="mut">ทั้งหมด ${ag.list.length} รายการ</p>` : ''}<button class="btn pri" data-a="tab" data-v="0">${ag.list.length && !ag.plan ? 'แก้งานวันนี้' : 'บันทึกงานวันนี้'}</button><button class="btn" data-a="cal">ตารางทั้งเดือน</button></div>` +
      homeNews(T, o) +
      `<h2>นิสัยประจำวัน <span>${done}/${st.habits.length}${k ? ' · ต่อเนื่อง ' + k + ' วัน' : ''}</span></h2><div class="hs">${st.habits.map((h, i) => { const on = log.includes(h.id), s = C.streak(st, T, h.id); return `<button class="h h${i % 5}${on ? ' on' : ''}" data-a="habit" data-v="${h.id}" aria-pressed="${on}"><span class="row">${icon(h.ic)}<span class="ck2" aria-hidden="true">${on ? '✓' : ''}</span></span><b>${esc(h.name)}</b><span class="wk" aria-hidden="true">${[6, 5, 4, 3, 2, 1, 0].map(d => `<i class="${(st.hlog[C.add(T, -d)] || []).includes(h.id) ? 'f' : ''}"></i>`).join('')}</span><small>${s ? 'ต่อเนื่อง ' + s + ' วัน' : 'เริ่มวันนี้'}</small></button>`; }).join('')}<button class="h add" data-a="habits">แก้รายการ</button></div>` +
      `<h2>เป้าหมายเดือนนี้</h2><button class="box row" data-a="tab" data-v="2" style="display:flex">${jar(o.sold.pct, ph)}<span style="flex:1"><b>ยอดขาย ${o.sold.target ? Math.round(o.sold.pct) + '%' : ''}</b><br><span class="mut">฿${C.fmt(o.sold.done)}${o.sold.target ? ' จาก ' + C.fmt(o.sold.target) : ''}</span><br><b style="display:block;margin-top:10px">คลาส ${C.fmt(o.cls.done)}${o.cls.target ? '/' + C.fmt(o.cls.target) : ''}</b><span class="dots">${Array.from({ length: Math.min(40, Math.max(o.cls.target, o.cls.done)) }, (_, i) => `<i class="${i < o.cls.done ? 'f' : ''}"></i>`).join('')}</span></span></button></div>`;
  }
  const promoOff = p => p.pct ? 'ลด ' + p.pct + '%' : p.off ? 'ลด ฿' + C.fmt(p.off) : '';
  const promoHrs = p => !p.min && !p.max ? '' : p.min === p.max ? p.min + ' ครั้ง' : p.max ? p.min + '–' + p.max + ' ครั้ง' : p.min + ' ครั้งขึ้นไป';
  const range = p => p.from === p.to ? dm(p.from) : C.ym(p.from) === C.ym(p.to) ? +p.from.slice(8) + '–' + dm(p.to) : dm(p.from) + ' – ' + dm(p.to);
  const bdText = s => Number(s.slice(3)) + ' ' + MON[+s.slice(0, 2) - 1];
  function homeNews(T, o) {
    const on = C.promosOn(st, T).filter(p => !p.con), L = [], hot = on.filter(p => C.diff(p.from, p.to) < 20), next = st.promos.filter(p => p.from > T).sort((a, b) => a.from.localeCompare(b.from))[0], rw = C.promosOn(st, T).find(p => p.con);
    for (let i = 0; i <= 7; i++) for (const m of C.bdayOn(st, C.add(T, i))) L.push(`<button class="box" data-a="mem" data-v="${m.id}"><span class="row"><span>🎂 <b>${esc(m.name)}</b></span><span class="tag ${i ? 'g' : 'w'}">${i ? 'อีก ' + i + ' วัน' : 'วันเกิดวันนี้'}</span></span></button>`);
    if (on.length || next) L.push(`<button class="box" data-a="promos"><span class="row"><b>โปรที่ใช้ได้วันนี้ ${on.length} รายการ</b><span class="go" aria-hidden="true">›</span></span>${hot.map(p => `<span class="mut" style="display:block">${esc(p.name)} ${promoOff(p)} · ${p.to === T ? 'วันสุดท้าย' : 'ถึง ' + dm(p.to)}</span>`).join('')}${next ? `<span class="mut" style="display:block">ถัดไป ${range(next)} · ${esc(next.name)} ${promoOff(next)}${C.isOff(st, next.from) ? ' (เริ่มตรงวันหยุดคุณ)' : ''}</span>` : ''}</button>`);
    if (rw) { const d = Math.max(0, rw.con - o.con.done); L.push(`<button class="box" data-a="promos"><span class="row"><b>รางวัล: ${esc(rw.gift || rw.name)}</b><span class="mut">${C.fmt(o.con.done)}/${rw.con} ชม.</span></span><span class="m" style="display:block"><i style="width:${Math.min(100, o.con.done / rw.con * 100)}%"></i></span><span class="mut">${d ? 'สอนอีก ' + C.fmt(d) + ' ชม.' : 'ได้รางวัลแล้ว'}</span></button>`); }
    return L.length ? '<h2>ข่าววันนี้</h2>' + L.join('') : '';
  }
  function jar(pct, ph) {
    const p = Math.max(0, Math.min(100, pct || 0)), y = 96 - p * .7, g = ph === 'night';
    return `<svg viewBox="0 0 84 104" width="84" height="104" aria-hidden="true" style="flex:none;margin-right:8px"><defs><clipPath id="jr"><path d="M20 20h44c10 4 13 10 13 18v48c0 8-5 12-12 12H19C12 98 7 94 7 86V38c0-8 3-14 13-18z"/></clipPath></defs><g clip-path="url(#jr)"><path fill="${g ? '#2b3a70' : '#eef4f1'}" d="M0 0h84v104H0z"/>${p ? `<path fill="#f2b84b" d="M0 ${y}q10.500-5 21 0t21 0 21 0 21 0V104H0z"/><path fill="#e09a2c" opacity=".55" d="M0 ${y + 8}q10.500 5 21 0t21 0 21 0 21 0V104H0z"/>` : ''}</g><path d="M20 20h44c10 4 13 10 13 18v48c0 8-5 12-12 12H19C12 98 7 94 7 86V38c0-8 3-14 13-18z" fill="none" stroke="${g ? '#93a3dc' : '#9db3a9'}" stroke-width="2.500"/><rect x="17" y="8" width="50" height="12" rx="4" fill="${g ? '#6f80bf' : '#17654f'}"/><path d="M16 40v34" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/></svg>`;
  }

  function vDay() {
    const x = C.day(st, date), sh = C.shiftOf(st, date), b = scope === 'tmr' ? x.tmr : x, isT = scope === 'today';
    head(date === today() ? 'วันนี้ทำอะไรบ้าง' : 'บันทึก ' + dm(date), DOW[dow(date)] + ' ' + dm(date) + (x.off ? ' · ลา/หยุด' : sh.text ? ' · ' + esc(sh.text) : ''), pick());
    const usedM = new Set(b.pt.map(p => p.mid).filter(Boolean)), rest = st.members.filter(m => !usedM.has(m.id));
    const fd = dow(forDate()); rest.sort((a, c) => (c.usual && c.usual[fd] ? 1 : 0) - (a.usual && a.usual[fd] ? 1 : 0));
    const prev = C.planned(st, date), canPull = isT && !b.pt.length && !b.cls.length && prev.pt.length + prev.cls.length;
    const usedC = new Set(b.cls.map(c => c.type)), sug = Object.fromEntries(C.clsPlan(st, forDate()).map(c => [c.type, c.time || '?'])), clsLeft = st.cfg.classes.map(c => c.type).filter(c => !usedC.has(c)).sort((a, c) => (sug[c] ? 1 : 0) - (sug[a] ? 1 : 0));
    return (!st.members.length && !Object.keys(st.days).length ? startCard() : '') +
      `<div class="tabs"><button data-a="scope" data-v="today" class="${isT ? 'on' : ''}">${date === today() ? 'วันนี้' : dm(date)}</button><button data-a="scope" data-v="tmr" class="${isT ? '' : 'on'}">${date === today() ? 'นัดพรุ่งนี้' : 'นัด ' + dm(C.add(date, 1))} (${x.tmr.pt.length})</button></div>` +
      (canPull ? `<button class="box" style="margin-top:10px" data-a="pull"><span class="row"><span>ตามแผนวันนี้มี ${canPull} รายการ</span><b class="lk">นำมาใส่</b></span></button>` : '') +
      `<h2>${isT ? 'สอนใคร' : 'นัดใครไว้'} <span>แตะชื่อเพื่อใส่ประเภทและเวลา</span></h2><div class="chips">${b.pt.slice().sort(C.byTime).map(p => `<button class="c on${p.time ? '' : ' no'}" data-a="pt" data-v="${p.id}">${esc(p.name)}<i>${p.kind} ${hm(p.time)}</i></button>`).join('')}${rest.map(m => `<button class="c" data-a="ptnew" data-v="${m.id}">${esc(m.name)}</button>`).join('')}<button class="c add" data-a="name">+ เพิ่มชื่อ</button></div>` +
      `<h2>คลาส</h2><div class="chips">${b.cls.slice().sort(C.byTime).map(c => `<button class="c on${c.time ? '' : ' no'}" data-a="cls" data-v="${c.id}">${esc(c.type)}<i>${hm(c.time)}</i></button>`).join('')}${clsLeft.map(c => `<button class="c" data-a="clsnew" data-v="${esc(c)}">${esc(c)}${sug[c] ? `<i class="mut">${sug[c] === '?' ? 'ตามตาราง' : hm(sug[c])}</i>` : ''}</button>`).join('')}<button class="c add" data-a="clsadd">+ คลาสใหม่</button></div>` +
      (isT ? `<h2>Body First / Body Start <span>แตะเพื่อเพิ่ม</span></h2><div class="st">${[['bf', 0, 'BF1'], ['bf', 1, 'BF2'], ['bf', 2, 'BF3'], ['bs', 0, 'BS1'], ['bs', 1, 'BS2']].map(([k, i, l]) => `<div class="${x[k][i] ? 'on' : ''}"><button class="up" data-a="bump" data-v="${k},${i},1" aria-label="เพิ่ม ${l}"><small>${l}</small><b>${x[k][i]}</b></button>${x[k][i] ? `<button class="dn" data-a="bump" data-v="${k},${i},-1" aria-label="ลด ${l}">−</button>` : ''}</div>`).join('')}</div>` +
        `<h2>ยอดขาย</h2>${x.sold.map(s => `<button class="box" data-a="sale" data-v="${s.id}"><span class="row"><span><b>${esc(s.name)}</b><br><span class="mut">${esc(s.tier)} ${s.hrs} ครั้ง${s.promo ? ' · ' + esc(s.promo) : ''}</span></span><b style="font-size:17px">฿${C.fmt(s.final)}</b></span></button>`).join('')}<button class="c add wide" data-a="sale" data-v="">+ เพิ่มยอดขาย</button><button class="btn pri" style="margin-top:16px" data-a="tab" data-v="1">ตรวจแล้วไปหน้าส่ง</button>` : '<button class="btn pri" style="margin-top:18px" data-a="tab" data-v="1">ตรวจแล้วไปหน้าส่ง</button>');
  }
  const poHere = () => { try { return !!localStorage.getItem('po_clients'); } catch (e) { return false; } };
  const startCard = () => `<div class="box" style="margin-bottom:12px"><b>เริ่มจากข้อมูลเดิม</b><p class="mut" style="margin-top:3px">${poHere() ? 'เจอข้อมูล Pixel Office ในเครื่องนี้ ดึงมาใช้ได้เลย ข้อมูลเดิมไม่หาย' : 'ใน Pixel Office ไปที่ ตั้งค่า → ข้อมูล → สำรองทั้งหมด แล้วเลือกไฟล์นั้นที่นี่'}</p>${poHere() ? '<button class="btn pri" data-a="pohere">ดึงจาก Pixel Office</button>' : ''}<button class="btn${poHere() ? '' : ' pri'}" data-a="file">เลือกไฟล์ข้อมูล</button></div>`;

  function vSend() {
    head('ส่งรายงาน', 'ฟอร์ม Fluke · ยอด MTD คิดให้อัตโนมัติ', pick());
    const w = C.check(st, date), f = C.fluke(st, date), x = C.day(st, date), at = x.sentAt && new Date(x.sentAt);
    const changed = x.sentText && x.sentText !== f;
    return (changed ? '<div class="box warn">มีการแก้หลังส่งไปแล้ว ควรส่งใหม่</div>' : at ? `<div class="box row" style="margin-bottom:8px"><span>ส่งแล้ว${x.sentText ? ' ' + dm(C.iso(at)) + ' ' + C.pad(at.getHours()) + ':' + C.pad(at.getMinutes()) : ''}</span><button class="lk" style="min-height:30px" data-a="unsent">ยังไม่ได้ส่ง</button></div>` : !w.length ? '<div class="box row" style="margin-bottom:8px"><span>ข้อมูลครบแล้ว</span><span class="tag g">✓ พร้อมส่ง</span></div>' : '') +
      w.map(i => `<button class="box warn" data-a="fix" data-v="${i.k}"><span class="row"><span>! ${i.t}</span><b>แก้</b></span></button>`).join('') +
      `<div class="box" style="padding:13px 16px"><pre id="form">${esc(f)}</pre></div><button class="btn line" data-a="share">แชร์เข้า LINE</button><button class="btn" data-a="copy">คัดลอกข้อความ</button>`;
  }

  function vSum() {
    const T = today(), o = C.overview(st, month, T), inc = C.income(st, month, T), pd = o.cur ? C.pending(st, T) : [], m = st.months[month] || {};
    head('ภาพรวม ' + MON[+month.slice(5) - 1], o.cur ? 'วันที่ ' + o.dayNo + ' จาก ' + o.N : 'ทั้งเดือน', `<div class="pill">${mName(month)}<input type="month" id="month" aria-label="เลือกเดือน" value="${month}" max="${C.ym(T)}"></div>`);
    const gap = Math.round(o.con.gap), tag = !o.con.target ? '' : !o.con.rem ? '<span class="tag g">✓ ครบเป้า</span>' : !o.cur ? '<span class="tag w">! ขาด ' + C.fmt(o.con.rem) + ' ชม.</span>' : gap < 0 ? `<span class="tag w">! ช้ากว่าแผน ${-gap} ชม.</span>` : `<span class="tag g">✓ ${gap ? 'เร็วกว่าแผน ' + gap + ' ชม.' : 'ตามแผน'}</span>`;
    const meter = (n, g, txt, extra) => `<div style="margin-top:9px"><div class="row"><b>${n}</b><span class="mut">${txt}</span></div>${g.target ? `<div class="m"><i style="width:${Math.min(100, g.pct)}%"></i>${o.cur ? `<u style="left:${o.dayNo / o.N * 100}%"></u>` : ''}</div><div class="mut">${Math.round(g.pct)}% · ${extra}</div>` : '<div class="mut">ยังไม่ได้ตั้งเป้า</div>'}</div>`;
    return `<div class="box"><div class="row"><b>ชั่วโมงสอนสะสม (Con)</b>${tag}</div>${chart(o)}</div>` +
      `<div class="box">${meter('ยอดขาย', o.sold, '฿' + C.fmt(o.sold.done) + (o.sold.target ? ' / ' + C.fmt(o.sold.target) : ''), !o.sold.rem ? 'ครบเป้าแล้ว' : !o.cur ? 'ไม่ครบเป้า' : (o.sold.gap >= 0 ? 'เร็วกว่าแผน' : 'ช้ากว่าแผน') + ' (ขีดดำ = แผนถึงวันนี้)')}${meter('คลาส', o.cls, C.fmt(o.cls.done) + (o.cls.target ? ' / ' + C.fmt(o.cls.target) : ''), o.cls.rem ? 'ขาดอีก ' + C.fmt(o.cls.rem) + ' คลาส' : 'ครบแล้ว')}<button class="lk" style="padding:0;margin-top:4px" data-a="bg">ตั้ง BG และเป้าของเดือน</button></div>` +
      `<button class="box" data-a="inc" aria-expanded="${showInc}"><span class="row"><span><span class="mut">รายได้โดยประมาณ</span><br><b class="big">${showInc ? '฿' + C.fmt(Math.round(inc.total)) : '••••••'}</b></span><span class="mut" style="text-align:right">${showInc ? 'สอน ' + C.fmt(Math.round(inc.teach)) + '<br>ค่าคอม ' + (inc.est ? '~' : '') + C.fmt(Math.round(inc.comm)) + (inc.cls ? '<br>คลาส ' + C.fmt(inc.cls) : '') : 'แตะเพื่อดู'}</span></span>${showInc && inc.est ? '<span class="mut" style="display:block">ค่าคอมประมาณจาก Sold · ใส่ยอดจริงได้ที่ ตั้ง BG → ยอดยกมา</span>' : ''}${showInc && inc.pending ? `<span class="mut">ถ้าคลาสไม่ครบตอนสิ้นเดือน จะถูกหัก ฿${C.fmt(inc.pending)} (ยังไม่รวม)</span>` : ''}</button>` +
      (inc.noRate ? '<button class="box warn" style="margin-top:8px" data-a="paste"><span class="row"><span>! ยังไม่มีเรตค่าสอน รายได้จึงยังไม่ขึ้น</span><b>วางข้อมูล</b></span></button>' : '') +
      (o.cur && !Object.values(st.cfg.week).some(w => w.off) ? '<button class="box warn" style="margin-top:8px" data-a="set"><span class="row"><span>! ยังไม่ได้ตั้งวันหยุดประจำ วันทำงานที่เหลือจึงนับทุกวัน</span><b>ตั้ง</b></span></button>' : '') +
      (o.todo.length ? `<h2>ควรทำต่อ</h2><div class="box"><ul>${o.todo.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : '') +
      (pd.length ? `<h2>งานค้าง <span>${pd.length} วันยังไม่ได้ส่งรายงาน</span></h2>${pd.slice(0, 5).map(d => `<div class="box row" style="padding:3px 8px 3px 14px"><span>${dm(d)}</span><span>${C.hasWork(st.days[d]) ? '' : `<button class="lk mut" data-a="off" data-v="${d}">ลา/หยุด</button>`}<button class="lk" data-a="open" data-v="${d}">เปิด</button></span></div>`).join('')}` : '') +
      `<button class="btn" style="margin-top:16px" data-a="cal">ตารางกะและคลาสทั้งเดือน</button><button class="btn" data-a="promos">โปรโมชั่น</button><button class="btn" data-a="set">ตั้งค่าและสำรองข้อมูล</button>`;
  }
  function chart(o) {
    const top = Math.max(o.con.target, o.line[o.line.length - 1], 10), X = d => 26 + d / o.N * 284, Y = v => 112 - v / top * 98, last = o.line.length - 1, v = o.line[last], low = Y(v) > 92;
    return `<svg viewBox="0 0 326 134" width="100%" role="img" aria-label="สอนสะสม ${v} ชั่วโมง${o.con.target ? ' จากเป้า ' + o.con.target : ''}" style="display:block;font:400 12px P,sans-serif;margin-top:4px" fill="#55645d">${[0, Math.round(top / 2), top].map(g => `<path d="M26 ${Y(g)}H310" stroke="#e3e8e4"/><text x="20" y="${Y(g) + 4}" text-anchor="end">${Math.round(g)}</text>`).join('')}${o.con.target ? `<path d="M${X(0)} ${Y(0)}L${X(o.N)} ${Y(o.con.target)}" stroke="#7c8a83" stroke-width="1.5" stroke-dasharray="4 4" fill="none"/><text x="${X(o.N * .52)}" y="${Y(o.con.target * .76)}" text-anchor="end">แผนตามวัน</text>` : ''}<path d="M${o.line.map((g, d) => X(d).toFixed(1) + ' ' + Y(g).toFixed(1)).slice(o.from).join('L')}" stroke="#17654f" stroke-width="2.2" fill="none" stroke-linejoin="round"/><circle cx="${X(last)}" cy="${Y(v)}" r="5" fill="#17654f" stroke="#fff" stroke-width="2"/><text x="${last > o.N * .75 ? X(last) - 4 : X(last) + 8}" y="${low ? Y(v) - 9 : Y(v) + 18}" text-anchor="${last > o.N * .75 ? 'end' : 'start'}" fill="#17231f" font-weight="600">ทำได้ ${C.fmt(v)}</text>${[1, 10, 20, o.N].map(d => `<text x="${X(d)}" y="130" text-anchor="middle">${d}</text>`).join('')}</svg>`;
  }

  function vMem() {
    const L = st.members.map(m => ({ m, i: C.memberInfo(st, m, today()) })), need = L.filter(r => r.i.flag).length;
    head('เมมเบอร์', L.length + ' คน' + (need ? ' · ต้องดูแล ' + need + ' คน' : ''), '<button class="pill" data-a="mem" data-v="">+ เพิ่ม</button>');
    return `<button class="btn" style="margin:0 0 9px" data-a="bdays">🎂 วันเกิดเมมเบอร์ (ใส่แล้ว ${st.members.filter(m => m.bd).length}/${st.members.length})</button><input id="q" class="box" type="search" style="font-size:16px" placeholder="ค้นหาชื่อ" aria-label="ค้นหาชื่อ" value="${esc(q)}"><div id="ml">${memList(L)}</div>`;
  }
  function memList(L) {
    L = L || st.members.map(m => ({ m, i: C.memberInfo(st, m, today()) }));
    const k = q.trim().toLowerCase(); L = L.filter(r => !k || (r.m.name + ' ' + r.m.code).toLowerCase().includes(k)).sort((a, b) => a.m.name.localeCompare(b.m.name));
    const card = ({ m, i }) => `<button class="box" data-a="mem" data-v="${m.id}"><span class="row" style="margin-bottom:3px"><b style="font-size:16px">${esc(m.name)} ${i.flag ? `<span class="tag ${i.flag}">! ${i.text}</span>` : ''}</b><span style="white-space:nowrap"><b style="font-size:19px">${C.fmt(i.total)}</b><span class="mut"> ชม.</span></span></span><span class="mut">${i.next ? esc(i.next.p.name) + (i.next.p.expires ? ' · หมดอายุ ' + dmy(i.next.p.expires) : '') + (i.act.length > 1 ? ' · อีก ' + (i.act.length - 1) + ' แพ็กเกจ' : '') : m.pkgs.length ? 'ใช้ครบแล้ว' : 'ยังไม่มีแพ็กเกจ'}</span></button>`;
    const a = L.filter(r => r.i.flag), b = L.filter(r => !r.i.flag);
    return (a.length ? '<h2>ต้องดูแลก่อน</h2>' + a.map(card).join('') : '') + (b.length ? `<h2>${a.length ? 'คนอื่น' : 'ทั้งหมด'}</h2>` + b.map(card).join('') : '') + (L.length ? '' : `<p class="mut" style="padding:24px 0;text-align:center">${k ? 'ไม่พบชื่อนี้' : 'ยังไม่มีเมมเบอร์'}</p>`);
  }

  // ---------- แผ่นกรอกข้อมูล ----------
  let H = {}, back = null;
  function sheet(html, handlers) { if (!$('#scrim').classList.contains('open')) back = document.activeElement; H = handlers || {}; $('#sheet').innerHTML = html + '<p class="err" id="err" role="alert"></p>'; $('#scrim').classList.add('open'); $('#sheet').scrollTop = 0; }
  function close() { $('#scrim').classList.remove('open'); $('#sheet').innerHTML = ''; H = {}; if (back && back.isConnected) back.focus({ preventScroll: true }); }
  const err = t => { $('#err').textContent = t; $('#err').scrollIntoView({ block: 'nearest' }); };
  const val = id => $('#' + id) ? $('#' + id).value.trim() : '', num = id => Math.max(0, C.n(val(id)));
  const seg = (act, opts, cur) => `<div class="seg">${opts.map(([v, t]) => `<button data-s="${act}" data-v="${esc(v)}" class="${String(v) === String(cur) ? 'on' : ''}" aria-pressed="${String(v) === String(cur)}">${esc(t)}</button>`).join('')}</div>`;
  const fld = (id, l, v, a) => `<label>${l}<input id="${id}" value="${esc(v)}" ${a || ''}></label>`;
  const nf = (id, l, v) => fld(id, l, v || '', 'type="text" inputmode="decimal" autocomplete="off"');
  const ok = '<button class="btn pri" data-s="ok">บันทึก</button>', cancel = '<button class="btn" data-s="x">ยกเลิก</button>';

  function ptSheet(entry, who) {
    const isT = scope === 'today', L = box().pt, m = who.mid ? mem(who.mid) : null, d = forDate();
    const cur = entry || { kind: m && C.pickPkg(st, m, 'PT', d) == null && C.pickPkg(st, m, '5ST', d) ? '5ST' : 'PT', time: (m && m.usual && m.usual[dow(d)]) || '', pkgId: '' };
    let kind = cur.kind, pid = entry ? cur.pkgId : (C.pickPkg(st, m, kind, d) || {}).id || '';
    const draw = t => {
      const pk = m && isT && kind !== 'RA' && !cur.old ? m.pkgs.filter(p => C.left(st, p) > 0 || p.id === cur.pkgId) : [];
      sheet(`<h3>${esc(who.name)}</h3>${seg('kind', [['PT', 'PT'], ['5ST', '5ST'], ['RA', 'RA']], kind)}${fld('tm', 'กี่โมง', t, 'type="time"')}` +
        (pk.length ? `<label>หักชั่วโมงจาก</label>${seg('pkg', pk.map(p => [p.id, p.name + ' (เหลือ ' + C.fmt(C.left(st, p) + (p.id === cur.pkgId ? 1 : 0)) + ')']).concat([['', 'ไม่หัก']]), pid)}` : isT && cur.old ? '<p class="mut" style="margin-top:10px">ชั่วโมงนี้หักไปแล้วในแอพเดิม</p>' : isT && kind !== 'RA' ? '<p class="mut" style="margin-top:10px">ไม่มีแพ็กเกจให้หักชั่วโมง</p>' : '') +
        ok + (entry ? '<button class="btn" data-s="again">+ เพิ่มอีกรอบ</button><button class="btn del" data-s="del">เอาออก</button>' : cancel), {
        kind: v => { kind = v; pid = (C.pickPkg(st, m, kind, d) || {}).id || ''; draw(val('tm')); }, pkg: v => { pid = v; draw(val('tm')); },
        ok: () => { const r = { id: entry ? entry.id : C.uid(), mid: who.mid || '', name: who.name, kind, time: val('tm'), pkgId: isT && kind !== 'RA' && !cur.old ? pid : '' }; if (cur.old) r.old = true; if (entry) L[L.findIndex(p => p.id === entry.id)] = r; else L.push(r); done(); },
        again: () => ptSheet(null, who), del: () => { L.splice(L.findIndex(p => p.id === entry.id), 1); done(cur.old && kind !== 'RA' ? 'เอาออกแล้ว ชั่วโมงที่หักในแอพเดิมต้องแก้ที่หน้าเมมเบอร์' : 'เอาออกแล้ว'); }
      });
    };
    draw(cur.time);
  }
  function clsSheet(entry, type) {
    const L = box().cls, t = entry ? entry.time : (C.clsPlan(st, forDate()).find(c => c.type === type) || {}).time || '';
    sheet(`<h3>คลาส ${esc(type)}</h3>${fld('tm', 'เริ่มกี่โมง', t, 'type="time"')}${ok}${entry ? '<button class="btn" data-s="again">+ เพิ่มอีกรอบ</button><button class="btn del" data-s="del">เอาออก</button>' : cancel}`, {
      ok: () => { if (entry) entry.time = val('tm'); else L.push({ id: C.uid(), type, time: val('tm') }); done(); }, again: () => clsSheet(null, type), del: () => { L.splice(L.indexOf(entry), 1); done('เอาออกแล้ว'); }
    });
  }
  function nameSheet() {
    sheet(`<h3>เพิ่มชื่อ</h3>${fld('nm', 'ชื่อ', '', 'autocomplete="off" maxlength="40"')}<label class="ck"><input type="checkbox" id="keep" checked> เก็บเป็นเมมเบอร์</label><button class="btn pri" data-s="ok">ต่อไป</button>${cancel}`, {
      ok: () => { const n = val('nm'); if (!n) return err('ใส่ชื่อก่อน'); let m = st.members.find(x => x.name.toLowerCase() === n.toLowerCase()); if (!m && $('#keep').checked) { m = { id: C.uid(), name: n, code: '', note: '', usual: {}, pkgs: [] }; st.members.push(m); save(); render(); } ptSheet(null, { mid: m ? m.id : '', name: m ? m.name : n }); }
    }); $('#nm').focus();
  }
  function saleSheet(entry) {
    const hrsOpts = Object.keys(st.cfg.prices).map(Number).sort((a, b) => a - b), H0 = hrsOpts.length ? hrsOpts : [10, 20, 30, 50, 75, 100];
    const s = entry ? { mid: entry.mid, name: entry.name, tier: entry.tier, hrs: entry.hrs, final: entry.final, promo: entry.promo || '' } : { mid: '', name: '', tier: C.TIERS[0], hrs: H0.includes(30) ? 30 : H0[0], final: null, promo: '' };
    const list = () => C.n((st.cfg.prices[s.hrs] || [])[C.TIERS.indexOf(s.tier)]), old = entry && !entry.pkgId, pk = entry && pkgOf(entry.pkgId);
    let exp = pk ? pk.expires : '';
    const keep = () => { s.mid = val('who'); s.name = val('new'); exp = val('exp'); };
    const draw = () => {
      const p = s.final != null ? s.final : list(), who = mem(s.mid), isNew = !who || !who.pkgs.some(x => x !== pk), ps = list() ? C.promosFor(st, { date, hrs: s.hrs, m: who, isNew }) : [];
      if (s.promo && !ps.some(x => x.name === s.promo)) { const gone = !entry || entry.promo !== s.promo; if (gone) { s.promo = ''; s.final = null; return draw(); } }
      sheet(`<h3>${entry ? 'แก้ยอดขาย' : 'เพิ่มยอดขาย'}</h3><label>ขายให้<select id="who"><option value="">ชื่อใหม่ / อื่นๆ</option>${st.members.slice().sort((a, b) => a.name.localeCompare(b.name)).map(m => `<option value="${m.id}"${m.id === s.mid ? ' selected' : ''}>${esc(m.name)}</option>`).join('')}</select></label><div id="nw"${s.mid ? ' hidden' : ''}>${fld('new', 'ชื่อ', s.mid ? '' : s.name, 'autocomplete="off" maxlength="40"')}</div>` +
        `<label>แพ็กเกจ</label>${seg('tier', C.TIERS.map(t => [t, t]), s.tier)}<label>จำนวนครั้ง</label>${seg('hrs', [...new Set([...H0, s.hrs])].map(h => [h, h]), s.hrs)}${nf('fin', 'ราคาที่ขายจริง (บาท)' + (list() ? ' · ราคาตั้ง ' + C.fmt(list()) : ''), p ? C.fmt(p) : '')}` +
        (ps.length ? `<label>โปรที่ใช้ได้ ${dm(date)} (เลือกได้ 1 โปร)</label><div class="seg col">${ps.map(x => `<button data-s="promo" data-v="${esc(x.id)}" class="${s.promo === x.name ? 'on' : ''}" aria-pressed="${s.promo === x.name}"><b>${promoOff(x)}</b> ${esc(x.name)} · ${C.WHO[x.who]}${x.gift ? ' + ' + esc(x.gift) : ''}</button>`).join('')}</div>` : !list() && C.promosOn(st, date).length ? '<p class="mut" style="margin-top:8px">ยังไม่มีราคาตั้งของแพ็กเกจนี้ แอพจึงคิดโปรให้ไม่ได้ ใส่ได้ที่ ตั้งค่า → ราคาแพ็กเกจ</p>' : '') +
        (old ? '' : fld('exp', 'วันหมดอายุแพ็กเกจ (ใส่ทีหลังได้)', exp, 'type="date"')) + `<p class="mut" style="margin-top:8px">${old ? 'แพ็กเกจของรายการนี้แก้ที่หน้าเมมเบอร์' : 'แพ็กเกจจะเพิ่มให้เมมเบอร์อัตโนมัติ'}</p>${ok}${entry ? '<button class="btn del" data-s="del">ลบยอดขาย</button>' : cancel}`, {
        tier: v => { keep(); s.tier = v; s.final = null; s.promo = ''; draw(); }, hrs: v => { keep(); s.hrs = Number(v); s.final = null; s.promo = ''; draw(); },
        promo: v => { keep(); const x = st.promos.find(y => y.id === v); if (s.promo === x.name) { s.promo = ''; s.final = null; } else { s.promo = x.name; s.final = C.promoPrice(x, list()); } draw(); },
        ok: () => {
          keep(); let m = mem(s.mid); const n = m ? m.name : s.name, f = num('fin');
          if (!n) return err('เลือกหรือใส่ชื่อก่อน'); if (!f) return err('ใส่ราคาที่ขายจริงก่อน');
          m = m || st.members.find(x => x.name.toLowerCase() === n.toLowerCase());
          if (pk && C.used(st, pk.id) > 0 && (!m || !m.pkgs.includes(pk))) return err('แพ็กเกจนี้เริ่มใช้แล้ว เปลี่ยนชื่อผู้ซื้อไม่ได้');
          if (!m) { m = { id: C.uid(), name: n, code: '', note: '', usual: {}, pkgs: [] }; st.members.push(m); }
          const r = { id: entry ? entry.id : C.uid(), mid: m.id, name: m.name, tier: s.tier, hrs: s.hrs, final: f, pkgId: '' }; if (s.promo) r.promo = s.promo;
          if (!old) { const p = pk || { id: C.uid(), left0: s.hrs }; st.members.forEach(x => { x.pkgs = x.pkgs.filter(y => y !== p); }); if (pk && entry.hrs !== s.hrs) p.left0 += s.hrs - entry.hrs; p.name = s.tier + ' ' + s.hrs; p.total = s.hrs; p.expires = exp; m.pkgs.push(p); r.pkgId = p.id; }
          const L = D().sold; if (entry) L[L.indexOf(entry)] = r; else L.push(r); done('บันทึกยอดขายแล้ว');
        },
        del: () => { const L = D().sold; L.splice(L.indexOf(entry), 1); let t = 'ลบแล้ว'; if (pk) { if (C.used(st, pk.id)) t = 'ลบยอดขายแล้ว แต่เก็บแพ็กเกจไว้เพราะเริ่มใช้แล้ว'; else st.members.forEach(x => { x.pkgs = x.pkgs.filter(y => y !== pk); }); } done(t); }
      });
      $('#who').onchange = () => { keep(); draw(); };
      $('#fin').oninput = e => { s.final = C.n(e.target.value); };
    };
    draw();
  }
  const bdPick = (id, v, name) => { const d = v ? +v.slice(3) : 0, m = v ? +v.slice(0, 2) : 0; return `<div class="g2"><label>${name ? '' : 'วันเกิด · '}วันที่<select id="${id}d" aria-label="วันที่เกิด ${esc(name || '')}"><option value="">–</option>${Array.from({ length: 31 }, (_, i) => `<option${d === i + 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label><label>เดือน<select id="${id}m" aria-label="เดือนเกิด ${esc(name || '')}"><option value="">–</option>${MON.map((x, i) => `<option value="${i + 1}"${m === i + 1 ? ' selected' : ''}>${x}</option>`).join('')}</select></label></div>`; };
  function setBd(m, id) { const d = val(id + 'd'), mo = val(id + 'm'); if (!d && !mo) { delete m.bd; return true; } const k = C.pad(mo) + '-' + C.pad(d); if (!C.isBd(k)) return false; m.bd = k; return true; }
  function bdSheet() {
    const L = st.members.slice().sort((a, b) => a.name.localeCompare(b.name));
    sheet(`<h3>วันเกิดเมมเบอร์</h3><p class="mut">ใส่แค่วันกับเดือน ไม่ต้องใส่ปี · ไม่รู้ให้เว้นไว้</p>${L.map((m, i) => `<h2>${esc(m.name)}</h2>${bdPick('b' + i, m.bd, m.name)}`).join('') || '<p class="mut">ยังไม่มีเมมเบอร์</p>'}${ok}${cancel}`, {
      ok: () => { const bad = L.filter((m, i) => { const d = val('b' + i + 'd'), x = val('b' + i + 'm'); return (d || x) && !C.isBd(C.pad(x) + '-' + C.pad(d)); }); if (bad.length) return err('วันเกิดไม่ครบ: ' + bad.map(m => m.name).join(', ')); L.forEach((m, i) => setBd(m, 'b' + i)); done('บันทึกวันเกิดแล้ว'); }
    });
  }
  function promoSheet() {
    const T = today(), L = st.promos.filter(p => p.to >= T).sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to)), old = st.promos.filter(p => p.to < T), row = p => `<button class="box" data-s="ed" data-v="${esc(p.id)}"><span class="row"><b>${esc(p.name)}</b><span class="tag ${p.from <= T && p.to >= T ? 'g' : 'w'}">${range(p)}</span></span><span class="mut">${[p.con ? 'สอนครบ ' + p.con + ' ชม.' : C.WHO[p.who], promoHrs(p), promoOff(p), p.gift && 'แถม ' + p.gift, p.note].filter(Boolean).map(esc).join(' · ')}</span></button>`;
    sheet(`<h3>โปรโมชั่น</h3>${L.map(row).join('') || '<p class="mut">ยังไม่มีโปร</p>'}${old.length ? `<details><summary class="lk" style="padding:12px 0">หมดแล้ว ${old.length} โปร</summary>${old.map(row).join('')}</details>` : ''}<button class="c add wide" data-s="ed" data-v="">+ เพิ่มโปร</button><button class="btn" data-s="paste">วางข้อมูล</button><button class="btn" data-s="x">ปิด</button>`, { ed: promoEdit, paste: pasteSheet });
  }
  function promoEdit(id) {
    const p = st.promos.find(x => x.id === id), v = p || { name: '', from: today(), to: today(), who: 'any', min: 0, max: 0, off: 0, pct: 0, gift: '', note: '', con: 0 };
    sheet(`<h3>${p ? 'แก้โปร' : 'เพิ่มโปร'}</h3>${fld('pnm', 'ชื่อโปร', v.name, 'maxlength="60"')}<div class="g2">${fld('pf', 'เริ่ม', v.from, 'type="date"')}${fld('pto', 'ถึง', v.to, 'type="date"')}</div><label>สำหรับ<select id="pw">${Object.keys(C.WHO).map(k => `<option value="${k}"${k === v.who ? ' selected' : ''}>${C.WHO[k]}</option>`).join('')}</select></label><div class="g2">${nf('pmi', 'ตั้งแต่ (ครั้ง)', v.min)}${nf('pma', 'ถึง (ครั้ง)', v.max)}${nf('pof', 'ลด (บาท)', v.off)}${nf('ppc', 'หรือลด (%)', v.pct)}</div>${fld('pg', 'ของแถม', v.gift, 'maxlength="60"')}${fld('pno', 'เงื่อนไขเพิ่มเติม', v.note, 'maxlength="190"')}${ok}<button class="btn" data-s="bk">ย้อนกลับ</button>${p ? '<button class="btn del" data-s="del">ลบโปร</button>' : ''}`, {
      bk: promoSheet, del: () => { st.promos = st.promos.filter(x => x !== p); save(); render(); promoSheet(); },
      ok: () => { const r = Object.assign({}, v, { id: p ? p.id : C.uid(), name: val('pnm'), from: val('pf'), to: val('pto'), who: val('pw'), min: num('pmi'), max: num('pma'), off: num('pof'), pct: Math.min(100, num('ppc')), gift: val('pg'), note: val('pno') }); if (!r.name) return err('ใส่ชื่อโปรก่อน'); if (!C.isDate(r.from) || !C.isDate(r.to) || r.from > r.to) return err('ตรวจวันที่เริ่มและวันสุดท้าย'); if (r.max && r.max < r.min) return err('จำนวนครั้ง "ถึง" น้อยกว่า "ตั้งแต่"'); if (p) st.promos[st.promos.indexOf(p)] = r; else st.promos.push(r); save(); render(); promoSheet(); }
    });
  }
  function memSheet(id) {
    const m = mem(id);
    if (!m) return sheet(`<h3>เพิ่มเมมเบอร์</h3>${fld('nm', 'ชื่อ', '', 'autocomplete="off" maxlength="40"')}${fld('cd', 'รหัสสมาชิก (ถ้ามี)', '', 'autocomplete="off" maxlength="30"')}${ok}${cancel}`, { ok: () => { const n = val('nm'); if (!n) return err('ใส่ชื่อก่อน'); if (st.members.some(x => x.name.toLowerCase() === n.toLowerCase())) return err('มีชื่อนี้แล้ว'); const x = { id: C.uid(), name: n, code: val('cd'), note: '', usual: {}, pkgs: [] }; st.members.push(x); save(); render(); memSheet(x.id); } });
    const hist = Object.keys(st.days).sort().reverse().flatMap(d => st.days[d].pt.filter(p => p.mid === m.id).map(p => dm(d) + ' ' + p.kind)).slice(0, 6);
    sheet(`<h3>${esc(m.name)}</h3>${m.pkgs.map(p => `<button class="box" data-s="pkg" data-v="${p.id}"><span class="row"><span><b>${esc(p.name)}</b><br><span class="mut">${p.expires ? 'หมดอายุ ' + dmy(p.expires) : 'ยังไม่ใส่วันหมดอายุ'}</span></span><span><b style="font-size:19px">${C.fmt(C.left(st, p))}</b><span class="mut"> / ${C.fmt(p.total)} ชม.</span></span></span></button>`).join('') || '<p class="mut">ยังไม่มีแพ็กเกจ</p>'}<button class="c add wide" data-s="pkg" data-v="">+ เพิ่มแพ็กเกจ (ไม่นับเป็นยอดขาย)</button>` +
      (hist.length ? `<p class="mut" style="margin-top:10px">สอนล่าสุด: ${hist.join(' · ')}</p>` : '') + `<div class="g2">${fld('nm', 'ชื่อ', m.name, 'maxlength="40"')}${fld('cd', 'รหัสสมาชิก', m.code, 'maxlength="30"')}</div>${bdPick('bd', m.bd)}${fld('nt', 'โน้ต', m.note, 'maxlength="200"')}${ok}<button class="btn" data-s="x">ปิด</button><button class="btn del" data-s="del">ลบเมมเบอร์</button>`, {
      pkg: v => pkgSheet(m, v), ok: () => { const n = val('nm'); if (!n) return err('ใส่ชื่อก่อน'); if (st.members.some(x => x !== m && x.name.toLowerCase() === n.toLowerCase())) return err('มีชื่อนี้แล้ว'); m.name = n; m.code = val('cd'); m.note = val('nt'); if (!setBd(m, 'bd')) return err('วันเกิดไม่ครบหรือไม่มีวันนี้ในเดือนนั้น'); for (const d in st.days) for (const p of [...st.days[d].pt, ...st.days[d].tmr.pt, ...st.days[d].sold]) if (p.mid === m.id) p.name = n; done('บันทึกแล้ว'); },
      del: () => ask('ลบ ' + m.name + '?', 'ชั่วโมงคงเหลือและแพ็กเกจจะหายไป ส่วนรายงานที่เคยบันทึกยังอยู่', 'ลบ', () => { st.members = st.members.filter(x => x !== m); done('ลบแล้ว'); }, () => memSheet(m.id))
    });
  }
  function pkgSheet(m, id) {
    const p = m.pkgs.find(x => x.id === id);
    sheet(`<h3>${p ? 'แก้แพ็กเกจ' : 'เพิ่มแพ็กเกจ'} · ${esc(m.name)}</h3>${fld('pn', 'ชื่อแพ็กเกจ', p ? p.name : 'Value 10', 'maxlength="40"')}<div class="g2">${nf('pt', 'ชั่วโมงทั้งหมด', p ? p.total : 10)}${fld('pl', 'เหลือตอนนี้', p ? C.left(st, p) : 10, 'type="text" inputmode="decimal"')}</div>${fld('pe', 'วันหมดอายุ', p ? p.expires : '', 'type="date"')}${ok}<button class="btn" data-s="back">ย้อนกลับ</button>${p ? '<button class="btn del" data-s="del">ลบแพ็กเกจ</button>' : ''}`, {
      ok: () => { const n = val('pn'), t = num('pt'), l = num('pl'); if (!n || !t) return err('ใส่ชื่อและชั่วโมงทั้งหมดก่อน'); if (l > t) return err('ชั่วโมงที่เหลือมากกว่าทั้งหมด'); const x = p || { id: C.uid() }; x.name = n; x.total = t; x.left0 = l + C.used(st, x.id); x.expires = val('pe'); if (!p) m.pkgs.push(x); save(); render(); memSheet(m.id); },
      back: () => memSheet(m.id), del: () => ask('ลบแพ็กเกจ ' + p.name + '?', 'เหลืออยู่ ' + C.fmt(C.left(st, p)) + ' ชม.', 'ลบ', () => { m.pkgs = m.pkgs.filter(x => x !== p); for (const d in st.days) { st.days[d].pt.forEach(e => { if (e.pkgId === p.id) { e.pkgId = ''; e.old = true; } }); st.days[d].sold.forEach(e => { if (e.pkgId === p.id) e.pkgId = ''; }); } save(); render(); memSheet(m.id); }, () => pkgSheet(m, id))
    });
  }
  const ask = (t, s, y, yes, no) => sheet(`<h3>${esc(t)}</h3><p class="mut">${esc(s)}</p><button class="btn pri" data-s="y">${esc(y)}</button><button class="btn" data-s="n">ยกเลิก</button>`, { y: yes, n: no || close });
  function bgSheet(mo) {
    const m = st.months[mo] || {}, o = m.offset || {}, prev = Object.keys(st.months).filter(k => k < mo).sort().pop(), cls = m.cls || (prev && st.months[prev].cls) || st.cfg.classTarget || '';
    sheet(`<h3>BG และเป้า ${mName(mo)}</h3><p class="mut">ใส่แยกช่อง หรือวางทั้งก้อน เช่น 119 (124,355) ในช่องชั่วโมงก็ได้</p><div class="g2">${nf('ch', 'Con BG · ชั่วโมง (เป้าสอน)', m.conH && C.fmt(m.conH))}${nf('cb', 'Con BG · บาท', m.conB && C.fmt(m.conB))}${nf('sh', 'Sold BG · ชั่วโมง', m.soldH && C.fmt(m.soldH))}${nf('sb', 'Sold BG · บาท', m.soldB && C.fmt(m.soldB))}</div>${nf('br', 'บาทต่อ 1 ชั่วโมง (ใช้คิดเป้าเมื่อไม่มีชั่วโมง)', C.bgRate(st) || '')}<p class="mut" id="eq" aria-live="polite"></p>${nf('cl', 'เป้าคลาสต่อเดือน', cls)}` +
      `<details${m.offset || C.needCarry(st, mo) ? ' open' : ''}><summary class="lk" style="padding:12px 0 0">ยอดยกมา (ถ้าเริ่มใช้กลางเดือน)</summary><p class="mut">ยอดของเดือนนี้ก่อนวันแรกที่บันทึกในแอพ</p><div class="g3">${nf('oc', 'Con', o.con)}${nf('o5', 'ในนั้นเป็น 5ST', o.five)}${nf('or', 'RA', o.ra)}${nf('ok1', 'คลาส', o.cls)}${nf('os', 'Sold (บาท)', o.sold && C.fmt(o.sold))}${nf('om', 'ค่าคอม', o.comm && C.fmt(o.comm))}</div><div class="g3">${[0, 1, 2].map(i => nf('of' + i, 'BF' + (i + 1), (o.bf || [])[i])).join('')}${[0, 1].map(i => nf('og' + i, 'BS' + (i + 1), (o.bs || [])[i])).join('')}</div>${C.needCarry(st, mo) ? '<label class="ck"><input type="checkbox" id="zero"> ก่อนหน้านี้ไม่มียอด</label>' : ''}</details>${ok}${cancel}`, {
      ok: () => { const two = (a, b) => { const p = C.bgParse(val(a)); return [p[0], num(b) || p[1]]; }, [cH, cB] = two('ch', 'cb'), [sH, sB] = two('sh', 'sb'); if (cB && !cH && !num('br')) return err('ใส่บาทต่อ 1 ชั่วโมงด้วย แอพจะคิดชั่วโมงเป้าให้'); if (num('br') !== C.bgRate(st)) st.cfg.bgRate = num('br'); const r = { conH: cH, conB: cB, soldH: sH, soldB: sB, cls: num('cl') }, f = { con: num('oc'), five: num('o5'), ra: num('or'), cls: num('ok1'), sold: num('os'), comm: num('om'), bf: [0, 1, 2].map(i => num('of' + i)), bs: [0, 1].map(i => num('og' + i)) }; if (Object.values(f).flat().some(Boolean) || $('#zero') && $('#zero').checked) r.offset = f; st.months[mo] = r; done('บันทึกแล้ว'); }
    });
    const eq = () => { const p = C.bgParse(val('ch')), b = num('cb') || p[1], r = num('br'); $('#eq').textContent = !p[0] && b && r ? 'เป้าสอนประมาณ ' + Math.round(b / r) + ' ชม. (' + C.fmt(b) + ' ÷ ' + C.fmt(r) + ')' : ''; };
    ['ch', 'cb', 'br'].forEach(i => { $('#' + i).oninput = eq; }); eq();
  }
  function habitSheet() {
    const L = st.habits, ics = Object.keys(IC); let ic = 'star';
    const draw = t => sheet(`<h3>นิสัยประจำวัน</h3>${L.map((h, i) => `<div class="row" style="margin-top:8px">${icon(h.ic)}<input class="box" style="font-size:16px;margin:0" data-hn="${i}" value="${esc(h.name)}" maxlength="40" aria-label="ชื่อนิสัย"><button class="lk del" data-s="rm" data-v="${i}">ลบ</button></div>`).join('')}${L.length < 10 ? `${fld('hn', 'เพิ่มใหม่', t || '', 'maxlength="40" autocomplete="off" placeholder="เช่น ไม่กินหวาน"')}<div class="seg ics">${ics.map(k => `<button data-s="ic" data-v="${k}" class="${k === ic ? 'on' : ''}" aria-label="ไอคอน ${k}" aria-pressed="${k === ic}">${icon(k)}</button>`).join('')}</div>` : ''}${ok}<button class="btn" data-s="x">ปิด</button>`, {
      ic: v => { keep(); ic = v; draw(val('hn')); }, rm: v => { keep(); const t = val('hn'); L.splice(+v, 1); save(); render(); draw(t); },
      ok: () => { keep(); const n = val('hn'); if (n) L.push({ id: C.uid(), name: n, ic }); done('บันทึกแล้ว'); }
    });
    const keep = () => document.querySelectorAll('[data-hn]').forEach(e => { const v = e.value.trim(); if (v) L[+e.dataset.hn].name = v; });
    draw();
  }
  // ---------- คลาสที่ตั้งเอง ----------
  function newClass(cb, back) {
    sheet(`<h3>เพิ่มคลาสใหม่</h3>${fld('cn', 'ชื่อคลาส', '', 'maxlength="16" autocomplete="off" placeholder="เช่น Yoga"')}<div class="g2">${fld('ct', 'เวลาเริ่ม (ใส่ทีหลังได้)', '', 'type="time"')}${nf('cm', 'ความยาว (นาที)', 60)}</div><p class="mut" style="margin-top:8px">ชื่อนี้จะอยู่ในรายการให้เลือกครั้งต่อไป และนับรวมในเป้าคลาสของเดือน</p>${ok}<button class="btn" data-s="bk">ย้อนกลับ</button>`, {
      ok: () => { if (!C.clsName(val('cn'))) return err('ใส่ชื่อคลาสก่อน'); if (!num('cm')) return err('ใส่ความยาวเป็นนาที'); const time = val('ct'), type = C.addClass(st, val('cn'), num('cm')); if (!type) return err('มีคลาสชื่อนี้แล้ว'); save(); cb(type, time); }, bk: back || close
    });
  }
  function classSheet() {
    const L = st.cfg.classes, keep = () => { for (const [i, c] of L.entries()) { const nm = val('kn' + i); if (!nm) { err('ชื่อคลาสว่างไม่ได้'); return false; } if (!C.renameClass(st, c.type, nm)) { err('ชื่อคลาสซ้ำ: ' + nm); return false; } c.min = Math.min(300, Math.round(num('km' + i))) || 60; } return save(); };
    sheet(`<h3>คลาสของฉัน</h3><p class="mut">แก้ชื่อแล้ว ตารางและบันทึกเดิมเปลี่ยนตาม</p>${L.map((c, i) => `<div class="row" style="align-items:end">${fld('kn' + i, i ? '' : 'ชื่อ', c.type, `maxlength="16" aria-label="ชื่อคลาส ${i + 1}"`).replace('<label>', '<label style="flex:1">')}${nf('km' + i, i ? '' : 'นาที', c.min).replace('<label>', '<label style="width:78px">').replace('<input', `<input aria-label="นาที ${esc(c.type)}"`)}<button class="lk del" data-s="rm" data-v="${i}" aria-label="ลบ ${esc(c.type)}">ลบ</button></div>`).join('')}<button class="c add wide" data-s="nc">+ คลาสใหม่</button>${ok}<button class="btn" data-s="x">ปิด</button>`, {
      ok: () => { if (keep()) done('บันทึกแล้ว'); }, nc: () => { if (keep()) newClass(() => { render(); classSheet(); }, classSheet); }, rm: v => { if (!keep()) return; const c = L[+v]; ask('ลบคลาส ' + c.type + '?', 'เอาออกจากรายการให้เลือก ส่วนที่อยู่ในตารางและบันทึกแล้วยังอยู่', 'ลบ', () => { L.splice(+v, 1); save(); render(); classSheet(); }, classSheet); }
    });
  }
  // ---------- ตารางทั้งเดือน ----------
  function calSheet(mo) {
    const N = C.dim(mo), lead = dow(mo + '-01'), T = today(), step = k => { const [y, m] = mo.split('-').map(Number), d = new Date(y, m - 1 + k, 1); calSheet(d.getFullYear() + '-' + C.pad(d.getMonth() + 1)); };
    const ds = Array.from({ length: N }, (_, i) => mo + '-' + C.pad(i + 1)), cls = ds.reduce((a, d) => a + C.clsPlan(st, d).length, 0), work = ds.filter(d => !C.shiftOf(st, d).off).length, tg = (st.months[mo] || {}).cls, bad = ds.map(d => [d, C.conflicts(st, d)]).filter(r => r[1].length), isBad = new Set(bad.map(r => r[0]));
    sheet(`<div class="row"><button class="pill" data-s="pv" aria-label="เดือนก่อน">‹</button><h3 style="margin:0">ตาราง ${mName(mo)}</h3><button class="pill" data-s="nt" aria-label="เดือนถัดไป">›</button></div><p class="mut" style="text-align:center;margin:8px 0">ทำงาน ${work} วัน · คลาส ${cls}${tg ? ' จากเป้า ' + C.fmt(tg) : ''}</p><div class="cal">${['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map(d => `<small>${d}</small>`).join('')}${'<span></span>'.repeat(lead)}${ds.map(d => { const s = C.shiftOf(st, d), c = C.clsPlan(st, d), bd = C.bdayOn(st, d), pr = C.promosOn(st, d).some(p => !p.con && C.diff(p.from, p.to) < 20); return `<button data-s="d" data-v="${d}" class="${s.off ? 'of' : ''}${st.plan[d] ? ' own' : ''}${d === T ? ' td' : ''}${isBad.has(d) ? ' bad' : ''}" aria-label="${dm(d)} ${esc(s.text)} ${esc(c.map(x => x.type).join(' '))}${isBad.has(d) ? ' ต้องเช็ก' : ''}${bd.length ? ' วันเกิด ' + esc(bd.map(m => m.name).join(' ')) : ''}${pr ? ' มีโปร' : ''}"><small class="${pr ? 'pr' : ''}">${+d.slice(8)}</small><b>${s.code === 'OFF' ? 'หยุด' : s.code || '–'}</b>${c.map(x => `<i>${esc(x.type)}</i>`).join('')}${bd.length ? `<em>🎂${bd.length > 1 ? bd.length : ''}</em>` : ''}</button>`; }).join('')}</div>${bad.length ? `<h2>ควรเช็ก ${bad.length} วัน <span>แตะเพื่อแก้</span></h2>${bad.map(([d, l]) => `<button class="box red" data-s="d" data-v="${d}"><b>! ${DOW[dow(d)]} ${dm(d)}</b>${l.map(t => `<br>${esc(t)}`).join('')}</button>`).join('')}` : cls || work < N ? '<div class="box" style="margin-top:10px"><span class="tag g">✓ ตรวจแล้ว</span> กะ คลาส และนัด ไม่ชนกัน และไม่มีงานนอกเวลา</div>' : ''}${calNews(mo, ds)}<p class="mut" style="margin-top:10px">แตะวันเพื่อแก้ · ตัวหนา = ใส่เอง ตัวบาง = ตามแบบประจำสัปดาห์ · คลาสจะนับเป็นยอดจริงเมื่อบันทึกในหน้างานวันนี้</p><button class="btn" data-s="x">ปิด</button>`, { pv: () => step(-1), nt: () => step(1), d: v => planSheet(v), bdays: bdSheet, promos: promoSheet });
    render();
  }
  function calNews(mo, ds) {
    const b = ds.flatMap(d => C.bdayOn(st, d).map(m => [d, m])), no = st.members.filter(m => !m.bd).length, p = st.promos.filter(x => !x.con && x.from <= ds[ds.length - 1] && x.to >= ds[0]).sort((a, c) => a.from.localeCompare(c.from));
    return `<h2>🎂 วันเกิดเดือนนี้ <span>${no ? 'ยังไม่ใส่ ' + no + ' คน' : ''}</span></h2><button class="box" data-s="bdays">${b.map(([d, m]) => `<span class="row"><span>${esc(m.name)}</span><span class="mut">${dm(d)}</span></span>`).join('') || '<span class="mut">ไม่มีในรายการที่ใส่ไว้</span>'}<b class="lk" style="padding:0;display:block;min-height:0;margin-top:6px">ใส่วันเกิด</b></button>` +
      (p.length ? `<h2>โปรเดือนนี้ <span>วันที่ที่ขีดเส้นใต้ = โปรช่วงสั้น</span></h2><button class="box" data-s="promos">${p.map(x => `<span class="row" style="align-items:start"><span>${esc(x.name)} <b>${promoOff(x)}</b></span><span class="mut" style="white-space:nowrap">${range(x)}</span></span>`).join('')}</button>` : '');
  }
  function planSheet(d) {
    const cur = C.shiftOf(st, d); let s = cur.code, L = C.clsPlan(st, d).map(c => ({ type: c.type, time: c.time })), rep = false;
    const last = C.add(d, 1).slice(0, 7) !== C.ym(d), keep = () => { L.forEach((c, i) => { c.time = val('ct' + i); }); rep = $('#rep').checked; };
    const put = () => { keep(); C.setPlan(st, d, { s, c: L }, rep); return save(); };
    const note = C.conflicts(st, d).map(t => `<p class="box red">! ${esc(t)}</p>`).join('') + C.bdayOn(st, d).map(m => `<p class="box" style="margin-bottom:8px">🎂 วันเกิด ${esc(m.name)}</p>`).join('');
    const draw = () => sheet(`<h3>${DOW[dow(d)]} ${dm(d)}</h3>${note}<label>กะ</label>${seg('sf', Object.keys(C.SHIFTS).map(k => [k, k]).concat([['OFF', 'หยุด'], ['AL', 'AL'], ['PH', 'PH']]), s)}<p class="mut" style="margin-top:6px">${C.SHIFTS[s] || C.OFFS[s] || 'ยังไม่ได้เลือกกะ'}</p><label>คลาส</label>${L.map((c, i) => `<div class="row" style="margin-top:6px"><b style="width:64px;overflow-wrap:anywhere;line-height:1.2">${esc(c.type)}</b><label style="flex:1;margin:0"><input id="ct${i}" type="time" aria-label="เวลา ${esc(c.type)}" value="${c.time}"></label><button class="lk del" data-s="rm" data-v="${i}">ลบ</button></div>`).join('')}<div class="seg" style="margin-top:8px">${st.cfg.classes.map(c => `<button data-s="ad" data-v="${esc(c.type)}">+ ${esc(c.type)}</button>`).join('')}<button data-s="nc" style="border-style:dashed">+ คลาสใหม่</button></div><label class="ck"><input type="checkbox" id="rep"${rep ? ' checked' : ''}> ใช้กับทุกวัน${DOW[dow(d)]}ที่เหลือของเดือน</label>${ok}${last ? '' : '<button class="btn" data-s="nx">บันทึก แล้วไปวันถัดไป</button>'}${st.plan[d] ? '<button class="btn" data-s="rs">ใช้แบบประจำสัปดาห์</button>' : ''}<button class="btn" data-s="bk">ย้อนกลับ</button>`, {
      sf: v => { keep(); s = s === v ? '' : v; draw(); }, ad: v => { keep(); const u = Object.values(st.cfg.usualClass).map(o => o[v]).find(Boolean); L.push({ type: v, time: u || '' }); draw(); }, rm: v => { keep(); L.splice(+v, 1); draw(); }, nc: () => { keep(); newClass((type, time) => { L.push({ type, time }); draw(); }, draw); },
      ok: () => { if (put()) calSheet(C.ym(d)); }, nx: () => { if (put()) planSheet(C.add(d, 1)); }, rs: () => { keep(); C.setPlan(st, d, null, rep); save(); calSheet(C.ym(d)); }, bk: () => calSheet(C.ym(d))
    });
    draw();
  }
  function setSheet() {
    const c = st.cfg, h = [...new Set([...Object.keys(c.prices), ...Object.keys(c.commission)])].map(Number).sort((a, b) => a - b), big = st.lastBackup ? 'สำรองล่าสุด ' + dm(C.iso(new Date(st.lastBackup))) : 'ยังไม่เคยสำรอง';
    sheet(`<h3>ตั้งค่า</h3><div class="box"><b>ข้อมูลอยู่ในเครื่องนี้เท่านั้น</b><p class="mut">${big} · ควรสำรองสัปดาห์ละครั้ง</p><button class="btn pri" data-s="exp">สำรองเป็นไฟล์</button><button class="btn" data-s="paste">วางข้อมูล</button><button class="btn" data-s="file">กู้คืน / นำเข้าไฟล์</button>${poHere() ? '<button class="btn" data-s="po">ดึงจาก Pixel Office ในเครื่องนี้</button>' : ''}</div>` +
      `<button class="btn" data-s="cls">คลาสของฉัน · ชื่อและความยาว</button>` +
      `<details><summary class="lk" style="padding:12px 0">กะและวันหยุดประจำ</summary>${DOW.map((d, i) => { const w = c.week[i] || {}; return `<div class="g2" style="align-items:end">${fld('w' + i, d, w.text || '', 'placeholder="เช่น F 10:00–19:00" maxlength="30"')}<label class="ck"><input type="checkbox" id="wo${i}"${w.off ? ' checked' : ''}> หยุด</label></div>`; }).join('')}</details>` +
      `<details><summary class="lk" style="padding:12px 0">ค่าตอบแทน</summary><div class="g3">${nf('r1', 'PT / ชม.', c.rate.pt)}${nf('r2', '5ST / ชม.', c.rate.fivestar)}${nf('r3', 'BF3 / ชม.', c.rate.bf3)}</div>${nf('r4', 'เพิ่ม/หักต่อคลาส เมื่อเกิน/ขาดเป้า', c.classAdj)}</details>` +
      `<details><summary class="lk" style="padding:12px 0">ราคาแพ็กเกจและค่าคอม</summary>${(h.length ? h : [10, 20, 30, 50, 75, 100]).map(k => `<h2>${k} ครั้ง</h2><div class="g2">${C.TIERS.map((t, i) => nf('p' + k + '_' + i, t, (c.prices[k] || [])[i] && C.fmt(c.prices[k][i]))).join('')}${nf('k' + k, 'ค่าคอม', c.commission[k])}</div>`).join('')}</details>${ok}<button class="btn" data-s="x">ปิด</button><button class="btn" data-s="upd">เช็กอัปเดต · เวอร์ชัน ${VER}</button>`, {
      upd: async () => { const v = await latest(); if (!v) return toast('เช็กไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'); if (v === VER) return toast('เป็นเวอร์ชันล่าสุดแล้ว'); toast('กำลังอัปเดตเป็น ' + v); location.reload(); },
      cls: classSheet, exp: doExport, file: pickFile, paste: pasteSheet, po: importHere,
      ok: () => { DOW.forEach((_, i) => { c.week[i] = { text: val('w' + i), off: $('#wo' + i).checked }; }); c.rate = { pt: num('r1'), fivestar: num('r2'), bf3: num('r3') }; c.classAdj = num('r4'); (h.length ? h : [10, 20, 30, 50, 75, 100]).forEach(k => { c.prices[k] = [0, 1, 2].map(i => num('p' + k + '_' + i)); c.commission[k] = num('k' + k); }); done('บันทึกแล้ว'); }
    });
  }

  // ---------- สำรอง / นำเข้า ----------
  async function doExport() {
    const at = new Date().toISOString(), name = 'fluke-report-' + today() + '.json', blob = new Blob([JSON.stringify(Object.assign({}, st, { lastBackup: at }))], { type: 'application/json' });
    const file = typeof File === 'function' ? new File([blob], name, { type: 'application/json' }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; return dl(); } } else dl();
    function dl() { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); fin(); }
    function fin() { st.lastBackup = at; save(); toast('สำรองแล้ว เก็บไฟล์ไว้ในที่ปลอดภัย'); }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) fin();
  }
  function pickFile() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.id = 'file'; i.hidden = true; const o = $('#file'); if (o) o.remove(); document.body.appendChild(i);
    i.onchange = async () => { const f = i.files[0]; i.remove(); if (!f) return; let d; try { d = JSON.parse(await f.text()); } catch (e) { return toast('ไฟล์นี้อ่านไม่ได้'); } take(d); };
    i.click();
  }
  function pasteSheet() {
    sheet(`<h3>วางข้อมูล</h3><p class="mut">คัดลอกข้อความในแชทก่อน แล้วกดปุ่มเขียว</p><button class="btn pri" data-s="clip">วางจากที่คัดลอก</button><label>หรือกดค้างในช่องนี้แล้วเลือก วาง<input id="pt" autocomplete="off" autocapitalize="off" spellcheck="false"></label><button class="btn" data-s="ok">ใช้ข้อความในช่อง</button>${cancel}`, {
      clip: async () => { let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) { return err('อ่านที่คัดลอกไม่ได้ ให้กดค้างในช่องแล้วเลือก วาง'); } go(t); }, ok: () => go(val('pt'))
    });
    function go(t) { let d; try { d = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1).replace(/[\u201c\u201d]/g, '"')); } catch (e) { return err('ข้อความไม่ครบ คัดลอกใหม่ทั้งก้อนแล้วลองอีกครั้ง'); } if (!take(d)) err('ข้อความนี้ไม่ใช่ข้อมูลของแอพ'); }
  }
  function take(d) {
      if (d && d.kind === 'pixel-office' && d.local) { offer(C.fromPixel(d.local, today())); return true; }
      if (d && d.kind === 'fluke-settings') {
        const g = C.mergeSettings(st, d); if (!g) { toast('ข้อมูลนี้ใช้ไม่ได้'); return false; }
        ask('เพิ่มข้อมูลนี้?', 'เติมเฉพาะช่องที่ยังว่าง ยอดและรายงานที่กรอกไว้ไม่เปลี่ยน' + (g.members ? ' · เพิ่มเมมเบอร์ ' + g.members + ' คน' : '') + (g.plan ? ' · ใส่ตารางงาน ' + g.plan + ' วัน' : '') + (g.promos ? ' · โปรโมชั่น ' + g.promos + ' รายการ' : '') + (g.bd ? ' · วันเกิด ' + g.bd + ' คน' : ''), 'เพิ่ม', () => { const old = st; st = g.st; if (!save()) { st = old; return; } close(); render(); toast('เพิ่มแล้ว'); }); return true;
      }
      const r = C.restore(d); if (!r) { toast('ไม่ใช่ข้อมูลของแอพนี้หรือ Pixel Office'); return false; } offer({ st: r, info: { members: r.members.length, days: Object.keys(r.days).length, last: Object.keys(r.days).sort().pop() || '', unsent: 0 } }); return true;
  }
  function importHere() { const l = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('po_')) l[k] = localStorage.getItem(k); } offer(C.fromPixel(l, today())); }
  function offer({ st: s, info }) {
    if (!info.members && !info.days) return toast('ไม่พบข้อมูลในไฟล์นี้');
    const has = st.members.length || Object.keys(st.days).length;
    ask('นำเข้าข้อมูลนี้?', `เมมเบอร์ ${info.members} คน · บันทึก ${info.days} วัน${info.last ? ' ถึง ' + dmy(info.last) : ''}${info.unsent ? ' · มี ' + info.unsent + ' วันที่ยังไม่ส่ง ให้ตรวจอีกครั้ง' : ''}${has ? ' · จะแทนที่ข้อมูลที่มีอยู่ในแอพนี้' : ''}`, 'นำเข้า', () => {
      try { if (has) localStorage.setItem(PREV, JSON.stringify(st)); } catch (e) { return toast('พื้นที่ในเครื่องไม่พอ ยังไม่ได้นำเข้า'); }
      const old = st; st = s; if (!save()) { st = old; return; } close(); render(); toast('นำเข้าแล้ว');
    });
  }

  // ---------- อัปเดต (โหลดหน้าใหม่ ข้อมูลใน localStorage ไม่เปลี่ยน) ----------
  async function latest() { try { const r = await fetch('sw.js', { cache: 'no-store' }); return r.ok ? ((await r.text()).match(/VERSION = 'fluke-([\d.]+)'/) || [])[1] || '' : ''; } catch (e) { return ''; } }
  const checkUpd = () => { if (navigator.onLine !== false && location.protocol !== 'file:') latest().then(v => { $('#upd').hidden = !v || v === VER; }); };
  $('#upd').addEventListener('click', () => location.reload());

  // ---------- ส่ง ----------
  function sent() { const x = D(); x.sentAt = new Date().toISOString(); x.sentText = C.fluke(st, date); delete x.off; save(); render(); }
  async function share() {
    const text = C.fluke(st, date);
    if (navigator.share) { try { await navigator.share({ text }); } catch (e) { if (e.name !== 'AbortError') toast('แชร์ไม่ได้ ใช้ปุ่มคัดลอกแทน'); return; } }
    else window.open('https://line.me/R/share?text=' + encodeURIComponent(text), '_blank', 'noopener');
    sent();
  }
  async function copy() {
    const text = C.fluke(st, date); let good = false;
    try { await navigator.clipboard.writeText(text); good = true; } catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { good = document.execCommand('copy'); } catch (e2) { /* ไม่รองรับ */ } t.remove(); }
    if (good) { sent(); toast('คัดลอกแล้ว วางใน LINE ได้เลย'); } else toast('คัดลอกไม่ได้ กดค้างที่ข้อความแทน');
  }

  const A = {
    tab: v => { tab = +v; if (!tab) scope = 'today'; if (tab === 2) month = C.ym(today()); showInc = false; render(); $('#view').scrollTop = 0; }, scope: v => { scope = v; render(); },
    pt: v => { const p = box().pt.find(x => x.id === v); ptSheet(p, p); }, ptnew: v => ptSheet(null, { mid: v, name: mem(v).name }), name: nameSheet,
    cls: v => { const c = box().cls.find(x => x.id === v); clsSheet(c, c.type); }, clsnew: v => clsSheet(null, v), clsadd: () => newClass((type, time) => { box().cls.push({ id: C.uid(), type, time }); done('เพิ่มคลาสแล้ว'); }),
    bump: v => { const [k, i, d] = v.split(','); D()[k][i] = Math.max(0, D()[k][i] + Number(d)); save(); render(); },
    sale: v => saleSheet(D().sold.find(s => s.id === v)), mem: memSheet, bg: () => bgSheet(month), set: setSheet, paste: pasteSheet, habits: habitSheet, bdays: bdSheet, promos: promoSheet, cal: () => calSheet(C.ym(tab === 2 ? month + '-01' : today())), bg0: () => bgSheet(C.ym(today())),
    habit: v => { const T = today(), l = st.hlog[T] = st.hlog[T] || []; const i = l.indexOf(v); if (i < 0) l.push(v); else l.splice(i, 1); if (!l.length) delete st.hlog[T]; save(); render(); if (i < 0 && st.habits.length && st.habits.every(h => l.includes(h.id))) toast('ครบทุกข้อแล้ววันนี้'); }, inc: () => { showInc = !showInc; render(); }, share, copy, file: pickFile, pohere: importHere,
    pull: () => { const p = C.planned(st, date), x = D(); p.pt.forEach(e => { const m = mem(e.mid); x.pt.push({ id: C.uid(), mid: e.mid, name: e.name, kind: e.kind, time: e.time, pkgId: (C.pickPkg(st, m, e.kind, date) || {}).id || '' }); }); p.cls.forEach(e => x.cls.push({ id: C.uid(), type: e.type, time: e.time })); save(); render(); toast('ใส่ให้แล้ว ใครไม่ได้มาให้แตะแล้วเอาออก'); },
    fix: v => { if (v === 'bg') return bgSheet(C.ym(date)); tab = 0; const x = C.day(st, date); scope = v === 'time' && ![...x.pt, ...x.cls].some(p => !p.time) ? 'tmr' : 'today'; render(); },
    unsent: () => { const x = D(); delete x.sentAt; delete x.sentText; save(); render(); }, off: v => { st.days[v] = Object.assign(C.emptyDay(), st.days[v], { off: true }); save(); render(); }, open: v => { date = v; scope = 'today'; tab = 0; render(); $('#view').scrollTop = 0; }
  };
  $('#app').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset.v); });
  $('#scrim').addEventListener('click', e => { if (e.target.id === 'scrim') return close(); const b = e.target.closest('[data-s]'); if (!b) return; if (b.dataset.s === 'x') return close(); if (H[b.dataset.s]) H[b.dataset.s](b.dataset.v); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  $('#app').addEventListener('change', e => {
    if (e.target.id === 'date' && C.isDate(e.target.value)) { date = e.target.value > today() ? today() : e.target.value; scope = 'today'; render(); }
    if (e.target.id === 'month' && /^\d{4}-\d{2}$/.test(e.target.value)) { month = e.target.value > C.ym(today()) ? C.ym(today()) : e.target.value; render(); }
  });
  $('#app').addEventListener('input', e => { if (e.target.id === 'q') { q = e.target.value; $('#ml').innerHTML = memList(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { showInc = false; return; } checkUpd(); const t = today(); if (t !== dayWas) { if (date === dayWas) { date = t; scope = 'today'; } month = C.ym(t); dayWas = t; } if (!$('#scrim').classList.contains('open')) render(); });
  setInterval(() => { if (tab === 4 && !document.hidden && !$('#scrim').classList.contains('open')) render(); }, 60000);
  // เปิดไว้สองหน้าต่าง: ใช้ข้อมูลล่าสุด ไม่เขียนทับกัน
  window.addEventListener('storage', e => { if (e.key === KEY && e.newValue) { try { const s = C.restore(JSON.parse(e.newValue)); if (s) { st = s; close(); render(); } } catch (x) { /* ข้าม */ } } });
  render(); checkUpd();
  if (broken) toast('เปิดข้อมูลเดิมไม่ได้ เก็บสำเนาไว้แล้ว ให้กู้คืนจากไฟล์สำรอง');
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();

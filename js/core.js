// ส่วนคำนวณล้วน ไม่แตะหน้าจอ · ทดสอบด้วย node tests/core.test.js
// หลักสำคัญ: MTD และชั่วโมงคงเหลือ "คิดจากรายการจริงทุกครั้ง" ไม่เก็บยอดสะสมแยก แก้ย้อนหลังแล้วยอดตามเอง
(function (root, make) { if (typeof module === 'object') module.exports = make(); else root.Core = make(); })(this, function () {
  'use strict';
  const CLASSES = ['BP', 'LMP', 'RPM', 'EM'];
  const TIERS = ['Value', 'Freedom', 'Freedom Plus'];
  let seq = 0;
  const uid = () => Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);
  const n = v => { const x = Number(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(x) ? x : 0; };
  const pad = v => String(v).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const add = (s, k) => { const d = parse(s); d.setDate(d.getDate() + k); return iso(d); };
  const ym = s => s.slice(0, 7);
  const dim = m => { const [y, mo] = m.split('-').map(Number); return new Date(y, mo, 0).getDate(); };
  const diff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
  const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
  const fmt = v => (Math.round(v * 100) / 100).toLocaleString('en-US');
  const byTime = (a, b) => (a.time || '99').localeCompare(b.time || '99');

  const emptyDay = () => ({ pt: [], cls: [], bf: [0, 0, 0], bs: [0, 0], sold: [], other: [], tmr: { pt: [], cls: [], other: [] } });
  const HABITS = [['h1', 'ดื่มน้ำ 8 แก้ว', 'water'], ['h2', 'ออกกำลังกายของตัวเอง', 'gym'], ['h3', 'ยืดเหยียด 10 นาที', 'body'], ['h4', 'อ่านหรือเรียนรู้ 10 นาที', 'book'], ['h5', 'นอนพอ 7 ชั่วโมง', 'moon']];
  const fresh = today => ({
    habits: HABITS.map(([id, name, ic]) => ({ id, name, ic })), hlog: {}, plan: {}, promos: [],
    kind: 'fluke-report', ver: 1, start: today || iso(new Date()), members: [], days: {}, months: {},
    cfg: { rate: { pt: 0, fivestar: 0, bf3: 0 }, classAdj: 0, commission: {}, prices: {}, usualClass: {}, week: {}, classes: CLASSES.map(type => ({ type, min: type === 'LMP' ? 45 : 60 })) }, lastBackup: ''
  });
  const day = (st, d) => st.days[d] || emptyDay();
  const hasWork = d => !!d && (d.pt.length + d.cls.length + d.sold.length > 0 || d.bf.some(Boolean) || d.bs.some(Boolean));

  // วันต่อเนื่อง: นับถอยจากวันนี้ ถ้าวันนี้ยังไม่ทำให้เริ่มนับจากเมื่อวาน (ยังไม่ขาด) · ไม่ใส่ id = วันที่ทำอย่างน้อย 1 อย่าง
  function streak(st, today, id) {
    const has = d => { const l = st.hlog[d] || []; return id ? l.includes(id) : l.length > 0; };
    let d = has(today) ? today : add(today, -1), k = 0; while (has(d)) { k++; d = add(d, -1); } return k;
  }
  // ---------- วันเกิด: เก็บ 'MM-DD' ไม่เก็บปี · โปรโมชั่น: {id,name,from,to,who,min,max,off,pct,gift,note,con} ----------
  const WHO = { any: 'ทุกคน', new: 'ลูกค้าใหม่', renew: 'ต่อแพ็กเกจ', bday: 'เกิดเดือนนี้', start: 'Get Start' };
  const isBd = s => /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s || '') && Number(s.slice(3)) <= dim('2028-' + s.slice(0, 2));
  function bdayOn(st, d) {
    const k = d.slice(5), leap = k === '02-28' && dim(ym(d)) === 28; return st.members.filter(m => m.bd === k || leap && m.bd === '02-29');
  }
  const promosOn = (st, d) => st.promos.filter(p => p.from <= d && d <= p.to);
  // โปรที่เข้าเงื่อนไขของการขายนี้ (con = รางวัลพนักงาน, prod = สินค้าอื่น ไม่เอามาคิดราคา)
  function promosFor(st, { date, hrs, m, isNew }) {
    return promosOn(st, date).filter(p => !p.con && !p.prod && (p.off || p.pct) && hrs >= (p.min || 0) && hrs <= (p.max || 9999) &&
      !(p.who === 'new' && !isNew) && !(p.who === 'renew' && isNew) && !(p.who === 'bday' && m && m.bd && m.bd.slice(0, 2) !== date.slice(5, 7)))
      .sort((a, b) => (b.off || 0) - (a.off || 0));
  }
  const promoPrice = (p, list) => Math.max(0, Math.round((p.pct ? list * (1 - p.pct / 100) : list - p.off) * 100) / 100);
  function cleanPromos(l) {
    return arr(l).filter(p => p && str(p.name) && isDate(p.from) && isDate(p.to) && p.from <= p.to).map(p => ({ id: str(p.id) || uid(), name: str(p.name), from: p.from, to: p.to, who: WHO[p.who] ? p.who : 'any', min: n(p.min), max: n(p.max), off: n(p.off), pct: Math.min(100, n(p.pct)), gift: str(p.gift), note: str(p.note), prod: str(p.prod), con: n(p.con) }));
  }

  // ---------- รายการคลาส (ผู้ใช้เพิ่มเองได้) · ชื่อคลาสเป็นตัวอ้างอิงในตารางและรายงานประจำวัน ----------
  const clsName = v => str(v).replace(/\s+/g, ' ').trim().slice(0, 16);
  const clsMin = (st, type) => n((st.cfg.classes.find(c => c.type === type) || {}).min) || 60;
  const hasClass = (st, name, but) => st.cfg.classes.some(c => c.type !== but && c.type.toLowerCase() === name.toLowerCase());
  function addClass(st, name, min) {
    const type = clsName(name); if (!type || hasClass(st, type)) return ''; st.cfg.classes.push({ type, min: Math.min(300, Math.round(n(min))) || 60 }); return type;
  }
  function renameClass(st, from, name) {
    const to = clsName(name), c = st.cfg.classes.find(x => x.type === from); if (!c || !to || hasClass(st, to, from)) return false; if (to === from) return true;
    c.type = to; const fix = l => l.forEach(x => { if (x.type === from) x.type = to; });
    for (const d in st.plan) fix(st.plan[d].c); for (const d in st.days) { fix(st.days[d].cls); fix(st.days[d].tmr.cls); }
    for (const w in st.cfg.usualClass) { const u = st.cfg.usualClass[w]; if (from in u) { u[to] = u[from]; delete u[from]; } } return true;
  }

  // ---------- ตารางทั้งเดือน: plan[วันที่] = {s: กะ, c: [{type,time}]} · วันที่ไม่ได้ใส่ใช้แบบประจำสัปดาห์ ----------
  const SHIFTS = { A: '5:45–14:45', B: '7:45–16:45', C: '8:00–17:00', E: '9:00–18:00', F: '10:00–19:00', J: '11:00–20:00', G: '12:00–21:00', H: '13:00–22:00' };
  const OFFS = { OFF: 'วันหยุด', AL: 'ลาพักร้อน', PH: 'หยุดนักขัตฤกษ์' };
  function shiftOf(st, d) {
    const p = st.plan[d]; if (p && p.s) return OFFS[p.s] ? { code: p.s, off: true, text: OFFS[p.s], own: true } : { code: p.s, off: false, text: p.s + ' ' + (SHIFTS[p.s] || ''), own: true };
    const w = st.cfg.week[parse(d).getDay()] || {}; return { code: w.off ? 'OFF' : ((w.text || '').match(/^[A-Z](?![A-Za-z])/) || [''])[0], off: !!w.off, text: w.off ? OFFS.OFF : w.text || '', own: false };
  }
  function clsPlan(st, d) {
    if (st.plan[d]) return st.plan[d].c.slice().sort(byTime);
    if (shiftOf(st, d).off) return [];
    const u = st.cfg.usualClass[parse(d).getDay()] || {}; return Object.keys(u).map(type => ({ type, time: u[type] })).sort(byTime);
  }
  // ตรวจวันเดียว: งานในวันหยุด · นอกเวลากะ · เวลาชนกัน · ยังไม่ใส่เวลา/กะ (ใช้ของที่บันทึกจริงก่อน ถ้าไม่มีใช้แผน)
  function conflicts(st, d) {
    const x = day(st, d), t = day(st, add(d, -1)).tmr, pt = hasWork(x) ? x.pt : t.pt, cls = x.cls.length ? x.cls : t.cls.length ? t.cls : clsPlan(st, d), sh = shiftOf(st, d), out = [];
    const min = v => { const [h, m] = v.split(':').map(Number); return h * 60 + m; }, hm = m => Math.floor(m / 60) + ':' + pad(m % 60);
    const L = [...cls.map(c => ({ n: 'คลาส ' + c.type, t: c.time, len: clsMin(st, c.type) })), ...pt.map(p => ({ n: p.name + ' (' + p.kind + ')', t: p.time, len: 60 }))].sort((a, b) => (a.t || '99').localeCompare(b.t || '99'));
    if (!L.length) return out;
    const span = ((SHIFTS[sh.code] && sh.own ? SHIFTS[sh.code] : sh.text).match(/(\d{1,2}:\d{2})\D+(\d{1,2}:\d{2})/) || (SHIFTS[sh.code] || '').match(/(\d{1,2}:\d{2})\D+(\d{1,2}:\d{2})/) || []).slice(1).map(min);
    if (sh.off || x.off) out.push((x.off ? 'ลา/หยุด' : sh.text) + ' แต่มี ' + L.map(i => i.n + (i.t ? ' ' + hm(min(i.t)) : '')).join(', '));
    else if (!span.length) out.push('ยังไม่ได้ใส่กะ แต่มี ' + L.length + ' รายการ');
    L.forEach((i, k) => {
      if (!i.t) { out.push(i.n + ' ยังไม่ใส่เวลา'); return; }
      const a = min(i.t), b = a + i.len;
      if (!(sh.off || x.off) && span.length) {
        if (a < span[0]) out.push(i.n + ' ' + hm(a) + ' ก่อนเข้ากะ (เข้า ' + hm(span[0]) + ')');
        else if (a >= span[1]) out.push(i.n + ' ' + hm(a) + ' หลังเลิกกะ (เลิก ' + hm(span[1]) + ')');
        else if (b > span[1]) out.push(i.n + ' ' + hm(a) + '–' + hm(b) + ' จบหลังเลิกกะ (เลิก ' + hm(span[1]) + ')');
      }
      for (const j of L.slice(k + 1)) if (j.t && min(j.t) < b) out.push(i.n + ' ' + hm(a) + ' ชนกับ ' + j.n + ' ' + hm(min(j.t)));
    });
    return out;
  }
  // สิ่งที่คาดว่าจะทำในวันนั้น: นัดที่จดไว้เมื่อวาน + คลาสตามตาราง
  function planned(st, d) { const t = day(st, add(d, -1)).tmr; return { pt: t.pt, cls: t.cls.length ? t.cls : clsPlan(st, d) }; }
  // repeat = ใช้กับวันเดียวกันของทุกสัปดาห์จนสิ้นเดือน · v = null คือกลับไปใช้แบบประจำสัปดาห์
  function setPlan(st, d, v, repeat) {
    let k = 0; for (let x = d; ym(x) === ym(d); x = add(x, 7)) { if (v) st.plan[x] = JSON.parse(JSON.stringify(v)); else delete st.plan[x]; k++; if (!repeat) break; } return k;
  }
  function cleanPlan(o) {
    const r = {}; for (const d in o || {}) if (isDate(d) && o[d]) r[d] = { s: SHIFTS[o[d].s] || OFFS[o[d].s] ? o[d].s : '', c: arr(o[d].c).map(c => Array.isArray(c) ? { type: c[0], time: c[1] } : c).filter(c => c && clsName(c.type)).map(c => ({ type: clsName(c.type), time: time(c.time) })) }; return r;
  }

  // รายการของวัน: ถ้ายังไม่กรอก ใช้สิ่งที่วางแผนไว้
  function agenda(st, d) {
    let x = day(st, d), plan = false; if (!x.pt.length && !x.cls.length) { x = planned(st, d); plan = true; }
    return { plan, list: [...x.pt.map(p => ({ time: p.time, name: p.name, tag: p.kind })), ...x.cls.map(c => ({ time: c.time, name: 'คลาส ' + c.type, tag: 'คลาส' }))].sort(byTime) };
  }

  // ---------- เมมเบอร์ / ชั่วโมง ----------
  function used(st, pkgId) {
    let c = 0;
    for (const d in st.days) for (const p of st.days[d].pt) if (p.pkgId === pkgId && !p.old) c++;
    return c;
  }
  const left = (st, p) => p.left0 - used(st, p.id);
  const is5 = p => /^5\s*ST/i.test(p.name);
  function pickPkg(st, m, kind, date) {
    if (!m || kind === 'RA') return null;
    const gone = p => p.expires && p.expires < date ? 1 : 0;
    return m.pkgs.filter(p => left(st, p) > 0 && is5(p) === (kind === '5ST'))
      .sort((a, b) => gone(a) - gone(b) || (a.expires || '9999').localeCompare(b.expires || '9999'))[0] || null;
  }
  function memberInfo(st, m, today) {
    const act = m.pkgs.map(p => ({ p, left: left(st, p) })).filter(x => x.left > 0)
      .sort((a, b) => (a.p.expires || '9999').localeCompare(b.p.expires || '9999'));
    const total = act.reduce((s, x) => s + x.left, 0), next = act[0] || null;
    const days = next && next.p.expires ? diff(today, next.p.expires) : null;
    let flag = '', text = '';
    if (days != null && days < 0) { flag = 'r'; text = 'หมดอายุแล้ว'; }
    else if (m.pkgs.length && total <= 0) { flag = 'r'; text = 'ชั่วโมงหมด'; }
    else if (m.pkgs.length && total <= 2) { flag = 'r'; text = 'ใกล้หมด'; }
    else if (days != null && days <= 14) { flag = 'w'; text = days === 0 ? 'หมดอายุวันนี้' : 'เหลือ ' + days + ' วัน'; }
    return { act, total, next, days, flag, text };
  }

  // ---------- ยอดรวมเดือน ----------
  function totals(st, month, upto) {
    const t = { con: 0, five: 0, ra: 0, bf: [0, 0, 0], bs: [0, 0], sold: 0, comm: 0, cls: 0 };
    const o = (st.months[month] || {}).offset;
    if (o) {
      t.con += n(o.con); t.five += n(o.five); t.ra += n(o.ra); t.sold += n(o.sold); t.comm += n(o.comm); t.cls += n(o.cls);
      (o.bf || []).forEach((v, i) => { t.bf[i] += n(v); }); (o.bs || []).forEach((v, i) => { t.bs[i] += n(v); });
    }
    for (const d in st.days) {
      if (ym(d) !== month || (upto && d > upto)) continue;
      const x = st.days[d];
      for (const p of x.pt) { if (p.kind === 'RA') t.ra++; else { t.con++; if (p.kind === '5ST') t.five++; } }
      x.bf.forEach((v, i) => { t.bf[i] += v; }); x.bs.forEach((v, i) => { t.bs[i] += v; });
      for (const s of x.sold) { t.sold += n(s.final); t.comm += n(st.cfg.commission[s.hrs]); }
      t.cls += x.cls.length;
    }
    return t;
  }
  const bgText = (a, b) => a || b ? (a ? fmt(a) : '') + (b ? ' (' + fmt(b) + ')' : '') : '';
  function fluke(st, date) {
    const x = day(st, date), m = st.months[ym(date)] || {}, t = totals(st, ym(date), date);
    const con = x.pt.filter(p => p.kind !== 'RA').length, ra = x.pt.length - con, sold = x.sold.reduce((s, r) => s + n(r.final), 0);
    const [y, mo, d] = date.split('-');
    return [d + '/' + mo + '/' + y, '', 'Fluke', '',
      'Con BG : ' + bgText(m.conH, m.conB), 'Con today : ' + con, 'BF : ' + x.bf.join('/'), 'BS : ' + x.bs.join('/'), 'RA : ' + (ra || ''), '',
      'MTD Con : ' + t.con, 'BF : ' + t.bf.join('/'), 'BS : ' + t.bs.join('/'), 'RA : ' + t.ra, '',
      '————————————————', '',
      'Sold BG : ' + bgText(m.soldH, m.soldB), 'Sold today : ' + (sold ? fmt(sold) : ''), 'MTD : ' + fmt(t.sold), '',
      'Booking tomorrow : ' + x.tmr.pt.filter(p => p.kind !== 'RA').length].join('\n');
  }

  // ยอดยกมาที่มี Sold แต่ไม่ได้ใส่ค่าคอม: ประมาณจากสัดส่วนเฉลี่ย ค่าคอม ÷ ราคาตั้ง ในตารางของผู้ใช้
  function commPct(st) {
    const r = [];
    for (const h in st.cfg.commission) for (const p of st.cfg.prices[h] || []) if (n(p) && n(st.cfg.commission[h])) r.push(n(st.cfg.commission[h]) / n(p));
    return r.length ? r.reduce((a, b) => a + b, 0) / r.length : 0;
  }
  // เติมค่าตั้งค่าที่ยังว่างเท่านั้น ไม่ทับของเดิม ไม่แตะยอดและรายงาน
  function mergeSettings(st, o) {
    if (!o || o.kind !== 'fluke-settings' || o.ver !== 1 || !o.cfg) return null;
    const s = JSON.parse(JSON.stringify(st)), c = s.cfg, f = o.cfg, members = arr(o.members).map(m => Array.isArray(m) ? { name: m[0], code: m[1], usual: m[2], pkgs: arr(m[3]).map(p => ({ name: p[0], total: p[1], left0: p[2], expires: p[3] })) } : m).filter(m => m && m.name).map(m => ({
      id: str(m.id) || uid(), name: str(m.name), code: str(m.code), note: str(m.note), usual: Object.fromEntries(Object.entries(m.usual || {}).map(([k, v]) => [k, time(v)])),
      pkgs: arr(m.pkgs).map(p => ({ id: str(p.id) || uid(), name: str(p.name), total: n(p.total), left0: n(p.left0), expires: isDate(p.expires) ? p.expires : '' })) }));
    for (const k of ['pt', 'fivestar', 'bf3']) if (!n(c.rate[k])) c.rate[k] = n((f.rate || {})[k]);
    if (!n(c.classAdj)) c.classAdj = n(f.classAdj);
    for (const h in f.commission || {}) if (/^\d+$/.test(h) && !n(c.commission[h])) c.commission[h] = n(f.commission[h]);
    for (const h in f.prices || {}) if (/^\d+$/.test(h) && !(c.prices[h] || []).some(n)) c.prices[h] = three(f.prices[h], 3);
    if (!Object.keys(c.usualClass).length) c.usualClass = f.usualClass || {};
    if (!Object.values(c.week).some(w => w.off || w.text)) c.week = f.week || {};
    const addM = !s.members.length; if (addM) s.members = members;
    const pl = cleanPlan(o.plan); Object.assign(s.plan, pl);
    const pr = cleanPromos(o.promos); s.promos = s.promos.filter(p => !pr.some(q => q.id === p.id)).concat(pr);
    let bd = 0; for (const k in o.bdays || {}) { const m = s.members.find(x => x.name.toLowerCase() === k.toLowerCase()); if (m && isBd(o.bdays[k])) { m.bd = o.bdays[k]; bd++; } }
    return { st: s, promos: pr.length, bd, plan: Object.keys(pl).length, members: addM ? s.members.length : 0 };
  }

  // รายได้: ระหว่างเดือนยังไม่หักคลาสที่ขาด (final=true เมื่อถึงวันสุดท้ายหรือเดือนที่จบแล้ว)
  function income(st, month, today) {
    const last = month + '-' + pad(dim(month)), final = today >= last, t = totals(st, month), r = st.cfg.rate;
    const target = n((st.months[month] || {}).cls), gap = target ? t.cls - target : 0, five = Math.min(t.five, t.con);
    const teach = (t.con - five) * n(r.pt) + five * n(r.fivestar) + t.bf[2] * n(r.bf3);
    const o = (st.months[month] || {}).offset || {}, est = n(o.sold) && !n(o.comm) ? n(o.sold) * commPct(st) : 0, comm = t.comm + est;
    const adj = gap * n(st.cfg.classAdj), cls = adj >= 0 || final ? adj : 0;
    return { noRate: !n(r.pt), est: est > 0, teach, comm, cls, pending: adj < 0 && !final ? -adj : 0, total: teach + comm + cls };
  }
  // บาทต่อชั่วโมงของ BG: ค่าที่ผู้ใช้ใส่ หรือเดือนล่าสุดที่มีครบทั้งชั่วโมงและบาท
  function bgRate(st) {
    if (n(st.cfg.bgRate)) return n(st.cfg.bgRate);
    const k = Object.keys(st.months).filter(m => n(st.months[m].conH) && n(st.months[m].conB)).sort().pop();
    return k ? Math.round(st.months[k].conB / st.months[k].conH) : 0;
  }
  // เป้าชั่วโมงสอน: ใช้ชั่วโมงจริงก่อน ถ้ามีแต่ยอดบาทให้ประมาณ (ไม่เอาค่าประมาณไปใส่ในฟอร์ม)
  function conGoal(st, month) {
    const m = st.months[month] || {}, r = bgRate(st);
    return n(m.conH) ? { h: n(m.conH), est: false } : n(m.conB) && r ? { h: Math.round(n(m.conB) / r), est: true } : { h: 0, est: false };
  }
  const isOff = (st, d) => shiftOf(st, d).off || !!(st.days[d] && st.days[d].off);

  function overview(st, month, today) {
    const cur = month === ym(today), N = dim(month), m = st.months[month] || {}, t = totals(st, month);
    const dayNo = cur ? Number(today.slice(8)) : month < ym(today) ? N : 0;
    let c = n((m.offset || {}).con); const line = [c];
    for (let d = 1; d <= dayNo; d++) { const x = st.days[month + '-' + pad(d)]; if (x) c += x.pt.filter(p => p.kind !== 'RA').length; line.push(c); }
    let work = 0, clsNext = 0;
    if (cur) for (let d = dayNo; d <= N; d++) { const k = month + '-' + pad(d); if (d > dayNo || !day(st, k).cls.length) clsNext += clsPlan(st, k).length; }
    if (cur) for (let d = dayNo + 1; d <= N; d++) if (!isOff(st, month + '-' + pad(d))) work++;
    const goal = (done, target) => ({ done, target: n(target), pct: n(target) ? done / n(target) * 100 : 0, rem: Math.max(0, n(target) - done), gap: done - n(target) * dayNo / N });
    const cg = conGoal(st, month), con = Object.assign(goal(t.con, cg.h), { est: cg.est }), sold = goal(t.sold, m.soldB), cls = goal(t.cls, m.cls);
    const todo = [], per = v => work ? Math.ceil(v / work * 10) / 10 : 0;
    if (cur) {
      if (con.rem) todo.push(work ? 'สอนอีก ' + fmt(con.rem) + ' ชม. ใน ' + work + ' วันทำงาน เฉลี่ยวันละ ' + fmt(per(con.rem)) : 'สอนยังขาดอีก ' + fmt(con.rem) + ' ชม.');
      if (sold.rem) todo.push('ขายอีก ฿' + fmt(sold.rem) + ' จึงครบเป้า');
      if (cls.rem) todo.push('คลาสขาดอีก ' + fmt(cls.rem) + (!clsNext ? ' ก่อนสิ้นเดือน' : clsNext >= cls.rem ? ' · ตารางที่เหลือมี ' + clsNext + ' คลาส ครบเป้าพอดีหรือเกิน' : ' · ตารางที่เหลือมีแค่ ' + clsNext + ' คลาส ต้องหาเพิ่มอีก ' + (cls.rem - clsNext)));
      st.members.map(x => ({ x, i: memberInfo(st, x, today) })).filter(r => r.i.flag).slice(0, 4).forEach(({ x, i }) =>
        todo.push(i.text === 'หมดอายุแล้ว' ? x.name + ' แพ็กเกจหมดอายุ แต่ยังเหลือ ' + fmt(i.total) + ' ชม.' : i.flag === 'w' ? 'ชวน ' + x.name + ' มาใช้ ' + fmt(i.total) + ' ชม. ก่อนหมดอายุ (' + i.text + ')' : 'ชวน ' + x.name + ' ต่อแพ็กเกจ เหลือ ' + fmt(Math.max(0, i.total)) + ' ชม.'));
    }
    const from = m.offset && ym(st.start) === month ? Math.min(dayNo, Number(st.start.slice(8)) - 1) : 0;   // ก่อนวันเริ่มใช้ไม่มีข้อมูลรายวัน จึงไม่ลากเส้น
    return { cur, N, dayNo, from, clsNext, line, work, con, sold, cls, todo };
  }
  // วันที่ผ่านมาแล้วแต่ยังไม่ส่งรายงาน (ย้อนไม่เกิน 31 วัน และไม่ก่อนวันเริ่มใช้แอพ)
  function pending(st, today) {
    const r = [];
    for (let k = 1; k <= 31; k++) {
      const d = add(today, -k), x = st.days[d];
      if (x && x.sentAt || x && x.off) continue;
      if (hasWork(x) || (d >= st.start && !isOff(st, d))) r.push(d);
    }
    return r;
  }
  // เริ่มใช้กลางเดือนโดยยังไม่ใส่ยอดก่อนหน้า = MTD ยังไม่ครบ
  const needCarry = (st, m) => ym(st.start) === m && st.start.slice(8) !== '01' && !(st.months[m] || {}).offset && !Object.keys(st.days).some(d => ym(d) === m && d < st.start);
  function check(st, date) {
    const x = day(st, date), m = st.months[ym(date)] || {}, w = [];
    const nt = [...x.pt, ...x.cls, ...x.tmr.pt, ...x.tmr.cls].filter(p => !p.time).length;
    if (!m.conH && m.conB && m.soldB) w.push({ k: 'bg', t: 'Con BG ยังไม่มีชั่วโมง ในฟอร์มจะขึ้นแต่ยอดบาท' }); else if (!m.conH || !m.soldB) w.push({ k: 'bg', t: 'ยังไม่ได้ใส่ BG ของเดือนนี้' });
    if (needCarry(st, ym(date))) w.push({ k: 'bg', t: 'ยังไม่ได้ใส่ยอดยกมา MTD นับจากวันที่ ' + Number(st.start.slice(8)) });
    if (nt) w.push({ k: 'time', t: nt + ' รายการยังไม่ใส่เวลา' });
    const np = x.pt.filter(p => p.kind !== 'RA' && !p.pkgId && !p.old).length;
    if (np) w.push({ k: 'pkg', t: np + ' คนยังไม่ได้หักชั่วโมง (ไม่มีแพ็กเกจ)' });
    return w;
  }

  // ---------- นำเข้า ----------
  const arr = v => Array.isArray(v) ? v : [];
  const str = v => typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, 200) : '';
  const time = v => /^\d{1,2}:\d{2}$/.test(v || '') ? v.padStart(5, '0') : '';
  const kind = v => ['PT', '5ST', 'RA'].includes(v) ? v : 'PT';
  const clsType = v => (str(v).toUpperCase().match(/^[A-Z]+/) || [''])[0];
  const bgParse = s => { const m = str(s).match(/^\s*([\d,.]+)?\s*(?:\(\s*([\d,.]+)\s*\))?/) || []; return [n(m[1]), n(m[2])]; };
  const numMap = o => { const r = {}; for (const k in o || {}) if (/^\d+$/.test(k)) r[k] = n(o[k]); return r; };
  const three = (a, l) => Array.from({ length: l }, (_, i) => n(arr(a)[i]));

  // Pixel Office: local = {po_clients:'json', po_days:'json', ...}
  function fromPixel(local, today) {
    const get = (k, d) => { try { const v = typeof local[k] === 'string' ? JSON.parse(local[k]) : local[k]; return v == null ? d : v; } catch (e) { return d; } };
    const st = fresh(today), ref = get('po_clients', {}), pay = get('po_pay', {}), months = get('po_months', {}), days = get('po_days', {});
    st.members = arr(ref.list).filter(c => c && c.name).map(c => ({
      id: uid(), name: str(c.name), code: str(c.code), note: str(c.note), usual: Object.fromEntries(Object.entries(c.usual || {}).filter(([k]) => /^[0-6]$/.test(k)).map(([k, v]) => [k, time(v)])),
      pkgs: arr(c.pkgs).map(p => ({ id: uid(), name: str(p.name) || 'แพ็กเกจ', total: n((str(p.name).match(/(\d+)(?!.*\d)/) || [])[1]) || n(p.left), left0: n(p.left), expires: isDate(p.expires) ? p.expires : '' }))
    }));
    st.members.forEach(m => m.pkgs.forEach(p => { if (is5(p)) p.total = 5; p.total = Math.max(p.total, p.left0); }));
    const mem = name => st.members.find(m => m.name === name);
    const pts = a => arr(a).filter(p => p && p.name).map(p => ({ id: uid(), mid: (mem(p.name) || {}).id || '', name: str(p.name), kind: kind(p.kind), time: time(p.time), pkgId: '' }));
    const clss = a => arr(a).filter(c => c && c.type).map(c => ({ id: uid(), type: clsType(c.type), time: time(c.time) }));
    const conv = (t, tmr) => Object.assign(emptyDay(), { pt: pts(t.pt), cls: clss(t.cls), bf: three(t.bf, 3), bs: three(t.bs, 2),
      sold: arr(t.sold).map(s => ({ id: uid(), mid: (mem(s.name) || {}).id || '', name: str(s.name), tier: str(s.tier), hrs: n(s.hrs), final: n(s.final), pkgId: '' })),
      tmr: { pt: pts((tmr || {}).pt), cls: clss((tmr || {}).cls), other: [] } });
    for (const d in days) if (isDate(d) && d <= today && days[d]) {
      const x = conv(days[d], days[d].tmr), s = get('po_sent_' + d, {});
      x.pt.forEach(p => { p.old = true; }); x.sentAt = str(s.sentAt) || d + 'T12:00:00Z'; st.days[d] = x;
    }
    // เริ่มนับวันค้างส่งต่อจากวันที่ส่งล่าสุดในแอพเดิม
    const lastSent = Object.keys(st.days).sort().pop(); if (lastSent && lastSent < today) st.start = add(lastSent, 1);
    // วันที่กรอกค้างไว้แต่ยังไม่ส่ง: คนที่กด "เทรนแล้ว" ถูกหักไปแล้ว ที่เหลือหักในแอพนี้
    let unsent = 0;
    for (const k in local) {
      const d = (k.match(/^po_report_(\d{4}-\d{2}-\d{2})$/) || [])[1];
      if (!d || d > today || st.days[d]) continue;
      const s = get(k, {}); if (!s || !s.today) continue;
      const x = conv(s.today, s.tmr), raw = arr(s.today.pt).filter(p => p && p.name);
      if (!hasWork(x) && !x.tmr.pt.length && !x.tmr.cls.length) continue;
      st.days[d] = x; if (hasWork(x)) unsent++;
      x.pt.forEach((p, i) => { if (raw[i].charged) p.old = true; else p.pkgId = (pickPkg(st, mem(p.name), p.kind, d) || {}).id || ''; });
    }
    for (const k in months) if (/^\d{4}-\d{2}$/.test(k)) {
      const m = months[k] || {}, t = m.targets || {}, o = m.offset, c = bgParse(m.bgCon), s = bgParse(m.bgSold);
      st.months[k] = { conH: c[0] || n(t.ptcond), conB: c[1], soldH: s[0], soldB: s[1] || n(t.ptsold), cls: n(t.classtotal) || n(pay.classTarget) };
      if (o) st.months[k].offset = { con: n(o.con), five: n(o.fivestar), ra: n(o.ra), sold: n(o.sold), comm: n(o.comm), cls: Object.values(o.cls || {}).reduce((a, v) => a + n(v), 0), bf: three(o.bf, 3), bs: three(o.bs, 2) };
    }
    const r = pay.rate || {};
    st.cfg.rate = { pt: n(r.pt), fivestar: n(r.fivestar), bf3: n(r.bf3) }; st.cfg.classAdj = n(pay.classAdj); st.cfg.classTarget = n(pay.classTarget);
    st.cfg.commission = numMap(pay.commission);
    for (const h in ref.prices || {}) if (/^\d+$/.test(h)) st.cfg.prices[h] = three(ref.prices[h], 3);
    for (const w in ref.usualClass || {}) if (/^[0-6]$/.test(w)) { st.cfg.usualClass[w] = {}; for (const c in ref.usualClass[w]) if (CLASSES.includes(c)) st.cfg.usualClass[w][c] = time(ref.usualClass[w][c]); }
    return { st, info: { members: st.members.length, days: Object.keys(st.days).length, last: Object.keys(st.days).sort().pop() || '', unsent } };
  }
  function restore(o) {
    if (!o || o.kind !== 'fluke-report' || o.ver !== 1 || !Array.isArray(o.members) || !o.days || typeof o.days !== 'object') return null;
    const st = Object.assign(fresh(), o); st.months = o.months || {}; if (!Array.isArray(st.habits)) st.habits = []; if (!st.hlog || typeof st.hlog !== 'object') st.hlog = {}; st.plan = cleanPlan(st.plan);
    st.cfg = Object.assign(fresh().cfg, o.cfg); st.promos = cleanPromos(st.promos); st.members.forEach(m => { if (!isBd(m.bd)) delete m.bd; });
    st.cfg.classes = arr(st.cfg.classes).filter(c => c && clsName(c.type)).map(c => ({ type: clsName(c.type), min: n(c.min) || 60 }));
    for (const d in st.days) { if (!isDate(d)) { delete st.days[d]; continue; } st.days[d] = Object.assign(emptyDay(), st.days[d]); }
    return st;
  }
  return { WHO, isBd, bdayOn, promosOn, promosFor, promoPrice, clsMin, clsName, addClass, renameClass, conflicts, SHIFTS, OFFS, shiftOf, clsPlan, planned, setPlan, bgRate, conGoal, bgParse, streak, agenda, CLASSES, TIERS, uid, n, pad, iso, parse, add, ym, dim, diff, isDate, fmt, byTime, emptyDay, fresh, day, hasWork, used, left, pickPkg, memberInfo, totals, fluke, income, isOff, overview, pending, check, needCarry, commPct, mergeSettings, fromPixel, restore };
});

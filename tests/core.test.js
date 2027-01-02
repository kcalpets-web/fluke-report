const C=require('../js/core.js'),A=require('assert');let k=0;const T=(n,f)=>{f();k++;console.log('ok',n)};
const po={po_clients:JSON.stringify({list:[{name:'Anna T.',code:'1',usual:{1:'9:00'},pkgs:[{name:'Value 50',left:18,expires:'2027-02-19'}]},{name:'Mint R.',pkgs:[{name:'5ST',left:1,expires:''},{name:'Value 30',left:30,expires:'2027-03-01'}]},{name:'Old <b>',pkgs:[{name:'Value 10',left:3,expires:'2026-11-01'},{name:'Value 20',left:20,expires:'2027-01-01'}]}],prices:{30:[300,400,500]},usualClass:{1:{LMP:'09:15'}}}),
po_pay:JSON.stringify({rate:{pt:400,fivestar:300,bf3:300},classTarget:16,classAdj:250,commission:{30:2000}}),
po_months:JSON.stringify({'2026-11':{bgCon:'119 (124,355)',bgSold:'112 (119,840)',targets:{classtotal:16,ptcond:119,ptsold:119840},offset:{con:61,fivestar:2,ra:3,sold:129050,comm:4455,cls:{BP:4,EM:2,LMP:3,RPM:1}}}}),
po_days:JSON.stringify({'2026-11-28':d(3,1),'2026-11-29':d(1,2),'2026-11-30':d(3,0),'2026-12-01':d(4,0)}),
'po_report_2026-12-02':JSON.stringify({today:{pt:[{name:'Anna T.',kind:'PT',time:'9:00'},{name:'Mint R.',kind:'5ST',time:'10:00',charged:{pkg:'5ST',from:2,to:1}}],cls:[],bf:[0,1,0],bs:[0,0],sold:[],other:[]},tmr:{pt:[{name:'Anna T.',kind:'PT',time:'9:00'},{name:'X',kind:'RA',time:'10:00'}],cls:[]}}),'po_report_2026-12-09':JSON.stringify({today:{pt:[{name:'Anna T.'}]}})};
function d(c,r){return{pt:[...Array(c)].map((_,i)=>({name:i?'Mint R.':'Anna T.',kind:'PT',time:'9:00'})).concat([...Array(r)].map(()=>({name:'Dao',kind:'RA',time:'11:00'}))),cls:[{type:'BP (BodyPump)',time:'20:15'}],bf:[0,0,0],bs:[0,0],sold:[],other:[]}}
const {st,info}=C.fromPixel(po,'2026-12-02');
T('MTD พ.ย. = 68 / RA 6 และ ธ.ค. เริ่มใหม่เป็น 4',()=>{let t=C.totals(st,'2026-11','2026-11-30');A.deepEqual([t.con,t.ra,t.sold],[68,6,129050]);t=C.totals(st,'2026-12','2026-12-01');A.deepEqual([t.con,t.ra,t.sold],[4,0,0])});
T('ส่งย้อนหลังนับถึงวันนั้นเท่านั้น',()=>A.equal(C.totals(st,'2026-11','2026-11-29').con,65));
T('นำเข้า: วันเก่าไม่หักซ้ำ วันค้างหักเฉพาะที่ยังไม่หัก ไม่เอาวันอนาคต',()=>{A.equal(C.left(st,st.members[0].pkgs[0]),17);A.equal(C.left(st,st.members[1].pkgs[0]),1);A.deepEqual(info,{members:3,days:5,last:'2026-12-02',unsent:1});A.equal(st.days['2026-11-28'].cls[0].type,'BP');A.equal(st.members[1].pkgs[0].total,5)});
T('ฟอร์มตรงกับของเดิมทุกตัวอักษร',()=>A.equal(C.fluke(st,'2026-11-29'),`29/11/2026

Fluke

Con BG : 119 (124,355)
Con today : 1
BF : 0/0/0
BS : 0/0
RA : 2

MTD Con : 65
BF : 0/0/0
BS : 0/0
RA : 6

————————————————

Sold BG : 112 (119,840)
Sold today : 
MTD : 129,050

Booking tomorrow : 0`));
T('BG เดือนใหม่ไม่ยืมของเดือนเก่า + Booking ไม่นับ RA',()=>{const f=C.fluke(st,'2026-12-02');A.match(f,/Con BG : \nCon today : 2\nBF : 0\/1\/0/);A.match(f,/Booking tomorrow : 1$/);A.ok(C.check(st,'2026-12-02').some(w=>w.k==='bg'))});
T('เลือกแพ็กเกจ',()=>{A.equal(C.pickPkg(st,st.members[1],'5ST','2026-12-02').name,'5ST');A.equal(C.pickPkg(st,st.members[1],'PT','2026-12-02').name,'Value 30');A.equal(C.pickPkg(st,st.members[2],'PT','2026-12-02').name,'Value 20');A.equal(C.pickPkg(st,st.members[0],'RA','2026-12-02'),null)});
T('ลบรายการแล้วชั่วโมงกลับมา',()=>{const s=JSON.parse(JSON.stringify(st));s.days['2026-12-02'].pt.shift();A.equal(C.left(s,s.members[0].pkgs[0]),18)});
T('คลาสขาด: ระหว่างเดือนไม่หัก สิ้นเดือนหัก',()=>{const s=JSON.parse(JSON.stringify(st));s.months['2026-12']={cls:16};let i=C.income(s,'2026-12','2026-12-20');A.deepEqual([i.cls,i.pending],[0,3750]);i=C.income(s,'2026-12','2026-12-31');A.deepEqual([i.cls,i.pending],[-3750,0])});
T('รายได้: 5ST คิดเรตของตัวเอง',()=>{const i=C.income(st,'2026-12','2026-12-20');A.equal(i.teach,5*400+300)});
T('วันค้างส่ง: ข้ามวันหยุดและวันที่ส่งแล้ว',()=>{const s=JSON.parse(JSON.stringify(st));s.cfg.week={4:{off:true}};A.deepEqual(C.pending(s,'2026-12-05'),['2026-12-04','2026-12-02'])});
T('ภาพรวม: วันทำงานที่เหลือและเส้นสะสม',()=>{const s=JSON.parse(JSON.stringify(st));s.cfg.week={4:{off:true},5:{off:true}};s.months['2026-12']={conH:119};const o=C.overview(s,'2026-12','2026-12-23');A.equal(o.work,5);A.equal(o.line.length,24);A.equal(o.line[23],6);A.equal(o.con.rem,113)});
T('สำรอง/กู้คืนไปกลับเท่าเดิม และปฏิเสธไฟล์อื่น',()=>{A.deepEqual(C.restore(JSON.parse(JSON.stringify(st))),JSON.parse(JSON.stringify(st)));A.equal(C.restore({a:1}),null);A.equal(C.restore(null),null)});
T('เริ่มกลางเดือนต้องเตือนยอดยกมา',()=>{const s=C.fresh('2026-12-23');A.ok(C.needCarry(s,'2026-12'));A.ok(!C.needCarry(s,'2027-01'));s.months['2026-12']={offset:{con:40}};A.ok(!C.needCarry(s,'2026-12'));A.equal(C.totals(s,'2026-12').con,40);A.ok(!C.needCarry(C.fresh('2026-12-01'),'2026-12'))});
T('รายได้ประมาณจาก Sold และเติมตั้งค่าไม่ทับของเดิม',()=>{const s=C.fresh('2026-12-23');s.months['2026-12']={cls:16,offset:{con:58,sold:100000,cls:14}};A.ok(C.income(s,'2026-12','2026-12-23').noRate);s.cfg.rate.fivestar=999;const f={kind:'fluke-settings',ver:1,members:[{id:'a',name:'Anna T.',code:'',note:'',usual:{},pkgs:[]}],cfg:{rate:{pt:400,fivestar:300,bf3:300},classAdj:250,commission:{10:1000,20:3000},prices:{10:[10000,20000,0],20:[30000,0,0]},week:{4:{off:true}},usualClass:{}}};
const g=C.mergeSettings(s,f);A.equal(g.members,1);A.equal(g.st.cfg.rate.fivestar,999);A.deepEqual(g.st.months,s.months);let i=C.income(g.st,'2026-12','2026-12-23');A.equal(i.teach,23200);A.equal(Math.round(i.comm),8333);A.ok(i.est);A.equal(i.pending,500);g.st.months['2026-12'].offset.comm=5000;i=C.income(g.st,'2026-12','2026-12-23');A.equal(i.comm,5000);A.ok(!i.est);A.equal(C.overview(g.st,'2026-12','2026-12-23').from,22);A.equal(C.mergeSettings(s,{kind:'x'}),null)});
T('วันต่อเนื่อง และตารางวันนี้',()=>{const s=C.fresh('2026-12-20');s.hlog={'2026-12-20':['h1'],'2026-12-21':['h1','h2'],'2026-12-22':['h2']};A.equal(C.streak(s,'2026-12-23'),3);A.equal(C.streak(s,'2026-12-23','h1'),0);A.equal(C.streak(s,'2026-12-22','h2'),2);A.equal(C.streak(s,'2026-12-24'),0);s.days['2026-12-22']=C.emptyDay();s.days['2026-12-22'].tmr.cls.push({id:'a',type:'BP',time:'08:00'});A.ok(C.agenda(s,'2026-12-23').plan);A.equal(C.agenda(s,'2026-12-23').list[0].name,'คลาส BP');const o=C.fresh();delete o.habits;delete o.hlog;A.equal(C.restore(o).habits.length,5)});
T('เป้าสอนจากยอดบาท',()=>{const s=C.fresh('2026-12-23');s.months={'2026-11':{conH:100,conB:100000},'2026-12':{conB:110400}};A.deepEqual(C.conGoal(s,'2026-12'),{h:110,est:true});s.cfg.bgRate=1104;A.equal(C.conGoal(s,'2026-12').h,100);s.months['2026-12'].conH=119;A.deepEqual(C.conGoal(s,'2026-12'),{h:119,est:false});A.equal(C.conGoal(s,'2027-01').h,0)});
T('ตารางทั้งเดือน',()=>{const s=C.fresh('2027-01-01');s.cfg.week={4:{off:true},5:{off:true},6:{text:'G 12:00–21:00'}};s.cfg.usualClass={6:{BP:'12:15'},4:{RPM:'09:00'}};s.months['2027-01']={cls:16};
A.equal(C.shiftOf(s,'2027-01-02').code,'G');A.equal(C.clsPlan(s,'2027-01-07').length,0);A.ok(C.isOff(s,'2027-01-07'));A.equal(C.setPlan(s,'2027-01-07',{s:'A',c:[{type:'EM',time:'11:15'}]},true),4);A.ok(!C.isOff(s,'2027-01-28'));A.ok(C.isOff(s,'2027-02-04'));
let o=C.overview(s,'2027-01','2027-01-02');A.equal(o.clsNext,9);A.ok(o.todo.some(t=>/ต้องหาเพิ่มอีก 7/.test(t)));A.equal(C.totals(s,'2027-01').cls,0);A.equal(C.agenda(s,'2027-01-02').list[0].name,'คลาส BP');C.setPlan(s,'2027-01-07',null,false);A.ok(C.isOff(s,'2027-01-07'));
const g=C.mergeSettings(s,{kind:'fluke-settings',ver:1,cfg:{},plan:{'2027-01-03':{s:'PH',c:[]},'2027-01-04':{s:'A',c:[['LMP','9:15']]},bad:{s:'A'}}});A.equal(g.plan,2);A.equal(C.clsPlan(g.st,'2027-01-04')[0].time,'09:15');A.ok(C.isOff(g.st,'2027-01-03'));A.deepEqual(C.restore(JSON.parse(JSON.stringify(g.st))).plan,g.st.plan)});
T('ตรวจกะกับคลาสและนัด',()=>{const s=C.fresh('2027-01-01'),P=(d,sh,c)=>C.setPlan(s,d,{s:sh,c:c.map(([type,time])=>({type,time}))}),q=d=>C.conflicts(s,d).join('|');
P('2027-01-04','A',[['LMP','09:15']]);A.equal(q('2027-01-04'),'');P('2027-01-05','A',[['BP','20:15']]);A.match(q('2027-01-05'),/หลังเลิกกะ \(เลิก 14:45/);P('2027-01-06','G',[['EM','11:15']]);A.match(q('2027-01-06'),/ก่อนเข้ากะ \(เข้า 12:00/);P('2027-01-07','OFF',[['BP','12:15']]);A.match(q('2027-01-07'),/วันหยุด แต่มี คลาส BP 12:15/);
P('2027-01-08','A',[['LMP','14:00']]);A.equal(q('2027-01-08'),'');P('2027-01-08','A',[['BP','14:00']]);A.match(q('2027-01-08'),/14:00–15:00 จบหลังเลิกกะ/);P('2027-01-09','G',[['BP','12:15'],['RPM','13:00'],['EM','']]);A.match(q('2027-01-09'),/BP 12:15 ชนกับ คลาส RPM 13:00/);A.match(q('2027-01-09'),/EM ยังไม่ใส่เวลา/);P('2027-01-10','',[['BP','12:15']]);A.match(q('2027-01-10'),/ยังไม่ได้ใส่กะ/);A.equal(q('2027-01-20'),'');
P('2027-01-12','H',[['BP','20:15']]);s.days['2027-01-11']=C.emptyDay();s.days['2027-01-11'].tmr.pt.push({id:'1',name:'Anna T.',kind:'PT',time:'20:00'},{id:'2',name:'Beam S.',kind:'PT',time:'21:15'});A.equal(q('2027-01-12'),'Anna T. (PT) 20:00 ชนกับ คลาส BP 20:15|Beam S. (PT) 21:15–22:15 จบหลังเลิกกะ (เลิก 22:00)');
s.cfg.week={1:{text:'F 10:00–19:00'}};s.cfg.usualClass={1:{LMP:'09:15'}};A.match(q('2027-01-18'),/ก่อนเข้ากะ \(เข้า 10:00/)});
T('คลาสที่ตั้งเอง',()=>{const s=C.fresh('2027-01-01');A.equal(C.addClass(s,'  Yoga  Flow ',90),'Yoga Flow');A.equal(C.addClass(s,'yoga flow',60),'');A.equal(C.addClass(s,'bp',60),'');C.setPlan(s,'2027-01-04',{s:'A',c:[{type:'Yoga Flow',time:'13:30'}]});A.match(C.conflicts(s,'2027-01-04').join(),/13:30–15:00 จบหลังเลิกกะ/);
s.days['2027-01-04']=C.emptyDay();s.days['2027-01-04'].cls.push({id:'1',type:'Yoga Flow',time:'13:30'});A.ok(!C.renameClass(s,'Yoga Flow','BP'));A.ok(C.renameClass(s,'Yoga Flow','Yoga'));A.equal(s.plan['2027-01-04'].c[0].type,'Yoga');A.equal(s.days['2027-01-04'].cls[0].type,'Yoga');A.equal(C.totals(s,'2027-01').cls,1);
const r=C.restore(JSON.parse(JSON.stringify(s)));A.equal(r.plan['2027-01-04'].c[0].type,'Yoga');A.equal(C.clsMin(r,'Yoga'),90);const o=JSON.parse(JSON.stringify(s));delete o.cfg.classes;A.equal(C.restore(o).cfg.classes.length,4)});
T('โปรและวันเกิด',()=>{const s=C.fresh('2027-01-01');s.members=[{id:'a',name:'Anna T.',pkgs:[{id:'p'}]},{id:'b',name:'Beam S.',pkgs:[]}];const q=(id,who,from,to,min,max,off,x)=>Object.assign({id,name:id,who,from:'2027-01-'+from,to:'2027-01-'+to,min,max,off},x);
const g=C.mergeSettings(s,{kind:'fluke-settings',ver:1,cfg:{},bdays:{'anna t.':'01-12','Beam S.':'02-30'},promos:[q('R','renew','01','07',20,75,500),q('N','new','01','31',10,0,1000),q('B','bday','01','31',30,0,1500),q('X','any','01','31',10,20,0,{pct:15,prod:'Pro'}),q('C','any','01','31',0,0,0,{con:130}),q('bad','any','09','02',0,0,5)]});A.equal(g.promos,5);A.equal(g.bd,1);const z=g.st,f=(m,hrs,date,isNew)=>C.promosFor(z,{date:'2027-01-'+date,hrs,m,isNew}).map(p=>p.id).join();
A.equal(f(z.members[0],30,'07',false),'B,R');A.equal(f(z.members[0],30,'08',false),'B');A.equal(f(z.members[0],10,'05',false),'');A.equal(f(z.members[1],10,'05',true),'N');z.members[1].bd='03-01';A.equal(f(z.members[1],30,'05',true),'N');A.equal(C.promoPrice({off:500},32400),31900);A.equal(C.promoPrice({pct:15},1000),850);
A.equal(C.bdayOn(z,'2027-01-12').length,1);z.members[1].bd='02-29';A.equal(C.bdayOn(z,'2027-02-28').length,1);A.equal(C.bdayOn(z,'2028-02-28').length,0);const again=C.mergeSettings(z,{kind:'fluke-settings',ver:1,cfg:{},promos:[q('R','renew','01','07',20,75,600)]}).st;A.equal(again.promos.length,5);A.deepEqual(C.restore(JSON.parse(JSON.stringify(z))).promos,z.promos)});
console.log(k+' ผ่าน');

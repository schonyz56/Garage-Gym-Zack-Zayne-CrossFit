const fs=require('fs'),vm=require('vm');let c={window:{}};vm.createContext(c);vm.runInContext(fs.readFileSync('data/movements.js','utf8'),c);const m=c.window.MOVEMENTS;if(m.length<150)throw Error('Movement library too small');let names=new Set(m.map(x=>x.name));if(names.size!==m.length)throw Error('Duplicate movement names');for(const x of m){if(!x.category||!Array.isArray(x.equipment)||!['Green','Yellow','Red'].includes(x.defaultLevel))throw Error('Bad movement '+x.name)}console.log(`PASS: ${m.length} unique structured movements validated`);
const engineContext={window:{}};vm.createContext(engineContext);vm.runInContext(fs.readFileSync('engine.js','utf8'),engineContext);
const e=engineContext.window.WOODCREST;
for(const days of [3,4,5]) { const schedule=Array.from(e.schedule(days));if(schedule.length!==days)throw Error('Schedule length '+days);const all=schedule.flatMap(day=>Array.from(e.plan(days,day).lifts));for(const lift of ['squat','bench','deadlift','press'])if(!all.includes(lift))throw Error('Missing lift '+lift+' for '+days); }
if(e.plan(3,'Tuesday').rest!==true)throw Error('3-day recovery day');
if(e.prescription('squat',4,{weight:200,reps:1},'Normal').sets!==2)throw Error('Recovery week');
if(e.trainingMax({weight:200,reps:1})!==185)throw Error('Training max');
if(e.quality([{name:'Deadlift',category:'Hinge',defaultLevel:'Green'},{name:'Back squat',category:'Squat',defaultLevel:'Green'}],e.plan(3,'Friday')))throw Error('Fatigue gate');
console.log('PASS: 3/4/5-day planning, strength cycle and fatigue checks');

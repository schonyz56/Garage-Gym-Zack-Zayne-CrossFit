/* Woodcrest programming engine v2: independent of the user interface. */
(function(root) {
  'use strict';
  const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday'];
  const LIFTS={squat:{name:'Back squat',category:'Squat'},bench:{name:'Bench press',category:'Press'},deadlift:{name:'Deadlift',category:'Hinge'},press:{name:'Strict press',category:'Press'}};
  const WEEKS={1:{sets:3,reps:5,pct:.725},2:{sets:4,reps:4,pct:.775},3:{sets:5,reps:3,pct:.825},4:{sets:2,reps:5,pct:.625}};
  const PLAN={
    3:[{objective:'Strength + Conditioning',lifts:['squat'],domain:'short',intensity:'high'}, {objective:'Strength-Focused',lifts:['bench','press'],domain:'interval',intensity:'moderate'}, {objective:'Strength + Conditioning',lifts:['deadlift'],domain:'moderate',intensity:'moderate'}],
    4:[{objective:'Strength + Conditioning',lifts:['squat'],domain:'short',intensity:'high'}, {objective:'Strength + Conditioning',lifts:['bench'],domain:'moderate',intensity:'moderate'}, {objective:'Strength-Focused',lifts:['deadlift'],domain:'easy',intensity:'low'}, {objective:'Strength + Conditioning',lifts:['press'],domain:'interval',intensity:'high'}],
    5:[{objective:'Strength + Conditioning',lifts:['squat'],domain:'short',intensity:'high'}, {objective:'Strength + Conditioning',lifts:['bench'],domain:'interval',intensity:'moderate'}, {objective:'Aerobic + Mobility',lifts:[],domain:'long',intensity:'low'}, {objective:'Strength-Focused',lifts:['deadlift','press'],domain:'easy',intensity:'low'}, {objective:'CrossFit-Focused',lifts:[],domain:'long',intensity:'high'}]
  };
  const ACCESSORIES={squat:['Dumbbell row','Dead bug'],bench:['Dumbbell reverse lunge','Band row'],deadlift:['Split squat','Side plank'],press:['Dumbbell row','Suitcase carry']};
  function schedule(days) { return Number(days)===3?['Monday','Wednesday','Friday']:DAYS.slice(0,Number(days)===4?4:5); }
  function plan(days, day) {
    const names=schedule(days), i=names.indexOf(day);
    if(i<0)return {day,rest:true,objective:'Recovery / optional easy activity',lifts:[],domain:'easy',intensity:'low'};
    return Object.assign({day,rest:false},PLAN[names.length][i]);
  }
  function trainingMax(record) {
    if(!record || !(Number(record.weight)>0))return null;
    const reps=[1,3,5].includes(Number(record.reps))?Number(record.reps):1;
    const estimate=Number(record.weight)*(1+reps/30);
    return Math.round(estimate*(reps===1?.90:.85)/5)*5;
  }
  function prescription(lift,week,record,effort) {
    const w=WEEKS[week]||WEEKS[1], tm=trainingMax(record), isDeadlift=lift==='deadlift';
    const sets=isDeadlift?(week===2?3:week===3?4:week===4?2:3):w.sets;
    const reps=isDeadlift?(week===1?4:week===2?3:week===3?2:3):w.reps;
    const reduced=effort==='Easy';
    const pct=reduced?.625:w.pct;
    return {name:LIFTS[lift].name,category:LIFTS[lift].category,sets:reduced?2:sets,reps,percent:pct,load:tm?Math.max(5,Math.round(tm*pct/5)*5):null,tm,rir:week===4||reduced?'3–4':'2–3'};
  }
  function describe(m) {
    const n=m.name.toLowerCase(), c=m.category;
    const pattern=/lunge|split squat|step-up/.test(n)?'lunge':/burpee/.test(n)?'fullbody':/snatch|clean|jerk|thruster/.test(n)?'power':c==='Conditioning'?'engine':c.toLowerCase();
    const grip=/pull-up|hang|row|carry|deadlift|snatch|clean|rope/.test(n)?2:0;
    const structural=/deadlift|squat|lunge|jump|snatch|clean|good morning/.test(n)?2:0;
    const skill=m.defaultLevel==='Yellow'?2:m.defaultLevel==='Red'?3:1;
    return {pattern,grip,structural,skill,engine:c==='Conditioning'};
  }
  function quality(moves,plan) {
    if(!moves.length || moves.some(m=>!m||!m.name))return false;
    const names=new Set(moves.map(m=>m.name)); if(names.size!==moves.length)return false;
    const a=moves.map(describe);
    if(a.filter(x=>x.skill>=2).length>1)return false;
    if(a.reduce((s,x)=>s+x.grip,0)>=6)return false;
    if(a.reduce((s,x)=>s+x.structural,0)>=6)return false;
    if(plan.lifts.includes('deadlift') && a.filter(x=>x.structural>=2).length>1)return false;
    if(plan.lifts.includes('squat') && a.filter(x=>x.pattern==='squat'||x.pattern==='lunge').length>1)return false;
    return true;
  }
  function formats(plan,recent) {
    const byDomain={short:['For Time','21-15-9','Ladder','Intervals'],moderate:['For Time','Ladder','Buy-In / Cash-Out','AMRAP','Chipper'],interval:['Intervals','EMOM','E2MOM'],long:['Chipper','For Time','Buy-In / Cash-Out','AMRAP'],easy:['Intervals','For Time']};
    let formats=byDomain[plan.domain]||byDomain.moderate;
    const recent3=(recent||[]).slice(-3), recent10=(recent||[]).slice(-10);
    const timed=['AMRAP','EMOM','E2MOM','Death By'];
    formats=formats.filter(f=>!(recent3.length>=2&&recent3.slice(-2).every(x=>x===f)) && !(timed.includes(f)&&recent10.filter(x=>timed.includes(x)).length>=3));
    return formats.length?formats:byDomain[plan.domain]||byDomain.moderate;
  }
  root.WOODCREST={DAYS,LIFTS,WEEKS,schedule,plan,trainingMax,prescription,describe,quality,formats,ACCESSORIES};
})(window);

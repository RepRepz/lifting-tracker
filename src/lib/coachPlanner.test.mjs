import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { sessionCandidates } from './coachSessionSelection.js';

// Run the production planner and rotation, not a second implementation of them.
const source=readFileSync(new URL('../LiftingTracker.jsx',import.meta.url),'utf8');
const production=source.slice(source.indexOf('const splitLabelOf ='),source.indexOf('\nfunction coachTips('));
const muscles=['Chest','Triceps','Shoulders','Back','Biceps','Legs','Abs'];
const targets={Chest:14,Triceps:12,Shoulders:14,Back:16,Biceps:12,Legs:16,Abs:10};
const today='2026-12-16';
const sig=ms=>(ms||[]).slice().sort().join('+');
const quick=(muscle,sets=6,date=today,id=1)=>({muscle,sets,date,id,muscleOnly:true,quick:true});
function harness(profile={},log=[],extra={}) {
  const context={sessionCandidates,MUSCLES:muscles,
    GROUP_MUSCLES:{push:['Chest','Shoulders','Triceps'],pull:['Back','Biceps'],legs:['Legs']},
    ARNOLD_MUSCLES:{cb:['Chest','Back'],sa:['Shoulders','Biceps','Triceps'],legs:['Legs']},
    ALL_UPPER:['Chest','Back','Shoulders','Biceps','Triceps'],SPLITS:{},
    todayStr:()=>today,gymDayStr:()=>today,
    setTargetsOf:()=>targets,goalModeOf:()=>'hypertrophy',
    entryPrimaryMuscles:(e,map)=>e.muscleOnly?[e.muscle]:(map[e.exercise]?.primary||[]),
    entryMuscleCredits:(e,map)=>e.muscleOnly?[[e.muscle,1]]:[...(map[e.exercise]?.primary||[]).map(m=>[m,1]),...(map[e.exercise]?.secondary||[]).map(m=>[m,.5])],
    setCountOf:e=>e.muscleOnly?e.sets:1,
    dayGap:(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000),
    inRollingDays:(date,end)=>date<=end&&Date.parse(end)-Date.parse(date)<7*86400000,
    splitSignature:sig,manualSplitFinished:(d,date,ms)=>d.profile.coachFinishedWorkouts?.[date]===sig(ms),
    qualifyingLiftDates:()=>new Set([today]),isPushupEntry:()=>false,
    regionalCreditsOf:()=>[],fmtSets:String,fmtDate:String,
    ...extra,
  };
  vm.createContext(context);
  vm.runInContext(production,context);
  const data={profile:{split:'custom',...profile},log};
  context.data=data;context.map={};
  return {data,context,plan:()=>vm.runInContext('todayWorkoutPlan(data,map)',context),position:()=>vm.runInContext('customCyclePosition(data,data.log,map)',context),progress:ms=>{context.ms=ms;return vm.runInContext('splitSessionProgress(data,data.log,map,gymDayStr(),ms)',context);}};
}
const custom=[{id:'cb',muscles:['Chest','Back']},{id:'la',muscles:['Legs','Abs']},{id:'arms',muscles:['Shoulders','Triceps','Biceps']},{id:'rest',rest:true},{id:'ct',muscles:['Chest','Triceps']},{id:'bb',muscles:['Back','Biceps']}];

for(const [split,groups] of Object.entries({
  ppl:[['Chest','Shoulders','Triceps'],['Back','Biceps'],['Legs']],
  arnold:[['Chest','Back'],['Shoulders','Biceps','Triceps'],['Legs']],
  upperlower:[['Chest','Back','Shoulders','Biceps','Triceps'],['Legs']],
  phul:[['Chest','Back','Shoulders','Biceps','Triceps'],['Legs']],
  fullbody:[['Chest','Back','Legs']],
  bro:muscles.filter(m=>m!=='Abs').map(m=>[m]),
  other:muscles.map(m=>[m]),
  custom:custom.filter(d=>!d.rest).map(d=>d.muscles),
})) {
  for(const order of ['forward','reverse']) test(`${split}: ${order} workout/day order selects every matching session`,()=>{
    for(const group of (order==='reverse'?[...groups].reverse():groups)) {
      const entries=(order==='reverse'?[...group].reverse():group).map((m,i)=>quick(m,6,today,i+1));
      const h=harness({split,customSplit:order==='reverse'?[...custom].reverse():custom},entries);
      const before=JSON.stringify(h.data);
      const plan=h.plan();
      assert.equal(sig(plan.muscles),sig(group));
      assert.equal(plan.clarification,null);
      assert.equal(JSON.stringify(h.data),before,'planning must not mutate logs/settings');
    }
  });
}
test('custom pending workout survives an out-of-order day and remains queued tomorrow',()=>{
  const h=harness({customSplit:custom,coachPendingSplit:{id:'cb',signature:sig(['Chest','Back']),since:'2026-12-15'}},[
    quick('Back',12,'2026-12-15'),quick('Biceps',6,'2026-12-15',2),
  ]);
  assert.equal(h.position().cycle[h.position().idx].id,'cb');
  assert.equal(sig(h.plan().muscles),'Back+Chest');
});
test('finishing pending workout resolves it without deleting past logs',()=>{
  const h=harness({customSplit:custom,coachPendingSplit:{id:'cb',signature:sig(['Chest','Back']),since:'2026-12-15'}},[
    quick('Chest',7,'2026-12-15'),quick('Back',8,'2026-12-15',2),
  ]);
  assert.equal(h.position().pendingResolved,true);
  assert.equal(h.position().cycle[h.position().idx].id,'la');
  assert.equal(h.data.log.length,2);
});
test('deleted pending day does not pin rotation to a nonexistent split',()=>{
  const h=harness({customSplit:custom,coachPendingSplit:{id:'gone',signature:'Gone',since:'2026-12-15'}});
  assert.equal(h.position().cycle[h.position().idx].id,'cb');
});
test('optional rest-day catch-up never reanchors the normal rotation',()=>{
  const h=harness({customSplit:custom,coachRestCatchupDates:{'2026-12-15':true}},[
    quick('Back',12,'2026-12-15'),quick('Biceps',6,'2026-12-15',2),
  ]);
  assert.equal(h.position().cycle[h.position().idx].id,'cb');
});
test('warm-ups never select or finish another workout',()=>{
  const h=harness({split:'ppl'},[{...quick('Legs',20),effort:'Warm-up'},quick('Back'),quick('Biceps',6,today,2)]);
  assert.equal(sig(h.plan().muscles),'Back+Biceps');
});
test('secondary-only arm credit does not select an arms workout',()=>{
  const h=harness({split:'ppl'},Array.from({length:8},(_,i)=>({id:i+1,date:today,exercise:'row'})));
  h.context.map={row:{primary:['Back'],secondary:['Biceps']}};
  assert.equal(sig(h.plan().muscles),'Back+Biceps');
  assert.equal(h.plan().clarification,null);
});
test('logging extra sets never increases the recommended denominator',()=>{
  const h=harness({split:'ppl'},[quick('Back',6),quick('Biceps',6,today,2)]);
  const before=h.plan().rows.map(r=>[r.muscle,r.goal]);
  h.data.log.push(quick('Back',20,today,3),quick('Biceps',20,today,4));
  assert.equal(JSON.stringify(h.plan().rows.map(r=>[r.muscle,r.goal])),JSON.stringify(before));
});
test('split day completion cannot be manufactured entirely by secondary credits',()=>{
  const h=harness({split:'ppl'},Array.from({length:12},(_,i)=>({id:i+1,date:today,exercise:'press'})));
  h.context.map={press:{primary:['Chest'],secondary:['Triceps','Shoulders']}};
  assert.equal(h.progress(['Shoulders','Biceps','Triceps']).complete,false);
});
test('rotation uses the workout date at the overnight gym-day boundary',()=>{
  const h=harness({customSplit:[{id:'cb',muscles:['Chest','Back']},{id:'rest',rest:true}]},[
    quick('Chest',7),quick('Back',8,today,2),
  ],{todayStr:()=> '2026-12-17'});
  assert.equal(h.position().cycle[h.position().idx].id,'cb');
});
test('out-of-order logs cannot erase a queued day when Dashboard was never opened',()=>{
  const h=harness({customSplit:custom},[
    quick('Chest',7,'2026-12-13'),quick('Back',8,'2026-12-13',2),
    quick('Shoulders',7,'2026-12-15',3),quick('Triceps',6,'2026-12-15',4),quick('Biceps',6,'2026-12-15',5),
  ]);
  // Legs+Abs was never completed; logging Arms must not jump directly to Rest.
  assert.equal(h.position().cycle[h.position().idx].id,'la');
});
test('pending day completed today stays on its completed card until next gym day',()=>{
  const h=harness({customSplit:custom,coachPendingSplit:{id:'cb',signature:sig(['Chest','Back']),since:'2026-12-15'}},[
    quick('Chest',7),quick('Back',8,today,2),
  ]);
  assert.equal(h.position().cycle[h.position().idx].id,'cb');
  assert.equal(h.position().pendingResolved,true);
});
test('normal rest days pass with calendar time but unfinished training days do not',()=>{
  const cycle=[{id:'cb',muscles:['Chest','Back']},{id:'rest',rest:true},{id:'legs',muscles:['Legs']}];
  for(const [date,expected] of [['2026-12-15','rest'],['2026-12-14','legs'],['2026-12-01','legs']]) {
    const h=harness({customSplit:cycle},[quick('Chest',7,date),quick('Back',8,date,2)]);
    assert.equal(h.position().cycle[h.position().idx].id,expected);
  }
});
test('a partial day never advances a custom queue',()=>{
  const h=harness({customSplit:custom},[quick('Back',12,'2026-12-15')]);
  assert.equal(h.position().cycle[h.position().idx].id,'cb');
});
test('manual finish still works as an explicit override',()=>{
  const h=harness({customSplit:custom,coachFinishedWorkouts:{'2026-12-15':sig(['Chest','Back'])}},[quick('Back',1,'2026-12-15')]);
  assert.equal(h.position().cycle[h.position().idx].id,'la');
});
test('a restart ignores older completed workouts',()=>{
  const h=harness({customSplit:custom,cycleRestartAt:100,cycleStart:today},[
    quick('Chest',7,'2026-12-15',1),quick('Back',8,'2026-12-15',2),
  ]);
  assert.equal(h.position().cycle[h.position().idx].id,'cb');
});
test('finishing a pending day via rest catch-up remains resolved after marker cleanup',()=>{
  const h=harness({customSplit:custom,coachRestCatchupDates:{'2026-12-15':true},coachPendingSplit:{id:'cb',signature:sig(['Chest','Back']),since:'2026-12-15'}},[
    quick('Chest',7,'2026-12-15'),quick('Back',8,'2026-12-15',2),
  ]);
  assert.equal(h.position().cycle[h.position().idx].id,'la');
  delete h.data.profile.coachPendingSplit;
  assert.equal(h.position().cycle[h.position().idx].id,'la');
});
test('future-dated work never resets last-trained dates',()=>{
  const h=harness({split:'ppl'},[quick('Back',6,'2026-12-20')]);
  assert.equal(vm.runInContext('meaningfulLastTrained(data,data.log,map).Back',h.context),undefined);
});
test('all-rest and empty custom routines remain safe',()=>{
  const h=harness({customSplit:[{id:'r1',rest:true},{id:'r2',rest:true}],cycleStart:'2020-01-01'});
  assert.equal(h.plan().rest,true);
  assert.equal(harness({customSplit:[]}).plan().rows.length,0);
});
test('explicit rest skip shows the next day without changing the split',()=>{
  const cycle=[{id:'r',rest:true},{id:'legs',muscles:['Legs']}];
  const h=harness({customSplit:cycle,coachRestSkip:{date:today,fromId:'r'},cycleStart:today});
  assert.equal(sig(h.plan().muscles),'Legs');
  assert.equal(h.plan().restSkipApplied,true);
  assert.equal(h.data.profile.customSplit[0].rest,true);
});

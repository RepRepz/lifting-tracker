import test from 'node:test';
import assert from 'node:assert/strict';
import { sessionCandidates } from './coachSessionSelection.js';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const days = [
  {id:'chest-back',muscles:['Chest','Back']},
  {id:'legs',muscles:['Legs','Abs']},
  {id:'arms',muscles:['Shoulders','Triceps','Biceps']},
  {id:'push',muscles:['Chest','Triceps']},
  {id:'pull',muscles:['Back','Biceps']},
];
test('Mitch: 12 quick Back sets and 6 quick Biceps sets match Back+Biceps, not two partial days',()=>{
  assert.deepEqual(sessionCandidates(days,{Back:12,Biceps:6}).map(c=>c.id),['pull']);
});
test('match is independent of logging order and configured day order',()=>{
  assert.deepEqual(sessionCandidates([...days].reverse(),{Biceps:6,Back:12}).map(c=>c.id),['pull']);
});
test('one-muscle starts retain alternative days rather than inventing a full match',()=>{
  assert.deepEqual(sessionCandidates(days,{Back:3}).map(c=>c.id),['chest-back','pull']);
});
test('genuinely mixed push and pull work keeps both choices',()=>{
  assert.deepEqual(sessionCandidates(days,{Chest:6,Triceps:3,Back:6,Biceps:3}).map(c=>c.id),['chest-back','arms','push','pull']);
});
test('no primary work never chooses a split day',()=>{
  assert.deepEqual(sessionCandidates(days,{}),[]);
});
test('presets and custom days use the same rule without modifying their configuration',()=>{
  const before=JSON.stringify(days);
  sessionCandidates(days,{Chest:6,Triceps:3});
  assert.equal(JSON.stringify(days),before);
  assert.deepEqual(sessionCandidates(days,{Chest:6,Triceps:3}).map(c=>c.id),['push']);
});

test('full coach planner follows Mitch’s out-of-order quick session, preserving the queued day',()=>{
  // Execute the actual planner, with deterministic date/credit adapters. No account
  // data or live writes: this recreates the set counts visible in the report.
  const source=readFileSync(new URL('../LiftingTracker.jsx',import.meta.url),'utf8');
  const planner=source.slice(source.indexOf('function todayWorkoutPlan('),source.indexOf('\nfunction coachTips('));
  const today='2026-12-16';
  const profile={split:'custom',customSplit:days,coachPrefs:{focusStyle:'overdue',staleDays:7}};
  const log=['Back','Back','Back','Back','Biceps','Biceps'].map((muscle,i)=>({id:i+1,date:today,muscle,quick:true,sets:3}));
  const data={profile,log};
  const signature=muscles=>(muscles||[]).slice().sort().join('+');
  const context={data,sessionCandidates,Date,Math,Set,Number,Object,
    MUSCLES:['Chest','Back','Biceps','Triceps','Shoulders','Legs','Abs'],
    gymDayStr:()=>today,coachPrefsOf:d=>d.profile.coachPrefs,
    setTargetsOf:()=>({Chest:14,Back:16,Biceps:12,Triceps:12,Shoulders:14,Legs:16,Abs:10}),
    splitFrequencyOf:()=>({Back:2,Biceps:2}),meaningfulLastTrained:()=>({}),
    entryMuscleCredits:e=>[[e.muscle,1]],setCountOf:e=>e.sets,
    inRollingDays:()=>true,splitCatchUp:()=>null,dayGap:()=>7,
    meaningfulDoseFor:()=>3,goalModeOf:()=>'hypertrophy',
    customCyclePosition:()=>({cycle:days,idx:0}),
    groupsLoggedOn:entries=>new Set(entries.map(e=>e.muscle)),
    entryPrimaryMuscles:e=>[e.muscle],isPushupEntry:()=>false,
    qualifyingLiftDates:()=>new Set([today]),splitSignature:signature,
    splitSessionProgress:(_d,entries,_map,date,muscles)=>({
      total:entries.filter(e=>e.date===date&&muscles.includes(e.muscle)).reduce((s,e)=>s+e.sets,0),
      complete:muscles.every(m=>entries.filter(e=>e.date===date&&e.muscle===m).reduce((s,e)=>s+e.sets,0)>=3),
    }),naturalList:muscles=>muscles.join(' and '),subgroupCreditsOn:()=>[],
    fmtSets:String,fmtDate:String,splitLabelOf:()=> 'custom split',
  };
  const before=JSON.stringify(data);
  const result=vm.runInNewContext(`${planner}; todayWorkoutPlan(data, {})`,context);
  assert.equal(signature(result.muscles),'Back+Biceps');
  assert.equal(result.clarification,null);
  assert.equal(signature(result.scheduledMuscles),'Back+Chest');
  assert.equal(result.diverged,true);
  assert.equal(result.rows.find(r=>r.muscle==='Back').done,12);
  assert.equal(result.rows.find(r=>r.muscle==='Biceps').done,6);
  assert.equal(JSON.stringify(data),before);
});

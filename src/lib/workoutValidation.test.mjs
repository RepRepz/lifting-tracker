import test from "node:test";
import assert from "node:assert/strict";
import { validWorkoutSet, timedRecordSummary } from "./workoutValidation.js";

test("zero external load is valid, while missing weighted load is not",()=>{
  assert.ok(validWorkoutSet({weight:"0",reps:"8"}));
  assert.equal(validWorkoutSet({weight:"",reps:"8"}),false);
  assert.ok(validWorkoutSet({weight:"",reps:"8",bodyweight:true}));
});
for(const value of ["-1","0","1.5","Infinity","NaN",""]){
  test(`reject invalid reps/time ${JSON.stringify(value)} in add and edit`,()=>{
    assert.equal(validWorkoutSet({weight:25,reps:value}),false);
    assert.equal(validWorkoutSet({weight:"",seconds:value,timed:true}),false);
  });
}
test("reject negative/non-finite loads and bad set numbers",()=>{
  for(const weight of [-5,Infinity,NaN])assert.equal(validWorkoutSet({weight,reps:8}),false);
  for(const set of [0,-1,1.5])assert.equal(validWorkoutSet({weight:25,reps:8,set}),false);
});
test("timed and weighted timed sets accept valid seconds",()=>{
  assert.ok(validWorkoutSet({weight:"",seconds:45,timed:true}));
  assert.ok(validWorkoutSet({weight:10,seconds:45,timed:true}));
});
test("drop sets must be complete and valid; zero-load drop is allowed",()=>{
  const base={weight:45,reps:8};
  assert.ok(validWorkoutSet({...base,drops:[{weight:25,reps:6},{weight:0,reps:8}]}));
  assert.equal(validWorkoutSet({...base,drops:[{weight:25,reps:""}]}),false);
  assert.equal(validWorkoutSet({...base,drops:[{weight:-5,reps:6}]}),false);
});
test("timed records exclude warmups and compute duration and load-time separately",()=>{
  const result=timedRecordSummary([{seconds:45,weight:10},{seconds:60,weight:0},{seconds:999,weight:100,effort:"Warm-up"}]);
  assert.equal(result.bestSeconds,60);
  assert.equal(result.maxLoad,10);
  assert.equal(result.bestLoadTime,450);
  assert.equal(timedRecordSummary([{reps:8,weight:10}]),null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {positiveNumber,validNutrition,validCardioInput,functionErrorMessage} from './inputValidation.js';
test('body weights, quantities and durations require finite positive numbers',()=>{
  for(const value of [-10,0,'',Infinity,NaN,'oops'])assert.equal(positiveNumber(value),false);
  assert.ok(positiveNumber('203.6'));
});
test('nutrition permits zero-calorie foods but rejects negative or invalid macros',()=>{
  assert.ok(validNutrition({name:'Water',kcal:'0',protein:'',carb:'',fat:''}));
  for(const key of ['kcal','protein','carb','fat'])assert.equal(validNutrition({name:'Food',kcal:100,[key]:-1}),false);
  assert.equal(validNutrition({name:' ',kcal:100}),false);
  assert.equal(validNutrition({name:'Food',kcal:Infinity}),false);
  assert.equal(validNutrition({name:'Food',kcal:100,grams:-1}),false);
  assert.equal(validNutrition({kcal:0},{goals:true}),false);
});
test('edge errors expose useful server messages rather than generic non-2xx text',async()=>{
  const response=new Response(JSON.stringify({error:'Token has been expired or revoked.'}));
  assert.match(await functionErrorMessage({message:'non-2xx',context:response}),/Reconnect Google\/Fitbit/);
  assert.equal(await functionErrorMessage({message:'Offline'}),'Offline');
  assert.equal(await functionErrorMessage({message:'non-2xx',context:new Response('not JSON')}),'non-2xx');
});
test('cardio validates duration, intensity, whole steps, and machine calories',()=>{
  const sport={activity:'Run',type:'Sport',duration:10,intensity:'Moderate'};
  assert.ok(validCardioInput(sport));
  assert.ok(validCardioInput({...sport,duration:0.5}));
  for(const duration of [-5,0,'',Infinity])assert.equal(validCardioInput({...sport,duration}),false);
  assert.equal(validCardioInput({...sport,intensity:''}),false);
  assert.equal(validCardioInput({activity:'Walk',type:'Steps',steps:1.5}),false);
  assert.ok(validCardioInput({activity:'Walk',type:'Steps',steps:100,duration:''}));
  assert.equal(validCardioInput({activity:'Treadmill',type:'Machine',duration:10,calories:-1}),false);
});

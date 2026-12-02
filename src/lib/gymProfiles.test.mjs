import test from "node:test";
import assert from "node:assert/strict";
import { activeGymId, matchesGym, gymLabel } from "./gymProfiles.js";

test("gym profiles isolate original, A, and B without rewriting history", () => {
  const entries = [{weight:100}, {gym:"a",weight:40}, {gym:"b",weight:70}];
  for (const [id, expected] of [["",100],["a",40],["b",70]]) {
    assert.deepEqual(entries.filter(e=>matchesGym(e,true,id)).map(e=>e.weight),[expected]);
  }
  assert.equal(entries.filter(e=>matchesGym(e,true,"ALL")).length,3);
  assert.equal(entries.filter(e=>matchesGym(e,false,"b")).length,3);
  assert.equal(entries[0].gym,undefined);
});
test("active profile survives navigation and safely handles a removed gym", () => {
  const data={gyms:[{id:"b",name:"Gym B"}],profile:{activeGymId:"b"}};
  assert.equal(activeGymId(data),"b");
  assert.equal(gymLabel(data.gyms,activeGymId(data)),"Gym B");
  assert.equal(activeGymId({...data,gyms:[]}),"");
  assert.equal(activeGymId({}),"");
});

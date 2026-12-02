import test from 'node:test';
import assert from 'node:assert/strict';
import {csvEsc} from './exportCsv.js';
test('CSV quotes commas, quotes, newlines, and carriage returns',()=>{
  assert.equal(csvEsc('a,b'),'"a,b"');
  assert.equal(csvEsc('a"b'),'"a""b"');
  assert.equal(csvEsc('a\rb'),'"a\rb"');
  assert.equal(csvEsc(null),'');
});
test('CSV neutralizes formula-like user text without altering numeric values',()=>{
  for(const value of ['=1+1','+SUM(A1)','@SUM(A1)','-cmd','\t=1'])assert.ok(csvEsc(value).startsWith("'"));
  assert.equal(csvEsc(-5),'-5');
  assert.equal(csvEsc('Bench Press'),'Bench Press');
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {heads} from '../public/heads.js';

const names=['maya','dante','elena','luca','amara','priya','tane','erik'];
const read=path=>readFileSync(new URL('../'+path,import.meta.url));
test('roster and race crew retain the same driver order',()=>{
 for(const path of ['src/App.tsx','public/cockpit.js']){
  const src=read(path).toString().toLowerCase();
  const offsets=names.map(name=>src.indexOf("['"+name+"'"));
  assert.ok(offsets.every((v,i)=>v>=0 && (!i || v>offsets[i-1])));
 }
});
test('every driver has a different closed, finite portrait mesh and texture',()=>{
 assert.equal(heads.length,names.length);
 assert.equal(new Set(heads.map(h=>h.join(','))).size,8);
 for(const [i,name] of names.entries()){
  const xyz=heads[i];
  assert.equal(xyz.length,129*65*3);
  assert.ok(xyz.every(n=>Number.isFinite(n)&&Math.abs(n)<200));
  for(let row=0;row<65;row++){
   const start=row*129*3;
   assert.deepEqual(xyz.slice(start,start+3),xyz.slice(start+384,start+387));
  }
  assert.equal(read(`public/${name}-head.webp`).toString('ascii',8,12),'WEBP');
  assert.equal(read(`public/${name}.jpg`).readUInt16BE(),0xffd8);
 }
});

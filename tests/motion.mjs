// node >= 22.13. These tests execute the .ets source, not a port of the algorithm.
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import assert from 'node:assert/strict';
const source = readFileSync(new URL('../entry/src/main/ets/core/BellMotion.ets', import.meta.url), 'utf8');
const { ShakeDetector, BellSwing, Strike, loudness, toneIndex, TONES } =
  await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source)).toString('base64'));
const period = Math.PI*2;
function test(name, step, sens, ms, input) {
  let detector=new ShakeDetector(), hits=[];
  for(let t=0;t<=ms;t+=step) {
    const hit=detector.sample(...input(t*.001),t,sens);
    if(hit){hits.push({t,...hit})}
  }
  console.log(name, hits.length,hits.map(h=>h.t+'ms/'+h.strength.toFixed(2)).join(' '));
  for(let i=1;i<hits.length;i++)assert.ok(hits[i].t-hits[i-1].t>=125);
  return hits;
}
const wave=(a,hz=3,n=1,axis=0)=>t=>{
  const v=t-.4;const xyz=[0,0,9.81];
  if(v>0 && v<n/hz) xyz[axis]+=a*Math.sin(v*hz*period);
  return xyz;
};
assert.equal(test('静止噪声',20,2,6000,t=>[.16*Math.sin(t*12),-.33,9.81+.1*Math.cos(t*101)]).length,0);
assert.equal(test('1.5 秒抬腕',20,1,1800,t=>[0,9.81*Math.sin(t),9.81*Math.cos(t)]).length,0);
assert.equal(test('一次孤立脉冲',20,1,1500,t=>[t===.4?22:0,0,9.81]).length,0);
assert.equal(test('小幅摆臂',20,1,3000,wave(3.5,1.6,4)).length,0);
for(let dt of [10,20,25,40]){
  const soft=test('轻摇 '+dt,dt,1,1200,wave(8,3));
  const hard=test('重摇 '+dt,dt,1,1200,wave(25,3));
  assert.equal(soft.length,1);
  assert.equal(hard.length,1);
  assert.ok(soft[0].strength < hard[0].strength);
  assert.ok(soft[0].t<690);
}
const bursts=test('连续 6 个来回',20,1,3000,wave(12,3,6));
assert.ok(bursts.length>=5 && bursts.length<=7);
for(let i=1;i<bursts.length;i++)assert.ok(bursts[i].direction!==bursts[i-1].direction);
assert.equal(test('高灵敏',20,2,1400,wave(5)).length,1);
assert.equal(test('低灵敏',20,0,1400,wave(5)).length,0);
for(let axis=0;axis<3;axis++)assert.equal(test('XYZ 方向 '+axis,20,1,1350,wave(11,3,1,axis)).length,1);
test('快摇',20,1,3500,wave(22,5,11));
const d=new ShakeDetector();
assert.equal(d.sample(0,0,0,1,1),null);
assert.equal(d.sample(NaN,0,0,90,1),null);
assert.equal(d.sample(0,0,20,570,1),null);
d.reset();
assert.equal(d.sample(0,2,10,11,2),null);
assert.equal(TONES.length,7);
assert.equal(toneIndex(0,-1),6);
assert.equal(toneIndex(6,1),0);
for(let i=0;i<TONES.length;i++)assert.equal(toneIndex(toneIndex(i,1),-1),i);
for(let level=0;level<3;level++) {
  assert.ok(loudness(.2,level)<loudness(1,level));
  assert.ok(loudness(-1,level)>0 && loudness(2,level)<=1);
}
const swing=new BellSwing();
let peak=0, tonguePeak=0;
for(let t=0;t<4500;t+=16){
  if(t<2060 && t%160===0)swing.strike(new Strike(t%320===0?1:-1,1),t);
  swing.step(t);
  peak=Math.max(peak,Math.abs(swing.body));
  tonguePeak=Math.max(tonguePeak,Math.abs(swing.tongue));
  assert.ok(Math.abs(swing.body)<=26 && Math.abs(swing.tongue)<=22)
}
assert.ok(peak>10 && tonguePeak>4);
assert.equal(swing.body,0);
assert.equal(swing.tongue,0);
assert.equal(swing.flash,0);
console.log('通过。铃体与铃舌最大角度',peak,tonguePeak);

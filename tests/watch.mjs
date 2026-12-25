// Run on Node.js 24. These are test doubles, not physical sensor or speaker tests.
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import assert from 'node:assert/strict';

const main = new URL('../entry/src/main/', import.meta.url);
async function load(path, mocks = {}) {
  const src = readFileSync(new URL('ets/' + path + '.ets', main), 'utf8')
    .replace(/^import [^;]+;/gm, '');
  const prefix = 'const {' + Object.keys(mocks).join(',') + '} = globalThis.watchMocks;\n';
  globalThis.watchMocks = mocks;
  const mod = await import('data:text/javascript;base64,' + Buffer.from(prefix + stripTypeScriptTypes(src)).toString('base64'));
  delete globalThis.watchMocks;
  return mod;
}
const { TONES, toneIndex } = await load('core/BellMotion');
const deviceInfo = { sdkApiVersion: 26 };
class GestureHandlingResolution { constructor(isConsumed) { this.isConsumed = isConsumed; } }
class NoneActionProposal {}
const { BellGestures } = await load('platform/BellGestures', {
  deviceInfo, GestureHandlingResolution, NoneActionProposal, OperateIntention: { SLIDE_FORWARD: 1 }
});
let enabled = false, monitor, changes = 0, tone = 0;
const controller = {
  registerMonitor(cb) { assert.equal(monitor, undefined); monitor = cb; },
  unregisterMonitor(cb) { assert.equal(cb, monitor); monitor = undefined; },
  enableSmartTapAndSlideGestures(on) { enabled = on; }
};
const ui = { getSmartGestureController: () => controller };
const gestures = new BellGestures();
const advance = () => { changes++; tone = toneIndex(tone, 1); };
assert.equal(gestures.start(ui, advance), true);
assert.equal(gestures.start(ui, advance), true);
assert.equal(enabled, true);
for (const operateIntention of [0, 2]) assert.equal(monitor({ operateIntention }).isConsumed, false);
assert.equal(changes, 0);
for (let i = 1; i <= TONES.length; i++) {
  const res = monitor({ operateIntention: 1 });
  assert.equal(res.isConsumed, true);
  assert.ok(res.selectedProposal instanceof NoneActionProposal);
  assert.equal(tone, i % TONES.length);
  assert.equal(changes, i);
}
const stale = monitor;
gestures.stop();
assert.equal(enabled, false);
assert.equal(monitor, undefined);
assert.equal(stale({ operateIntention: 1 }).isConsumed, false);
deviceInfo.sdkApiVersion = 20;
assert.equal(gestures.start(ui, advance), false);
assert.equal(monitor, undefined);

const names = [], open = new Set(), listeners = {}, played = [], stopped = [];
const pool = {
  on(event, cb) { listeners[event] = cb; },
  async load(fd, offset, len) {
    assert.ok(len > 44);
    if (fd % 2 === 0) listeners.loadComplete(fd);
    else setTimeout(() => listeners.loadComplete(fd), 0);
    return fd;
  },
  async play(id) { played.push(id); return played.length; },
  async stop(id) { stopped.push(id); },
  async release() {}
};
const { BellAudio } = await load('platform/BellAudio', {
  audio: { StreamUsage: { STREAM_USAGE_MUSIC: 1 } }, media: { createSoundPool: async () => pool },
  canIUse: () => true, TONES
});
const ctx = { resourceManager: {
  getRawFdSync(name) {
    const bytes = readFileSync(new URL('resources/rawfile/' + name, main));
    assert.equal(bytes.toString('ascii',0,4), 'RIFF');
    assert.equal(bytes.toString('ascii',8,12), 'WAVE');
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
    assert.equal(bytes.readUInt32LE(24), 32000);
    assert.equal(bytes.readUInt16LE(22), 1);
    names.push(name); open.add(name);
    return { fd: names.length, offset: 0, length: bytes.length };
  },
  closeRawFdSync(name) { assert.equal(open.delete(name), true); }
}};
const sound = new BellAudio();
const phases = [];
await sound.open(ctx, p => phases.push(p));
await new Promise(resolve => setTimeout(resolve, 20));
assert.deepEqual(phases, [0,1]);
assert.equal(open.size, 0);
assert.equal(new Set(names).size, 21);
const stems = ['brass','silver','glass','spirit','sanqing','tingsha','water'];
for (let i = 0; i < TONES.length; i++) {
  for (let j = 0; j < 4; j++) {
    sound.play(i,.5);
    await Promise.resolve();
    assert.equal(names[played.at(-1)-1], stems[i] + (j%3) + '.wav');
    listeners.playFinishedWithStreamId(played.length);
  }
  for (let layer of ['face','bell','striker','shine']) {
    const png = readFileSync(new URL('resources/base/media/' + layer + '_' + i + '.png',main));
    assert.equal(png.readUInt32BE(16),640);
    assert.equal(png.readUInt32BE(20),640);
  }
}
sound.hush();
assert.equal(stopped.length,0);
sound.play(0,.5);
await Promise.resolve();
sound.hush();
assert.deepEqual(stopped,[played.length]);
sound.close();
console.log('通过：手势循环、退出与兼容处理、21 份采样、播放轮换与停止、28 个图层。');

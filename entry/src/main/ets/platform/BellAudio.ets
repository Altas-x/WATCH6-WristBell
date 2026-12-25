import { media } from '@kit.MediaKit';
import { audio } from '@kit.AudioKit';
import { common } from '@kit.AbilityKit';
import { BusinessError } from '@kit.BasicServicesKit';
import { vibrator } from '@kit.SensorServiceKit';
import { TONES } from '../core/BellMotion';

const FILES: string[] = [
  'brass0.wav', 'silver0.wav', 'glass0.wav', 'spirit0.wav', 'sanqing0.wav', 'tingsha0.wav', 'water0.wav',
  'brass1.wav', 'silver1.wav', 'glass1.wav', 'spirit1.wav', 'sanqing1.wav', 'tingsha1.wav', 'water1.wav',
  'brass2.wav', 'silver2.wav', 'glass2.wav', 'spirit2.wav', 'sanqing2.wav', 'tingsha2.wav', 'water2.wav'
];

// Allocate three independent sound IDs per bell. Older releases interrupt a
// previous play on the same sound ID. Rotating the IDs preserves overlapping tails.
export class BellAudio {
  private pool: media.SoundPool | undefined = undefined;
  private ids: number[] = [];
  private decoded: number[] = [];
  private cursor: number[] = new Array<number>(TONES.length).fill(0);
  private stream: number[] = [];
  private opened: string[] = [];
  private context: common.UIAbilityContext | undefined = undefined;
  private loading: boolean = false;
  private slowTimer: number = -1;
  private epoch: number = 0;
  private round: number = 0;
  private notify: (value: number) => void = (value: number): void => {};
  private pendingTone: number = -1;
  private pendingLevel: number = 0;
  private pendingAt: number = 0;
  private ready: boolean = false;

  async open(ctx: common.UIAbilityContext, update: (phase: number) => void): Promise<void> {
    if (this.loading || this.ready) {
      return;
    }
    this.context = ctx;
    this.notify = update;
    this.loading = true;
    this.notify(0);
    const id = ++this.epoch;
    this.slowTimer = setTimeout(() => {
      if (id === this.epoch && !this.ready) {
        this.failed('decode timeout');
      }
    }, 10000);
    try {
      let pool: media.SoundPool;
      if (canIUse('SystemCapability.Multimedia.Audio.Core') &&
        canIUse('SystemCapability.Multimedia.Media.Core') &&
        canIUse('SystemCapability.Multimedia.Media.SoundPool')) {
        pool = await media.createSoundPool(9, {
          usage: audio.StreamUsage.STREAM_USAGE_MUSIC, rendererFlags: 0
        });
      } else {
        this.failed('sound pool unavailable');
        return;
      }
      if (id !== this.epoch) {
        await pool.release();
        return;
      }
      this.pool = pool;
      pool.on('playFinishedWithStreamId', (streamId: number) => {
        if (id === this.epoch) {
          const slot = this.stream.indexOf(streamId);
          if (slot >= 0) {
            this.stream[slot] = 0;
          }
        }
      });
      pool.on('loadComplete', (soundId: number) => {
        if (id !== this.epoch) {
          return;
        }
        this.decoded.push(soundId);
        this.checkReady();
      });
      pool.on('error', (error: BusinessError) => {
        if (id === this.epoch) {
          this.failed('media ' + error.code);
        }
      });
      for (let i = 0; i < FILES.length; i++) {
        const fileName = FILES[i];
        const fd = ctx.resourceManager.getRawFdSync(fileName);
        this.opened.push(fileName);
        const soundId = await pool.load(fd.fd, fd.offset, fd.length);
        if (id !== this.epoch) {
          return;
        }
        if (soundId <= 0) {
          this.failed('invalid sound id');
          return;
        }
        this.ids.push(soundId);
        // Some devices report loadComplete before the Promise continuation.
        this.checkReady();
      }
    } catch (err) {
      if (id === this.epoch) {
        this.failed('load ' + (err as BusinessError).code);
      }
    }
  }

  private checkReady(): void {
    if (!this.loading || this.ids.length !== FILES.length) {
      return;
    }
    for (let i = 0; i < this.ids.length; i++) {
      if (this.decoded.indexOf(this.ids[i]) < 0) {
        return;
      }
    }
    clearTimeout(this.slowTimer);
    this.slowTimer = -1;
    this.closeDescriptors();
    this.loading = false;
    this.ready = true;
    this.notify(1);
    if (this.pendingTone >= 0 && Date.now() - this.pendingAt < 350) {
      this.play(this.pendingTone, this.pendingLevel);
    }
    this.pendingTone = -1;
  }

  play(tone: number, level: number): void {
    if (this.loading) {
      this.pendingTone = tone;
      this.pendingLevel = level;
      this.pendingAt = Date.now();
      return;
    }
    if (!this.ready || this.pool === undefined || tone < 0 || tone >= TONES.length) {
      return;
    }
    const pool = this.pool;
    const id = this.epoch;
    const active = this.round;
    const index = tone + TONES.length * this.cursor[tone];
    this.cursor[tone] = (this.cursor[tone] + 1) % 3;
    const params: media.PlayParameters = {
      loop: 0, leftVolume: level, rightVolume: level, priority: 1
    };
    try {
      pool.play(this.ids[index], params).then((streamId: number) => {
        if (id !== this.epoch) {
          return;
        }
        if (active !== this.round) {
          pool.stop(streamId).catch(() => {});
          return;
        }
        this.stream[index] = streamId;
      }).catch((error: BusinessError) => {
        if (id === this.epoch && active === this.round) {
          this.failed('play ' + error.code);
        }
      });
    } catch (err) {
      this.failed('play exception');
    }
  }

  hush(): void {
    this.pendingTone = -1;
    this.round++;
    const pool = this.pool;
    if (pool !== undefined) {
      for (let i = 0; i < this.stream.length; i++) {
        const handle = this.stream[i];
        if (handle > 0) {
          try {
            pool.stop(handle).catch(() => {});
          } catch (err) {
            // The short sound may have already finished.
          }
        }
      }
    }
    this.stream = [];
  }

  private closeDescriptors(): void {
    const ctx = this.context;
    if (ctx !== undefined) {
      for (let i = 0; i < this.opened.length; i++) {
        try {
          ctx.resourceManager.closeRawFdSync(this.opened[i]);
        } catch (err) {
          console.warn('WristBell: resource already closed');
        }
      }
    }
    this.opened = [];
  }

  private failed(message: string): void {
    console.error('WristBell: ' + message);
    this.close();
    this.notify(-1);
  }

  close(): void {
    this.epoch++;
    this.round++;
    clearTimeout(this.slowTimer);
    this.slowTimer = -1;
    this.loading = false;
    this.ready = false;
    this.pendingTone = -1;
    const pool = this.pool;
    this.pool = undefined;
    if (pool !== undefined) {
      try {
        pool.release().catch(() => {});
      } catch (err) {
        console.warn('WristBell: media released');
      }
    }
    this.closeDescriptors();
    this.ids = [];
    this.stream = [];
    this.decoded = [];
    this.cursor.fill(0);
    this.context = undefined;
  }
}

export function haptic(strength: number): void {
  try {
    vibrator.startVibration({
      type: 'time', duration: Math.round(12 + 15 * strength)
    }, { usage: 'touch', id: 0, deviceId: -1 }).catch(() => {
      console.warn('WristBell: vibration unavailable');
    });
  } catch (err) {
    // Optional feedback. Sound and visual feedback must keep working without a motor.
  }
}

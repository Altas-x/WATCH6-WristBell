import { common } from '@kit.AbilityKit';
import { preferences } from '@kit.ArkData';
import { systemDateTime } from '@kit.BasicServicesKit';
import { BellSwing, loudness, Strike, toneIndex, TONES } from '../core/BellMotion';
import { BellGestures } from '../platform/BellGestures';
import { BellAudio, haptic } from '../platform/BellAudio';
import { WatchSensor } from '../platform/WatchSensor';

const FACES: Resource[] = [$r('app.media.face_0'), $r('app.media.face_1'), $r('app.media.face_2'), $r('app.media.face_3'),
  $r('app.media.face_4'), $r('app.media.face_5'), $r('app.media.face_6')];
const BELLS: Resource[] = [$r('app.media.bell_0'), $r('app.media.bell_1'), $r('app.media.bell_2'), $r('app.media.bell_3'),
  $r('app.media.bell_4'), $r('app.media.bell_5'), $r('app.media.bell_6')];
const STRIKERS: Resource[] = [$r('app.media.striker_0'), $r('app.media.striker_1'), $r('app.media.striker_2'), $r('app.media.striker_3'),
  $r('app.media.striker_4'), $r('app.media.striker_5'), $r('app.media.striker_6')];
const GLOWS: Resource[] = [$r('app.media.shine_0'), $r('app.media.shine_1'), $r('app.media.shine_2'), $r('app.media.shine_3'),
  $r('app.media.shine_4'), $r('app.media.shine_5'), $r('app.media.shine_6')];
const ACCENTS: string[] = ['#FFCF78', '#B8D9FF', '#79EFDB', '#FF926F', '#F3D68D', '#F6AD82', '#93DFFF'];
const LEVELS: string[] = ['低', '中', '高'];

function nowMs(): number {
  return systemDateTime.getUptime(systemDateTime.TimeType.ACTIVE);
}

@Entry
@Component
struct Index {
  @State tone: number = 0;
  @State volume: number = 1;
  @State sensitivity: number = 1;
  @State vibrate: boolean = true;
  @State settings: boolean = false;
  @State credits: boolean = false;
  @State smartReady: boolean = false;
  @State audioPhase: number = 0;
  @State motionAvailable: boolean = true;
  @State bodyAngle: number = 0;
  @State tongueAngle: number = 0;
  @State light: number = 0;

  private sound: BellAudio = new BellAudio();
  private motion: WatchSensor = new WatchSensor();
  private gestures: BellGestures = new BellGestures();
  private swing: BellSwing = new BellSwing();
  private prefs: preferences.Preferences | undefined = undefined;
  private timer: number = -1;
  private tapDirection: number = 1;
  private active: boolean = false;

  private contextForPage(): common.UIAbilityContext {
    return this.getUIContext().getHostContext() as common.UIAbilityContext;
  }

  aboutToAppear(): void {
    try {
      const prefs = preferences.getPreferencesSync(this.contextForPage(), { name: 'bell' });
      this.prefs = prefs;
      this.tone = toneIndex(prefs.getSync('tone', 0) as number, 0);
      this.volume = prefs.getSync('volume', 1) as number;
      this.sensitivity = prefs.getSync('sensitivity', 1) as number;
      this.vibrate = prefs.getSync('vibrate', true) as boolean;
    } catch (err) {
      console.warn('WristBell: using defaults');
    }
  }

  private save(): void {
    const prefs = this.prefs;
    if (!prefs) {
      return;
    }
    try {
      prefs.putSync('tone', this.tone);
      prefs.putSync('volume', this.volume);
      prefs.putSync('sensitivity', this.sensitivity);
      prefs.putSync('vibrate', this.vibrate);
      prefs.flush().catch(() => { console.warn('WristBell: flush failed'); });
    } catch (err) {
      console.warn('WristBell: preferences unavailable');
    }
  }

  private initSound(): void {
    this.sound.open(this.contextForPage(), (phase: number) => {
      this.audioPhase = phase;
      if (phase === 1) {
        console.info('WristBell: audio ready');
      }
    });
  }

  private listen(): void {
    if (!this.active || this.settings) {
      return;
    }
    this.smartReady = this.gestures.start(this.getUIContext(), () => {
      if (this.active && !this.settings) {
        this.changeTone(1);
        console.info('WristBell: smart slide -> ' + TONES[this.tone]);
      }
    });
    this.motion.start(this.sensitivity, (hit: Strike) => {
      this.ring(hit);
    }, (ok: boolean) => {
      this.motionAvailable = ok;
      console.info(ok ? 'WristBell: sensor ready' : 'WristBell: tap only');
    });
  }

  onPageShow(): void {
    this.active = true;
    this.initSound();
    this.listen();
  }

  onPageHide(): void {
    this.active = false;
    this.gestures.stop();
    this.motion.stop();
    this.stopSwing();
    this.sound.hush();
  }

  aboutToDisappear(): void {
    this.active = false;
    this.gestures.stop();
    this.motion.stop();
    this.stopSwing();
    this.sound.close();
  }

  private showSettings(value: boolean): void {
    this.settings = value;
    if (value) {
      this.gestures.stop();
      this.motion.stop();
      this.stopSwing();
      this.sound.hush();
    } else {
      this.listen();
    }
  }

  onBackPress(): boolean {
    if (this.credits) {
      this.credits = false;
      return true;
    }
    if (this.settings) {
      this.showSettings(false);
      return true;
    }
    return false;
  }

  private stopSwing(): void {
    if (this.timer !== -1) {
      clearInterval(this.timer);
      this.timer = -1;
    }
    this.swing.clear();
    this.bodyAngle = 0;
    this.tongueAngle = 0;
    this.light = 0;
  }

  private ring(hit: Strike): void {
    if (!this.active || this.settings) {
      return;
    }
    this.swing.strike(hit, nowMs());
    this.light = this.swing.flash;
    this.sound.play(this.tone, loudness(hit.strength, this.volume));
    if (this.vibrate) {
      haptic(hit.strength);
    }
    if (this.timer === -1) {
      this.timer = setInterval(() => {
        if (!this.swing.step(nowMs())) {
          this.stopSwing();
          return;
        }
        this.bodyAngle = this.swing.body;
        this.tongueAngle = this.swing.tongue;
        this.light = this.swing.flash;
      }, 20);
    }
  }

  private tap(): void {
    this.motion.quietFor(220);
    if (this.audioPhase < 0) {
      this.initSound();
    }
    this.tapDirection = -this.tapDirection;
    this.ring(new Strike(this.tapDirection, 0.72));
  }

  private changeTone(delta: number): void {
    this.motion.quietFor(260);
    this.stopSwing();
    this.sound.hush();
    this.tone = toneIndex(this.tone, delta);
    console.info('WristBell: tone ' + TONES[this.tone]);
    this.save();
  }

  private hint(): string {
    if (this.audioPhase < 0) {
      return '声音异常 · 点铃重试';
    }
    if (this.audioPhase === 0) {
      return '正在载入铃声';
    }
    if (this.smartReady) {
      return (this.motionAvailable ? '摇腕响铃' : '轻点响铃') + ' · 划一划切换';
    }
    return this.motionAvailable ? '摇一摇 · 轻点响铃' : '轻点铃铛响铃';
  }

  @Builder
  dial() {
    Stack({ alignContent: Alignment.TopStart }) {
      Image(FACES[this.tone]).width('100%').height('100%').objectFit(ImageFit.Fill)
      Stack() {
        Image(STRIKERS[this.tone]).width('100%').height('100%').objectFit(ImageFit.Fill)
          .rotate({ angle: this.tongueAngle, centerX: '50%', centerY: '46%' })
        Image(BELLS[this.tone]).width('100%').height('100%').objectFit(ImageFit.Fill)
      }
      .width('100%').height('100%')
      .rotate({ angle: this.bodyAngle, centerX: '50%', centerY: '23.5%' })
      Image(GLOWS[this.tone]).width('100%').height('100%').objectFit(ImageFit.Fill)
        .opacity(this.light)
      Text(TONES[this.tone])
        .fontSize(TONES[this.tone].length > 3 ? 14 : 16).fontWeight(FontWeight.Medium).fontColor(ACCENTS[this.tone])
        .maxLines(1).textAlign(TextAlign.Center)
        .width('36%').height('11%').position({ x: '32%', y: '8.75%' })
      Text(this.hint())
        .fontSize(12).fontColor('#DFE6F1').maxLines(1).textAlign(TextAlign.Center)
        .width('72%').height('9%').position({ x: '14%', y: '75%' })
      if (this.smartReady) {
        Row().width('56%').height('64%').position({ x: '22%', y: '20%' })
          .id('WristBellDial')
          .smartGestureShortcut({ action: GestureShortcut.PRIMARY, enabled: true, selectable: false })
          .accessibilityText('敲响' + TONES[this.tone]).onClick(() => { this.tap(); })
      } else {
        Row().width('56%').height('64%').position({ x: '22%', y: '20%' })
          .accessibilityText('敲响' + TONES[this.tone]).onClick(() => { this.tap(); })
      }
      Row().width('22%').height('44%').position({ x: '0%', y: '28%' })
        .accessibilityText('上一种铃声').onClick(() => { this.changeTone(-1); })
      Row().width('22%').height('44%').position({ x: '78%', y: '28%' })
        .accessibilityText('下一种铃声').onClick(() => { this.changeTone(1); })
      Row().width('38%').height('16%').position({ x: '31%', y: '84%' })
        .accessibilityText('设置').onClick(() => { this.showSettings(true); })
    }
    .width('100%').height('100%')
    .onTouch((event: TouchEvent) => {
      if (event.type === TouchType.Down || event.type === TouchType.Up) {
        this.motion.quietFor(250);
      }
    })
    .gesture(PanGesture({ direction: PanDirection.Horizontal, distance: 18 })
      .onActionEnd((event: GestureEvent) => {
        if (Math.abs(event.offsetX) >= 18) {
          this.changeTone(event.offsetX < 0 ? 1 : -1);
        }
      }))
  }

  @Builder
  option(label: string, value: string, index: number) {
    Row() {
      Text(label).fontSize(14).fontColor('#F5F7FA')
      Blank()
      Text(value).fontSize(14).fontWeight(FontWeight.Medium).fontColor(ACCENTS[this.tone])
    }
    .width('70%').height('16%').padding({ left: '8%', right: '8%' })
    .backgroundColor('#202C3B').borderRadius(30)
    .onClick(() => {
      if (index === 0) {
        this.volume = (this.volume + 1) % 3;
      } else if (index === 1) {
        this.sensitivity = (this.sensitivity + 1) % 3;
      } else {
        this.vibrate = !this.vibrate;
        if (this.vibrate) {
          haptic(0.4);
        }
      }
      this.save();
    })
  }

  @Builder
  controls() {
    Column({ space: 4 }) {
      Text('腕铃设置').fontSize(15).fontColor('#F5F7FA').fontWeight(FontWeight.Medium)
        .height('12%')
      this.option('音量', LEVELS[this.volume], 0)
      this.option('灵敏度', LEVELS[this.sensitivity], 1)
      this.option('振动', this.vibrate ? '开' : '关', 2)
      Row({ space: 5 }) {
        Button('来源').width('42%').height('100%').fontSize(13)
          .backgroundColor('#202C3B').fontColor('#DFE6F1')
          .onClick(() => { this.credits = true; })
        Button('完成').width('48%').height('100%').fontSize(14)
          .backgroundColor(ACCENTS[this.tone]).fontColor('#091525')
          .onClick(() => { this.showSettings(false); })
      }.width('61%').height('15%').justifyContent(FlexAlign.Center)
    }
    .width('100%').height('100%').justifyContent(FlexAlign.Center)
    .backgroundColor('#080E19')
  }

  @Builder
  soundCredits() {
    Scroll() {
      Column({ space: 7 }) {
        Text('音效来源').fontSize(16).fontColor(ACCENTS[this.tone])
        Text('Freesound.org · 已剪辑调音').fontSize(11).fontColor('#BBCADD')
        Text('赶尸铃、三清铃（改编）\npbimal · CC0\nghantee-10 / ghantee-09\n#547703 / #547701')
          .fontSize(12).fontColor('#FFFFFF').textAlign(TextAlign.Center)
        Text('丁夏碰铃 · musicbrain\ncymbal_01 · #376598')
          .fontSize(12).fontColor('#FFFFFF').textAlign(TextAlign.Center)
        Text('水琴 · TheSoundcatcher\nLeather mallet / Bowed\n#315652 / #315653')
          .fontSize(12).fontColor('#FFFFFF').textAlign(TextAlign.Center)
        Text('碰铃与水琴 · CC BY 4.0\ncreativecommons.org/\nlicenses/by/4.0/')
          .fontSize(11).fontColor('#BBCADD').textAlign(TextAlign.Center)
        Button('返回').width('60%').height(32).fontSize(14)
          .backgroundColor(ACCENTS[this.tone]).fontColor('#091525')
          .onClick(() => { this.credits = false; })
      }.width('73%').padding({ top: 32, bottom: 35 })
    }.height('100%').width('100%').backgroundColor('#080E19')
  }

  build() {
    Stack() {
      if (this.credits) {
        this.soundCredits()
      } else if (this.settings) {
        this.controls()
      } else {
        this.dial()
      }
    }
    .width('100%').height('100%').backgroundColor('#04080E')
  }
}

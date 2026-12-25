# 腕铃 1.1.0 · HUAWEI WATCH 6

摇动手腕或轻点屏幕中央即可发声。触屏左右滑动、点两侧箭头，或在佩戴手上做一次华为「划一划」，即可切换音色。隔空手势每次向前一档，顺序为铜铃、银铃、风铃、赶尸铃、三清铃、丁夏碰铃、水琴，再回到铜铃。

点底部调节图标，轻点音量、灵敏度或振动一行即可更改。音色和设置会保存在手表本地。设置页和退到后台时会停止摇动监听、手势监听和播放。音量档位调节应用内部增益，手表媒体音量沿用系统设置。

## 隔空手势

在支持该功能的手表上，打开「设置 → 手势 → 敲一敲、划一划」，首次使用按手表提示练习。抬腕看表，拇指沿食指第二关节向指尖快速连划两下。两下为一组，系统识别后切换一次。系统未提供智慧手势接口时，可继续点按或触屏滑动。

[华为手表智慧手势操作](https://consumer.huawei.com/cn/support/content/zh-cn16115005/) · [ArkUI 智慧手势接口](https://developer.huawei.com/consumer/cn/doc/HarmonyOS-Guides/arkts-common-events-smartgesture-event/)

## 音效和授权

铜铃、银铃、风铃使用原工程的 WAV。新增的赶尸铃与三清铃为两种风格化改编，素材作者将原录音标为 ghantee 手摇法铃，未标为中国赶尸铃或三清铃的现场录音。碰铃和水琴采用藏式碰铃、敲击水琴及弓拉水琴录音。新录音均取自 Freesound，经过选段、调音、混合或包络处理，导出为 32 kHz 单声道 16 位 PCM。应用内「设置 → 来源」可查阅署名。

| 音色 | 录音、作者与授权 | 处理 |
| --- | --- | --- |
| 赶尸铃 | [ghantee-10.flac](https://freesound.org/people/pbimal/sounds/547703/) · pbimal · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | 降调、叠加较低的共鸣和衰减 |
| 三清铃 | [ghantee-09.flac](https://freesound.org/people/pbimal/sounds/547701/) · pbimal · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | 保留明亮的两次起音，调整音高和余韵 |
| 丁夏碰铃 | [cymbal_01.flac](https://freesound.org/people/musicbrain/sounds/376598/) · musicbrain · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 截取三次不同强度的碰击，调节音量与尾音 |
| 水琴 | [Waterphone_Hit_With_Leather_Mallet_With_Water_Movement_1_Contact_Mic.wav](https://freesound.org/people/TheSoundcatcher/sounds/315652/) 和 [Waterphone_Bowed_12_Contact_Mic.wav](https://freesound.org/people/TheSoundcatcher/sounds/315653/) · TheSoundcatcher · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 混合敲击和弓拉，控制尾音长度和动态 |

再次分发时请保留 CC BY 4.0 的作者、来源、许可和修改说明。新增图形由原工程的 design/art.js 绘制，应用包已包含生成的图层，无需另行下载。

## 构建和测试

在 DevEco Studio 中打开包含 AppScope 和 entry 的 WristBell 目录。此版本使用本机 DevEco Studio 26.0.1、HarmonyOS SDK API 26 编译，在 HUAWEI WATCH 6（API 26）上完成调试。包名为 com.example.wristbell。工程保留原有的目标 API 20 和最低兼容 API 18。智慧手势仅在 API 26 及以上尝试启用。编译器对较旧 SDK 的智慧手势及部分设备的音频能力有兼容性提示，本次只在这台 WATCH 6 上验证。

本仓库仅包含工程源码与资源，未提交私钥、密码、本机签名配置、调试证书或已签名安装包。重新编译安装时可在「项目结构 → 签名配置」为本机和目标设备配置调试签名，选择 entry 运行。调试 HAP 仅供签名描述文件授权的设备使用。

在 Node.js 24 下运行以下命令。第一组覆盖模拟摇动、噪声过滤和动画收敛，第二组用模拟接口测试手势、播放轮换、停止逻辑，并校验 21 份 WAV 和 28 个图层。

~~~sh
node tests/motion.mjs
node tests/watch.mjs
~~~

仅在需要重新绘制图标和图层时，安装 @napi-rs/canvas 0.1.80 后运行 node design/render.cjs。
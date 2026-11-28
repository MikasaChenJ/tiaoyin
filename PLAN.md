# 通用乐器调音器 & 节拍器（兼顾二胡与国乐）安卓 App 开发规划

> **项目目录**：`/Users/Mikasa/Projects/tiaoyin`  
> **目标形态**：纯净、无广告、100% 离线可用的安卓独立安装包（`.apk`），支持 Mac 本机浏览器实时预览，开发与云端编译全流程零费用。

---

## 一、 核心定位与适用乐器

- **完全离线运行**：不需要联网、不需要登录账号，仅申请「麦克风权限」用于调音。
- **乐器预设全覆盖**：
  - **通用十二平均律（Chromatic）**：适用于钢琴、管弦乐及所有乐器。
  - **二胡专属模式**：
    - 常用定弦：`D4 – A4`（标准）、`G3 – D4`（二泉低音）、`C4 – G4`、`F4 – C5`
    - 调门简谱联动：`D 调 (15弦)`、`G 调 (52弦)`、`F 调 (63弦)`、`C 调 (26弦)`、`♭B 调 (37弦)`、`A 调 (41弦)` —— 实时把音高翻译成简谱数字显示，练把位音准极其直观。
  - **弹拨 / 西洋弦乐预设**：
    - 吉他（标准六弦 `E2 A2 D3 G3 B3 E4` / 降全音 / Drop D）
    - 尤克里里（`G4 C4 E4 A4`）
    - 小提琴（`G3 D4 A4 E5`）
    - 四弦贝斯（`E1 A1 D2 G2`）
    - 古筝（D 调五声音阶参考）

---

## 二、 功能模块设计

### 1. 高精度调音器
- **音高识别算法**：采用 **YIN / MPM（McLeod Pitch Method）** 时域自相关算法，结合输入能量门限（降噪）与中值/指数平滑滤波，有效抑制二胡等弓弦乐器的丰富泛音及轻微揉弦导致的指针抖动。
- **表盘与信息展示**：
  - 顺滑半圆指针表盘 + 音分刻度尺（`-50` ~ `+50 cents`），在 `±5 cents` 准音范围内亮翠绿提示并可选轻微震动反馈。
  - 同屏显示：**音名（如 `A4`）**、**简谱（如 `5` / `·5`）**、**实测频率（Hz）**、**音分偏差（cents）**。
- **标准音高发声（定音哨 / 听音调弦）**：
  - 根据所选乐器列出各弦按钮（如二胡「内弦 D4 / 外弦 A4」），点击即可持续播放纯净参考正弦/三角波，方便边听边拧琴轴。
- **基准音校准**：默认 `A4 = 440 Hz`，支持在 `430 – 450 Hz` 之间调节。

### 2. 高精度节拍器
- **不飘拍音频引擎**：基于 Web Audio API 的 **`AudioContext.currentTime` 前瞻调度器（Lookahead Scheduler）**，确保 **30 – 260 BPM** 长期稳拍不漂移。
- **多样化穿透音色（合成生成，零外部音频文件）**：
  - **国乐穿透**：板鼓 / 檀板、木鱼（拉二胡音量大时依然清晰入耳）
  - **经典常见**：机械节拍器、电子滴答、柔和鼓点
- **拍号与节奏细分**：
  - 常用拍号：`1/4`、`2/4`、`3/4`、`4/4`、`3/8`、`6/8`、`9/8`、`12/8`
  - 每拍状态可点击切换：**强拍（重音）/ 次强 / 弱拍 / 静音**
  - 节奏型细分：四分音符、八分音符、十六分音符、三连音、附点切分
- **练琴实用工具**：
  - **Tap Tempo（点按测速）**：按两三下快速测出当前曲目速度
  - **视觉大屏闪烁 + 可选震动**：静音练习或嘈杂环境看屏跟拍
  - **屏幕常亮开关**：放谱架上练琴不断屏

### 3. 谱架友好的界面与适老化细节
- 支持 **「极简暗黑护眼风」** 与 **「典雅宣纸暖色风」** 一键切换。
- 大尺寸按钮与防误触间隔，单手拿琴/拿拨片也能轻松操作。

---

## 三、 技术架构与免费预览 / 打包方案

### 推荐方案：React + TypeScript + Web Audio + Capacitor + GitHub Actions（免装 Android Studio）

| 环节 | 选型 | 说明 |
| :--- | :--- | :--- |
| **前端界面** | React + TypeScript + Vite + Tailwind CSS | 开发速度极快，支持响应式手机界面 |
| **音频与算法** | 原生 Web Audio API (`AudioContext` + `AnalyserNode`) | 纯本地合成节拍音色 + 麦克风实时采样 YIN 音高识别 |
| **本机实时预览** | Mac 本地浏览器 (`npm run dev`) | 改完代码 0.1 秒生效，可直接用 Mac 麦克风实测调音与节拍器 |
| **打包安卓 App** | Capacitor (`@capacitor/android`) | 包装为标准 Android Gradle 工程，配置麦克风与防休眠权限 |
| **云端编译 APK** | GitHub Actions（Ubuntu + Java 17 + Android SDK） | 推送代码后云端免费自动编译出可安装的 `app-debug.apk` / `release.apk` |
| **总费用** | **¥0** | 全部开源工具 + GitHub Actions 免费额度（无需购置服务器或开发者账号） |

> **备选方案**：如果后续有“息屏锁屏后台长时间持续打拍”的强需求，且愿意在本机安装约 10–15 GB 的 Android Studio，可改用 **Kotlin + Jetpack Compose + `AudioTrack`/`AudioRecord`** 纯原生方案。

---

## 四、 规划目录结构

```text
tiaoyin/
├─ PLAN.md                      # 本规划文档
├─ package.json
├─ capacitor.config.ts          # Capacitor 安卓应用配置（App ID、应用名、权限）
├─ .github/workflows/
│  └─ build-apk.yml             # GitHub Actions 云端自动编译 .apk
├─ android/                     # npx cap add android 生成的原生壳工程
└─ src/
   ├─ audio/
   │  ├─ metronomeEngine.ts     # AudioContext 前瞻高精度节拍调度与音色合成器
   │  ├─ pitchDetector.ts       # YIN 音高识别 + 泛音防抖滤波
   │  └─ toneGenerator.ts       # 乐器参考标准音发声器
   ├─ data/
   │  ├─ instruments.ts         # 二胡/吉他/小提琴/尤克里里/贝斯/古筝定弦预设
   │  └─ erhuNotation.ts        # 二胡各调门（D/G/F/C/bB/A）音名 ↔ 简谱映射表
   ├─ components/
   │  ├─ TunerDial.tsx          # SVG 调音指针表盘与音分刻度
   │  ├─ BeatGrid.tsx           # 强弱拍格子与视觉闪拍灯
   │  └─ SubdivisionPicker.tsx  # 节奏细分选择器
   ├─ pages/
   │  ├─ TunerPage.tsx          # 调音器主界面
   │  ├─ MetronomePage.tsx      # 节拍器主界面
   │  └─ SettingsPage.tsx       # A4 基准音、主题、防休眠设置
   └─ App.tsx
```

---

## 五、 分阶段开发计划

1. **阶段一：工程初始化与音频核心算法**
   - 初始化 Vite + React + TypeScript + Tailwind 项目。
   - 实现 `metronomeEngine.ts`（前瞻调度 + 板鼓/木鱼/机械/电子合成音色）并写单元测试验证误差 < 1ms。
   - 实现 `pitchDetector.ts`（YIN 算法 + 常见频率测试）及 `erhuNotation.ts`（二胡各调门简谱映射）。
2. **阶段二：调音器与节拍器界面开发**
   - 完成手机竖屏为主的调音器（表盘、简谱同步、乐器切换、参考音发声）与节拍器（转盘/滑块调速、Tap 测速、强弱拍、细分节奏、防黑屏开关）。
   - Mac 本地浏览器实测：直接用电脑麦克风与扬声器验证拾音准确度与节拍稳定度。
3. **阶段三：Capacitor 安卓打包与真机验证**
   - 接入 Capacitor，生成 `android/` 工程并在 `AndroidManifest.xml` 中配置 `RECORD_AUDIO`（麦克风）与 `WAKE_LOCK`（屏幕常亮）权限。
   - 配置 `.github/workflows/build-apk.yml`，推送至 GitHub 自动编译生成 `.apk`，下载到安卓手机真机安装测试。

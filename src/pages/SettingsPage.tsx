import { Moon, Sun, ShieldCheck, Vibrate, Monitor } from 'lucide-react';

export type AppTheme = 'dark' | 'paper';

interface SettingsPageProps {
  a4: number;
  onA4Change: (value: number) => void;
  theme: AppTheme;
  onThemeChange: (theme: AppTheme) => void;
  keepAwake: boolean;
  onKeepAwakeChange: (value: boolean) => void;
  vibrateOnTune: boolean;
  onVibrateOnTuneChange: (value: boolean) => void;
  vibrateOnBeat: boolean;
  onVibrateOnBeatChange: (value: boolean) => void;
  visualFlash: boolean;
  onVisualFlashChange: (value: boolean) => void;
}

export function SettingsPage({
  a4,
  onA4Change,
  theme,
  onThemeChange,
  keepAwake,
  onKeepAwakeChange,
  vibrateOnTune,
  onVibrateOnTuneChange,
  vibrateOnBeat,
  onVibrateOnBeatChange,
  visualFlash,
  onVisualFlashChange,
}: SettingsPageProps) {
  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* A4 基准音校准 */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-primary)]">A4 基准音校准</h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              国际标准为 440 Hz，部分乐队或民族乐团常用 442 Hz
            </p>
          </div>
          <span className="text-xl font-black text-[var(--accent-primary)] tabular-nums">
            {a4} Hz
          </span>
        </div>

        <input
          type="range"
          min={430}
          max={450}
          step={1}
          value={a4}
          onChange={(e) => onA4Change(Number(e.target.value))}
          className="app-slider w-full mt-4"
          aria-label="A4 基准音频率"
        />

        <div className="flex items-center justify-between mt-3 gap-2">
          <span className="text-xs text-[var(--text-muted)] tabular-nums">430 – 450 Hz</span>
          <div className="flex gap-2">
            {[438, 440, 442, 444].map((presetHz) => (
              <button
                key={presetHz}
                type="button"
                onClick={() => onA4Change(presetHz)}
                className="px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors"
                style={{
                  borderColor: a4 === presetHz ? 'var(--accent-primary)' : 'var(--border-color)',
                  backgroundColor:
                    a4 === presetHz ? 'var(--accent-primary-soft)' : 'var(--bg-elevated)',
                  color: a4 === presetHz ? 'var(--accent-primary)' : 'var(--text-secondary)',
                }}
              >
                {presetHz}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 界面风格切换 */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
        <h2 className="text-sm font-bold text-[var(--text-primary)]">谱架界面风格</h2>
        <p className="text-xs text-[var(--text-muted)] mt-0.5">
          适合舞台暗光或日间练琴的护眼配色
        </p>

        <div className="grid grid-cols-2 gap-2.5 mt-3">
          <button
            type="button"
            onClick={() => onThemeChange('dark')}
            className="flex items-center gap-3 p-3 rounded-xl border text-left transition-all"
            style={{
              borderColor: theme === 'dark' ? 'var(--accent-primary)' : 'var(--border-color)',
              backgroundColor:
                theme === 'dark' ? 'var(--accent-primary-soft)' : 'var(--bg-elevated)',
            }}
          >
            <div className="w-9 h-9 rounded-lg bg-[#0f1115] border border-[#2c313f] flex items-center justify-center text-[#10b981] shrink-0">
              <Moon size={18} />
            </div>
            <div>
              <div className="text-sm font-bold text-[var(--text-primary)]">极简暗黑</div>
              <div className="text-[11px] text-[var(--text-muted)]">夜间/舞台护眼</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onThemeChange('paper')}
            className="flex items-center gap-3 p-3 rounded-xl border text-left transition-all"
            style={{
              borderColor: theme === 'paper' ? 'var(--accent-primary)' : 'var(--border-color)',
              backgroundColor:
                theme === 'paper' ? 'var(--accent-primary-soft)' : 'var(--bg-elevated)',
            }}
          >
            <div className="w-9 h-9 rounded-lg bg-[#f6f1e7] border border-[#dfd3bd] flex items-center justify-center text-[#b96d1e] shrink-0">
              <Sun size={18} />
            </div>
            <div>
              <div className="text-sm font-bold text-[var(--text-primary)]">典雅宣纸</div>
              <div className="text-[11px] text-[var(--text-muted)]">日间暖色古风</div>
            </div>
          </button>
        </div>
      </div>

      {/* 练琴辅助开关 */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] divide-y divide-[var(--border-color)]">
        <SettingToggleRow
          icon={<Monitor size={18} className="text-[var(--accent-primary)]" />}
          title="练琴时屏幕常亮"
          desc="放谱架上防止自动息屏中断查看"
          checked={keepAwake}
          onChange={onKeepAwakeChange}
        />
        <SettingToggleRow
          icon={<Vibrate size={18} className="text-[var(--accent-primary)]" />}
          title="调音准音震动提醒"
          desc="进入 ±5 音分准音区时轻震提示"
          checked={vibrateOnTune}
          onChange={onVibrateOnTuneChange}
        />
        <SettingToggleRow
          icon={<Vibrate size={18} className="text-[var(--accent-warm)]" />}
          title="节拍器拍点震动"
          desc="每拍伴随轻量触觉反馈（需手机支持）"
          checked={vibrateOnBeat}
          onChange={onVibrateOnBeatChange}
        />
        <SettingToggleRow
          icon={<Sun size={18} className="text-[var(--accent-warm)]" />}
          title="节拍器视觉大屏闪拍"
          desc="嘈杂或静音环境跟随屏幕亮暗打拍"
          checked={visualFlash}
          onChange={onVisualFlashChange}
        />
      </div>

      {/* 离线与隐私声明 */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 flex items-start gap-3">
        <ShieldCheck size={20} className="text-[var(--accent-primary)] shrink-0 mt-0.5" />
        <div className="text-xs text-[var(--text-secondary)] leading-relaxed">
          <div className="font-bold text-[var(--text-primary)] mb-1">纯净离线版 · 零网络依赖</div>
          所有音高识别（YIN 算法）与节拍音色合成均在本地设备完成，不上传任何录音数据、无广告、无账号系统，仅在开启调音时申请麦克风权限。
        </div>
      </div>
    </div>
  );
}

interface SettingToggleRowProps {
  icon: React.ReactNode;
  title: string;
  desc: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}

function SettingToggleRow({ icon, title, desc, checked, onChange }: SettingToggleRowProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-3 p-4 text-left"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-[var(--text-primary)]">{title}</div>
          <div className="text-xs text-[var(--text-muted)] truncate">{desc}</div>
        </div>
      </div>

      <div
        className="w-12 h-7 rounded-full p-1 transition-colors shrink-0"
        style={{
          backgroundColor: checked ? 'var(--accent-primary)' : 'var(--bg-elevated)',
        }}
      >
        <div
          className="w-5 h-5 rounded-full bg-white shadow transition-transform"
          style={{
            transform: checked ? 'translateX(20px)' : 'translateX(0)',
          }}
        />
      </div>
    </button>
  );
}

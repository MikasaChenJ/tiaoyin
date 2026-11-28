import { useEffect, useState } from 'react';
import { Gauge, Music2, Settings } from 'lucide-react';
import type { ErhuKey } from './data/erhuNotation';
import { useWakeLock } from './hooks/useWakeLock';
import { MetronomePage } from './pages/MetronomePage';
import { SettingsPage, type AppTheme } from './pages/SettingsPage';
import { TunerPage, type DialStyle } from './pages/TunerPage';

type TabKey = 'tuner' | 'metronome' | 'settings';

interface PersistedSettings {
  a4: number;
  theme: AppTheme;
  keepAwake: boolean;
  vibrateOnTune: boolean;
  vibrateOnBeat: boolean;
  visualFlash: boolean;
  instrumentId: string;
  erhuKey: ErhuKey;
  dialStyle: DialStyle;
}

const STORAGE_KEY = 'tiaoyin-settings-v1';

const DEFAULT_SETTINGS: PersistedSettings = {
  a4: 440,
  theme: 'dark',
  keepAwake: true,
  vibrateOnTune: true,
  vibrateOnBeat: false,
  visualFlash: true,
  instrumentId: 'erhu-standard',
  erhuKey: 'D',
  dialStyle: 'wheel',
};

function loadSettings(): PersistedSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('tuner');
  const [settings, setSettings] = useState<PersistedSettings>(loadSettings);

  useWakeLock(settings.keepAwake);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.theme === 'dark' ? '#0f1115' : '#f6f1e7');
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // 隐私浏览模式忽略写入错误
    }
  }, [settings]);

  const updateSetting = <K extends keyof PersistedSettings>(key: K, value: PersistedSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="min-h-dvh w-full bg-[var(--bg-primary)] text-[var(--text-primary)] flex justify-center">
      <div className="w-full max-w-[480px] min-h-dvh flex flex-col">
        {/* 顶部标题栏 */}
        <header className="px-4 pt-3 pb-2 flex items-center justify-between sticky top-0 z-20 bg-[var(--bg-primary)]/90 backdrop-blur-md">
          <div>
            <div className="flex items-baseline gap-2">
              <h1 className="text-lg font-extrabold tracking-tight text-[var(--text-primary)]">
                调音 · 节拍器
              </h1>
              <span className="text-xs font-semibold text-[var(--accent-warm)]">
                调音器作者：陈建勇
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              通用乐器 &amp; 二胡国乐专用
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateSetting('theme', settings.theme === 'dark' ? 'paper' : 'dark')}
            className="px-2.5 py-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] text-xs font-medium text-[var(--text-secondary)] shrink-0"
          >
            {settings.theme === 'dark' ? '宣纸主题' : '暗黑主题'}
          </button>
        </header>

        {/* 主内容区域（保持页面挂载以便切回设置后节拍器状态不丢失） */}
        <main className="flex-1 px-3.5 pt-1 pb-24 overflow-y-auto no-scrollbar">
          <div className={activeTab === 'tuner' ? 'block' : 'hidden'}>
            <TunerPage
              a4={settings.a4}
              vibrateOnTune={settings.vibrateOnTune}
              instrumentId={settings.instrumentId}
              erhuKey={settings.erhuKey}
              dialStyle={settings.dialStyle}
              onInstrumentChange={(id) => updateSetting('instrumentId', id)}
              onErhuKeyChange={(key) => updateSetting('erhuKey', key)}
              onDialStyleChange={(style) => updateSetting('dialStyle', style)}
              isActiveTab={activeTab === 'tuner'}
            />
          </div>

          <div className={activeTab === 'metronome' ? 'block' : 'hidden'}>
            <MetronomePage
              visualFlash={settings.visualFlash}
              vibrateOnBeat={settings.vibrateOnBeat}
              onToggleVisualFlash={() => updateSetting('visualFlash', !settings.visualFlash)}
              onToggleVibrate={() => updateSetting('vibrateOnBeat', !settings.vibrateOnBeat)}
            />
          </div>

          <div className={activeTab === 'settings' ? 'block' : 'hidden'}>
            <SettingsPage
              a4={settings.a4}
              onA4Change={(v) => updateSetting('a4', v)}
              theme={settings.theme}
              onThemeChange={(v) => updateSetting('theme', v)}
              keepAwake={settings.keepAwake}
              onKeepAwakeChange={(v) => updateSetting('keepAwake', v)}
              vibrateOnTune={settings.vibrateOnTune}
              onVibrateOnTuneChange={(v) => updateSetting('vibrateOnTune', v)}
              vibrateOnBeat={settings.vibrateOnBeat}
              onVibrateOnBeatChange={(v) => updateSetting('vibrateOnBeat', v)}
              visualFlash={settings.visualFlash}
              onVisualFlashChange={(v) => updateSetting('visualFlash', v)}
            />
          </div>
        </main>

        {/* 底部固定导航栏 */}
        <nav
          aria-label="主导航"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-30 border-t border-[var(--border-color)] bg-[var(--bg-card)]/95 backdrop-blur-md px-4 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))]"
        >
          <div className="grid grid-cols-3 gap-2">
            <NavTabButton
              active={activeTab === 'tuner'}
              icon={<Gauge size={20} />}
              label="调音器"
              onClick={() => setActiveTab('tuner')}
            />
            <NavTabButton
              active={activeTab === 'metronome'}
              icon={<Music2 size={20} />}
              label="节拍器"
              onClick={() => setActiveTab('metronome')}
            />
            <NavTabButton
              active={activeTab === 'settings'}
              icon={<Settings size={20} />}
              label="设置"
              onClick={() => setActiveTab('settings')}
            />
          </div>
        </nav>
      </div>
    </div>
  );
}

interface NavTabButtonProps {
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}

function NavTabButton({ active, icon, label, onClick }: NavTabButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex flex-col items-center justify-center py-1.5 rounded-xl transition-colors"
      style={{
        backgroundColor: active ? 'var(--accent-primary-soft)' : 'transparent',
        color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
      }}
    >
      {icon}
      <span className="text-[11px] font-bold mt-0.5">{label}</span>
    </button>
  );
}

export default App;

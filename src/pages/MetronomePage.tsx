import { useEffect, useState } from 'react';
import { Play, Square, Minus, Plus, Hand, Eye, Smartphone } from 'lucide-react';
import {
  SOUND_PRESET_LABELS,
  TIME_SIGNATURES,
  type SoundPreset,
} from '../audio/metronomeEngine';
import { BeatGrid } from '../components/BeatGrid';
import { SubdivisionPicker } from '../components/SubdivisionPicker';
import { useMetronome } from '../hooks/useMetronome';

interface MetronomePageProps {
  visualFlash: boolean;
  vibrateOnBeat: boolean;
  onToggleVisualFlash: () => void;
  onToggleVibrate: () => void;
}

function getTempoName(bpm: number): string {
  if (bpm < 48) return '极缓板 Largo';
  if (bpm < 64) return '广板 Lento';
  if (bpm < 78) return '柔板 Adagio';
  if (bpm < 96) return '行板 Andante';
  if (bpm < 116) return '中板 Moderato';
  if (bpm < 140) return '小快板 Allegretto';
  if (bpm < 176) return '快板 Allegro';
  return '急板 Presto';
}

export function MetronomePage({
  visualFlash,
  vibrateOnBeat,
  onToggleVisualFlash,
  onToggleVibrate,
}: MetronomePageProps) {
  const {
    bpm,
    updateBpm,
    timeSigId,
    changeTimeSignature,
    beatLevels,
    cycleBeatLevel,
    sound,
    setSound,
    subdivision,
    setSubdivision,
    isPlaying,
    togglePlay,
    activeBeatIndex,
    flashPulse,
    handleTapTempo,
  } = useMetronome(vibrateOnBeat);

  const [isFlashing, setIsFlashing] = useState(false);

  // 视觉闪拍灯触发短亮脉冲
  useEffect(() => {
    if (!visualFlash || flashPulse.key === 0) return;
    setIsFlashing(true);
    const id = window.setTimeout(() => setIsFlashing(false), 110);
    return () => window.clearTimeout(id);
  }, [flashPulse.key, visualFlash]);

  const flashBg =
    isFlashing && visualFlash
      ? flashPulse.level === 'accent'
        ? 'var(--accent-warm-soft)'
        : 'var(--flash-overlay)'
      : 'var(--bg-card)';

  return (
    <div className="flex flex-col gap-3 pb-4">
      {/* BPM 控制与视觉闪拍主卡片 */}
      <div
        className="rounded-2xl border border-[var(--border-color)] p-4 transition-colors duration-100"
        style={{ backgroundColor: flashBg }}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {getTempoName(bpm)}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleVisualFlash}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors"
              style={{
                borderColor: visualFlash ? 'var(--accent-primary)' : 'var(--border-color)',
                backgroundColor: visualFlash ? 'var(--accent-primary-soft)' : 'var(--bg-elevated)',
                color: visualFlash ? 'var(--accent-primary)' : 'var(--text-muted)',
              }}
            >
              <Eye size={13} />
              <span>闪拍</span>
            </button>
            <button
              type="button"
              onClick={onToggleVibrate}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors"
              style={{
                borderColor: vibrateOnBeat ? 'var(--accent-primary)' : 'var(--border-color)',
                backgroundColor: vibrateOnBeat ? 'var(--accent-primary-soft)' : 'var(--bg-elevated)',
                color: vibrateOnBeat ? 'var(--accent-primary)' : 'var(--text-muted)',
              }}
            >
              <Smartphone size={13} />
              <span>震动</span>
            </button>
          </div>
        </div>

        {/* 超大 BPM 显示与微调按钮 */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateBpm(bpm - 5)}
              className="w-11 h-11 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] text-sm font-bold text-[var(--text-secondary)] active:scale-95"
            >
              -5
            </button>
            <button
              type="button"
              onClick={() => updateBpm(bpm - 1)}
              aria-label="减慢 1 BPM"
              className="w-11 h-11 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-primary)] active:scale-95"
            >
              <Minus size={18} />
            </button>
          </div>

          <div className="flex flex-col items-center">
            <span className="text-5xl font-black tracking-tight tabular-nums leading-none text-[var(--text-primary)]">
              {bpm}
            </span>
            <span className="text-[11px] font-semibold tracking-widest text-[var(--text-muted)] mt-1">
              BPM
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateBpm(bpm + 1)}
              aria-label="加快 1 BPM"
              className="w-11 h-11 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-primary)] active:scale-95"
            >
              <Plus size={18} />
            </button>
            <button
              type="button"
              onClick={() => updateBpm(bpm + 5)}
              className="w-11 h-11 rounded-xl border border-[var(--border-color)] bg-[var(--bg-elevated)] text-sm font-bold text-[var(--text-secondary)] active:scale-95"
            >
              +5
            </button>
          </div>
        </div>

        {/* 速度滑动条 */}
        <div className="mt-4">
          <input
            type="range"
            min={30}
            max={260}
            value={bpm}
            onChange={(e) => updateBpm(Number(e.target.value))}
            className="app-slider w-full"
            aria-label="节拍速度滑块"
          />
          <div className="flex justify-between text-[10px] text-[var(--text-muted)] mt-1 tabular-nums">
            <span>30</span>
            <span>90</span>
            <span>150</span>
            <span>210</span>
            <span>260</span>
          </div>
        </div>

        {/* 启停按钮 + Tap 测速 */}
        <div className="mt-3 flex items-center gap-2.5">
          <button
            type="button"
            onClick={togglePlay}
            className="flex-1 flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl text-base font-bold transition-all active:scale-[0.98] shadow-sm"
            style={{
              backgroundColor: isPlaying ? 'var(--accent-danger)' : 'var(--accent-primary)',
              color: '#ffffff',
            }}
          >
            {isPlaying ? <Square size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
            <span>{isPlaying ? '停止打拍' : '开始打拍'}</span>
          </button>

          <button
            type="button"
            onClick={handleTapTempo}
            className="flex items-center justify-center gap-1.5 py-3.5 px-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-elevated)] text-sm font-bold text-[var(--text-primary)] active:scale-95 active:bg-[var(--accent-warm-soft)]"
          >
            <Hand size={18} className="text-[var(--accent-warm)]" />
            <span>点按测速</span>
          </button>
        </div>
      </div>

      {/* 强弱拍网格 */}
      <BeatGrid
        beatLevels={beatLevels}
        activeBeatIndex={activeBeatIndex}
        isPlaying={isPlaying}
        onCycleBeat={cycleBeatLevel}
      />

      {/* 节奏细分 */}
      <SubdivisionPicker value={subdivision} onChange={setSubdivision} />

      {/* 拍号与音色选择 */}
      <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3 flex flex-col gap-3">
        <div>
          <div className="text-xs font-medium text-[var(--text-secondary)] mb-2 px-1">
            拍号选择
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {TIME_SIGNATURES.map((sig) => {
              const active = timeSigId === sig.id;
              return (
                <button
                  key={sig.id}
                  type="button"
                  onClick={() => changeTimeSignature(sig.id)}
                  className="py-2 rounded-xl border text-sm font-bold transition-colors active:scale-95"
                  style={{
                    borderColor: active ? 'var(--accent-primary)' : 'var(--border-color)',
                    backgroundColor: active ? 'var(--accent-primary-soft)' : 'var(--bg-elevated)',
                    color: active ? 'var(--accent-primary)' : 'var(--text-primary)',
                  }}
                >
                  {sig.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-xs font-medium text-[var(--text-secondary)] mb-2 px-1">
            节拍音色（纯合成，零外部音频）
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
            {SOUND_PRESET_LABELS.map((item) => {
              const active = sound === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSound(item.id as SoundPreset)}
                  className="flex flex-col items-center py-2 px-1.5 rounded-xl border text-center transition-colors active:scale-95"
                  style={{
                    borderColor: active ? 'var(--accent-warm)' : 'var(--border-color)',
                    backgroundColor: active ? 'var(--accent-warm-soft)' : 'var(--bg-elevated)',
                  }}
                >
                  <span
                    className="text-xs font-bold"
                    style={{ color: active ? 'var(--accent-warm)' : 'var(--text-primary)' }}
                  >
                    {item.name}
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)] mt-0.5">{item.desc}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  findNearestString,
  frequencyToMidi,
  frequencyToNoteInfo,
  midiToFrequency,
  type InstrumentString,
  type NoteInfo,
} from '../audio/noteUtils';
import { detectPitchYIN, PitchSmoother } from '../audio/pitchDetector';
import type { InstrumentPreset } from '../data/instruments';

export interface TunerDetectionState {
  frequency: number;
  /** 连续 MIDI 音高（供旋转半音刻度盘平滑滚动） */
  exactMidi: number;
  noteInfo: NoteInfo;
  /** 相对于当前目标（自动音名或锁定弦）的音分差 */
  targetCents: number;
  /** 匹配的弦位（仅非十二平均律预设时有值） */
  matchedString: InstrumentString | null;
  /** 置信度 0~1 */
  clarity: number;
  /** 是否进入 ±5 cents 准音区 */
  inTune: boolean;
}

interface UseTunerOptions {
  a4: number;
  preset: InstrumentPreset;
  lockedStringId: string | null;
  vibrateOnTune: boolean;
}

export function useTuner({ a4, preset, lockedStringId, vibrateOnTune }: UseTunerOptions) {
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detection, setDetection] = useState<TunerDetectionState | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const smootherRef = useRef(new PitchSmoother(5, 0.28, 12));
  const lastInTuneVibrateRef = useRef(0);
  const wasInTuneRef = useRef(false);

  // 保存最新配置供 rAF 采样循环读取，避免频繁重启麦克风
  const configRef = useRef({ a4, preset, lockedStringId, vibrateOnTune });
  configRef.current = { a4, preset, lockedStringId, vibrateOnTune };

  const stop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    smootherRef.current.reset();
    wasInTuneRef.current = false;
    setIsListening(false);
    setDetection(null);
  }, []);

  const start = useCallback(async () => {
    if (isListening) return;
    setError(null);

    const isWeChat = /MicroMessenger/i.test(navigator.userAgent);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError(
        isWeChat
          ? '当前在微信内无法直接开启麦克风，请点击右上角「···」选择「在浏览器打开」即可正常调音'
          : '当前环境不支持麦克风拾音（局域网手机预览请使用 HTTPS 或 localhost）'
      );
      return;
    }

    try {
      // 必须关闭系统语音降噪与自动增益，否则持续拉奏或拨弦会被误删
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0;
      source.connect(analyser);

      const buffer = new Float32Array(analyser.fftSize);
      streamRef.current = stream;
      audioCtxRef.current = ctx;
      smootherRef.current.reset();
      setIsListening(true);

      const tick = () => {
        if (!audioCtxRef.current) return;
        analyser.getFloatTimeDomainData(buffer);

        const raw = detectPitchYIN(buffer, ctx.sampleRate, {
          rmsThreshold: 0.008,
          yinThreshold: 0.15,
          minFreq: 38,
          maxFreq: 2100,
        });

        const smoothedFreq = smootherRef.current.push(raw ? raw.frequency : null);
        if (smoothedFreq === null) {
          wasInTuneRef.current = false;
          setDetection(null);
        } else {
          const { a4: curA4, preset: curPreset, lockedStringId: curLocked, vibrateOnTune: curVibrate } =
            configRef.current;

          const exactMidi = frequencyToMidi(smoothedFreq, curA4);
          const noteInfo = frequencyToNoteInfo(smoothedFreq, curA4);
          let matchedString: InstrumentString | null = null;
          let targetCents = noteInfo.cents;

          if (!curPreset.isChromatic && curPreset.strings.length > 0) {
            if (curLocked) {
              const locked = curPreset.strings.find((s) => s.id === curLocked) ?? null;
              if (locked) {
                matchedString = locked;
                const targetFreq = midiToFrequency(locked.midi, curA4);
                targetCents = 1200 * Math.log2(smoothedFreq / targetFreq);
              }
            } else {
              const nearest = findNearestString(smoothedFreq, curPreset.strings, curA4);
              if (nearest) {
                matchedString = nearest.string;
                // 在“自动识别”下，若偏离最近空弦不超过 100 音分则按该弦校准，否则仍展示实时半音偏差（便于练把位）
                if (Math.abs(nearest.cents) <= 100) {
                  targetCents = nearest.cents;
                }
              }
            }
          }

          const inTune = Math.abs(targetCents) <= 5;
          if (inTune && !wasInTuneRef.current && curVibrate) {
            const now = Date.now();
            if (now - lastInTuneVibrateRef.current > 1800) {
              navigator.vibrate?.(18);
              lastInTuneVibrateRef.current = now;
            }
          }
          wasInTuneRef.current = inTune;

          setDetection({
            frequency: smoothedFreq,
            exactMidi,
            noteInfo,
            targetCents,
            matchedString,
            clarity: raw?.clarity ?? 0.85,
            inTune,
          });
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (isWeChat) {
        setError('当前在微信内无法直接开启麦克风，请点击右上角「···」选择「在浏览器打开」即可正常调音');
      } else if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('notallowed')) {
        setError('未获得麦克风权限，请在系统设置或浏览器中允许访问麦克风');
      } else {
        setError('无法打开麦克风，请确认设备可用后重试');
      }
      stop();
    }
  }, [isListening, stop]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    isListening,
    error,
    detection,
    start,
    stop,
    toggle: () => (isListening ? stop() : void start()),
  };
}

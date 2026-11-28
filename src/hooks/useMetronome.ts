import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MetronomeEngine,
  TapTempo,
  TIME_SIGNATURES,
  type BeatLevel,
  type SoundPreset,
  type Subdivision,
} from '../audio/metronomeEngine';

const NEXT_LEVEL_MAP: Record<BeatLevel, BeatLevel> = {
  accent: 'subAccent',
  subAccent: 'normal',
  normal: 'mute',
  mute: 'accent',
};

export function useMetronome(vibrateOnBeat: boolean) {
  const [bpm, setBpm] = useState(96);
  const [timeSigId, setTimeSigId] = useState('4/4');
  const [beatLevels, setBeatLevels] = useState<BeatLevel[]>(
    TIME_SIGNATURES.find((t) => t.id === '4/4')!.defaultLevels
  );
  const [sound, setSound] = useState<SoundPreset>('bangu');
  const [subdivision, setSubdivision] = useState<Subdivision>('quarter');
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeBeatIndex, setActiveBeatIndex] = useState<number>(-1);
  const [flashPulse, setFlashPulse] = useState<{ key: number; level: BeatLevel }>({
    key: 0,
    level: 'normal',
  });

  const engineRef = useRef<MetronomeEngine | null>(null);
  const tapTempoRef = useRef(new TapTempo());
  const vibrateRef = useRef(vibrateOnBeat);
  vibrateRef.current = vibrateOnBeat;

  const currentSig = TIME_SIGNATURES.find((t) => t.id === timeSigId) ?? TIME_SIGNATURES[3];

  useEffect(() => {
    const engine = new MetronomeEngine();
    engine.setOnBeat((ev) => {
      setActiveBeatIndex(ev.beatIndex);
      if (ev.subIndex === 0 && ev.level !== 'mute') {
        setFlashPulse((prev) => ({ key: prev.key + 1, level: ev.level }));
        if (vibrateRef.current) {
          navigator.vibrate?.(ev.level === 'accent' ? 28 : 12);
        }
      }
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setConfig({
      bpm,
      beatUnit: currentSig.beatUnit,
      beatLevels,
      sound,
      subdivision,
    });
  }, [bpm, currentSig.beatUnit, beatLevels, sound, subdivision]);

  const changeTimeSignature = useCallback((id: string) => {
    const sig = TIME_SIGNATURES.find((t) => t.id === id);
    if (!sig) return;
    setTimeSigId(sig.id);
    setBeatLevels([...sig.defaultLevels]);
    setActiveBeatIndex(-1);
  }, []);

  const cycleBeatLevel = useCallback((index: number) => {
    setBeatLevels((prev) =>
      prev.map((lv, idx) => (idx === index ? NEXT_LEVEL_MAP[lv] : lv))
    );
  }, []);

  const updateBpm = useCallback((nextBpm: number) => {
    const clamped = Math.max(30, Math.min(260, Math.round(nextBpm)));
    setBpm(clamped);
  }, []);

  const handleTapTempo = useCallback(() => {
    const detected = tapTempoRef.current.tap();
    if (detected !== null) {
      setBpm(detected);
    }
    return detected;
  }, []);

  const togglePlay = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (isPlaying) {
      engine.stop();
      setIsPlaying(false);
      setActiveBeatIndex(-1);
    } else {
      engine.setConfig({
        bpm,
        beatUnit: currentSig.beatUnit,
        beatLevels,
        sound,
        subdivision,
      });
      engine.start();
      setIsPlaying(true);
    }
  }, [isPlaying, bpm, currentSig.beatUnit, beatLevels, sound, subdivision]);

  const stop = useCallback(() => {
    engineRef.current?.stop();
    setIsPlaying(false);
    setActiveBeatIndex(-1);
  }, []);

  return {
    bpm,
    updateBpm,
    timeSigId,
    currentSig,
    changeTimeSignature,
    beatLevels,
    cycleBeatLevel,
    sound,
    setSound,
    subdivision,
    setSubdivision,
    isPlaying,
    togglePlay,
    stop,
    activeBeatIndex,
    flashPulse,
    handleTapTempo,
  };
}

interface ChromaticWheelDialProps {
  /** 连续 MIDI 值（例如 69.0 表示 A4）；无信号时传 null */
  exactMidi: number | null;
  /** 相对于当前目标的音分偏差 */
  cents: number | null;
  /** 是否开启麦克风拾音 */
  active: boolean;
  /** 是否处于 ±5 cents 准音区 */
  inTune: boolean;
}

const WHEEL_NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const DEG_PER_SEMITONE = 19;

export function ChromaticWheelDial({
  exactMidi,
  cents,
  active,
  inTune,
}: ChromaticWheelDialProps) {
  // 无信号时默认停留在 A4 (MIDI 69)，使圆弧上显示 G - G# - A - A# - B
  const displayMidi = exactMidi ?? 69;
  const centerMidi = Math.round(displayMidi);

  const clampedCents = cents === null ? 0 : Math.max(-50, Math.min(50, cents));
  const bubblePercent = 50 + (clampedCents / 50) * 38;
  const roundedCents = cents === null ? 0 : Math.round(cents);

  const cx = 170;
  const cy = 236;
  const radius = 172;

  const polarToXY = (degFromTop: number, r: number) => {
    const rad = ((degFromTop - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  };

  const arcStart = polarToXY(-58, radius);
  const arcEnd = polarToXY(58, radius);

  const bubbleBg = !active || cents === null
    ? 'var(--accent-primary)'
    : inTune
      ? 'var(--accent-primary)'
      : Math.abs(clampedCents) <= 15
        ? 'var(--accent-warm)'
        : 'var(--accent-danger)';

  const pointerColor = !active || cents === null
    ? 'var(--accent-primary)'
    : inTune
      ? 'var(--accent-primary)'
      : Math.abs(clampedCents) <= 15
        ? 'var(--accent-warm)'
        : 'var(--accent-danger)';

  // 构造中心半音前后各 4 个半音的刻度线与 10 分细刻度
  const semitoneRange = [-4, -3, -2, -1, 0, 1, 2, 3, 4];

  return (
    <div className="w-full flex flex-col items-center select-none">
      {/* 顶部滑动音分气泡条 */}
      <div
        className="relative w-full h-14 rounded-xl border border-[var(--border-color)] overflow-hidden flex items-center justify-center mb-1"
        style={{ backgroundColor: 'var(--accent-warm-soft)' }}
      >
        {/* 中心 0 准音竖线 */}
        <div
          className="absolute top-2 bottom-2 left-1/2 -translate-x-1/2 w-[2px] rounded-full opacity-50"
          style={{ backgroundColor: 'var(--text-primary)' }}
        />

        {/* 左右辅助标尺线 */}
        {[-30, -15, 15, 30].map((mark) => (
          <div
            key={mark}
            className="absolute top-5 bottom-5 w-[1px] opacity-20"
            style={{
              left: `${50 + (mark / 50) * 38}%`,
              backgroundColor: 'var(--text-primary)',
            }}
          />
        ))}

        {/* 滑动气泡指示器 */}
        <div
          className="absolute top-1.5 flex flex-col items-center"
          style={{
            left: `${bubblePercent}%`,
            transform: 'translateX(-50%)',
            transition: 'left 85ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold text-white shadow-sm tabular-nums"
            style={{ backgroundColor: bubbleBg }}
          >
            {active && cents !== null
              ? roundedCents > 0
                ? `+${roundedCents}`
                : roundedCents
              : 0}
          </div>
          <div
            className="w-[2px] h-3 rounded-full mt-0.5"
            style={{ backgroundColor: 'var(--text-primary)', opacity: 0.75 }}
          />
        </div>
      </div>

      {/* 固定倒三角指针 + 旋转半音大圆弧刻度盘 */}
      <div className="w-full overflow-hidden">
        <svg
          viewBox="0 0 340 198"
          className="w-full max-w-[360px] mx-auto block"
          aria-label="旋转半音调音表盘"
        >
          <defs>
            <clipPath id="wheel-dial-clip">
              <rect x="0" y="0" width="340" height="198" />
            </clipPath>
          </defs>

          {/* 固定顶部绿色倒三角指针 */}
          <polygon
            points="161,16 179,16 170,38"
            fill={pointerColor}
            stroke="var(--bg-card)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          <g clipPath="url(#wheel-dial-clip)">
            {/* 外圈大圆弧 */}
            <path
              d={`M ${arcStart.x} ${arcStart.y} A ${radius} ${radius} 0 0 1 ${arcEnd.x} ${arcEnd.y}`}
              fill="none"
              stroke="var(--text-primary)"
              strokeOpacity="0.65"
              strokeWidth="2"
            />

            {/* 半音与 10 音分刻度（随 exactMidi 连续转动） */}
            {semitoneRange.map((offset) => {
              const midi = centerMidi + offset;
              const baseDeg = (midi - displayMidi) * DEG_PER_SEMITONE;
              const noteIdx = ((midi % 12) + 12) % 12;
              const label = WHEEL_NOTE_NAMES[noteIdx];
              const isVisible = Math.abs(baseDeg) <= 58;

              return (
                <g key={midi}>
                  {/* 主半音刻度线与音名 */}
                  {isVisible && (() => {
                    const pOuter = polarToXY(baseDeg, radius);
                    const pInner = polarToXY(baseDeg, radius - 17);
                    const pText = polarToXY(baseDeg, radius - 34);
                    const isCenterNote = Math.abs(baseDeg) < 4;

                    return (
                      <g>
                        <line
                          x1={pOuter.x}
                          y1={pOuter.y}
                          x2={pInner.x}
                          y2={pInner.y}
                          stroke={isCenterNote && active && cents !== null ? pointerColor : 'var(--text-primary)'}
                          strokeOpacity={isCenterNote ? 0.95 : 0.75}
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                        <text
                          x={pText.x}
                          y={pText.y + 4}
                          textAnchor="middle"
                          fontSize="14"
                          fontWeight={isCenterNote ? '800' : '600'}
                          fill={isCenterNote && active && cents !== null ? pointerColor : 'var(--text-primary)'}
                          transform={`rotate(${baseDeg}, ${pText.x}, ${pText.y})`}
                        >
                          {label}
                        </text>
                      </g>
                    );
                  })()}

                  {/* 半音间细分小刻度（每格 10 音分） */}
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((sub) => {
                    const subDeg = baseDeg + (sub / 10) * DEG_PER_SEMITONE;
                    if (Math.abs(subDeg) > 56) return null;
                    const isMid = sub === 5;
                    const pOut = polarToXY(subDeg, radius);
                    const pIn = polarToXY(subDeg, radius - (isMid ? 12 : 8));
                    return (
                      <line
                        key={`${midi}-${sub}`}
                        x1={pOut.x}
                        y1={pOut.y}
                        x2={pIn.x}
                        y2={pIn.y}
                        stroke="var(--text-secondary)"
                        strokeOpacity={isMid ? 0.75 : 0.45}
                        strokeWidth={isMid ? 1.5 : 1}
                      />
                    );
                  })}
                </g>
              );
            })}

            {/* 圆弧中央提示区：无声音时显示「拨响」，拾音中显示音准提示 */}
            {!active || cents === null ? (
              <g>
                <text
                  x={cx}
                  y={128}
                  textAnchor="middle"
                  fontSize="24"
                  fontWeight="800"
                  fill="var(--text-primary)"
                  letterSpacing="2"
                >
                  拨响
                </text>
                <text
                  x={cx}
                  y={152}
                  textAnchor="middle"
                  fontSize="11.5"
                  fill="var(--text-muted)"
                >
                  {active ? '请奏响乐器或空弦…' : '点击下方按钮开始拾音'}
                </text>
              </g>
            ) : (
              <g>
                <text
                  x={cx}
                  y={132}
                  textAnchor="middle"
                  fontSize="16"
                  fontWeight="800"
                  fill={inTune ? 'var(--accent-primary)' : 'var(--text-primary)'}
                >
                  {inTune ? '音准完美 ✓' : cents < 0 ? '偏低 · 请拧紧弦轴' : '偏高 · 请放松弦轴'}
                </text>
                <text
                  x={cx}
                  y={154}
                  textAnchor="middle"
                  fontSize="12"
                  fill="var(--text-secondary)"
                >
                  {cents >= 0 ? `+${cents.toFixed(1)}` : cents.toFixed(1)} 音分
                </text>
              </g>
            )}
          </g>
        </svg>
      </div>
    </div>
  );
}

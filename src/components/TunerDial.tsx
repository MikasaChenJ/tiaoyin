interface TunerDialProps {
  /** 当前偏差音分，范围建议在 -50 ~ +50（超出会自动限位） */
  cents: number | null;
  /** 是否处于有效拾音状态 */
  active: boolean;
  /** 是否在 ±5 cents 准音范围内 */
  inTune: boolean;
}

const TICKS = [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50];

export function TunerDial({ cents, active, inTune }: TunerDialProps) {
  const clampedCents = cents === null ? 0 : Math.max(-50, Math.min(50, cents));
  // -50 cents -> -65°, 0 cents -> 0°, +50 cents -> +65°
  const angleDeg = (clampedCents / 50) * 65;

  const cx = 160;
  const cy = 152;
  const radius = 118;

  const polarToXY = (degFromTop: number, r: number) => {
    const rad = ((degFromTop - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  };

  // 计算准音绿色弧线（-5 ~ +5 cents 对应 -6.5° ~ +6.5°）
  const greenStart = polarToXY(-6.5, radius);
  const greenEnd = polarToXY(6.5, radius);
  const arcStart = polarToXY(-65, radius);
  const arcEnd = polarToXY(65, radius);

  const needleColor = !active || cents === null
    ? 'var(--text-muted)'
    : inTune
      ? 'var(--accent-primary)'
      : Math.abs(clampedCents) <= 15
        ? 'var(--accent-warm)'
        : 'var(--accent-danger)';

  const statusText = !active
    ? '点击下方按钮开始拾音'
    : cents === null
      ? '请奏响乐器或空弦…'
      : inTune
        ? '音准完美 ✓'
        : cents < 0
          ? '偏低 · 请拧紧弦轴'
          : '偏高 · 请放松弦轴';

  return (
    <div className="w-full flex flex-col items-center select-none">
      <svg
        viewBox="0 0 320 178"
        className="w-full max-w-[340px] overflow-visible"
        aria-label="调音指针表盘"
      >
        {/* 弧形底座轨道 */}
        <path
          d={`M ${arcStart.x} ${arcStart.y} A ${radius} ${radius} 0 0 1 ${arcEnd.x} ${arcEnd.y}`}
          fill="none"
          stroke="var(--dial-track)"
          strokeWidth="10"
          strokeLinecap="round"
        />

        {/* 准音 ±5 cents 翠绿高亮弧段 */}
        <path
          d={`M ${greenStart.x} ${greenStart.y} A ${radius} ${radius} 0 0 1 ${greenEnd.x} ${greenEnd.y}`}
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth="12"
          strokeLinecap="round"
          opacity={inTune && active ? 1 : 0.45}
        />

        {/* 刻度线与文字 */}
        {TICKS.map((tick) => {
          const deg = (tick / 50) * 65;
          const isMajor = tick === 0 || Math.abs(tick) === 20 || Math.abs(tick) === 50;
          const outer = polarToXY(deg, radius + (isMajor ? 11 : 7));
          const inner = polarToXY(deg, radius - 8);
          const labelPos = polarToXY(deg, radius + 23);

          return (
            <g key={tick}>
              <line
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke={tick === 0 ? 'var(--accent-primary)' : 'var(--text-muted)'}
                strokeWidth={tick === 0 ? 2.5 : isMajor ? 2 : 1.2}
                strokeLinecap="round"
              />
              {isMajor && (
                <text
                  x={labelPos.x}
                  y={labelPos.y + 3}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={tick === 0 ? '700' : '500'}
                  fill={tick === 0 ? 'var(--accent-primary)' : 'var(--text-muted)'}
                >
                  {tick > 0 ? `+${tick}` : tick}
                </text>
              )}
            </g>
          );
        })}

        {/* 指针主体（使用 CSS transform 平滑阻尼旋转） */}
        <g
          style={{
            transform: `rotate(${angleDeg}deg)`,
            transformOrigin: `${cx}px ${cy}px`,
            transition: 'transform 90ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <line
            x1={cx}
            y1={cy}
            x2={cx}
            y2={cy - radius + 6}
            stroke={needleColor}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx={cx} cy={cy - radius + 6} r="4.5" fill={needleColor} />
        </g>

        {/* 指针圆心轴 */}
        <circle cx={cx} cy={cy} r="11" fill="var(--bg-elevated)" stroke={needleColor} strokeWidth="3" />
        <circle cx={cx} cy={cy} r="4" fill={needleColor} />
      </svg>

      {/* 状态指示胶囊 */}
      <div
        className="mt-1 px-4 py-1.5 rounded-full text-sm font-semibold transition-colors"
        style={{
          backgroundColor:
            active && inTune
              ? 'var(--accent-primary-soft)'
              : active && cents !== null
                ? 'var(--bg-elevated)'
                : 'transparent',
          color:
            active && inTune
              ? 'var(--accent-primary)'
              : active && cents !== null
                ? 'var(--text-primary)'
                : 'var(--text-secondary)',
        }}
      >
        {statusText}
      </div>
    </div>
  );
}

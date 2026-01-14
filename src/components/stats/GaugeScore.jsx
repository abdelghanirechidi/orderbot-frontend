import { cn } from '../../utils/cn';
import useThemeStore from '../../stores/themeStore';

/**
 * Premium Gauge/Speedometer component inspired by modern dashboard design
 * Displays a score with an animated arc and needle
 */
const GaugeScore = ({
  value = 0,
  max = 100,
  label = '',
  subtitle = '',
  size = 'md',
  showArrow = true,
  className,
}) => {
  const theme = useThemeStore((state) => state.theme);
  const isLight = theme === 'light';
  // Normalize value between 0 and max
  const normalizedValue = Math.min(Math.max(value, 0), max);
  const percentage = (normalizedValue / max) * 100;

  // Arc calculation - 180 degree arc (semi-circle)
  const arcLength = 180;
  const startAngle = 180; // Start from left
  const endAngle = startAngle + (arcLength * percentage) / 100;

  // Size configurations
  const sizes = {
    sm: { width: 160, height: 100, strokeWidth: 12, fontSize: 'text-3xl' },
    md: { width: 220, height: 130, strokeWidth: 16, fontSize: 'text-5xl' },
    lg: { width: 280, height: 160, strokeWidth: 20, fontSize: 'text-6xl' },
  };

  const { width, height, strokeWidth, fontSize } = sizes[size] || sizes.md;
  const radius = (width - strokeWidth) / 2;
  const centerX = width / 2;
  const centerY = height - 10;

  // Create arc path
  const createArc = (startDeg, endDeg) => {
    const startRad = (startDeg * Math.PI) / 180;
    const endRad = (endDeg * Math.PI) / 180;

    const x1 = centerX + radius * Math.cos(startRad);
    const y1 = centerY + radius * Math.sin(startRad);
    const x2 = centerX + radius * Math.cos(endRad);
    const y2 = centerY + radius * Math.sin(endRad);

    const largeArcFlag = endDeg - startDeg > 180 ? 1 : 0;

    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`;
  };

  // Needle position
  const needleAngle = startAngle + (arcLength * percentage) / 100;
  const needleRad = (needleAngle * Math.PI) / 180;
  const needleLength = radius - 15;
  const needleX = centerX + needleLength * Math.cos(needleRad);
  const needleY = centerY + needleLength * Math.sin(needleRad);

  // Color based on value
  const getColor = () => {
    if (percentage >= 70) return { stroke: '#22c55e', glow: 'rgba(34, 197, 94, 0.4)' };
    if (percentage >= 40) return { stroke: '#fbbf24', glow: 'rgba(251, 191, 36, 0.4)' };
    return { stroke: '#ef4444', glow: 'rgba(239, 68, 68, 0.4)' };
  };

  const color = getColor();

  return (
    <div className={cn('flex flex-col items-center', className)}>
      <div className="relative" style={{ width, height: height + 70 }}>
        <svg
          width={width}
          height={height}
          className="overflow-visible"
        >
          <defs>
            {/* Gradient for the arc */}
            <linearGradient id={`gauge-gradient-${value}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22c55e" />
              <stop offset="50%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#22c55e" />
            </linearGradient>

            {/* Glow filter */}
            <filter id={`gauge-glow-${value}`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Drop shadow for depth */}
            <filter id="gauge-shadow">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.3" />
            </filter>
          </defs>

          {/* Background track with subtle pattern */}
          <path
            d={createArc(180, 360)}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            className="text-muted/30"
          />

          {/* Striped pattern overlay on background */}
          <path
            d={createArc(180, 360)}
            fill="none"
            stroke="url(#stripes-pattern)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            className="opacity-20"
          />

          {/* Active arc with glow */}
          <path
            d={createArc(180, endAngle)}
            fill="none"
            stroke={color.stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            filter={`url(#gauge-glow-${value})`}
            className="transition-all duration-1000 ease-out"
            style={{
              filter: `drop-shadow(0 0 8px ${color.glow})`,
            }}
          />

          {/* Needle base circle */}
          <circle
            cx={centerX}
            cy={centerY}
            r={12}
            fill={isLight ? '#e2e8f0' : '#27272a'}
            stroke={isLight ? 'rgba(0, 0, 0, 0.1)' : 'rgba(255, 255, 255, 0.1)'}
            strokeWidth={2}
          />

          {/* Needle */}
          <line
            x1={centerX}
            y1={centerY}
            x2={needleX}
            y2={needleY}
            stroke={color.stroke}
            strokeWidth={4}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out origin-center"
            style={{
              filter: `drop-shadow(0 0 4px ${color.glow})`,
            }}
          />

          {/* Center dot */}
          <circle
            cx={centerX}
            cy={centerY}
            r={6}
            fill={color.stroke}
            className="transition-colors duration-500"
          />

          {/* Tick marks */}
          {[0, 25, 50, 75, 100].map((tick) => {
            const tickAngle = 180 + (180 * tick) / 100;
            const tickRad = (tickAngle * Math.PI) / 180;
            const tickStart = radius + strokeWidth / 2 + 4;
            const tickEnd = tickStart + 8;
            return (
              <line
                key={tick}
                x1={centerX + tickStart * Math.cos(tickRad)}
                y1={centerY + tickStart * Math.sin(tickRad)}
                x2={centerX + tickEnd * Math.cos(tickRad)}
                y2={centerY + tickEnd * Math.sin(tickRad)}
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                className="text-muted-foreground/50"
              />
            );
          })}
        </svg>

        {/* Value display - positioned below the gauge */}
        <div
          className="absolute left-1/2 -translate-x-1/2"
          style={{ top: height + 5 }}
        >
          <div className="text-center">
            <span className={cn('stat-number', fontSize)}>
              {normalizedValue}
            </span>
            <span className="text-lg text-muted-foreground font-medium ml-1">
              /{max}
            </span>
          </div>
        </div>

        {/* Label */}
        {label && (
          <div
            className="absolute left-1/2 -translate-x-1/2 text-center"
            style={{ top: height + 55 }}
          >
            <p className="text-sm font-medium text-foreground">{label}</p>
            {subtitle && (
              <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
            )}
          </div>
        )}
      </div>

      {/* Optional arrow link */}
      {showArrow && (
        <button className="absolute top-4 right-4 w-8 h-8 rounded-full bg-muted/50 hover:bg-muted flex items-center justify-center transition-colors group">
          <svg
            className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors -rotate-45"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M14 5l7 7m0 0l-7 7m7-7H3"
            />
          </svg>
        </button>
      )}
    </div>
  );
};

export default GaugeScore;

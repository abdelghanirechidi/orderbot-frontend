import { cn } from '../../utils/cn';
import useThemeStore from '../../stores/themeStore';

/**
 * Premium Allocation Performance Chart
 * Displays vertical bars with percentage values in a modern style
 * Theme-aware colors for both dark and light modes
 */
const AllocationChart = ({
  data = [],
  title = 'Performance',
  className,
}) => {
  const theme = useThemeStore((state) => state.theme);
  const isLight = theme === 'light';

  // Theme-aware colors - elegant in both modes
  const defaultColors = isLight
    ? [
        { bg: 'bg-orange-500', text: 'text-white', shadow: 'shadow-orange-500/20', pattern: false },
        { bg: 'bg-amber-500', text: 'text-white', shadow: 'shadow-amber-500/20', pattern: false },
        { bg: 'bg-slate-700', text: 'text-white', shadow: 'shadow-slate-700/20', pattern: false },
        { bg: 'bg-slate-400', text: 'text-white', shadow: 'shadow-slate-400/20', pattern: true },
      ]
    : [
        { bg: 'bg-orange-500', text: 'text-white', shadow: 'shadow-orange-500/30', pattern: false },
        { bg: 'bg-yellow-400', text: 'text-zinc-900', shadow: 'shadow-yellow-400/30', pattern: false },
        { bg: 'bg-white', text: 'text-zinc-900', shadow: 'shadow-white/20', pattern: true },
        { bg: 'bg-zinc-700', text: 'text-zinc-300', shadow: 'shadow-zinc-700/30', pattern: true },
      ];

  // Find max value for scaling
  const maxValue = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className={cn('', className)}>
      {/* Header with dropdown and chart icon */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-foreground">{title}</h3>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-3 py-1.5 bg-muted/50 hover:bg-muted rounded-lg text-sm font-medium transition-colors">
            <span className="text-muted-foreground">Par categorie</span>
            <svg className="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <button className="w-8 h-8 rounded-lg bg-muted/50 hover:bg-muted flex items-center justify-center transition-colors">
            <svg className="w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Chart container */}
      <div className="flex items-end justify-between gap-3 h-48 px-2">
        {data.map((item, index) => {
          const colorConfig = defaultColors[index % defaultColors.length];
          const heightPercent = (item.value / maxValue) * 100;

          return (
            <div key={item.label} className="flex-1 flex flex-col items-center gap-3">
              {/* Bar */}
              <div className="w-full flex justify-center" style={{ height: '160px' }}>
                <div
                  className={cn(
                    'relative w-full max-w-[72px] rounded-xl transition-all duration-700 ease-out overflow-hidden',
                    colorConfig.bg,
                    colorConfig.shadow && `shadow-lg ${colorConfig.shadow}`
                  )}
                  style={{
                    height: `${heightPercent}%`,
                    minHeight: item.value > 0 ? '40px' : '0',
                  }}
                >
                  {/* Striped pattern overlay for some bars */}
                  {colorConfig.pattern && (
                    <div
                      className="absolute inset-0 opacity-20"
                      style={{
                        backgroundImage: `repeating-linear-gradient(
                          -45deg,
                          transparent,
                          transparent 4px,
                          rgba(0, 0, 0, 0.15) 4px,
                          rgba(0, 0, 0, 0.15) 8px
                        )`,
                      }}
                    />
                  )}

                  {/* Value label inside bar */}
                  <div className={cn(
                    'absolute inset-0 flex items-center justify-center',
                    colorConfig.text
                  )}>
                    <span className="font-bold text-lg">
                      {item.value}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Label below bar */}
              <span className="text-xs font-medium text-muted-foreground truncate max-w-full">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AllocationChart;

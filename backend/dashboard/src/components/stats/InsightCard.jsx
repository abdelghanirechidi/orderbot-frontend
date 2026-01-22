import { Sparkles, ArrowUpRight } from 'lucide-react';
import { cn } from '../../utils/cn';

/**
 * Premium Insight Card component
 * Displays insights/tips with source logos like in the screenshot
 */
const InsightCard = ({
  title = 'Insights',
  content = '',
  highlight = '',
  sources = [],
  className,
}) => {
  // Default source logos (circular badges with letters/icons)
  const defaultSources = [
    { id: 'b', letter: 'B', bg: 'bg-white', text: 'text-black' },
    { id: 'cnbc', letter: 'C', bg: 'bg-blue-500', text: 'text-white' },
    { id: 'mw', letter: 'MW', bg: 'bg-emerald-500', text: 'text-white', fontSize: 'text-[10px]' },
    { id: 'r', letter: 'R', bg: 'bg-orange-500', text: 'text-white' },
    { id: 'ft', letter: 'FT', bg: 'bg-pink-100', text: 'text-pink-900', fontSize: 'text-[10px]' },
  ];

  const displaySources = sources.length > 0 ? sources : defaultSources;

  return (
    <div className={cn('relative h-full', className)}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
        </div>
        <button className="w-8 h-8 rounded-full bg-muted/50 hover:bg-muted flex items-center justify-center transition-colors group">
          <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
        </button>
      </div>

      {/* Content */}
      <div className="mb-6">
        <p className="text-sm leading-relaxed text-muted-foreground">
          {content.split(highlight).map((part, i, arr) => (
            <span key={i}>
              {part}
              {i < arr.length - 1 && (
                <span className="font-semibold text-foreground">{highlight}</span>
              )}
            </span>
          ))}
        </p>
      </div>

      {/* Source logos */}
      <div className="flex items-center gap-2 mt-auto">
        {displaySources.slice(0, 5).map((source) => (
          <div
            key={source.id}
            className={cn(
              'w-10 h-10 rounded-full flex items-center justify-center font-bold shadow-lg transition-transform hover:scale-110',
              source.bg,
              source.text,
              source.fontSize || 'text-sm'
            )}
          >
            {source.letter}
          </div>
        ))}
      </div>
    </div>
  );
};

export default InsightCard;

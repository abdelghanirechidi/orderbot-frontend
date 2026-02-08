import { memo } from 'react';
import { AlertTriangle, Flame, ChefHat, PackageCheck } from 'lucide-react';

const CookStatsBar = memo(({ newCount, preparingCount, readyCount, criticalCount }) => {
  const totalActive = newCount + preparingCount + readyCount;

  return (
    <div className="flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 bg-white/80 dark:bg-zinc-900/80 border-b border-zinc-200 dark:border-zinc-800 shrink-0 overflow-x-auto">
      {/* New orders */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
        <span className="text-zinc-400 dark:text-zinc-500 text-xs font-medium hidden sm:inline">Nouvelles</span>
        <span className="text-zinc-900 dark:text-white font-black text-sm tabular-nums">{newCount}</span>
      </div>

      <div className="w-px h-4 bg-zinc-300 dark:bg-zinc-700 shrink-0" />

      {/* Preparing */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="w-2.5 h-2.5 rounded-sm bg-sky-500" />
        <span className="text-zinc-400 dark:text-zinc-500 text-xs font-medium hidden sm:inline">En cours</span>
        <span className="text-zinc-900 dark:text-white font-black text-sm tabular-nums">{preparingCount}</span>
      </div>

      <div className="w-px h-4 bg-zinc-300 dark:bg-zinc-700 shrink-0" />

      {/* Ready */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
        <span className="text-zinc-400 dark:text-zinc-500 text-xs font-medium hidden sm:inline">Prêtes</span>
        <span className="text-zinc-900 dark:text-white font-black text-sm tabular-nums">{readyCount}</span>
      </div>

      <div className="w-px h-4 bg-zinc-300 dark:bg-zinc-700 shrink-0" />

      {/* Total */}
      <div className="flex items-center gap-1.5 shrink-0">
        <ChefHat size={14} className="text-zinc-400 dark:text-zinc-500" />
        <span className="text-zinc-500 dark:text-zinc-400 text-xs font-bold tabular-nums">{totalActive}</span>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Critical alert — only shown when there are critical orders */}
      {criticalCount > 0 && (
        <div className="flex items-center gap-1.5 px-2.5 py-1 bg-red-500/15 border border-red-500/30 rounded-lg shrink-0 animate-pulse">
          <Flame size={13} className="text-red-500 dark:text-red-400" />
          <span className="text-red-500 dark:text-red-400 text-xs font-black tabular-nums">
            {criticalCount}
          </span>
          <span className="text-red-500/70 dark:text-red-400/70 text-[10px] font-bold hidden sm:inline">EN RETARD</span>
        </div>
      )}
    </div>
  );
});

CookStatsBar.displayName = 'CookStatsBar';

export default CookStatsBar;

import { Activity, CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import { cn } from '../../utils/cn';
import { formatRelativeTime } from '../../utils/formatters';

const LogItem = ({ log }) => {
  const levelConfig = {
    info: { icon: Activity, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    success: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    warning: { icon: AlertTriangle, color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
    error: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10' },
  };

  const config = levelConfig[log.level] || levelConfig.info;
  const Icon = config.icon;

  return (
    <div className="flex items-start gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-xl hover:bg-muted/30 transition-colors">
      <div className={cn('p-1.5 sm:p-2 rounded-lg shrink-0', config.bg)}>
        <Icon className={cn('w-3.5 h-3.5 sm:w-4 sm:h-4', config.color)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs sm:text-sm font-medium truncate">{log.message}</p>
        <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5 sm:mt-1">
          <span className="text-[10px] sm:text-xs text-muted-foreground truncate">{log.action}</span>
          <span className="text-[10px] sm:text-xs text-muted-foreground shrink-0">&bull;</span>
          <span className="text-[10px] sm:text-xs text-muted-foreground shrink-0">{formatRelativeTime(log.createdAt)}</span>
        </div>
      </div>
    </div>
  );
};

export default LogItem;

import { cn } from '../../utils/cn';

const StatCard = ({ title, value, icon: Icon, color, trend, subtitle }) => {
  const colorMap = {
    orange: { bg: 'rgba(251, 146, 60, 0.1)', text: '#fb923c' },
    blue: { bg: 'rgba(59, 130, 246, 0.1)', text: '#3b82f6' },
    emerald: { bg: 'rgba(16, 185, 129, 0.1)', text: '#10b981' },
    yellow: { bg: 'rgba(234, 179, 8, 0.1)', text: '#eab308' },
    purple: { bg: 'rgba(168, 85, 247, 0.1)', text: '#a855f7' },
    red: { bg: 'rgba(239, 68, 68, 0.1)', text: '#ef4444' },
  };

  const colors = colorMap[color] || colorMap.blue;

  return (
    <div className="stat-card" style={{ '--stat-color': colors.text }}>
      <div className="stat-card-header">
        <div className="stat-icon-wrapper" style={{ background: colors.bg }}>
          <Icon style={{ color: colors.text }} />
        </div>
        {trend !== undefined && (
          <span className={cn(
            'stat-trend',
            trend > 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
          )}>
            {trend > 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
      <p className="stat-number">{value}</p>
      <p className="stat-label">{title}</p>
      {subtitle && <p className="stat-subtitle">{subtitle}</p>}
    </div>
  );
};

export default StatCard;

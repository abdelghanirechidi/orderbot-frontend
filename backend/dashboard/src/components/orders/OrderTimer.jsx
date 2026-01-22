import { useState, useEffect, useMemo } from 'react';
import { cn } from '../../utils/cn';

// Time thresholds in minutes
const THRESHOLDS = {
  NORMAL: 5,      // 0-5 min: green
  WARNING: 10,    // 5-10 min: yellow
  URGENT: 15,     // 10-15 min: orange
  CRITICAL: 20,   // 15+ min: red
};

const OrderTimer = ({ createdAt, status, compact = false }) => {
  const [elapsed, setElapsed] = useState(0);

  // Calculate initial elapsed time and update every second
  useEffect(() => {
    const startTime = new Date(createdAt).getTime();

    const updateElapsed = () => {
      const now = Date.now();
      const diff = Math.floor((now - startTime) / 1000);
      setElapsed(Math.max(0, diff));
    };

    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);

    return () => clearInterval(interval);
  }, [createdAt]);

  // Format elapsed time
  const formattedTime = useMemo(() => {
    const hours = Math.floor(elapsed / 3600);
    const minutes = Math.floor((elapsed % 3600) / 60);
    const seconds = elapsed % 60;

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
  }, [elapsed]);

  // Get status based on elapsed time
  const elapsedMinutes = elapsed / 60;

  const getTimerStatus = () => {
    // For completed/cancelled orders, always show neutral
    if (status === 'DELIVERED' || status === 'CANCELLED') {
      return 'completed';
    }

    if (elapsedMinutes < THRESHOLDS.NORMAL) return 'normal';
    if (elapsedMinutes < THRESHOLDS.WARNING) return 'warning';
    if (elapsedMinutes < THRESHOLDS.URGENT) return 'urgent';
    return 'critical';
  };

  const timerStatus = getTimerStatus();

  // Couleur basée sur le temps - texte seulement, pas de fond
  const getTextColor = () => {
    switch (timerStatus) {
      case 'normal':
        return 'text-emerald-600 dark:text-emerald-400';
      case 'warning':
        return 'text-amber-600 dark:text-amber-400';
      case 'urgent':
        return 'text-orange-600 dark:text-orange-400';
      case 'critical':
        return 'text-red-600 dark:text-red-400';
      case 'completed':
      default:
        return 'text-slate-500 dark:text-slate-400';
    }
  };

  return (
    <span className={cn(
      'font-mono font-bold tabular-nums',
      compact ? 'text-xs' : 'text-sm',
      getTextColor(),
      timerStatus === 'critical' && 'animate-pulse'
    )}>
      {formattedTime}
    </span>
  );
};

export default OrderTimer;

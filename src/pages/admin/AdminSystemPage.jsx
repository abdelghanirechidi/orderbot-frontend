import { useState, useEffect, useRef } from 'react';
import {
  Server,
  Cpu,
  HardDrive,
  Database,
  Wifi,
  Phone,
  Activity,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Loader2,
} from 'lucide-react';
import * as adminApi from '../../api/admin';
import { useAdminLayout } from '../../components/layout/AdminLayout';
import { cn } from '../../utils/cn';

const formatBytes = (bytes) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

const formatUptime = (seconds) => {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}j ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
};

const HealthBadge = ({ status }) => {
  const config = {
    healthy: { label: 'Opérationnel', color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', icon: CheckCircle },
    degraded: { label: 'Dégradé', color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/20', icon: AlertTriangle },
    critical: { label: 'Critique', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20', icon: XCircle },
  };
  const c = config[status] || config.healthy;
  const Icon = c.icon;

  return (
    <div className={cn('flex items-center gap-2 px-4 py-2 rounded-xl border', c.bg)}>
      <Icon className={cn('w-4 h-4', c.color)} />
      <span className={cn('text-sm font-semibold', c.color)}>{c.label}</span>
    </div>
  );
};

const GaugeBar = ({ value, max = 100, color = 'primary' }) => {
  const percentage = Math.min((value / max) * 100, 100);
  const colorClass = percentage > 90 ? 'bg-red-500' : percentage > 70 ? 'bg-yellow-500' : `bg-${color === 'primary' ? 'primary' : color + '-500'}`;

  return (
    <div className="h-2.5 bg-muted/50 rounded-full overflow-hidden">
      <div
        className={cn('h-full rounded-full transition-all duration-700', colorClass)}
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
};

const AdminSystemPage = () => {
  const { setPageTitle, setRefreshHandler } = useAdminLayout();
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const intervalRef = useRef(null);

  useEffect(() => { setPageTitle('Système'); }, [setPageTitle]);

  const fetchHealth = async () => {
    try {
      const data = await adminApi.getSystemHealth();
      setHealth(data);
      setError(null);
      setLastUpdated(new Date());
    } catch (err) {
      setError('Impossible de récupérer les données système');
      console.error('System health error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
    intervalRef.current = setInterval(fetchHealth, 30000);
    return () => clearInterval(intervalRef.current);
  }, []);

  useEffect(() => {
    setRefreshHandler(() => fetchHealth);
    return () => setRefreshHandler(null);
  }, [setRefreshHandler]);

  const getOverallStatus = () => {
    if (!health) return 'critical';
    if (health.database.status === 'error') return 'critical';
    if (health.memory.percentage > 90) return 'degraded';
    if (health.database.responseTime > 500) return 'degraded';
    return 'healthy';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 8rem)' }}>
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error && !health) {
    return (
      <div className="flex flex-col items-center justify-center text-center p-12" style={{ minHeight: 'calc(100vh - 8rem)' }}>
        <XCircle className="w-12 h-12 text-red-400 mb-4" />
        <h3 className="text-lg font-semibold mb-2">Erreur de connexion</h3>
        <p className="text-muted-foreground text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Status Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <HealthBadge status={getOverallStatus()} />
        {lastUpdated && (
          <p className="text-xs text-muted-foreground">
            Mis à jour : {lastUpdated.toLocaleTimeString('fr-FR')} · Rafraîchissement auto 30s
          </p>
        )}
      </div>

      {/* Main Grid */}
      <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
        {/* Server */}
        <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
          <div className="flex items-center gap-2 sm:gap-3 mb-4">
            <div className="p-1.5 sm:p-2 bg-blue-500/10 rounded-lg sm:rounded-xl">
              <Server className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
            </div>
            <div>
              <h3 className="font-semibold text-sm sm:text-base">Serveur</h3>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Informations runtime</p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Uptime</span>
              <span className="font-mono font-medium">{formatUptime(health.server.uptime)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Node.js</span>
              <span className="font-mono font-medium">{health.server.nodeVersion}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Environnement</span>
              <span className={cn(
                'px-2 py-0.5 text-xs font-medium rounded-full',
                health.server.environment === 'production' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-yellow-500/10 text-yellow-400'
              )}>
                {health.server.environment}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Plateforme</span>
              <span className="font-mono font-medium">{health.server.platform} / {health.server.arch}</span>
            </div>
          </div>
        </div>

        {/* Memory (Node.js) */}
        <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
          <div className="flex items-center gap-2 sm:gap-3 mb-4">
            <div className="p-1.5 sm:p-2 bg-purple-500/10 rounded-lg sm:rounded-xl">
              <HardDrive className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400" />
            </div>
            <div>
              <h3 className="font-semibold text-sm sm:text-base">Mémoire Node.js</h3>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Heap & RSS</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="text-muted-foreground">Heap</span>
                <span className="font-mono font-medium">
                  {formatBytes(health.memory.heapUsed)} / {formatBytes(health.memory.heapTotal)}
                </span>
              </div>
              <GaugeBar value={health.memory.percentage} color="purple" />
              <p className="text-[10px] text-muted-foreground mt-1">{health.memory.percentage}% utilisé</p>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">RSS</span>
              <span className="font-mono font-medium">{formatBytes(health.memory.rss)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">External</span>
              <span className="font-mono font-medium">{formatBytes(health.memory.external)}</span>
            </div>
          </div>
        </div>

        {/* System Memory */}
        <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
          <div className="flex items-center gap-2 sm:gap-3 mb-4">
            <div className="p-1.5 sm:p-2 bg-orange-500/10 rounded-lg sm:rounded-xl">
              <Cpu className="w-4 h-4 sm:w-5 sm:h-5 text-orange-400" />
            </div>
            <div>
              <h3 className="font-semibold text-sm sm:text-base">CPU & Système</h3>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Ressources machine</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Cores</span>
              <span className="font-mono font-medium">{health.cpu.cores}</span>
            </div>
            <div className="text-sm">
              <span className="text-muted-foreground text-xs">{health.cpu.model}</span>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="text-muted-foreground">RAM système</span>
                <span className="font-mono font-medium">
                  {formatBytes(health.system.totalMemory - health.system.freeMemory)} / {formatBytes(health.system.totalMemory)}
                </span>
              </div>
              <GaugeBar value={health.system.memoryPercentage} color="orange" />
              <p className="text-[10px] text-muted-foreground mt-1">{health.system.memoryPercentage}% utilisé</p>
            </div>
            {health.cpu.loadAvg && (
              <div>
                <p className="text-xs text-muted-foreground mb-2">Load Average</p>
                <div className="flex gap-2">
                  {['1m', '5m', '15m'].map((label, i) => (
                    <div key={label} className="flex-1 bg-muted/30 rounded-lg p-2 text-center">
                      <p className="text-[10px] text-muted-foreground">{label}</p>
                      <p className="text-sm font-mono font-medium">{health.cpu.loadAvg[i]?.toFixed(2)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Connections */}
        <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
          <div className="flex items-center gap-2 sm:gap-3 mb-4">
            <div className="p-1.5 sm:p-2 bg-emerald-500/10 rounded-lg sm:rounded-xl">
              <Wifi className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-semibold text-sm sm:text-base">Connexions</h3>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Sockets actifs</p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-muted/30 rounded-xl">
              <span className="text-sm text-muted-foreground">Total sockets</span>
              <span className="text-2xl font-bold">{health.connections.totalSockets}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-purple-500/10 rounded-xl text-center">
                <p className="text-2xl font-bold text-purple-400">{health.connections.adminSockets}</p>
                <p className="text-[10px] text-muted-foreground">Admins</p>
              </div>
              <div className="p-3 bg-orange-500/10 rounded-xl text-center">
                <p className="text-2xl font-bold text-orange-400">{health.connections.restaurantSockets}</p>
                <p className="text-[10px] text-muted-foreground">Restaurants</p>
              </div>
            </div>
          </div>
        </div>

        {/* Voice Calls */}
        <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
          <div className="flex items-center gap-2 sm:gap-3 mb-4">
            <div className="p-1.5 sm:p-2 bg-violet-500/10 rounded-lg sm:rounded-xl">
              <Phone className="w-4 h-4 sm:w-5 sm:h-5 text-violet-400" />
            </div>
            <div>
              <h3 className="font-semibold text-sm sm:text-base">Appels vocaux</h3>
              <p className="text-[10px] sm:text-xs text-muted-foreground">En cours</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 bg-muted/30 rounded-xl text-center">
              <p className="text-3xl font-bold">{health.calls.active1on1}</p>
              <p className="text-xs text-muted-foreground mt-1">1-on-1</p>
            </div>
            <div className="p-4 bg-muted/30 rounded-xl text-center">
              <p className="text-3xl font-bold">{health.calls.activeGroupRooms}</p>
              <p className="text-xs text-muted-foreground mt-1">Groupes</p>
            </div>
          </div>
        </div>

        {/* Database */}
        <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
          <div className="flex items-center gap-2 sm:gap-3 mb-4">
            <div className={cn(
              'p-1.5 sm:p-2 rounded-lg sm:rounded-xl',
              health.database.status === 'connected' ? 'bg-emerald-500/10' : 'bg-red-500/10'
            )}>
              <Database className={cn(
                'w-4 h-4 sm:w-5 sm:h-5',
                health.database.status === 'connected' ? 'text-emerald-400' : 'text-red-400'
              )} />
            </div>
            <div>
              <h3 className="font-semibold text-sm sm:text-base">Base de données</h3>
              <p className="text-[10px] sm:text-xs text-muted-foreground">PostgreSQL + Prisma</p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Statut</span>
              <span className={cn(
                'px-2.5 py-1 text-xs font-semibold rounded-full',
                health.database.status === 'connected'
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'bg-red-500/10 text-red-400'
              )}>
                {health.database.status === 'connected' ? 'Connecté' : 'Erreur'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Temps de réponse</span>
              <span className={cn(
                'font-mono font-medium text-sm',
                health.database.responseTime < 50 ? 'text-emerald-400' :
                health.database.responseTime < 200 ? 'text-yellow-400' : 'text-red-400'
              )}>
                {health.database.responseTime}ms
              </span>
            </div>
            <div className="p-3 bg-muted/30 rounded-xl">
              <div className="flex items-center gap-2">
                {health.database.status === 'connected' ? (
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-400" />
                )}
                <span className="text-xs text-muted-foreground">
                  {health.database.status === 'connected'
                    ? health.database.responseTime < 50
                      ? 'Excellent — Réponse rapide'
                      : health.database.responseTime < 200
                        ? 'Correct — Réponse normale'
                        : 'Lent — Latence élevée'
                    : 'Base de données inaccessible'
                  }
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSystemPage;

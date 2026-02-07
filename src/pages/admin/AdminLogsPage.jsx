import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ArrowLeft,
  RefreshCw,
  Filter,
  Calendar,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import * as adminApi from '../../api/admin';
import { formatRelativeTime } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const levelConfig = {
  info: { icon: Activity, color: 'text-blue-400', bg: 'bg-blue-500/10', label: 'Info' },
  success: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10', label: 'Succès' },
  warning: { icon: AlertTriangle, color: 'text-yellow-400', bg: 'bg-yellow-500/10', label: 'Attention' },
  error: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10', label: 'Erreur' },
};

const LogRow = ({ log }) => {
  const config = levelConfig[log.level] || levelConfig.info;
  const Icon = config.icon;
  const details = log.details ? (typeof log.details === 'string' ? JSON.parse(log.details) : log.details) : null;

  return (
    <div className="flex items-start gap-3 p-4 rounded-xl hover:bg-muted/30 transition-colors border-b border-border/30 last:border-0">
      <div className={cn('p-2 rounded-lg shrink-0', config.bg)}>
        <Icon className={cn('w-4 h-4', config.color)} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn('px-2 py-0.5 text-[10px] font-medium rounded-full', config.bg, config.color)}>
            {config.label}
          </span>
          <span className="text-xs text-muted-foreground">{log.action}</span>
        </div>
        <p className="text-sm font-medium mt-1">{log.message}</p>
        {details && (
          <pre className="text-xs text-muted-foreground mt-2 p-2 bg-muted/30 rounded-lg overflow-x-auto">
            {JSON.stringify(details, null, 2)}
          </pre>
        )}
        <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-muted-foreground">
          <span>{new Date(log.createdAt).toLocaleString('fr-FR')}</span>
          {log.ipAddress && (
            <>
              <span>•</span>
              <span>IP: {log.ipAddress}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const AdminLogsPage = ({ embedded = false }) => {
  const navigate = useNavigate();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [filters, setFilters] = useState({
    level: '',
    action: '',
    search: '',
  });
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchLogs();
    fetchStats();
  }, [pagination.page, filters.level, filters.action]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const result = await adminApi.getLogs({
        page: pagination.page,
        limit: 50,
        level: filters.level || undefined,
        action: filters.action || undefined,
      });
      setLogs(result.logs || []);
      setPagination(prev => ({
        ...prev,
        total: result.total || 0,
        totalPages: result.totalPages || 1,
      }));
    } catch (error) {
      console.error('Failed to fetch logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const data = await adminApi.getLogStats(7);
      setStats(data);
    } catch (error) {
      console.error('Failed to fetch log stats:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchLogs();
    await fetchStats();
    setRefreshing(false);
  };

  const filteredLogs = logs.filter(log => {
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      return (
        log.message?.toLowerCase().includes(searchLower) ||
        log.action?.toLowerCase().includes(searchLower)
      );
    }
    return true;
  });

  return (
    <div className={cn(!embedded && "min-h-screen", "bg-background")}>
      {/* Header */}
      {!embedded && (
        <header className="sticky top-0 z-40 glass border-b border-border/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => navigate('/admin')}
                  className="p-2 rounded-xl hover:bg-muted/50 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div>
                  <h1 className="text-lg font-bold font-display">Logs système</h1>
                  <p className="text-[10px] text-muted-foreground">{pagination.total} entrées</p>
                </div>
              </div>

              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="p-2.5 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors"
              >
                <RefreshCw className={cn('w-5 h-5', refreshing && 'animate-spin')} />
              </button>
            </div>
          </div>
        </header>
      )}

      <main className={cn("max-w-7xl mx-auto px-4 sm:px-6 lg:px-8", embedded ? "py-4" : "py-6")}>
        {/* Stats */}
        {stats && (
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4 mb-6">
            <div className="card-premium rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="p-1.5 bg-blue-500/10 rounded-lg">
                  <Activity className="w-4 h-4 text-blue-400" />
                </div>
                <span className="text-xs text-muted-foreground">Info</span>
              </div>
              <p className="text-2xl font-bold">{stats.byLevel?.info || 0}</p>
            </div>
            <div className="card-premium rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="p-1.5 bg-emerald-500/10 rounded-lg">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                </div>
                <span className="text-xs text-muted-foreground">Succès</span>
              </div>
              <p className="text-2xl font-bold">{stats.byLevel?.success || 0}</p>
            </div>
            <div className="card-premium rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="p-1.5 bg-yellow-500/10 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-yellow-400" />
                </div>
                <span className="text-xs text-muted-foreground">Attention</span>
              </div>
              <p className="text-2xl font-bold">{stats.byLevel?.warning || 0}</p>
            </div>
            <div className="card-premium rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="p-1.5 bg-red-500/10 rounded-lg">
                  <XCircle className="w-4 h-4 text-red-400" />
                </div>
                <span className="text-xs text-muted-foreground">Erreurs</span>
              </div>
              <p className="text-2xl font-bold">{stats.byLevel?.error || 0}</p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="card-premium rounded-xl p-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Rechercher dans les logs..."
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                className="w-full pl-10 pr-4 py-2 bg-muted/30 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <select
              value={filters.level}
              onChange={(e) => {
                setFilters(prev => ({ ...prev, level: e.target.value }));
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
              className="px-3 py-2 bg-muted/30 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="">Tous les niveaux</option>
              <option value="info">Info</option>
              <option value="success">Succès</option>
              <option value="warning">Attention</option>
              <option value="error">Erreur</option>
            </select>
          </div>
        </div>

        {/* Logs List */}
        <div className="card-premium rounded-xl">
          {loading ? (
            <div className="p-10 text-center">
              <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto" />
              <p className="mt-3 text-sm text-muted-foreground">Chargement...</p>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-10 text-center text-muted-foreground">
              <Activity className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
              <p>Aucun log trouvé</p>
            </div>
          ) : (
            <div className="divide-y divide-border/30">
              {filteredLogs.map((log) => (
                <LogRow key={log.id} log={log} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t border-border/30">
              <p className="text-sm text-muted-foreground">
                Page {pagination.page} sur {pagination.totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
                  disabled={pagination.page <= 1}
                  className="p-2 rounded-lg hover:bg-muted/50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
                  disabled={pagination.page >= pagination.totalPages}
                  className="p-2 rounded-lg hover:bg-muted/50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminLogsPage;

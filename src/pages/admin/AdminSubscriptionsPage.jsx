import { useState, useEffect } from 'react';
import {
  CreditCard, CheckCircle, Clock, AlertCircle, TrendingUp,
  PieChart, Zap, Sparkles, Crown, Loader2
} from 'lucide-react';
import * as adminApi from '../../api/admin';
import { useAdminLayout } from '../../components/layout/AdminLayout';
import StatCard from '../../components/admin/StatCard';
import SubscriptionRow from '../../components/admin/SubscriptionRow';
import { formatPrice } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const AdminSubscriptionsPage = () => {
  const { setPageTitle, setRefreshHandler } = useAdminLayout();

  const [subscriptions, setSubscriptions] = useState([]);
  const [subscriptionStats, setSubscriptionStats] = useState(null);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { setPageTitle('Abonnements'); }, [setPageTitle]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [subsData, statsData, plansData] = await Promise.all([
        adminApi.getSubscriptions(),
        adminApi.getSubscriptionStats(),
        adminApi.getPlans(),
      ]);
      setSubscriptions(subsData);
      setSubscriptionStats(statsData);
      setPlans(plansData);
    } catch (error) {
      console.error('Failed to fetch subscriptions:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);
  useEffect(() => {
    setRefreshHandler(() => fetchData);
    return () => setRefreshHandler(null);
  }, [setRefreshHandler]);

  const handleUpdateSubscriptionStatus = async (id, status) => {
    try {
      await adminApi.updateSubscriptionStatus(id, status);
      await fetchData();
    } catch (error) {
      console.error('Failed to update subscription status:', error);
    }
  };

  const handleUpdateSubscriptionPlan = async (id, planCode) => {
    try {
      await adminApi.updateSubscriptionPlan(id, planCode);
      await fetchData();
    } catch (error) {
      console.error('Failed to update subscription plan:', error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 8rem)' }}>
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      {/* Subscription Stats */}
      <div className="admin-grid-stats admin-grid-stats-5 mb-6 sm:mb-8">
        <StatCard title="Total" value={subscriptionStats?.total || 0} icon={CreditCard} color="purple" />
        <StatCard title="Actifs" value={subscriptionStats?.active || 0} icon={CheckCircle} color="emerald" />
        <StatCard title="En attente" value={subscriptionStats?.pending || 0} icon={Clock} color="yellow" />
        <StatCard title="Annulés" value={subscriptionStats?.cancelled || 0} icon={AlertCircle} color="red" />
        <StatCard title="Revenu/mois" value={formatPrice(subscriptionStats?.estimatedMonthlyRevenue || 0)} icon={TrendingUp} color="blue" />
      </div>

      {/* By plan */}
      {subscriptionStats?.byPlan && subscriptionStats.byPlan.length > 0 && (
        <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-3 mb-6 sm:mb-8">
          {subscriptionStats.byPlan.map((item) => (
            <div key={item.plan?.id} className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-5">
              <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
                {item.plan?.code === 'BASIC' && <Zap className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 shrink-0" />}
                {item.plan?.code === 'PRO' && <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400 shrink-0" />}
                {item.plan?.code === 'ULTRA' && <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400 shrink-0" />}
                <span className="font-medium text-sm sm:text-base truncate">{item.plan?.name || 'Plan inconnu'}</span>
              </div>
              <p className="text-2xl sm:text-3xl font-bold">{item.count}</p>
              <p className="text-[10px] sm:text-xs text-muted-foreground truncate">
                {formatPrice(item.plan?.price || 0)}/mois &bull; {formatPrice((item.plan?.price || 0) * item.count)}/mois total
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Subscriptions List */}
      <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <div className="p-1.5 sm:p-2 bg-purple-500/10 rounded-lg sm:rounded-xl shrink-0">
              <CreditCard className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold text-sm sm:text-base truncate">Tous les abonnements</h2>
              <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Gérer les abonnements Stripe</p>
            </div>
          </div>
        </div>
        <div className="space-y-2 max-h-[500px] overflow-y-auto scrollbar-thin">
          {subscriptions.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              <CreditCard className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 text-muted-foreground/30" />
              <p className="text-sm">Aucun abonnement</p>
            </div>
          ) : (
            subscriptions.map((subscription) => (
              <SubscriptionRow key={subscription.id} subscription={subscription} onUpdateStatus={handleUpdateSubscriptionStatus} onUpdatePlan={handleUpdateSubscriptionPlan} plans={plans} />
            ))
          )}
        </div>
      </div>

      {/* Revenue breakdown + Projections */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2 mt-4 sm:mt-6">
        <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
          <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
            <div className="p-1.5 sm:p-2 bg-blue-500/10 rounded-lg sm:rounded-xl shrink-0">
              <PieChart className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold text-sm sm:text-base truncate">Répartition par plan</h2>
              <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Revenus mensuels par type</p>
            </div>
          </div>
          <div className="space-y-3 sm:space-y-4">
            {subscriptionStats?.byPlan?.map((item) => {
              const planRevenue = (item.plan?.price || 0) * item.count;
              const totalRevenue = subscriptionStats?.estimatedMonthlyRevenue || 1;
              const percentage = totalRevenue > 0 ? (planRevenue / totalRevenue) * 100 : 0;
              return (
                <div key={item.plan?.id} className="space-y-2">
                  <div className="flex justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-medium truncate">{item.plan?.name || 'Plan'}</span>
                    <span className="shrink-0">{formatPrice(planRevenue)}/mois</span>
                  </div>
                  <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all',
                        item.plan?.code === 'BASIC' && 'bg-gray-400',
                        item.plan?.code === 'PRO' && 'bg-yellow-400',
                        item.plan?.code === 'ULTRA' && 'bg-purple-400'
                      )}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <p className="text-[10px] sm:text-xs text-muted-foreground">
                    {item.count} abonnés &bull; {percentage.toFixed(1)}%
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
          <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
            <div className="p-1.5 sm:p-2 bg-emerald-500/10 rounded-lg sm:rounded-xl shrink-0">
              <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold text-sm sm:text-base truncate">Projections</h2>
              <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Basées sur les abonnés actuels</p>
            </div>
          </div>
          <div className="grid gap-3 grid-cols-2">
            {[
              { label: 'Ce mois', mult: 1 },
              { label: 'Ce trimestre', mult: 3 },
              { label: 'Ce semestre', mult: 6 },
              { label: 'Cette année', mult: 12 },
            ].map(({ label, mult }) => (
              <div key={label} className="bg-muted/30 rounded-lg sm:rounded-xl p-3 sm:p-4 text-center">
                <p className="text-[10px] sm:text-xs text-muted-foreground mb-1">{label}</p>
                <p className="text-base sm:text-xl font-bold">{formatPrice((subscriptionStats?.estimatedMonthlyRevenue || 0) * mult)}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-border/30">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">ARPU (revenu par utilisateur)</span>
              <span className="text-sm font-bold">
                {formatPrice(
                  subscriptionStats?.active > 0
                    ? (subscriptionStats?.estimatedMonthlyRevenue || 0) / subscriptionStats.active
                    : 0
                )}/mois
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default AdminSubscriptionsPage;

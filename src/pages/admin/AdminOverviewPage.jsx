import { useState, useEffect } from 'react';
import {
  Store, Users, ShoppingBag, Euro, Clock, RefreshCw,
  CheckCircle, AlertTriangle, ShieldCheck, Loader2
} from 'lucide-react';
import * as adminApi from '../../api/admin';
import { useAdminLayout } from '../../components/layout/AdminLayout';
import StatCard from '../../components/admin/StatCard';
import RestaurantRow from '../../components/admin/RestaurantRow';
import RestaurantDetailModal from '../../components/admin/RestaurantDetailModal';
import RevenueShareCard from '../../components/admin/RevenueShareCard';
import { formatPrice } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const AdminOverviewPage = () => {
  const { setPageTitle, setRefreshHandler } = useAdminLayout();

  const [overview, setOverview] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [subscriptionStats, setSubscriptionStats] = useState(null);
  const [onlineCount, setOnlineCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [viewLoading, setViewLoading] = useState(null);
  const [blockedPhones, setBlockedPhones] = useState([]);
  const [blockedPhonesLoading, setBlockedPhonesLoading] = useState(false);
  const [unblockingPhone, setUnblockingPhone] = useState(null);
  const [unblockNotification, setUnblockNotification] = useState(null);

  useEffect(() => { setPageTitle('Dashboard'); }, [setPageTitle]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [overviewData, restaurantsData, onlineData, statsData] = await Promise.all([
        adminApi.getOverview(),
        adminApi.getRestaurants(),
        adminApi.getOnlineRestaurants(),
        adminApi.getSubscriptionStats(),
      ]);
      setOverview(overviewData);
      setRestaurants(restaurantsData);
      setOnlineCount(onlineData.count);
      setSubscriptionStats(statsData);
    } catch (error) {
      console.error('Failed to fetch admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);
  useEffect(() => {
    setRefreshHandler(() => fetchData);
    return () => setRefreshHandler(null);
  }, [setRefreshHandler]);

  const fetchBlockedPhones = async () => {
    setBlockedPhonesLoading(true);
    try {
      const data = await adminApi.getAllBlockedPhones();
      setBlockedPhones(data.blockedPhones || []);
    } catch (error) {
      console.error('Failed to fetch blocked phones:', error);
    } finally {
      setBlockedPhonesLoading(false);
    }
  };

  useEffect(() => { fetchBlockedPhones(); }, []);

  const handleUnblockPhone = async (phone, restaurantId) => {
    setUnblockingPhone(`${phone}-${restaurantId}`);
    try {
      await adminApi.adminUnblockPhone(phone, restaurantId);
      await fetchBlockedPhones();
      setUnblockNotification({ type: 'success', message: `Numéro ${phone} débloqué` });
      setTimeout(() => setUnblockNotification(null), 3000);
    } catch (error) {
      console.error('Failed to unblock phone:', error);
      setUnblockNotification({ type: 'error', message: `Erreur: ${phone}` });
      setTimeout(() => setUnblockNotification(null), 3000);
    } finally {
      setUnblockingPhone(null);
    }
  };

  const handleToggleRestaurant = async (id) => {
    try {
      await adminApi.toggleRestaurantStatus(id);
      await fetchData();
    } catch (error) {
      console.error('Failed to toggle restaurant:', error);
    }
  };

  const handleViewRestaurant = async (restaurant) => {
    setViewLoading(restaurant.id);
    try {
      const details = await adminApi.getRestaurantDetails(restaurant.id);
      setSelectedRestaurant(details);
    } catch (error) {
      console.error('Failed to get restaurant details:', error);
      setSelectedRestaurant(restaurant);
    } finally {
      setViewLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 8rem)' }}>
        <div className="text-center">
          <div className="admin-spinner" />
          <p className="mt-4 text-sm text-[#71717a] font-medium">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Stats Grid */}
      <div className="admin-grid-stats mb-4 sm:mb-8">
        <StatCard title="Restaurants" value={overview?.stats.totalRestaurants || 0} icon={Store} color="orange" />
        <StatCard title="Utilisateurs" value={overview?.stats.totalUsers || 0} icon={Users} color="blue" />
        <StatCard title="Commandes" value={overview?.stats.totalOrders || 0} icon={ShoppingBag} color="emerald" />
        <StatCard title="Chiffre total" value={formatPrice(overview?.stats.totalRevenue || 0)} icon={Euro} color="yellow" />
      </div>

      {/* Content Grid */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4 sm:mb-6">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
              <div className="p-1.5 sm:p-2 bg-primary/10 rounded-lg sm:rounded-xl shrink-0">
                <Store className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold text-sm sm:text-base truncate">Restaurants</h2>
                <p className="text-[10px] sm:text-xs text-muted-foreground truncate">
                  {overview?.stats.activeRestaurants || 0} actifs sur {overview?.stats.totalRestaurants || 0}
                  {' '}&bull; <span className="text-emerald-400">{onlineCount} en ligne</span>
                </p>
              </div>
            </div>
          </div>
          <div className="space-y-2 max-h-[400px] overflow-y-auto scrollbar-thin">
            {restaurants.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <Store className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm">Aucun restaurant</p>
              </div>
            ) : (
              restaurants.map((restaurant) => (
                <RestaurantRow key={restaurant.id} restaurant={restaurant} onToggle={handleToggleRestaurant} onView={handleViewRestaurant} viewLoading={viewLoading} />
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <RevenueShareCard totalRevenue={subscriptionStats?.estimatedMonthlyRevenue || 0} />
          <div className="grid grid-cols-2 gap-3">
            <div className="card-premium rounded-xl p-3.5 sm:p-4">
              <div className="flex items-center gap-2 mb-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-[10px] text-muted-foreground">Aujourd'hui</span>
              </div>
              <p className="stat-number text-xl sm:text-2xl">{overview?.stats.ordersToday || 0}</p>
              <p className="text-[10px] text-muted-foreground">commandes</p>
            </div>
            <div className="card-premium rounded-xl p-3.5 sm:p-4">
              <div className="flex items-center gap-2 mb-1.5">
                <Euro className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                <span className="text-[10px] text-muted-foreground">Panier moyen</span>
              </div>
              <p className="stat-number text-lg sm:text-xl">
                {formatPrice((overview?.stats.totalRevenue || 0) / Math.max(overview?.stats.totalOrders || 1, 1))}
              </p>
              <p className="text-[10px] text-muted-foreground">global</p>
            </div>
          </div>
        </div>
      </div>

      {/* Blocked Phones */}
      <div className="mt-4 sm:mt-6">
        <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
          <div className="flex items-start sm:items-center justify-between mb-4 sm:mb-6 gap-3">
            <div className="flex items-start sm:items-center gap-2 sm:gap-3 min-w-0 flex-1">
              <div className="p-1.5 sm:p-2 bg-red-500/10 rounded-lg sm:rounded-xl shrink-0">
                <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-red-400" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm sm:text-base font-semibold truncate">Numéros bloqués</h2>
                <p className="text-[10px] sm:text-xs text-muted-foreground hidden sm:block">Gestion globale des blocages temporaires</p>
              </div>
            </div>
            <button onClick={fetchBlockedPhones} disabled={blockedPhonesLoading} className="p-1.5 sm:p-2 rounded-lg hover:bg-muted/50 transition-colors shrink-0">
              <RefreshCw className={cn('w-3.5 h-3.5 sm:w-4 sm:h-4', blockedPhonesLoading && 'animate-spin')} />
            </button>
          </div>

          {unblockNotification && (
            <div className={cn(
              'p-2.5 sm:p-3 rounded-lg flex items-center gap-2 text-xs sm:text-sm mb-3 sm:mb-4 animate-in fade-in slide-in-from-top-2 duration-300',
              unblockNotification.type === 'success'
                ? 'bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400'
                : 'bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400'
            )}>
              {unblockNotification.type === 'success' ? (
                <CheckCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              )}
              <span className="truncate">{unblockNotification.message}</span>
            </div>
          )}

          {blockedPhonesLoading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : blockedPhones.length === 0 ? (
            <div className="text-center p-6 sm:p-8 rounded-xl bg-muted/30">
              <CheckCircle className="w-10 h-10 sm:w-12 sm:h-12 text-green-500 mx-auto mb-3" />
              <p className="text-xs sm:text-sm text-muted-foreground">Aucun numéro bloqué actuellement</p>
            </div>
          ) : (
            <div className="space-y-2 sm:space-y-3 max-h-[500px] overflow-y-auto scrollbar-thin">
              {blockedPhones.map((blocked) => {
                const expiresIn = Math.floor(blocked.expiresIn / 60);
                const isUnblocking = unblockingPhone === `${blocked.phone}-${blocked.restaurantId}`;
                return (
                  <div key={`${blocked.phone}-${blocked.restaurantId}`} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-3 sm:p-4 rounded-lg sm:rounded-xl bg-red-500/10 border border-red-500/20">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1">
                        <p className="text-sm sm:text-base font-medium font-mono truncate max-w-[150px] sm:max-w-none">{blocked.phone}</p>
                        {blocked.restaurant && (
                          <span className="px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs rounded-full bg-muted/50 text-muted-foreground shrink-0 truncate max-w-[120px]">
                            {blocked.restaurant.name}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Raison: {blocked.reason}</p>
                      <p className="text-[10px] sm:text-xs text-red-600 dark:text-red-400 mt-1">Expire dans {expiresIn} min</p>
                    </div>
                    <button
                      onClick={() => handleUnblockPhone(blocked.phone, blocked.restaurantId)}
                      disabled={isUnblocking}
                      className="px-3 py-2 rounded-lg border border-border bg-background hover:bg-muted transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 sm:gap-2 shrink-0 w-full sm:w-auto text-xs sm:text-sm"
                    >
                      {isUnblocking ? (
                        <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                      ) : (
                        <>
                          <CheckCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          <span>Débloquer</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Restaurant Detail Modal */}
      {selectedRestaurant && (
        <RestaurantDetailModal
          restaurant={selectedRestaurant}
          onClose={() => setSelectedRestaurant(null)}
          onWhatsAppUpdate={async (restaurantId, phoneNumberId, businessAccountId) => {
            await adminApi.updateRestaurantWhatsApp(restaurantId, phoneNumberId, businessAccountId);
            const details = await adminApi.getRestaurantDetails(restaurantId);
            setSelectedRestaurant(details);
          }}
          onDeleteUser={async (userId) => {
            await adminApi.deleteUser(userId);
            fetchData();
            try {
              const details = await adminApi.getRestaurantDetails(selectedRestaurant.id);
              setSelectedRestaurant(details);
            } catch {
              setSelectedRestaurant(null);
            }
          }}
        />
      )}
    </>
  );
};

export default AdminOverviewPage;

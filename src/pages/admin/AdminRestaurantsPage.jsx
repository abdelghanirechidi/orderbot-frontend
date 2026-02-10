import { useState, useEffect } from 'react';
import { Store, Search, Loader2 } from 'lucide-react';
import * as adminApi from '../../api/admin';
import { useAdminLayout } from '../../components/layout/AdminLayout';
import RestaurantRow from '../../components/admin/RestaurantRow';
import RestaurantDetailModal from '../../components/admin/RestaurantDetailModal';
import { cn } from '../../utils/cn';

const AdminRestaurantsPage = () => {
  const { setPageTitle, setRefreshHandler } = useAdminLayout();

  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [viewLoading, setViewLoading] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => { setPageTitle('Restaurants'); }, [setPageTitle]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await adminApi.getRestaurants(search);
      setRestaurants(data);
    } catch (error) {
      console.error('Failed to fetch restaurants:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);
  useEffect(() => {
    setRefreshHandler(() => fetchData);
    return () => setRefreshHandler(null);
  }, [setRefreshHandler]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchData();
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

  const filteredRestaurants = restaurants.filter((r) => {
    if (filter === 'active') return r.isActive;
    if (filter === 'inactive') return !r.isActive;
    return true;
  });

  return (
    <>
      <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="p-1.5 sm:p-2 bg-primary/10 rounded-lg sm:rounded-xl shrink-0">
              <Store className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
            </div>
            <div className="min-w-0">
              <h2 className="font-semibold text-sm sm:text-base truncate">Tous les restaurants</h2>
              <p className="text-[10px] sm:text-xs text-muted-foreground">{restaurants.length} restaurant{restaurants.length > 1 ? 's' : ''}</p>
            </div>
          </div>
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher..."
                className="w-full pl-9 pr-3 py-2 bg-background/50 border border-white/[0.06] rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </form>
        </div>

        <div className="flex gap-1.5 mb-4">
          {[
            { key: 'all', label: 'Tous' },
            { key: 'active', label: 'Actifs' },
            { key: 'inactive', label: 'Inactifs' },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                'px-3 py-1.5 text-xs font-medium rounded-lg transition-all',
                filter === f.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted/30 text-muted-foreground hover:bg-muted/50'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-2 max-h-[600px] overflow-y-auto scrollbar-thin">
            {filteredRestaurants.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <Store className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm">Aucun restaurant trouvé</p>
              </div>
            ) : (
              filteredRestaurants.map((restaurant) => (
                <RestaurantRow key={restaurant.id} restaurant={restaurant} onToggle={handleToggleRestaurant} onView={handleViewRestaurant} viewLoading={viewLoading} />
              ))
            )}
          </div>
        )}
      </div>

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

export default AdminRestaurantsPage;

import { Eye, Loader2, WifiOff, Wifi } from 'lucide-react';
import { cn } from '../../utils/cn';

const RestaurantRow = ({ restaurant, onToggle, onView, viewLoading }) => (
  <div className="flex items-center gap-2 sm:gap-3 p-2.5 sm:p-4 rounded-xl hover:bg-muted/30 transition-colors group">
    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-primary to-orange-400 rounded-lg sm:rounded-xl flex items-center justify-center text-white font-bold text-sm sm:text-base shrink-0">
      {restaurant.name.charAt(0)}
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
        <p className="font-medium truncate text-sm sm:text-base max-w-[120px] sm:max-w-none">{restaurant.name}</p>
        <span className={cn(
          'px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-medium rounded-full shrink-0',
          restaurant.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
        )}>
          {restaurant.isActive ? 'Actif' : 'Inactif'}
        </span>
      </div>
      <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 truncate">
        {restaurant._count?.orders || 0} cmd • {restaurant._count?.menuItems || 0} art.
      </p>
    </div>
    <div className="flex items-center gap-1 shrink-0">
      <button
        onClick={() => onView(restaurant)}
        disabled={viewLoading === restaurant.id}
        className="p-1.5 sm:p-2 rounded-lg hover:bg-muted/50 transition-colors disabled:opacity-50"
        title="Voir détails"
      >
        {viewLoading === restaurant.id ? (
          <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground animate-spin" />
        ) : (
          <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
        )}
      </button>
      <button
        onClick={() => onToggle(restaurant.id)}
        className={cn(
          'p-1.5 sm:p-2 rounded-lg transition-colors',
          restaurant.isActive ? 'hover:bg-red-500/10' : 'hover:bg-emerald-500/10'
        )}
        title={restaurant.isActive ? 'Désactiver' : 'Activer'}
      >
        {restaurant.isActive ? (
          <WifiOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-400" />
        ) : (
          <Wifi className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />
        )}
      </button>
    </div>
  </div>
);

export default RestaurantRow;

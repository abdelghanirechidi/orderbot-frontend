import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Clock, MapPin, Phone, Wifi, WifiOff } from 'lucide-react';
import useAuthStore from '../stores/authStore';
import useMenuStore from '../stores/menuStore';
import useSettingsStore from '../stores/settingsStore';
import * as menuApi from '../api/menu';
import * as settingsApi from '../api/settings';
import { formatPrice, capitalize } from '../utils/formatters';
import { cn } from '../utils/cn';
import { getImageUrl } from '../utils/imageUrl';

// Animation pour les cartes de menu
const MenuItemCard = ({ item, index, isVisible }) => {
  const [imageLoaded, setImageLoaded] = useState(false);

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-sm',
        'border border-white/10 transition-all duration-700 ease-out',
        isVisible
          ? 'opacity-100 translate-y-0 scale-100'
          : 'opacity-0 translate-y-8 scale-95'
      )}
      style={{ transitionDelay: `${index * 100}ms` }}
    >
      {/* Image */}
      {item.imageUrl && (
        <div className="relative h-48 overflow-hidden">
          <img
            src={getImageUrl(item.imageUrl)}
            alt={item.name}
            className={cn(
              'w-full h-full object-cover transition-all duration-700',
              imageLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-110'
            )}
            onLoad={() => setImageLoaded(true)}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          {/* Badge indisponible */}
          {!item.isAvailable && (
            <div className="absolute top-3 right-3 px-3 py-1.5 bg-red-500/90 backdrop-blur-sm rounded-full">
              <span className="text-xs font-bold text-white uppercase tracking-wider">Épuisé</span>
            </div>
          )}
        </div>
      )}

      {/* Content */}
      <div className={cn('p-5', !item.imageUrl && 'pt-6')}>
        {!item.imageUrl && !item.isAvailable && (
          <div className="absolute top-3 right-3 px-3 py-1.5 bg-red-500/90 backdrop-blur-sm rounded-full">
            <span className="text-xs font-bold text-white uppercase tracking-wider">Épuisé</span>
          </div>
        )}

        <h3 className={cn(
          'text-xl font-bold text-white mb-2',
          !item.isAvailable && 'opacity-50'
        )}>
          {item.name}
        </h3>

        {item.description && (
          <p className={cn(
            'text-sm text-white/60 line-clamp-2 mb-4',
            !item.isAvailable && 'opacity-50'
          )}>
            {item.description}
          </p>
        )}

        <div className="flex items-center justify-between">
          <span className={cn(
            'text-2xl font-black bg-gradient-to-r from-amber-400 to-orange-500 bg-clip-text text-transparent',
            !item.isAvailable && 'opacity-50'
          )}>
            {formatPrice(item.price)}
          </span>
        </div>
      </div>
    </div>
  );
};

// Composant pour afficher les horaires
const OpeningHoursDisplay = ({ hours }) => {
  const days = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  const dayNames = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
  const today = new Date().getDay();
  const todayIndex = today === 0 ? 6 : today - 1; // Convertir dimanche (0) en 6

  if (!hours || typeof hours !== 'object') {
    return null;
  }

  return (
    <div className="grid grid-cols-7 gap-2">
      {days.map((day, index) => {
        const dayHours = hours[day];
        const isToday = index === todayIndex;
        const isClosed = !dayHours || dayHours.closed === true;

        // Format hours display
        let hoursText = 'Fermé';
        if (!isClosed && dayHours) {
          if (typeof dayHours === 'string') {
            hoursText = dayHours;
          } else if (dayHours.open && dayHours.close) {
            hoursText = `${dayHours.open} - ${dayHours.close}`;
          }
        }

        return (
          <div
            key={day}
            className={cn(
              'text-center p-3 rounded-xl transition-all',
              isToday
                ? 'bg-gradient-to-br from-amber-500/30 to-orange-500/30 border border-amber-500/50 scale-105'
                : 'bg-white/5'
            )}
          >
            <p className={cn(
              'text-xs font-medium mb-1',
              isToday ? 'text-amber-400' : 'text-white/50'
            )}>
              {dayNames[index]}
            </p>
            <p className={cn(
              'text-sm font-semibold',
              isClosed ? 'text-red-400' : isToday ? 'text-white' : 'text-white/80'
            )}>
              {hoursText}
            </p>
          </div>
        );
      })}
    </div>
  );
};

// Horloge en temps réel
const LiveClock = () => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="text-center">
      <p className="text-6xl font-black text-white tracking-tight">
        {time.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
      </p>
      <p className="text-lg text-white/60 mt-1 capitalize">
        {time.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}
      </p>
    </div>
  );
};

const MenuTVDisplay = () => {
  const navigate = useNavigate();
  const { restaurant: authRestaurant } = useAuthStore();
  const { items, categories, setItems, setCategories } = useMenuStore();
  const { settings, setSettings } = useSettingsStore();

  // Use restaurant from settings if available (includes logoUrl), fallback to authStore
  const restaurant = settings?.restaurant || authRestaurant;

  const [currentCategoryIndex, setCurrentCategoryIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const containerRef = useRef(null);
  const controlsTimeoutRef = useRef(null);

  // Charger les données
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [itemsData, categoriesData, settingsData] = await Promise.all([
          menuApi.getItems(),
          menuApi.getCategories(),
          settingsApi.getSettings(),
        ]);
        setItems(itemsData.items || itemsData || []);
        setCategories(categoriesData.categories || categoriesData || []);
        setSettings(settingsData);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      }
    };
    fetchData();
  }, []);

  // Auto-rotation des catégories
  useEffect(() => {
    if (categories.length <= 1) return;

    const interval = setInterval(() => {
      setIsVisible(false);
      setTimeout(() => {
        setCurrentCategoryIndex((prev) => (prev + 1) % categories.length);
        setIsVisible(true);
      }, 500);
    }, 15000); // Change de catégorie toutes les 15 secondes

    return () => clearInterval(interval);
  }, [categories.length]);

  // Gestion du plein écran
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Afficher les contrôles au mouvement de souris
  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => setShowControls(false), 3000);
  };

  // Grouper les items par catégorie
  const itemsByCategory = categories.map((cat) => ({
    category: cat,
    items: items.filter((item) => item.categoryId === cat.id),
  })).filter((group) => group.items.length > 0);

  const currentCategory = itemsByCategory[currentCategoryIndex];

  return (
    <div
      ref={containerRef}
      className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 relative overflow-hidden"
      onMouseMove={handleMouseMove}
    >
      {/* Background effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/4 -left-1/4 w-1/2 h-1/2 bg-gradient-to-br from-orange-500/20 to-transparent rounded-full blur-3xl animate-pulse" />
        <div className="absolute -bottom-1/4 -right-1/4 w-1/2 h-1/2 bg-gradient-to-tl from-amber-500/20 to-transparent rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(251,146,60,0.1)_0%,transparent_50%)]" />
      </div>

      {/* Controls overlay */}
      <div
        className={cn(
          'absolute top-0 left-0 right-0 z-50 p-6 flex justify-between items-start transition-opacity duration-300',
          showControls ? 'opacity-100' : 'opacity-0'
        )}
      >
        <button
          onClick={() => navigate('/menu')}
          className="p-3 bg-white/10 backdrop-blur-sm rounded-xl hover:bg-white/20 transition-all group"
        >
          <X className="w-6 h-6 text-white group-hover:scale-110 transition-transform" />
        </button>

        <div className="flex gap-3">
          <button
            onClick={toggleFullscreen}
            className="px-4 py-2 bg-white/10 backdrop-blur-sm rounded-xl hover:bg-white/20 transition-all text-white text-sm font-medium"
          >
            {isFullscreen ? 'Quitter plein écran' : 'Plein écran'}
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="relative z-10 min-h-screen flex flex-col p-8 lg:p-12">
        {/* Header */}
        <header className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-6">
            {restaurant?.logoUrl ? (
              <img
                src={getImageUrl(restaurant.logoUrl)}
                alt={restaurant.name}
                className="w-20 h-20 rounded-2xl object-cover shadow-2xl shadow-black/50 ring-2 ring-white/20"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow-2xl shadow-orange-500/30">
                <span className="text-3xl font-black text-white">
                  {restaurant?.name?.charAt(0) || 'R'}
                </span>
              </div>
            )}
            <div>
              <h1 className="text-4xl lg:text-5xl font-black text-white tracking-tight">
                {restaurant?.name || 'Restaurant'}
              </h1>
              {restaurant?.address && (
                <p className="text-white/50 mt-1 flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  {restaurant.address}
                </p>
              )}
            </div>
          </div>

          <LiveClock />
        </header>

        {/* Opening Hours */}
        {settings?.settings?.openingHours && (
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-4">
              <Clock className="w-5 h-5 text-amber-400" />
              <h2 className="text-lg font-semibold text-white">Horaires d'ouverture</h2>
            </div>
            <OpeningHoursDisplay hours={settings.settings.openingHours} />
          </div>
        )}

        {/* Category navigation dots */}
        {itemsByCategory.length > 1 && (
          <div className="flex justify-center gap-3 mb-8">
            {itemsByCategory.map((group, index) => (
              <button
                key={group.category.id}
                onClick={() => {
                  setIsVisible(false);
                  setTimeout(() => {
                    setCurrentCategoryIndex(index);
                    setIsVisible(true);
                  }, 300);
                }}
                className={cn(
                  'px-4 py-2 rounded-full text-sm font-medium transition-all duration-300',
                  index === currentCategoryIndex
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/30 scale-110'
                    : 'bg-white/10 text-white/60 hover:bg-white/20 hover:text-white'
                )}
              >
                {capitalize(group.category.name)}
              </button>
            ))}
          </div>
        )}

        {/* Current category */}
        {currentCategory && (
          <div className="flex-1">
            <div className={cn(
              'text-center mb-8 transition-all duration-500',
              isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
            )}>
              <h2 className="text-3xl lg:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-400 to-yellow-400">
                {capitalize(currentCategory.category.name)}
              </h2>
              <p className="text-white/50 mt-2">
                {currentCategory.items.length} article{currentCategory.items.length > 1 ? 's' : ''}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {currentCategory.items.map((item, index) => (
                <MenuItemCard
                  key={item.id}
                  item={item}
                  index={index}
                  isVisible={isVisible}
                />
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-auto pt-8 flex items-center justify-between text-white/40 text-sm">
          <div className="flex items-center gap-4">
            {restaurant?.phone && (
              <span className="flex items-center gap-2">
                <Phone className="w-4 h-4" />
                {restaurant.phone}
              </span>
            )}
            {restaurant?.whatsappNumber && (
              <span className="flex items-center gap-2">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
                {restaurant.whatsappNumber}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span>Powered by</span>
            <span className="font-bold text-orange-400">OrderBot</span>
          </div>
        </footer>
      </div>

      {/* Grain overlay for texture */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.015]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        }}
      />
    </div>
  );
};

export default MenuTVDisplay;

import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Clock, MapPin, Phone, Maximize, Minimize } from 'lucide-react';
import useAuthStore from '../stores/authStore';
import useMenuStore from '../stores/menuStore';
import useSettingsStore from '../stores/settingsStore';
import * as menuApi from '../api/menu';
import * as settingsApi from '../api/settings';
import { formatPrice, capitalize } from '../utils/formatters';
import { cn } from '../utils/cn';
import { getImageUrl } from '../utils/imageUrl';

// ─── Constants ────────────────────────────────────
const SLIDE_DURATION = 15000;
const TRANSITION_MS = 600;
const ITEMS_PER_SLIDE = 8; // Max items per category slide before splitting

// ─── WhatsApp SVG Icon ────────────────────────────
const WhatsAppIcon = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

// ─── Live Clock ──────────────────────────────────
const LiveClock = () => {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const hours = time.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const seconds = time.toLocaleTimeString('fr-FR', { second: '2-digit' }).slice(-2);

  return (
    <div className="tv-clock">
      <span className="tv-clock-time">{hours}</span>
      <span className="tv-clock-seconds">{seconds}</span>
    </div>
  );
};

// ─── Opening Hours Slide ─────────────────────────
const OpeningHoursSlide = ({ hours, restaurant, isActive }) => {
  const frDays = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  const enDays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const dayLabels = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const today = new Date().getDay();
  const todayIndex = today === 0 ? 6 : today - 1;

  if (!hours || typeof hours !== 'object') return null;

  const getHoursForDay = (index) => {
    // Support both french and english keys
    const dayHours = hours[frDays[index]] || hours[enDays[index]];
    if (!dayHours || dayHours.closed === true || dayHours.isOpen === false) return null;
    if (typeof dayHours === 'string') return dayHours;
    if (dayHours.open && dayHours.close) return `${dayHours.open} – ${dayHours.close}`;
    return null;
  };

  return (
    <div className={cn('tv-hours-slide', isActive && 'tv-slide-active')}>
      <div className="tv-hours-icon">
        <Clock className="w-12 h-12" />
      </div>
      <h2 className="tv-hours-title">Nos Horaires</h2>
      <div className="tv-hours-grid">
        {dayLabels.map((label, index) => {
          const hoursText = getHoursForDay(index);
          const isToday = index === todayIndex;
          return (
            <div key={label} className={cn('tv-hours-row', isToday && 'tv-hours-today')}>
              <span className="tv-hours-day">{label}</span>
              <span className="tv-hours-divider" />
              <span className={cn('tv-hours-time', !hoursText && 'tv-hours-closed')}>
                {hoursText || 'Fermé'}
              </span>
              {isToday && <span className="tv-hours-badge">Aujourd'hui</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── Menu Item Card (TV) ─────────────────────────
const TVMenuCard = ({ item, index, isActive }) => {
  const [imgLoaded, setImgLoaded] = useState(false);

  return (
    <div
      className={cn('tv-card', isActive && 'tv-card-visible')}
      style={{ '--card-index': index }}
    >
      {/* Image section */}
      <div className="tv-card-image-wrap">
        {item.imageUrl ? (
          <>
            <img
              src={getImageUrl(item.imageUrl)}
              alt={item.name}
              className={cn('tv-card-image', imgLoaded && 'tv-card-image-loaded')}
              onLoad={() => setImgLoaded(true)}
            />
            <div className="tv-card-image-overlay" />
          </>
        ) : (
          <div className="tv-card-no-image">
            <span>{item.name?.charAt(0)?.toUpperCase() || '?'}</span>
          </div>
        )}

        {/* Unavailable badge */}
        {!item.isAvailable && (
          <div className="tv-card-unavailable">ÉPUISÉ</div>
        )}
      </div>

      {/* Info section */}
      <div className={cn('tv-card-info', !item.isAvailable && 'opacity-50')}>
        <h3 className="tv-card-name">{item.name}</h3>
        {item.description && (
          <p className="tv-card-desc">{item.description}</p>
        )}
        <div className="tv-card-price">{formatPrice(item.price)}</div>
      </div>
    </div>
  );
};

// ─── Category Slide ──────────────────────────────
const CategorySlide = ({ group, isActive }) => {
  return (
    <div className={cn('tv-category-slide', isActive && 'tv-slide-active')}>
      <div className="tv-category-header">
        <div className="tv-category-line" />
        <h2 className="tv-category-name">
          {capitalize(group.category.name)}
          {group.totalPages > 1 && (
            <span className="tv-category-page">{group.page}/{group.totalPages}</span>
          )}
        </h2>
        <div className="tv-category-line" />
      </div>

      <div className="tv-cards-grid">
        {group.items.map((item, idx) => (
          <TVMenuCard
            key={item.id}
            item={item}
            index={idx}
            isActive={isActive}
          />
        ))}
      </div>
    </div>
  );
};

// ─── Progress Bar ────────────────────────────────
const SlideProgress = ({ slideCount, currentIndex, progress }) => {
  return (
    <div className="tv-progress-bar">
      {Array.from({ length: slideCount }).map((_, i) => (
        <div key={i} className="tv-progress-segment">
          <div
            className={cn(
              'tv-progress-fill',
              i < currentIndex && 'tv-progress-done',
              i === currentIndex && 'tv-progress-current',
            )}
            style={i === currentIndex ? { width: `${progress}%` } : undefined}
          />
        </div>
      ))}
    </div>
  );
};

// ═══════════════════════════════════════════════════
// ─── Main Component ──────────────────────────────
// ═══════════════════════════════════════════════════
const MenuTVDisplay = () => {
  const navigate = useNavigate();
  const { restaurant: authRestaurant } = useAuthStore();
  const { items, categories, setItems, setCategories } = useMenuStore();
  const { settings, setSettings } = useSettingsStore();

  const restaurant = settings?.restaurant || authRestaurant;

  const [currentSlide, setCurrentSlide] = useState(0);
  const [slidePhase, setSlidePhase] = useState('in'); // 'in' | 'out'
  const [progress, setProgress] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(false);

  const containerRef = useRef(null);
  const controlsTimeoutRef = useRef(null);
  const slideTimerRef = useRef(null);
  const progressRef = useRef(null);

  // ─── Data Fetch ─────────────────────────────────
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

  // ─── Build slides array (split large categories) ─
  const slides = [];
  const categoryNavItems = [];
  const seenCategories = new Set();

  categories.forEach((cat) => {
    const catItems = items.filter((item) => item.categoryId === cat.id);
    if (catItems.length === 0) return;

    const totalPages = Math.ceil(catItems.length / ITEMS_PER_SLIDE);
    const firstSlideIndex = slides.length;
    const slideIndices = [];

    for (let i = 0; i < totalPages; i++) {
      slideIndices.push(slides.length);
      slides.push({
        category: cat,
        items: catItems.slice(i * ITEMS_PER_SLIDE, (i + 1) * ITEMS_PER_SLIDE),
        page: i + 1,
        totalPages,
      });
    }

    categoryNavItems.push({
      category: cat,
      firstSlideIndex,
      slideIndices,
    });
  });

  const hasHours = !!settings?.settings?.openingHours;
  const totalSlides = slides.length + (hasHours ? 1 : 0);

  // ─── Auto-rotate slides ────────────────────────
  const goToNextSlide = useCallback(() => {
    if (totalSlides <= 1) return;
    setSlidePhase('out');
    setTimeout(() => {
      setCurrentSlide((prev) => (prev + 1) % totalSlides);
      setProgress(0);
      setSlidePhase('in');
    }, TRANSITION_MS);
  }, [totalSlides]);

  useEffect(() => {
    if (totalSlides <= 1) return;

    // Progress ticker — updates every 50ms for smooth bar
    const startTime = Date.now();
    progressRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min((elapsed / SLIDE_DURATION) * 100, 100);
      setProgress(pct);
    }, 50);

    slideTimerRef.current = setTimeout(goToNextSlide, SLIDE_DURATION);

    return () => {
      clearTimeout(slideTimerRef.current);
      clearInterval(progressRef.current);
    };
  }, [currentSlide, totalSlides, goToNextSlide]);

  // ─── Manual slide navigation ───────────────────
  const goToSlide = (index) => {
    if (index === currentSlide) return;
    clearTimeout(slideTimerRef.current);
    clearInterval(progressRef.current);
    setSlidePhase('out');
    setTimeout(() => {
      setCurrentSlide(index);
      setProgress(0);
      setSlidePhase('in');
    }, TRANSITION_MS / 2);
  };

  // ─── Fullscreen ─────────────────────────────────
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  useEffect(() => {
    const handle = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handle);
    return () => document.removeEventListener('fullscreenchange', handle);
  }, []);

  // ─── Mouse controls ────────────────────────────
  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => setShowControls(false), 3000);
  };

  // ─── Is current slide the hours slide? ─────────
  const isHoursSlide = hasHours && currentSlide === slides.length;
  const currentCategoryGroup = !isHoursSlide ? slides[currentSlide] : null;

  // Parse opening hours (supports both string and object formats)
  const openingHours = (() => {
    let raw = settings?.settings?.openingHours;
    if (!raw) return null;
    if (typeof raw === 'string') {
      try { raw = JSON.parse(raw); } catch { return null; }
    }
    return raw;
  })();

  // ─── Render ─────────────────────────────────────
  return (
    <div
      ref={containerRef}
      className="tv-display"
      onMouseMove={handleMouseMove}
    >
      {/* Ambient Background */}
      <div className="tv-bg">
        <div className="tv-bg-orb tv-bg-orb-1" />
        <div className="tv-bg-orb tv-bg-orb-2" />
        <div className="tv-bg-orb tv-bg-orb-3" />
      </div>

      {/* Control overlay (on mouse move) */}
      <div className={cn('tv-controls', showControls && 'tv-controls-visible')}>
        <button onClick={() => navigate('/app/menu')} className="tv-ctrl-btn">
          <X className="w-5 h-5" />
        </button>
        <button onClick={toggleFullscreen} className="tv-ctrl-btn">
          {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
        </button>
      </div>

      {/* ─── Main Layout ─── */}
      <div className="tv-layout">

        {/* ─── Top Bar: Logo + Restaurant + Clock ─── */}
        <header className="tv-header">
          <div className="tv-header-left">
            {restaurant?.logoUrl ? (
              <img
                src={getImageUrl(restaurant.logoUrl)}
                alt={restaurant?.name}
                className="tv-logo"
              />
            ) : (
              <div className="tv-logo-placeholder">
                <span>{restaurant?.name?.charAt(0) || 'R'}</span>
              </div>
            )}
            <div className="tv-header-info">
              <h1 className="tv-restaurant-name">{restaurant?.name || 'Restaurant'}</h1>
              {restaurant?.address && (
                <p className="tv-restaurant-address">
                  <MapPin className="w-3.5 h-3.5" />
                  {restaurant.address}
                </p>
              )}
            </div>
          </div>
          <LiveClock />
        </header>

        {/* ─── Slide Navigation Tabs ─── */}
        {totalSlides > 1 && (
          <nav className="tv-nav">
            {categoryNavItems.map((navItem) => (
              <button
                key={navItem.category.id}
                onClick={() => goToSlide(navItem.firstSlideIndex)}
                className={cn('tv-nav-tab', navItem.slideIndices.includes(currentSlide) && 'tv-nav-tab-active')}
              >
                {capitalize(navItem.category.name)}
              </button>
            ))}
            {hasHours && (
              <button
                onClick={() => goToSlide(slides.length)}
                className={cn('tv-nav-tab', isHoursSlide && 'tv-nav-tab-active')}
              >
                <Clock className="w-4 h-4" />
                Horaires
              </button>
            )}
          </nav>
        )}

        {/* ─── Progress Bar ─── */}
        {totalSlides > 1 && (
          <SlideProgress
            slideCount={totalSlides}
            currentIndex={currentSlide}
            progress={progress}
          />
        )}

        {/* ─── Slide Content Area ─── */}
        <main className="tv-main">
          {/* Category slides */}
          {currentCategoryGroup && (
            <CategorySlide
              group={currentCategoryGroup}
              isActive={slidePhase === 'in'}
            />
          )}

          {/* Hours slide */}
          {isHoursSlide && openingHours && (
            <OpeningHoursSlide
              hours={openingHours}
              restaurant={restaurant}
              isActive={slidePhase === 'in'}
            />
          )}
        </main>

        {/* ─── Footer ─── */}
        <footer className="tv-footer">
          <div className="tv-footer-contacts">
            {restaurant?.phone && (
              <span className="tv-footer-item">
                <Phone className="w-4 h-4" />
                {restaurant.phone}
              </span>
            )}
            {restaurant?.whatsappNumber && (
              <span className="tv-footer-item tv-footer-whatsapp">
                <WhatsAppIcon className="w-4 h-4" />
                {restaurant.whatsappNumber}
              </span>
            )}
          </div>
          <div className="tv-footer-brand">
            <span className="tv-footer-powered">Powered by</span>
            <span className="tv-footer-orderbot">OrderBot</span>
          </div>
        </footer>
      </div>

      {/* Grain texture overlay */}
      <div className="tv-grain" />

      {/* ─── Scoped CSS ─── */}
      <style>{`
        /* ═══════════════════════════════════════════
           TV DISPLAY — Cinematic Gastro Theme
           ═══════════════════════════════════════════ */

        /* ── Base ──────────────────────────────── */
        .tv-display {
          position: fixed;
          inset: 0;
          background: #050505;
          overflow: hidden;
          font-family: 'DM Sans', system-ui, sans-serif;
          color: #fff;
          cursor: none;
        }
        .tv-display:hover { cursor: default; }

        /* ── Ambient Background ────────────────── */
        .tv-bg {
          position: absolute;
          inset: 0;
          overflow: hidden;
          pointer-events: none;
        }
        .tv-bg-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(120px);
          opacity: 0.3;
        }
        .tv-bg-orb-1 {
          width: 50vw; height: 50vw;
          top: -15%; left: -10%;
          background: radial-gradient(circle, #f97316 0%, transparent 70%);
          animation: tvOrb1 20s ease-in-out infinite;
        }
        .tv-bg-orb-2 {
          width: 40vw; height: 40vw;
          bottom: -10%; right: -5%;
          background: radial-gradient(circle, #fbbf24 0%, transparent 70%);
          animation: tvOrb2 25s ease-in-out infinite;
        }
        .tv-bg-orb-3 {
          width: 30vw; height: 30vw;
          top: 40%; left: 50%;
          background: radial-gradient(circle, #f97316 0%, transparent 70%);
          opacity: 0.12;
          animation: tvOrb3 18s ease-in-out infinite;
        }
        @keyframes tvOrb1 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(5vw, 3vh) scale(1.1); }
          66% { transform: translate(-3vw, -2vh) scale(0.95); }
        }
        @keyframes tvOrb2 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(-4vw, -5vh) scale(1.15); }
        }
        @keyframes tvOrb3 {
          0%, 100% { transform: translate(-50%, 0) scale(1); }
          50% { transform: translate(-50%, -8vh) scale(1.2); }
        }

        /* ── Grain overlay ────────────────────── */
        .tv-grain {
          position: absolute;
          inset: 0;
          pointer-events: none;
          opacity: 0.025;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
        }

        /* ── Controls overlay ─────────────────── */
        .tv-controls {
          position: absolute;
          top: 0; left: 0; right: 0;
          z-index: 100;
          display: flex;
          justify-content: space-between;
          padding: 1.5rem 2rem;
          opacity: 0;
          transition: opacity 0.4s ease;
          pointer-events: none;
        }
        .tv-controls-visible {
          opacity: 1;
          pointer-events: all;
        }
        .tv-ctrl-btn {
          padding: 0.65rem;
          background: rgba(255,255,255,0.08);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 0.75rem;
          color: #fff;
          cursor: pointer;
          transition: all 0.2s;
        }
        .tv-ctrl-btn:hover {
          background: rgba(255,255,255,0.15);
          transform: scale(1.05);
        }

        /* ── Layout ───────────────────────────── */
        .tv-layout {
          position: relative;
          z-index: 10;
          height: 100vh;
          display: flex;
          flex-direction: column;
          padding: 2rem 3rem;
        }
        @media (min-width: 1920px) {
          .tv-layout { padding: 2.5rem 4rem; }
        }

        /* ── Header ───────────────────────────── */
        .tv-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-shrink: 0;
          margin-bottom: 1rem;
        }
        .tv-header-left {
          display: flex;
          align-items: center;
          gap: 1.25rem;
        }
        .tv-logo {
          width: 4rem;
          height: 4rem;
          border-radius: 1rem;
          object-fit: cover;
          border: 2px solid rgba(255,255,255,0.12);
          box-shadow: 0 8px 32px rgba(0,0,0,0.5);
        }
        .tv-logo-placeholder {
          width: 4rem;
          height: 4rem;
          border-radius: 1rem;
          background: linear-gradient(135deg, #f97316, #fbbf24);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.75rem;
          font-weight: 900;
          color: #fff;
          box-shadow: 0 8px 32px rgba(249,115,22,0.3);
        }
        .tv-header-info {
          display: flex;
          flex-direction: column;
          gap: 0.15rem;
        }
        .tv-restaurant-name {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 1.75rem;
          font-weight: 700;
          letter-spacing: -0.02em;
          color: #fff;
          line-height: 1.1;
        }
        .tv-restaurant-address {
          display: flex;
          align-items: center;
          gap: 0.35rem;
          font-size: 0.8rem;
          color: rgba(255,255,255,0.4);
          font-weight: 500;
        }

        /* ── Clock ────────────────────────────── */
        .tv-clock {
          display: flex;
          align-items: baseline;
          gap: 0.15rem;
        }
        .tv-clock-time {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 2.75rem;
          font-weight: 700;
          letter-spacing: -0.03em;
          color: #fff;
          font-variant-numeric: tabular-nums;
        }
        .tv-clock-seconds {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 1.25rem;
          font-weight: 500;
          color: rgba(255,255,255,0.25);
          font-variant-numeric: tabular-nums;
        }

        /* ── Navigation Tabs ──────────────────── */
        .tv-nav {
          display: flex;
          gap: 0.25rem;
          flex-shrink: 0;
          margin-bottom: 0.5rem;
          overflow-x: auto;
          scrollbar-width: none;
        }
        .tv-nav::-webkit-scrollbar { display: none; }
        .tv-nav-tab {
          display: flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.5rem 1.25rem;
          font-size: 0.85rem;
          font-weight: 600;
          color: rgba(255,255,255,0.4);
          background: transparent;
          border: none;
          border-radius: 0.5rem;
          cursor: pointer;
          transition: all 0.3s ease;
          white-space: nowrap;
          letter-spacing: 0.01em;
        }
        .tv-nav-tab:hover {
          color: rgba(255,255,255,0.7);
          background: rgba(255,255,255,0.05);
        }
        .tv-nav-tab-active {
          color: #fff;
          background: rgba(249,115,22,0.15);
          box-shadow: inset 0 0 0 1px rgba(249,115,22,0.3);
        }

        /* ── Progress Bar ─────────────────────── */
        .tv-progress-bar {
          display: flex;
          gap: 4px;
          flex-shrink: 0;
          margin-bottom: 1.25rem;
        }
        .tv-progress-segment {
          flex: 1;
          height: 3px;
          background: rgba(255,255,255,0.06);
          border-radius: 2px;
          overflow: hidden;
        }
        .tv-progress-fill {
          height: 100%;
          width: 0;
          border-radius: 2px;
          transition: width 0.1s linear;
        }
        .tv-progress-done {
          width: 100% !important;
          background: rgba(249,115,22,0.5);
        }
        .tv-progress-current {
          background: linear-gradient(90deg, #f97316, #fbbf24);
        }

        /* ── Main Content ─────────────────────── */
        .tv-main {
          flex: 1;
          min-height: 0;
          overflow: hidden;
          position: relative;
        }

        /* ── Category Slide ───────────────────── */
        .tv-category-slide,
        .tv-hours-slide {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          opacity: 0;
          transform: translateY(12px);
          transition: opacity ${TRANSITION_MS}ms cubic-bezier(0.16, 1, 0.3, 1),
                      transform ${TRANSITION_MS}ms cubic-bezier(0.16, 1, 0.3, 1);
        }
        .tv-slide-active {
          opacity: 1;
          transform: translateY(0);
        }

        /* ── Category Header ──────────────────── */
        .tv-category-header {
          display: flex;
          align-items: center;
          gap: 1.5rem;
          margin-bottom: 1.5rem;
          flex-shrink: 0;
        }
        .tv-category-name {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 1.5rem;
          font-weight: 700;
          color: rgba(255,255,255,0.9);
          white-space: nowrap;
          letter-spacing: -0.01em;
        }
        .tv-category-page {
          margin-left: 0.6rem;
          font-size: 0.85rem;
          font-weight: 500;
          color: rgba(255,255,255,0.35);
          letter-spacing: 0.02em;
        }
        .tv-category-line {
          flex: 1;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(249,115,22,0.3), transparent);
        }

        /* ── Cards Grid ───────────────────────── */
        .tv-cards-grid {
          flex: 1;
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 1.25rem;
          overflow-y: auto;
          padding-bottom: 0.5rem;
          align-content: start;
          scrollbar-width: none;
        }
        .tv-cards-grid::-webkit-scrollbar { display: none; }

        @media (min-width: 1400px) {
          .tv-cards-grid { grid-template-columns: repeat(4, 1fr); }
        }
        @media (min-width: 1920px) {
          .tv-cards-grid { grid-template-columns: repeat(5, 1fr); gap: 1.5rem; }
        }
        @media (min-width: 2560px) {
          .tv-cards-grid { grid-template-columns: repeat(6, 1fr); }
        }

        /* ── Menu Card ────────────────────────── */
        .tv-card {
          border-radius: 1rem;
          overflow: hidden;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.06);
          opacity: 0;
          transform: translateY(20px) scale(0.97);
          transition: opacity 0.5s ease, transform 0.5s ease;
          transition-delay: calc(var(--card-index) * 80ms);
        }
        .tv-card-visible {
          opacity: 1;
          transform: translateY(0) scale(1);
        }

        .tv-card-image-wrap {
          position: relative;
          aspect-ratio: 16 / 10;
          overflow: hidden;
          background: #111;
        }
        .tv-card-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          opacity: 0;
          transform: scale(1.08);
          transition: opacity 0.6s ease, transform 8s ease-out;
        }
        .tv-card-image-loaded {
          opacity: 1;
          transform: scale(1);
        }
        .tv-card-image-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(to top, rgba(0,0,0,0.6) 0%, transparent 50%);
        }

        .tv-card-no-image {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #1a1a1a 0%, #111 100%);
          font-size: 2.5rem;
          font-weight: 800;
          color: rgba(255,255,255,0.08);
          font-family: 'Space Grotesk', sans-serif;
        }

        .tv-card-unavailable {
          position: absolute;
          top: 0.75rem;
          right: 0.75rem;
          padding: 0.25rem 0.75rem;
          background: rgba(239,68,68,0.85);
          backdrop-filter: blur(8px);
          border-radius: 999px;
          font-size: 0.65rem;
          font-weight: 800;
          letter-spacing: 0.08em;
          color: #fff;
        }

        .tv-card-info {
          padding: 1rem 1.1rem 1.1rem;
        }
        .tv-card-name {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 1.05rem;
          font-weight: 700;
          color: #fff;
          margin-bottom: 0.25rem;
          line-height: 1.25;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .tv-card-desc {
          font-size: 0.78rem;
          color: rgba(255,255,255,0.4);
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          margin-bottom: 0.65rem;
        }
        .tv-card-price {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 1.2rem;
          font-weight: 700;
          background: linear-gradient(135deg, #f97316, #fbbf24);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        /* ── Hours Slide ──────────────────────── */
        .tv-hours-slide {
          align-items: center;
          justify-content: center;
          gap: 2rem;
        }
        .tv-hours-icon {
          color: #f97316;
          opacity: 0.7;
        }
        .tv-hours-title {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 2rem;
          font-weight: 700;
          color: #fff;
          letter-spacing: -0.02em;
        }
        .tv-hours-grid {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          width: 100%;
          max-width: 600px;
        }
        .tv-hours-row {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 0.85rem 1.25rem;
          border-radius: 0.75rem;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.04);
          transition: all 0.3s ease;
        }
        .tv-hours-today {
          background: rgba(249,115,22,0.1);
          border-color: rgba(249,115,22,0.25);
          transform: scale(1.02);
        }
        .tv-hours-day {
          font-weight: 600;
          font-size: 1rem;
          color: rgba(255,255,255,0.7);
          width: 100px;
          flex-shrink: 0;
        }
        .tv-hours-today .tv-hours-day {
          color: #f97316;
        }
        .tv-hours-divider {
          flex: 1;
          height: 1px;
          background: rgba(255,255,255,0.06);
        }
        .tv-hours-time {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 1.05rem;
          font-weight: 600;
          color: rgba(255,255,255,0.85);
          font-variant-numeric: tabular-nums;
        }
        .tv-hours-closed {
          color: rgba(239,68,68,0.6);
          font-style: italic;
          font-weight: 500;
        }
        .tv-hours-badge {
          flex-shrink: 0;
          margin-left: 0.5rem;
          padding: 0.15rem 0.6rem;
          background: linear-gradient(135deg, #f97316, #fbbf24);
          border-radius: 999px;
          font-size: 0.65rem;
          font-weight: 700;
          color: #000;
          letter-spacing: 0.02em;
          white-space: nowrap;
        }

        /* ── Footer ───────────────────────────── */
        .tv-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-shrink: 0;
          padding-top: 1rem;
          margin-top: auto;
        }
        .tv-footer-contacts {
          display: flex;
          align-items: center;
          gap: 1.5rem;
        }
        .tv-footer-item {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.85rem;
          font-weight: 500;
          color: rgba(255,255,255,0.3);
        }
        .tv-footer-whatsapp {
          color: rgba(37,211,102,0.5);
        }
        .tv-footer-brand {
          display: flex;
          align-items: center;
          gap: 0.4rem;
        }
        .tv-footer-powered {
          font-size: 0.75rem;
          color: rgba(255,255,255,0.2);
        }
        .tv-footer-orderbot {
          font-family: 'Space Grotesk', sans-serif;
          font-size: 0.85rem;
          font-weight: 700;
          background: linear-gradient(135deg, #f97316, #fbbf24);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        /* ── Responsive for smaller TV / tablet ── */
        @media (max-height: 800px) {
          .tv-layout { padding: 1.25rem 2rem; }
          .tv-restaurant-name { font-size: 1.35rem; }
          .tv-clock-time { font-size: 2rem; }
          .tv-logo, .tv-logo-placeholder { width: 3rem; height: 3rem; }
          .tv-category-name { font-size: 1.2rem; }
          .tv-cards-grid { gap: 0.75rem; }
          .tv-card-info { padding: 0.65rem 0.85rem 0.85rem; }
          .tv-card-name { font-size: 0.9rem; }
          .tv-card-price { font-size: 1rem; }
          .tv-hours-title { font-size: 1.5rem; }
          .tv-hours-row { padding: 0.6rem 1rem; }
        }
      `}</style>
    </div>
  );
};

export default MenuTVDisplay;

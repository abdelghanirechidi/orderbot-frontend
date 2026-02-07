import { useEffect, useState, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getNearbyRestaurants } from '../api/restaurants';
import { getImageUrl } from '../utils/imageUrl';
import './NearbyPage.css';

// Fix Leaflet default marker icon in bundlers
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Custom orange restaurant marker using SVG
const restaurantMarkerSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 42" width="32" height="42">
  <path d="M16 0C7.16 0 0 7.16 0 16c0 12 16 26 16 26s16-14 16-26C32 7.16 24.84 0 16 0z" fill="#f97316" stroke="#ea580c" stroke-width="1.5"/>
  <circle cx="16" cy="15" r="7" fill="white"/>
  <text x="16" y="19" text-anchor="middle" font-size="12" fill="#f97316">🍽</text>
</svg>`;

const restaurantIcon = new L.DivIcon({
  html: restaurantMarkerSvg,
  className: 'restaurant-marker-icon',
  iconSize: [32, 42],
  iconAnchor: [16, 42],
  popupAnchor: [0, -38],
});

// Blue user position marker
const userMarkerSvg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">
  <circle cx="12" cy="12" r="10" fill="#3b82f6" stroke="white" stroke-width="3"/>
  <circle cx="12" cy="12" r="4" fill="white"/>
</svg>`;

const userIcon = new L.DivIcon({
  html: userMarkerSvg,
  className: 'user-marker-icon',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -16],
});

// Recenter map + fix tile rendering
function RecenterMap({ lat, lng, zoom }) {
  const map = useMap();
  useEffect(() => {
    // Fix partial tiles bug: force Leaflet to recalculate container size
    setTimeout(() => map.invalidateSize(), 100);
    setTimeout(() => map.invalidateSize(), 400);
  }, [map]);
  useEffect(() => {
    if (lat && lng) {
      map.setView([lat, lng], zoom || 13, { animate: true });
    }
  }, [lat, lng, zoom, map]);
  return null;
}

// Parse opening hours JSON
function formatOpeningHours(openingHoursJson) {
  if (!openingHoursJson) return null;
  try {
    const hours = typeof openingHoursJson === 'string'
      ? JSON.parse(openingHoursJson)
      : openingHoursJson;

    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const dayLabels = {
      monday: 'Lun', tuesday: 'Mar', wednesday: 'Mer',
      thursday: 'Jeu', friday: 'Ven', saturday: 'Sam', sunday: 'Dim'
    };

    const dayIndex = new Date().getDay();
    const today = days[dayIndex === 0 ? 6 : dayIndex - 1];
    const todayHours = hours[today];

    if (!todayHours || !todayHours.isOpen) return { text: 'Ferm\u00e9 aujourd\'hui', isOpen: false };
    return { text: `${todayHours.open} - ${todayHours.close}`, isOpen: true };
  } catch {
    return null;
  }
}

// Format distance for display
function formatDistance(km) {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export default function NearbyPage() {
  const [userPos, setUserPos] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [radius, setRadius] = useState(10);
  const [geoError, setGeoError] = useState(null);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);

  const defaultPos = { lat: 48.8566, lng: 2.3522 };

  const fetchNearby = useCallback(async (lat, lng, r) => {
    try {
      setLoading(true);
      setError(null);
      const data = await getNearbyRestaurants(lat, lng, r);
      setRestaurants(data.restaurants || []);
    } catch (err) {
      setError('Impossible de charger les restaurants');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) {
      setGeoError('G\u00e9olocalisation non support\u00e9e');
      setUserPos(defaultPos);
      fetchNearby(defaultPos.lat, defaultPos.lng, radius);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const pos = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserPos(pos);
        fetchNearby(pos.lat, pos.lng, radius);
      },
      () => {
        setGeoError('Position approximative (Paris)');
        setUserPos(defaultPos);
        fetchNearby(defaultPos.lat, defaultPos.lng, radius);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  }, []);

  // Refetch when radius changes
  useEffect(() => {
    if (userPos) {
      fetchNearby(userPos.lat, userPos.lng, radius);
    }
  }, [radius, userPos, fetchNearby]);

  const mapCenter = userPos || defaultPos;

  const zoomForRadius = radius <= 5 ? 14 : radius <= 10 ? 13 : 11;

  return (
    <div className="nearby-page">
      {/* Header */}
      <header className="nearby-header">
        <div className="nearby-header-content">
          <div className="nearby-header-left">
            <svg className="nearby-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
            <div>
              <h1>Restaurants proches</h1>
              {geoError && <p className="nearby-geo-hint">{geoError}</p>}
            </div>
          </div>
          <span className="nearby-count">
            {loading ? '...' : restaurants.length}
          </span>
        </div>

        {/* Radius chips */}
        <div className="nearby-radius-bar">
          {[5, 10, 20].map(r => (
            <button
              key={r}
              className={`nearby-radius-chip ${radius === r ? 'active' : ''}`}
              onClick={() => setRadius(r)}
            >
              {r} km
            </button>
          ))}
        </div>
      </header>

      {/* Map */}
      <div className="nearby-map-container">
        {!userPos ? (
          <div className="nearby-loader">
            <div className="nearby-spinner" />
            <p>Localisation en cours...</p>
          </div>
        ) : (
          <MapContainer
            center={[mapCenter.lat, mapCenter.lng]}
            zoom={zoomForRadius}
            className="nearby-map"
            zoomControl={false}
            attributionControl={false}
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>'
            />
            <RecenterMap lat={mapCenter.lat} lng={mapCenter.lng} zoom={zoomForRadius} />

            {/* Radius circle */}
            <Circle
              center={[mapCenter.lat, mapCenter.lng]}
              radius={radius * 1000}
              pathOptions={{
                color: '#f97316',
                fillColor: '#f97316',
                fillOpacity: 0.05,
                weight: 1,
                dashArray: '8 4',
              }}
            />

            {/* User marker */}
            <Marker position={[mapCenter.lat, mapCenter.lng]} icon={userIcon}>
              <Popup className="nearby-popup user-popup">
                <span>Vous êtes ici</span>
              </Popup>
            </Marker>

            {/* Restaurant markers */}
            {restaurants.map(r => (
              <Marker
                key={r.id}
                position={[r.latitude, r.longitude]}
                icon={restaurantIcon}
                eventHandlers={{
                  click: () => setSelectedRestaurant(r),
                }}
              >
                <Popup className="nearby-popup restaurant-popup">
                  <div className="popup-content">
                    <div className="popup-header">
                      {(r.logoUrl || r.avatar) && (
                        <img
                          src={r.avatar || getImageUrl(r.logoUrl)}
                          alt={r.name}
                          className="popup-logo"
                        />
                      )}
                      <div>
                        <h3 className="popup-name">{r.name}</h3>
                        <span className="popup-distance">{formatDistance(r.distance)}</span>
                      </div>
                    </div>

                    {r.address && (
                      <p className="popup-info">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>
                        {r.address}
                      </p>
                    )}
                    {r.phone && (
                      <p className="popup-info">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>
                        <a href={`tel:${r.phone}`}>{r.phone}</a>
                      </p>
                    )}
                    {r.email && (
                      <p className="popup-info">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                        {r.email}
                      </p>
                    )}
                    {r.openingHours && (() => {
                      const hrs = formatOpeningHours(r.openingHours);
                      if (!hrs) return null;
                      return (
                        <p className={`popup-hours ${hrs.isOpen ? 'open' : 'closed'}`}>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                          {hrs.text}
                        </p>
                      );
                    })()}

                    <a href={`/menu/${r.id}/webview`} className="popup-menu-btn">
                      Voir le menu
                    </a>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}
      </div>

      {/* Restaurant list below map */}
      <div className="nearby-list">
        <div className="nearby-list-header">
          <h2>
            {loading ? 'Chargement...' : error ? error :
              restaurants.length === 0 ? `Aucun restaurant dans un rayon de ${radius} km` :
              `${restaurants.length} restaurant${restaurants.length > 1 ? 's' : ''} trouv${restaurants.length > 1 ? 'és' : 'é'}`}
          </h2>
        </div>

        <div className="nearby-cards">
          {restaurants.map(r => {
            const hrs = formatOpeningHours(r.openingHours);
            return (
              <a
                key={r.id}
                href={`/menu/${r.id}/webview`}
                className="nearby-card"
              >
                <div className="nearby-card-left">
                  {(r.logoUrl || r.avatar) ? (
                    <img
                      src={r.avatar || getImageUrl(r.logoUrl)}
                      alt={r.name}
                      className="nearby-card-logo"
                    />
                  ) : (
                    <div className="nearby-card-logo-placeholder">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M3 2h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 4M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z"/>
                      </svg>
                    </div>
                  )}
                  <div className="nearby-card-info">
                    <h3>{r.name}</h3>
                    {r.address && <p className="nearby-card-address">{r.address}</p>}
                    {hrs && (
                      <span className={`nearby-card-status ${hrs.isOpen ? 'open' : 'closed'}`}>
                        {hrs.isOpen ? 'Ouvert' : 'Ferm\u00e9'} {hrs.text !== 'Ferm\u00e9 aujourd\'hui' ? `\u00b7 ${hrs.text}` : ''}
                      </span>
                    )}
                  </div>
                </div>
                <div className="nearby-card-right">
                  <span className="nearby-card-distance">{formatDistance(r.distance)}</span>
                  <svg className="nearby-card-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 18l6-6-6-6"/>
                  </svg>
                </div>
              </a>
            );
          })}
        </div>
      </div>

      {/* Attribution */}
      <footer className="nearby-footer">
        <p>Propulsé par <strong>SnackSapp</strong> &middot; Données &copy; OpenStreetMap</p>
      </footer>
    </div>
  );
}

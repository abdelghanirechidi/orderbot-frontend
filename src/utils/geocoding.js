/**
 * Geocode an address string to GPS coordinates using OpenStreetMap Nominatim API.
 * Free, no API key required. Rate limited to 1 req/sec (we only call on blur).
 * @param {string} address - Full address string
 * @returns {Promise<{lat: number, lng: number} | null>}
 */
export async function geocodeAddress(address) {
  if (!address || address.trim().length < 5) return null;

  try {
    const params = new URLSearchParams({
      q: address.trim(),
      format: 'json',
      limit: '1',
    });

    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?${params}`,
      {
        headers: {
          'User-Agent': 'SnackSapp-OrderBot/1.0',
        },
      }
    );

    if (!response.ok) return null;

    const data = await response.json();
    if (!data || data.length === 0) return null;

    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
    };
  } catch (error) {
    console.error('[Geocoding] Error:', error);
    return null;
  }
}

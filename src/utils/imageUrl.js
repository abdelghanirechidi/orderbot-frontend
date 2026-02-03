/**
 * Convert a relative image path to an absolute URL pointing to the backend
 * @param {string} path - Image path (e.g., '/uploads/logos/file.jpg' or 'data:image...')
 * @returns {string} - Absolute URL or original data URL
 */
export const getImageUrl = (path) => {
  if (!path) return '';

  // If it's already an absolute URL (http/https) or base64 data URL, return as-is
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }

  // If it's a relative path starting with /uploads/, prefix with backend URL
  if (path.startsWith('/uploads/')) {
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
    const BASE_URL = API_URL.replace('/api', '');
    return `${BASE_URL}${path}`;
  }

  // Otherwise return as-is (shouldn't happen)
  return path;
};

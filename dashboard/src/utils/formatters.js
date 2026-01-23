import { formatDistanceToNow, format } from 'date-fns';
import { fr } from 'date-fns/locale';

export const formatPrice = (amount) => {
  const num = parseFloat(amount) || 0;
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(num);
};

export const formatDate = (date) => {
  if (!date) return '';
  return format(new Date(date), 'dd/MM/yyyy HH:mm', { locale: fr });
};

export const formatRelativeTime = (date) => {
  if (!date) return '';
  return formatDistanceToNow(new Date(date), {
    addSuffix: true,
    locale: fr,
  });
};

export const formatPhone = (phone) => {
  if (!phone) return '';

  // If already has +, just format it nicely
  if (phone.startsWith('+')) {
    // International format: +33 6 12 34 56 78
    const cleaned = phone.replace(/[^\d+]/g, '');
    if (cleaned.startsWith('+33') && cleaned.length === 12) {
      return cleaned.replace(/(\+33)(\d)(\d{2})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4 $5 $6');
    }
    return phone;
  }

  // French phone numbers without +
  const cleaned = phone.replace(/\D/g, '');

  // Convert 06/07 to +33 format
  if (cleaned.length === 10 && (cleaned.startsWith('06') || cleaned.startsWith('07'))) {
    return `+33 ${cleaned.slice(1, 2)} ${cleaned.slice(2, 4)} ${cleaned.slice(4, 6)} ${cleaned.slice(6, 8)} ${cleaned.slice(8, 10)}`;
  }

  // If 9 digits starting with 6 or 7 (missing leading 0)
  if (cleaned.length === 9 && (cleaned.startsWith('6') || cleaned.startsWith('7'))) {
    return `+33 ${cleaned.slice(0, 1)} ${cleaned.slice(1, 3)} ${cleaned.slice(3, 5)} ${cleaned.slice(5, 7)} ${cleaned.slice(7, 9)}`;
  }

  // Other formats - just add + if looks like international
  if (cleaned.length > 10) {
    return `+${cleaned}`;
  }

  return phone;
};

// Capitalize first letter of each word
export const capitalize = (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

export const capitalizeWords = (str) => {
  if (!str) return '';
  return str.split(' ').map(word => capitalize(word)).join(' ');
};

export const formatPercentage = (value, decimals = 1) => {
  const num = parseFloat(value) || 0;
  return `${num.toFixed(decimals)}%`;
};

export const formatNumber = (value) => {
  const num = parseFloat(value) || 0;
  return new Intl.NumberFormat('fr-FR').format(num);
};

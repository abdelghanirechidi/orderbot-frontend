import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield,
  Store,
  Users,
  ShoppingBag,
  Euro,
  Activity,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  LogOut,
  ChevronRight,
  Wifi,
  WifiOff,
  Eye,
  CreditCard,
  TrendingUp,
  Crown,
  Sparkles,
  Zap,
  X,
  Check,
  AlertCircle,
  PieChart,
  DollarSign,
  BookOpen,
  MessageCircle,
  Trash2,
  Loader2,
  ShieldCheck,
  UserPlus,
  Phone,
  Mail,
} from 'lucide-react';
import useAdminStore from '../../stores/adminStore';
import { useAdminVoiceCallContext } from '../../components/providers/AdminVoiceCallProvider';
import * as adminApi from '../../api/admin';
import { formatPrice, formatRelativeTime } from '../../utils/formatters';
import { cn } from '../../utils/cn';
import './AdminDashboard.css';

const AdminMessagingPage = lazy(() => import('./AdminMessagingPage'));
const AdminDocumentationPage = lazy(() => import('./AdminDocumentationPage'));
const AdminLogsPage = lazy(() => import('./AdminLogsPage'));

const StatCard = ({ title, value, icon: Icon, color, trend, subtitle }) => {
  const colorMap = {
    orange: { bg: 'rgba(251, 146, 60, 0.1)', text: '#fb923c' },
    blue: { bg: 'rgba(59, 130, 246, 0.1)', text: '#3b82f6' },
    emerald: { bg: 'rgba(16, 185, 129, 0.1)', text: '#10b981' },
    yellow: { bg: 'rgba(234, 179, 8, 0.1)', text: '#eab308' },
    purple: { bg: 'rgba(168, 85, 247, 0.1)', text: '#a855f7' },
    red: { bg: 'rgba(239, 68, 68, 0.1)', text: '#ef4444' },
  };

  const colors = colorMap[color] || colorMap.blue;

  return (
    <div className="stat-card" style={{ '--stat-color': colors.text }}>
      <div className="stat-card-header">
        <div className="stat-icon-wrapper" style={{ background: colors.bg }}>
          <Icon style={{ color: colors.text }} />
        </div>
        {trend !== undefined && (
          <span className={cn(
            'stat-trend',
            trend > 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
          )}>
            {trend > 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
      <p className="stat-number">{value}</p>
      <p className="stat-label">{title}</p>
      {subtitle && <p className="stat-subtitle">{subtitle}</p>}
    </div>
  );
};

const LogItem = ({ log }) => {
  const levelConfig = {
    info: { icon: Activity, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    success: { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    warning: { icon: AlertTriangle, color: 'text-yellow-400', bg: 'bg-yellow-500/10' },
    error: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10' },
  };

  const config = levelConfig[log.level] || levelConfig.info;
  const Icon = config.icon;

  return (
    <div className="flex items-start gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-xl hover:bg-muted/30 transition-colors">
      <div className={cn('p-1.5 sm:p-2 rounded-lg shrink-0', config.bg)}>
        <Icon className={cn('w-3.5 h-3.5 sm:w-4 sm:h-4', config.color)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs sm:text-sm font-medium truncate">{log.message}</p>
        <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5 sm:mt-1">
          <span className="text-[10px] sm:text-xs text-muted-foreground truncate">{log.action}</span>
          <span className="text-[10px] sm:text-xs text-muted-foreground shrink-0">•</span>
          <span className="text-[10px] sm:text-xs text-muted-foreground shrink-0">{formatRelativeTime(log.createdAt)}</span>
        </div>
      </div>
    </div>
  );
};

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

// Modal de confirmation de suppression d'utilisateur
const DeleteUserModal = ({ user, restaurant, onConfirm, onCancel, isDeleting }) => {
  const [confirmText, setConfirmText] = useState('');
  const isLastUser = restaurant.users?.length === 1;
  const isRestaurantDeletion = !restaurant.users || restaurant.users.length === 0;
  const CONFIRM_TEXT = 'SUPPRIMER LE COMPTE';
  const isConfirmValid = confirmText === CONFIRM_TEXT;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card border border-red-500/20 rounded-xl sm:rounded-2xl w-full max-w-[calc(100vw-1.5rem)] sm:max-w-lg shadow-xl shadow-red-500/10 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-4 sm:p-6 border-b border-border">
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-red-500/10 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6 text-red-500" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-base sm:text-lg font-semibold text-foreground mb-1">
                {isRestaurantDeletion ? 'Supprimer le restaurant' : 'Confirmer la suppression'}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Cette action est irréversible
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 space-y-3 sm:space-y-4">
          {/* User info - only show if deleting a user */}
          {!isRestaurantDeletion && (
            <div className="p-3 sm:p-4 rounded-lg sm:rounded-xl bg-muted/50 border border-border">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-white font-medium text-xs sm:text-sm shrink-0">
                  {user.firstName.charAt(0)}{user.lastName?.charAt(0) || ''}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-foreground text-sm sm:text-base truncate">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-xs sm:text-sm text-muted-foreground truncate">{user.email}</p>
                </div>
              </div>
            </div>
          )}

          {/* Warning message */}
          <div className={cn(
            'p-3 sm:p-4 rounded-lg sm:rounded-xl border',
            (isLastUser || isRestaurantDeletion)
              ? 'bg-red-500/5 border-red-500/20'
              : 'bg-amber-500/5 border-amber-500/20'
          )}>
            <div className="flex items-start gap-2 sm:gap-3">
              <AlertCircle className={cn(
                'w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0 mt-0.5',
                (isLastUser || isRestaurantDeletion) ? 'text-red-500' : 'text-amber-500'
              )} />
              <div className="flex-1 text-xs sm:text-sm min-w-0">
                {isRestaurantDeletion ? (
                  <>
                    <p className="font-semibold text-red-600 dark:text-red-400 mb-2">
                      ⚠️ Suppression complète du restaurant
                    </p>
                    <p className="text-foreground/80 mb-2 sm:mb-3">
                      Cette action supprimera définitivement :
                    </p>
                    <ul className="space-y-1 sm:space-y-1.5 text-foreground/70">
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                        <span className="break-words">Le restaurant <span className="font-semibold text-foreground">"{restaurant.name}"</span></span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                        <span>Toutes les commandes et l'historique</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                        <span>Tout le menu et les catégories</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                        <span>Tous les paramètres</span>
                      </li>
                    </ul>
                  </>
                ) : isLastUser ? (
                  <>
                    <p className="font-semibold text-red-600 dark:text-red-400 mb-2">
                      ⚠️ Attention : Dernier utilisateur
                    </p>
                    <p className="text-foreground/80 mb-2 sm:mb-3">
                      Supprimer cet utilisateur entraînera la suppression complète de :
                    </p>
                    <ul className="space-y-1 sm:space-y-1.5 text-foreground/70">
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                        <span className="break-words">Le restaurant <span className="font-semibold text-foreground">"{restaurant.name}"</span></span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                        <span>Toutes les commandes</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                        <span>Tout le menu</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                        <span>Tous les paramètres</span>
                      </li>
                    </ul>
                  </>
                ) : (
                  <p className="text-foreground/80">
                    L'utilisateur sera définitivement supprimé du restaurant.
                    Ses accès seront révoqués immédiatement.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Confirmation input */}
          <div className="space-y-2">
            <label className="block text-xs sm:text-sm font-medium text-foreground">
              Pour confirmer, tapez <span className="font-mono font-bold text-red-500 text-[10px] sm:text-xs">{CONFIRM_TEXT}</span>
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="Tapez ici..."
              className={cn(
                'w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg sm:rounded-xl border bg-background text-foreground text-sm',
                'placeholder:text-muted-foreground',
                'focus:outline-none focus:ring-2 transition-all',
                isConfirmValid
                  ? 'border-red-500 focus:ring-red-500/20'
                  : 'border-border focus:ring-primary/20'
              )}
              disabled={isDeleting}
              autoFocus
            />
            {confirmText && !isConfirmValid && (
              <p className="text-[10px] sm:text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <AlertCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span>Le texte ne correspond pas exactement</span>
              </p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 sm:p-6 border-t border-border flex items-center gap-2 sm:gap-3">
          <button
            onClick={onCancel}
            disabled={isDeleting}
            className="flex-1 px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg sm:rounded-xl border border-border bg-background text-foreground font-medium hover:bg-muted transition-colors disabled:opacity-50 text-sm"
          >
            Annuler
          </button>
          <button
            onClick={onConfirm}
            disabled={!isConfirmValid || isDeleting}
            className={cn(
              'flex-1 px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg sm:rounded-xl font-medium transition-all text-sm',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              isConfirmValid && !isDeleting
                ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20'
                : 'bg-red-500/50 text-white cursor-not-allowed'
            )}
          >
            {isDeleting ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                <span className="hidden sm:inline">Suppression...</span>
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span className="hidden sm:inline">Supprimer définitivement</span>
                <span className="sm:hidden">Supprimer</span>
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

// Modal de détails restaurant
const RestaurantDetailModal = ({ restaurant, onClose, onWhatsAppUpdate, onDeleteUser }) => {
  const [whatsappConfig, setWhatsappConfig] = useState({
    phoneNumberId: restaurant?.whatsapp?.phoneNumberId || '',
    businessAccountId: restaurant?.whatsapp?.businessAccountId || '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState(null);
  const [userToDelete, setUserToDelete] = useState(null);

  const handleDeleteUser = async (user) => {
    setUserToDelete(user);
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;

    const isRestaurantDeletion = userToDelete.isRestaurantDeletion;
    const isLastUser = restaurant.users?.length === 1;
    setDeletingUserId(isRestaurantDeletion ? 'restaurant' : userToDelete.id);

    try {
      if (isRestaurantDeletion) {
        await adminApi.deleteRestaurant(restaurant.id);
      } else {
        await onDeleteUser(userToDelete.id);
      }
      setUserToDelete(null);
      if (isLastUser || isRestaurantDeletion) {
        onClose();
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('Erreur lors de la suppression: ' + (error.response?.data?.error || error.message));
    } finally {
      setDeletingUserId(null);
    }
  };

  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (restaurant?.whatsapp) {
      setWhatsappConfig({
        phoneNumberId: restaurant.whatsapp.phoneNumberId || '',
        businessAccountId: restaurant.whatsapp.businessAccountId || '',
      });
    }
  }, [restaurant]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!restaurant) return null;

  const handleWhatsAppSave = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      await onWhatsAppUpdate(restaurant.id, whatsappConfig.phoneNumberId, whatsappConfig.businessAccountId);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error('Failed to update WhatsApp config:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const isPro = restaurant.subscription?.plan?.code === 'PRO' || restaurant.subscription?.plan?.code === 'ULTRA';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-card border border-border rounded-xl sm:rounded-2xl w-full max-w-[calc(100vw-1.5rem)] sm:max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-card border-b border-border p-3 sm:p-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-primary to-orange-400 rounded-lg sm:rounded-xl flex items-center justify-center text-white font-bold text-base sm:text-lg shrink-0">
              {restaurant.name.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-base sm:text-lg font-semibold truncate">{restaurant.name}</h2>
              <p className="text-xs sm:text-sm text-muted-foreground truncate">{restaurant.email || 'Pas d\'email'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg sm:rounded-xl hover:bg-muted/50 transition-colors shrink-0 ml-2"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
            <div className="bg-muted/30 rounded-lg sm:rounded-xl p-3 sm:p-4 text-center">
              <p className="text-xl sm:text-2xl font-bold">{restaurant._count?.orders || 0}</p>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Commandes</p>
            </div>
            <div className="bg-muted/30 rounded-lg sm:rounded-xl p-3 sm:p-4 text-center">
              <p className="text-xl sm:text-2xl font-bold">{restaurant._count?.menuItems || 0}</p>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Articles</p>
            </div>
            <div className="bg-muted/30 rounded-lg sm:rounded-xl p-3 sm:p-4 text-center">
              <p className="text-xl sm:text-2xl font-bold">{restaurant._count?.users || 0}</p>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Utilisateurs</p>
            </div>
            <div className="bg-muted/30 rounded-lg sm:rounded-xl p-3 sm:p-4 text-center flex items-center justify-center">
              <span className={cn(
                'inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] sm:text-xs font-medium',
                restaurant.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
              )}>
                {restaurant.isActive ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                {restaurant.isActive ? 'Actif' : 'Inactif'}
              </span>
            </div>
          </div>

          {/* Plan info */}
          {restaurant.subscription && (
            <div className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg bg-purple-500/10 border border-purple-500/20">
              {restaurant.subscription.plan?.code === 'BASIC' && <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 shrink-0" />}
              {restaurant.subscription.plan?.code === 'PRO' && <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-yellow-400 shrink-0" />}
              {restaurant.subscription.plan?.code === 'ULTRA' && <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-400 shrink-0" />}
              <span className="text-xs sm:text-sm font-medium truncate">{restaurant.subscription.plan?.name || 'Plan'}</span>
              <span className="text-[10px] sm:text-xs text-muted-foreground shrink-0">• {restaurant.subscription.status}</span>
            </div>
          )}

          {/* Informations */}
          <div className="space-y-2 sm:space-y-3">
            <h3 className="font-medium text-sm sm:text-base">Informations</h3>
            <div className="bg-muted/20 rounded-lg sm:rounded-xl p-3 sm:p-4 space-y-2">
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground text-xs sm:text-sm shrink-0">Téléphone</span>
                <span className="text-xs sm:text-sm truncate">{restaurant.phone || '-'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground text-xs sm:text-sm shrink-0">WhatsApp</span>
                <span className="text-xs sm:text-sm truncate">{restaurant.whatsappNumber || '-'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground text-xs sm:text-sm shrink-0">Adresse</span>
                <span className="text-xs sm:text-sm text-right break-words">{restaurant.address || '-'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground text-xs sm:text-sm shrink-0">Créé le</span>
                <span className="text-xs sm:text-sm shrink-0">{new Date(restaurant.createdAt).toLocaleDateString('fr-FR')}</span>
              </div>
              {restaurant.totalRevenue !== undefined && (
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground text-xs sm:text-sm shrink-0">Chiffre d'affaires</span>
                  <span className="font-medium text-xs sm:text-sm shrink-0">{formatPrice(restaurant.totalRevenue)}</span>
                </div>
              )}
            </div>
          </div>

          {/* WhatsApp Business API Configuration - Admin Only */}
          {isPro && (
            <div className="space-y-2 sm:space-y-3">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-500 shrink-0" />
                <h3 className="font-medium text-sm sm:text-base">WhatsApp Business API</h3>
              </div>
              <div className="bg-green-500/5 border border-green-500/20 rounded-lg sm:rounded-xl p-3 sm:p-4 space-y-3 sm:space-y-4">
                <div>
                  <label className="block text-[10px] sm:text-xs font-medium text-muted-foreground mb-1.5">
                    Phone Number ID
                  </label>
                  <input
                    type="text"
                    value={whatsappConfig.phoneNumberId}
                    onChange={(e) => setWhatsappConfig(prev => ({ ...prev, phoneNumberId: e.target.value }))}
                    placeholder="123456789012345"
                    className="w-full px-2.5 sm:px-3 py-2 bg-background border border-border rounded-lg text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-green-500/50"
                  />
                </div>
                <div>
                  <label className="block text-[10px] sm:text-xs font-medium text-muted-foreground mb-1.5">
                    Business Account ID
                  </label>
                  <input
                    type="text"
                    value={whatsappConfig.businessAccountId}
                    onChange={(e) => setWhatsappConfig(prev => ({ ...prev, businessAccountId: e.target.value }))}
                    placeholder="123456789012345"
                    className="w-full px-2.5 sm:px-3 py-2 bg-background border border-border rounded-lg text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-green-500/50"
                  />
                </div>
                <button
                  onClick={handleWhatsAppSave}
                  disabled={isSaving}
                  className={cn(
                    'w-full py-2 rounded-lg text-xs sm:text-sm font-medium transition-all',
                    saveSuccess
                      ? 'bg-emerald-500 text-white'
                      : 'bg-green-500 hover:bg-green-600 text-white',
                    isSaving && 'opacity-50 cursor-not-allowed'
                  )}
                >
                  {isSaving ? 'Enregistrement...' : saveSuccess ? '✓ Enregistré' : 'Enregistrer la configuration'}
                </button>
              </div>
            </div>
          )}

          {!isPro && (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg sm:rounded-xl p-3 sm:p-4">
              <div className="flex items-center gap-2 text-amber-500">
                <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="text-xs sm:text-sm font-medium">Plan PRO ou ULTRA requis</span>
              </div>
              <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                La configuration WhatsApp Business API nécessite un abonnement PRO ou ULTRA.
              </p>
            </div>
          )}

          {/* Users */}
          {restaurant.users && restaurant.users.length > 0 && (
            <div className="space-y-2 sm:space-y-3">
              <h3 className="font-medium text-sm sm:text-base">Utilisateurs ({restaurant.users.length})</h3>
              <div className="space-y-2">
                {restaurant.users.map((user) => (
                  <div key={user.id} className="bg-muted/20 rounded-lg sm:rounded-xl p-2.5 sm:p-3 flex items-center gap-2 sm:gap-3">
                    <div className="w-7 h-7 sm:w-8 sm:h-8 bg-primary/10 rounded-full flex items-center justify-center shrink-0">
                      <span className="text-[10px] sm:text-xs font-medium text-primary">
                        {(user.firstName?.[0] || '') + (user.lastName?.[0] || '')}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium truncate">{user.firstName} {user.lastName}</p>
                      <p className="text-[10px] sm:text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                    <span className={cn(
                      'px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-medium rounded-full shrink-0',
                      user.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                    )}>
                      {user.isActive ? 'Actif' : 'Inactif'}
                    </span>
                    <button
                      onClick={() => handleDeleteUser(user)}
                      disabled={deletingUserId === user.id}
                      className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 hover:text-red-500 transition-colors disabled:opacity-50 shrink-0"
                      title="Supprimer l'utilisateur"
                    >
                      {deletingUserId === user.id ? (
                        <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
              {restaurant.users.length === 1 && (
                <p className="text-[10px] sm:text-xs text-amber-500 flex items-center gap-1.5 px-2">
                  <AlertTriangle className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span>Supprimer le dernier utilisateur supprimera tout le restaurant</span>
                </p>
              )}
            </div>
          )}

          {/* No users - option to delete restaurant */}
          {(!restaurant.users || restaurant.users.length === 0) && (
            <div className="space-y-2 sm:space-y-3">
              <h3 className="font-medium flex items-center gap-2 text-sm sm:text-base">
                <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 shrink-0" />
                <span>Aucun utilisateur</span>
              </h3>
              <div className="bg-red-500/5 border border-red-500/20 rounded-lg sm:rounded-xl p-3 sm:p-4">
                <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">
                  Ce restaurant n'a aucun utilisateur associé. Vous pouvez le supprimer définitivement.
                </p>
                <button
                  onClick={() => setUserToDelete({ isRestaurantDeletion: true })}
                  disabled={deletingUserId !== null}
                  className="w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg sm:rounded-xl bg-red-500 hover:bg-red-600 text-white font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  {deletingUserId ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                      <span className="hidden sm:inline">Suppression...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span>Supprimer le restaurant</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete User/Restaurant Modal */}
      {userToDelete && (
        <DeleteUserModal
          user={userToDelete.isRestaurantDeletion ? { firstName: restaurant.name, lastName: '', email: restaurant.email || 'N/A' } : userToDelete}
          restaurant={restaurant}
          onConfirm={confirmDeleteUser}
          onCancel={() => setUserToDelete(null)}
          isDeleting={deletingUserId !== null}
        />
      )}
    </div>
  );
};

// Composant pour les abonnements
const SubscriptionRow = ({ subscription, onUpdateStatus, onUpdatePlan, plans }) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const [showActions, setShowActions] = useState(false);

  const statusConfig = {
    ACTIVE: { color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', label: 'Actif', icon: CheckCircle },
    PENDING: { color: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20', label: 'En attente', icon: Clock },
    CANCELLED: { color: 'bg-red-500/10 text-red-400 border-red-500/20', label: 'Annulé', icon: XCircle },
    EXPIRED: { color: 'bg-gray-500/10 text-gray-400 border-gray-500/20', label: 'Expiré', icon: AlertCircle },
    TRIAL: { color: 'bg-blue-500/10 text-blue-400 border-blue-500/20', label: 'Essai', icon: Clock },
    PAST_DUE: { color: 'bg-orange-500/10 text-orange-400 border-orange-500/20', label: 'Impayé', icon: AlertTriangle },
  };

  const planConfig = {
    BASIC: { icon: Zap, color: 'text-gray-400', bg: 'from-gray-500 to-gray-600' },
    PRO: { icon: Sparkles, color: 'text-yellow-400', bg: 'from-yellow-500 to-orange-500' },
    ULTRA: { icon: Crown, color: 'text-purple-400', bg: 'from-purple-500 to-pink-500' },
  };

  const plan = planConfig[subscription.plan?.code] || planConfig.BASIC;
  const PlanIcon = plan.icon;
  const status = statusConfig[subscription.status] || statusConfig.PENDING;
  const StatusIcon = status.icon;

  const trialDaysRemaining = subscription.trialEndsAt
    ? Math.max(0, Math.ceil((new Date(subscription.trialEndsAt) - new Date()) / (1000 * 60 * 60 * 24)))
    : null;

  const handleStatusChange = async (newStatus) => {
    setIsUpdating(true);
    try {
      await onUpdateStatus(subscription.id, newStatus);
    } finally {
      setIsUpdating(false);
      setShowActions(false);
    }
  };

  const handlePlanChange = async (planCode) => {
    setIsUpdating(true);
    try {
      await onUpdatePlan(subscription.id, planCode);
    } finally {
      setIsUpdating(false);
      setShowActions(false);
    }
  };

  return (
    <div className="relative">
      <div className={cn(
        'flex items-center gap-2 sm:gap-3 p-2.5 sm:p-4 rounded-xl border transition-all',
        showActions ? 'bg-muted/50 border-primary/30' : 'hover:bg-muted/30 border-transparent hover:border-border/50'
      )}>
        {/* Plan icon */}
        <div className={cn('w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br rounded-lg sm:rounded-xl flex items-center justify-center shrink-0 shadow-lg', plan.bg)}>
          <PlanIcon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
        </div>

        {/* Restaurant info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <p className="font-semibold truncate text-sm sm:text-base max-w-[120px] sm:max-w-none">{subscription.restaurant?.name || 'Restaurant'}</p>
            <span className={cn('inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-xs font-medium rounded-full border shrink-0', status.color)}>
              <StatusIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              {status.label}
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5 sm:mt-1 flex-wrap">
            <span className={cn('inline-flex items-center gap-1 text-[10px] sm:text-xs font-medium', plan.color)}>
              <PlanIcon className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
              {subscription.plan?.name || 'Plan'}
            </span>
            <span className="text-[10px] sm:text-xs text-muted-foreground shrink-0">
              {formatPrice(subscription.plan?.price || 0)}/mois
            </span>
            {subscription.status === 'TRIAL' && trialDaysRemaining !== null && (
              <span className="text-[10px] sm:text-xs text-blue-400 font-medium shrink-0">
                • {trialDaysRemaining}j
              </span>
            )}
            {subscription.stripeSubscriptionId && (
              <span className="text-[10px] text-muted-foreground shrink-0">• Stripe ✓</span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowActions(!showActions)}
            disabled={isUpdating}
            className={cn(
              'px-2.5 sm:px-4 py-1.5 sm:py-2 text-[10px] sm:text-sm font-medium rounded-lg transition-all',
              showActions
                ? 'bg-primary text-primary-foreground'
                : 'bg-primary/10 text-primary hover:bg-primary/20',
              isUpdating && 'opacity-50 cursor-not-allowed'
            )}
          >
            {isUpdating ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : showActions ? (
              <span className="hidden sm:inline">Fermer</span>
            ) : (
              'Gérer'
            )}
          </button>
        </div>
      </div>

      {/* Actions panel - slide down */}
      {showActions && (
        <div className="mt-2 p-3 sm:p-4 bg-muted/30 border border-border/50 rounded-xl animate-in slide-in-from-top-2">
          <div className="grid gap-3 sm:gap-4 sm:grid-cols-2">
            {/* Status change */}
            <div>
              <p className="text-[10px] sm:text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                <Activity className="w-3 h-3 shrink-0" />
                <span>Changer le statut</span>
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {Object.entries(statusConfig).map(([key, config]) => {
                  const Icon = config.icon;
                  return (
                    <button
                      key={key}
                      onClick={() => handleStatusChange(key)}
                      disabled={subscription.status === key || isUpdating}
                      className={cn(
                        'flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 text-[10px] sm:text-xs rounded-lg transition-all border',
                        subscription.status === key
                          ? cn(config.color, 'cursor-not-allowed')
                          : 'border-border/50 hover:bg-muted/50 hover:border-border'
                      )}
                    >
                      <Icon className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                      <span className="truncate">{config.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Plan change */}
            <div>
              <p className="text-[10px] sm:text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                <CreditCard className="w-3 h-3 shrink-0" />
                <span>Changer le plan</span>
              </p>
              <div className="space-y-1.5">
                {plans?.map((p) => {
                  const PIcon = planConfig[p.code]?.icon || Zap;
                  const isCurrentPlan = subscription.plan?.code === p.code;
                  return (
                    <button
                      key={p.code}
                      onClick={() => handlePlanChange(p.code)}
                      disabled={isCurrentPlan || isUpdating}
                      className={cn(
                        'w-full flex items-center justify-between px-2.5 sm:px-3 py-1.5 sm:py-2 text-[10px] sm:text-xs rounded-lg transition-all border',
                        isCurrentPlan
                          ? 'bg-primary/10 border-primary/30 cursor-not-allowed'
                          : 'border-border/50 hover:bg-muted/50 hover:border-border'
                      )}
                    >
                      <span className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
                        <PIcon className={cn('w-3 h-3 sm:w-4 sm:h-4 shrink-0', planConfig[p.code]?.color)} />
                        <span className="font-medium truncate">{p.name}</span>
                      </span>
                      <span className="text-muted-foreground ml-2 shrink-0">{formatPrice(p.price)}/m</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Additional info */}
          <div className="mt-3 sm:mt-4 pt-2.5 sm:pt-3 border-t border-border/50 flex items-center justify-between text-[10px] text-muted-foreground gap-2">
            <span className="truncate">ID: {subscription.id.slice(0, 8)}...</span>
            <span className="shrink-0">Créé le {new Date(subscription.createdAt || subscription.startDate).toLocaleDateString('fr-FR')}</span>
          </div>
        </div>
      )}
    </div>
  );
};

// Revenue sharing card
const RevenueShareCard = ({ totalRevenue }) => {
  const walidShare = totalRevenue / 2;
  const abdelghaniShare = totalRevenue / 2;

  return (
    <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
      <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
        <div className="p-1.5 sm:p-2 bg-emerald-500/10 rounded-lg sm:rounded-xl shrink-0">
          <PieChart className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-sm sm:text-base">Partage des revenus</h2>
          <p className="text-[10px] sm:text-xs text-muted-foreground">50/50 entre associés</p>
        </div>
      </div>

      <div className="space-y-3 sm:space-y-4">
        {/* Total */}
        <div className="bg-gradient-to-r from-emerald-500/10 to-blue-500/10 rounded-lg sm:rounded-xl p-3 sm:p-4 border border-emerald-500/20">
          <p className="text-[10px] sm:text-xs text-muted-foreground mb-1">Revenu mensuel total</p>
          <p className="text-2xl sm:text-3xl font-bold gradient-text">{formatPrice(totalRevenue)}</p>
        </div>

        {/* Shares */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-muted/30 rounded-lg sm:rounded-xl p-3 sm:p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-[10px] sm:text-xs font-bold shrink-0">
                WM
              </div>
              <span className="text-xs sm:text-sm font-medium truncate">Walid M.</span>
            </div>
            <p className="text-xl sm:text-2xl font-bold">{formatPrice(walidShare)}</p>
            <p className="text-[10px] sm:text-xs text-muted-foreground">50% des revenus</p>
          </div>

          <div className="bg-muted/30 rounded-lg sm:rounded-xl p-3 sm:p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-purple-500 rounded-full flex items-center justify-center text-white text-[10px] sm:text-xs font-bold shrink-0">
                AR
              </div>
              <span className="text-xs sm:text-sm font-medium truncate">Abdelghani R.</span>
            </div>
            <p className="text-xl sm:text-2xl font-bold">{formatPrice(abdelghaniShare)}</p>
            <p className="text-[10px] sm:text-xs text-muted-foreground">50% des revenus</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { admin, logout } = useAdminStore();
  const voiceCallCtx = useAdminVoiceCallContext();
  const connectedAdmins = voiceCallCtx?.connectedAdmins || [];
  const onlineRestaurants = voiceCallCtx?.onlineRestaurants || [];
  const totalOnline = connectedAdmins.length + onlineRestaurants.length;

  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [subscriptionStats, setSubscriptionStats] = useState(null);
  const [plans, setPlans] = useState([]);
  const [onlineCount, setOnlineCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [blockedPhones, setBlockedPhones] = useState([]);
  const [blockedPhonesLoading, setBlockedPhonesLoading] = useState(false);
  const [unblockingPhone, setUnblockingPhone] = useState(null);
  const [unblockNotification, setUnblockNotification] = useState(null);

  // Connected admins dropdown
  const [showAdminsDropdown, setShowAdminsDropdown] = useState(false);
  const adminsDropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (adminsDropdownRef.current && !adminsDropdownRef.current.contains(e.target)) {
        setShowAdminsDropdown(false);
      }
    };
    if (showAdminsDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showAdminsDropdown]);

  // Admin management state
  const [adminsList, setAdminsList] = useState([]);
  const [adminsLoading, setAdminsLoading] = useState(false);
  const [showCreateAdmin, setShowCreateAdmin] = useState(false);
  const [newAdminForm, setNewAdminForm] = useState({ name: '', username: '', email: '', password: '' });
  const [createAdminLoading, setCreateAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [overviewData, restaurantsData, onlineData, subscriptionsData, statsData, plansData] = await Promise.all([
        adminApi.getOverview(),
        adminApi.getRestaurants(),
        adminApi.getOnlineRestaurants(),
        adminApi.getSubscriptions(),
        adminApi.getSubscriptionStats(),
        adminApi.getPlans(),
      ]);
      setOverview(overviewData);
      setRestaurants(restaurantsData);
      setOnlineCount(onlineData.count);
      setSubscriptions(subscriptionsData);
      setSubscriptionStats(statsData);
      setPlans(plansData);
    } catch (error) {
      console.error('Failed to fetch admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleToggleRestaurant = async (id) => {
    try {
      await adminApi.toggleRestaurantStatus(id);
      await fetchData();
    } catch (error) {
      console.error('Failed to toggle restaurant:', error);
    }
  };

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

  const [viewLoading, setViewLoading] = useState(null);

  const handleViewRestaurant = async (restaurant) => {
    setViewLoading(restaurant.id);
    try {
      const details = await adminApi.getRestaurantDetails(restaurant.id);
      setSelectedRestaurant(details);
    } catch (error) {
      console.error('Failed to get restaurant details:', error);
      // Still open modal with basic data so user gets feedback
      setSelectedRestaurant(restaurant);
    } finally {
      setViewLoading(null);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  // Admin management handlers
  const fetchAdmins = async () => {
    setAdminsLoading(true);
    try {
      const data = await adminApi.getAdmins();
      setAdminsList(data);
    } catch (error) {
      console.error('Failed to fetch admins:', error);
    } finally {
      setAdminsLoading(false);
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setCreateAdminLoading(true);
    setAdminError('');
    try {
      await adminApi.createAdmin(newAdminForm);
      setNewAdminForm({ name: '', username: '', email: '', password: '' });
      setShowCreateAdmin(false);
      await fetchAdmins();
    } catch (error) {
      setAdminError(error.response?.data?.error || 'Erreur lors de la création');
    } finally {
      setCreateAdminLoading(false);
    }
  };

  const handleDeleteAdmin = async (adminId) => {
    if (!confirm('Supprimer cet admin ?')) return;
    try {
      await adminApi.deleteAdmin(adminId);
      await fetchAdmins();
    } catch (error) {
      alert(error.response?.data?.error || 'Erreur lors de la suppression');
    }
  };

  const handleToggleAdmin = async (adminItem) => {
    try {
      await adminApi.updateAdmin(adminItem.id, { isActive: !adminItem.isActive });
      await fetchAdmins();
    } catch (error) {
      console.error('Failed to toggle admin:', error);
    }
  };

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

  // Load blocked phones when overview tab is active
  useEffect(() => {
    if (activeTab === 'overview') {
      fetchBlockedPhones();
    }
    if (activeTab === 'admins') {
      fetchAdmins();
    }
  }, [activeTab]);

  if (loading) {
    return (
      <div className="admin-loading">
        <div className="admin-loading-content">
          <div className="admin-spinner" />
          <p className="admin-loading-text">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      {/* Header */}
      <header className="admin-header">
        <div className="admin-header-content">
          <div className="admin-logo-section">
            <div className="admin-logo-icon">
              <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="admin-logo-text">
              <h1 className="admin-logo-title">Admin</h1>
              <p className="admin-logo-subtitle">OrderBot System</p>
            </div>
          </div>

          <div className="admin-header-actions">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="admin-refresh-button"
              title="Rafraîchir"
            >
              <RefreshCw className={cn(refreshing && 'animate-spin')} />
            </button>

            <div className="relative" ref={adminsDropdownRef}>
              <button
                onClick={() => setShowAdminsDropdown(!showAdminsDropdown)}
                className="admin-online-badge cursor-pointer hover:scale-105 transition-transform"
              >
                <span className="admin-online-count">{totalOnline}</span>
              </button>

              {/* Connected users dropdown (admins + restaurants) */}
              {showAdminsDropdown && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-card/95 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl z-50 overflow-hidden">
                  <div className="p-3 border-b border-border/50">
                    <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-emerald-400" />
                      En ligne ({totalOnline})
                    </h4>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {/* Admins section */}
                    {connectedAdmins.length > 0 && (
                      <div>
                        <div className="px-3 pt-2.5 pb-1.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-violet-400">
                            Admins ({connectedAdmins.length})
                          </p>
                        </div>
                        {connectedAdmins.map((ca) => (
                          <div
                            key={`admin-${ca.id}`}
                            className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted/30 transition-colors"
                          >
                            <div className="relative">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                                {(ca.name || ca.username || '?').charAt(0).toUpperCase()}
                              </div>
                              <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-card" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{ca.name || ca.username}</p>
                              <p className="text-[10px] text-muted-foreground">Admin</p>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowAdminsDropdown(false);
                                  setActiveTab('messaging');
                                }}
                                className="p-1.5 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground hover:text-foreground"
                                title="Envoyer un message"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowAdminsDropdown(false);
                                  if (voiceCallCtx?.groupCall) {
                                    voiceCallCtx.groupCall.createGroupCall();
                                  }
                                }}
                                className="p-1.5 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground hover:text-emerald-400"
                                title="Appeler"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Restaurants section */}
                    {onlineRestaurants.length > 0 && (
                      <div>
                        <div className={cn("px-3 pt-2.5 pb-1.5", connectedAdmins.length > 0 && "border-t border-border/30 mt-1")}>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
                            Restaurants ({onlineRestaurants.length})
                          </p>
                        </div>
                        {onlineRestaurants.map((r) => (
                          <div
                            key={`resto-${r.id}`}
                            className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted/30 transition-colors"
                          >
                            <div className="relative">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-white text-xs font-bold">
                                {(r.name || '?').charAt(0).toUpperCase()}
                              </div>
                              <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-card" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{r.name}</p>
                              <p className="text-[10px] text-muted-foreground">Restaurant</p>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowAdminsDropdown(false);
                                  setActiveTab('messaging');
                                }}
                                className="p-1.5 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground hover:text-foreground"
                                title="Envoyer un message"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setShowAdminsDropdown(false);
                                  if (voiceCallCtx?.voiceCall) {
                                    voiceCallCtx.voiceCall.initiateCall(r.id, r.name);
                                  }
                                }}
                                className="p-1.5 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground hover:text-emerald-400"
                                title="Appeler"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Empty state */}
                    {totalOnline === 0 && (
                      <p className="text-xs text-muted-foreground p-4 text-center">Personne en ligne</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="admin-user-section">
              <span className="admin-user-name">{admin?.name}</span>
              <button
                onClick={handleLogout}
                className="admin-logout-button"
                title="Déconnexion"
              >
                <LogOut />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="admin-tabs-wrapper">
        <div className="admin-tabs-content">
          <div className="admin-tabs">
            <button
              onClick={() => setActiveTab('overview')}
              className={cn('admin-tab', activeTab === 'overview' && 'admin-tab-active')}
            >
              <Store />
              <span className="hide-mobile">Vue d'ensemble</span>
              <span className="show-mobile">Accueil</span>
            </button>
            <button
              onClick={() => setActiveTab('subscriptions')}
              className={cn('admin-tab', activeTab === 'subscriptions' && 'admin-tab-active')}
            >
              <CreditCard />
              <span className="hide-mobile">Abonnements</span>
              <span className="show-mobile">Abo</span>
            </button>
            <button
              onClick={() => setActiveTab('revenue')}
              className={cn('admin-tab', activeTab === 'revenue' && 'admin-tab-active')}
            >
              <DollarSign />
              <span>Revenus</span>
            </button>
            <button
              onClick={() => setActiveTab('messaging')}
              className={cn('admin-tab', activeTab === 'messaging' && 'admin-tab-active')}
            >
              <MessageCircle />
              <span className="hide-mobile">Messages</span>
              <span className="show-mobile">Msg</span>
            </button>
            <button
              onClick={() => setActiveTab('documentation')}
              className={cn('admin-tab', activeTab === 'documentation' && 'admin-tab-active')}
            >
              <BookOpen />
              <span className="hide-mobile">Documentation</span>
              <span className="show-mobile">Docs</span>
            </button>
            <button
              onClick={() => setActiveTab('logs')}
              className={cn('admin-tab', activeTab === 'logs' && 'admin-tab-active')}
            >
              <Activity />
              <span className="hide-mobile">Logs</span>
              <span className="show-mobile">Logs</span>
            </button>
            <button
              onClick={() => setActiveTab('admins')}
              className={cn('admin-tab', activeTab === 'admins' && 'admin-tab-active')}
            >
              <ShieldCheck />
              <span className="hide-mobile">Admins</span>
              <span className="show-mobile">Admins</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <main className={cn("admin-main", (activeTab === 'messaging' || activeTab === 'documentation' || activeTab === 'logs') && "!p-0")}>
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <>
            {/* Stats Grid */}
            <div className="admin-grid-stats mb-4 sm:mb-8">
              <StatCard
                title="Restaurants"
                value={overview?.stats.totalRestaurants || 0}
                icon={Store}
                color="orange"
              />
              <StatCard
                title="Utilisateurs"
                value={overview?.stats.totalUsers || 0}
                icon={Users}
                color="blue"
              />
              <StatCard
                title="Commandes"
                value={overview?.stats.totalOrders || 0}
                icon={ShoppingBag}
                color="emerald"
              />
              <StatCard
                title="Chiffre total"
                value={formatPrice(overview?.stats.totalRevenue || 0)}
                icon={Euro}
                color="yellow"
              />
            </div>

            {/* Content Grid */}
            <div className="grid gap-4 sm:gap-6 lg:grid-cols-5">
              {/* Restaurants List */}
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
                      <RestaurantRow
                        key={restaurant.id}
                        restaurant={restaurant}
                        onToggle={handleToggleRestaurant}
                        onView={handleViewRestaurant}
                        viewLoading={viewLoading}
                      />
                    ))
                  )}
                </div>
              </div>

              {/* Activity Logs */}
              <div className="lg:col-span-2 card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
                <div className="flex items-center justify-between mb-4 sm:mb-6">
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <div className="p-1.5 sm:p-2 bg-blue-500/10 rounded-lg sm:rounded-xl shrink-0">
                      <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-semibold text-sm sm:text-base truncate">Activité récente</h2>
                      <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Logs système</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab('logs')}
                    className="text-[10px] sm:text-xs text-primary hover:text-primary/80 font-medium transition-colors shrink-0 ml-2"
                  >
                    Voir tout
                  </button>
                </div>

                <div className="space-y-1 max-h-[400px] overflow-y-auto scrollbar-thin">
                  {overview?.recentLogs?.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground">
                      <Activity className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                      <p className="text-sm">Aucune activité</p>
                    </div>
                  ) : (
                    overview?.recentLogs?.map((log) => (
                      <LogItem key={log.id} log={log} />
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-3 mt-4 sm:mt-6">
              <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-5">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="p-1.5 sm:p-2 bg-emerald-500/10 rounded-lg sm:rounded-xl shrink-0">
                    <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="stat-number text-xl sm:text-2xl">{overview?.stats.ordersToday || 0}</p>
                    <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Commandes aujourd'hui</p>
                  </div>
                </div>
              </div>

              <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-5">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="p-1.5 sm:p-2 bg-blue-500/10 rounded-lg sm:rounded-xl shrink-0">
                    <Wifi className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="stat-number text-xl sm:text-2xl">{onlineCount}</p>
                    <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Restaurants connectés</p>
                  </div>
                </div>
              </div>

              <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-5">
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className="p-1.5 sm:p-2 bg-yellow-500/10 rounded-lg sm:rounded-xl shrink-0">
                    <Euro className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="stat-number text-lg sm:text-2xl">
                      {formatPrice((overview?.stats.totalRevenue || 0) / Math.max(overview?.stats.totalOrders || 1, 1))}
                    </p>
                    <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Panier moyen global</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Blocked Phones Section */}
            <div className="mt-4 sm:mt-6">
              <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
                <div className="flex items-start sm:items-center justify-between mb-4 sm:mb-6 gap-3">
                  <div className="flex items-start sm:items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <div className="p-1.5 sm:p-2 bg-red-500/10 rounded-lg sm:rounded-xl shrink-0">
                      <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-red-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="text-sm sm:text-base font-semibold truncate">Numéros bloqués</h2>
                      <p className="text-[10px] sm:text-xs text-muted-foreground hidden sm:block">
                        Gestion globale des blocages temporaires
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={fetchBlockedPhones}
                    disabled={blockedPhonesLoading}
                    className="p-1.5 sm:p-2 rounded-lg hover:bg-muted/50 transition-colors shrink-0"
                  >
                    <RefreshCw className={cn('w-3.5 h-3.5 sm:w-4 sm:h-4', blockedPhonesLoading && 'animate-spin')} />
                  </button>
                </div>

                {/* Lightweight notification */}
                {unblockNotification && (
                  <div
                    className={cn(
                      'p-2.5 sm:p-3 rounded-lg flex items-center gap-2 text-xs sm:text-sm mb-3 sm:mb-4 animate-in fade-in slide-in-from-top-2 duration-300',
                      unblockNotification.type === 'success'
                        ? 'bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400'
                        : 'bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400'
                    )}
                  >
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
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      Aucun numéro bloqué actuellement
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 sm:space-y-3 max-h-[500px] overflow-y-auto scrollbar-thin">
                    {blockedPhones.map((blocked) => {
                      const expiresIn = Math.floor(blocked.expiresIn / 60);
                      const isUnblocking = unblockingPhone === `${blocked.phone}-${blocked.restaurantId}`;

                      return (
                        <div
                          key={`${blocked.phone}-${blocked.restaurantId}`}
                          className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-3 sm:p-4 rounded-lg sm:rounded-xl bg-red-500/10 border border-red-500/20"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1">
                              <p className="text-sm sm:text-base font-medium font-mono truncate max-w-[150px] sm:max-w-none">{blocked.phone}</p>
                              {blocked.restaurant && (
                                <span className="px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs rounded-full bg-muted/50 text-muted-foreground shrink-0 truncate max-w-[120px]">
                                  {blocked.restaurant.name}
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] sm:text-xs text-muted-foreground truncate">
                              Raison: {blocked.reason}
                            </p>
                            <p className="text-[10px] sm:text-xs text-red-600 dark:text-red-400 mt-1">
                              Expire dans {expiresIn} min
                            </p>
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
          </>
        )}

        {/* Subscriptions Tab */}
        {activeTab === 'subscriptions' && (
          <>
            {/* Subscription Stats */}
            <div className="admin-grid-stats admin-grid-stats-5 mb-6 sm:mb-8">
              <StatCard
                title="Total"
                value={subscriptionStats?.total || 0}
                icon={CreditCard}
                color="purple"
              />
              <StatCard
                title="Actifs"
                value={subscriptionStats?.active || 0}
                icon={CheckCircle}
                color="emerald"
              />
              <StatCard
                title="En attente"
                value={subscriptionStats?.pending || 0}
                icon={Clock}
                color="yellow"
              />
              <StatCard
                title="Annulés"
                value={subscriptionStats?.cancelled || 0}
                icon={AlertCircle}
                color="red"
              />
              <StatCard
                title="Revenu/mois"
                value={formatPrice(subscriptionStats?.estimatedMonthlyRevenue || 0)}
                icon={TrendingUp}
                color="blue"
              />
            </div>

            {/* Subscriptions by plan */}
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
                      {formatPrice(item.plan?.price || 0)}/mois • {formatPrice((item.plan?.price || 0) * item.count)}/mois total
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
                    <SubscriptionRow
                      key={subscription.id}
                      subscription={subscription}
                      onUpdateStatus={handleUpdateSubscriptionStatus}
                      onUpdatePlan={handleUpdateSubscriptionPlan}
                      plans={plans}
                    />
                  ))
                )}
              </div>
            </div>
          </>
        )}

        {/* Revenue Tab */}
        {activeTab === 'revenue' && (
          <>
            {/* Revenue Stats */}
            <div className="admin-grid-stats mb-6 sm:mb-8">
              <StatCard
                title="Revenu mensuel"
                value={formatPrice(subscriptionStats?.estimatedMonthlyRevenue || 0)}
                icon={TrendingUp}
                color="emerald"
              />
              <StatCard
                title="Abonnés actifs"
                value={subscriptionStats?.active || 0}
                icon={Users}
                color="blue"
              />
              <StatCard
                title="Revenu annuel"
                value={formatPrice((subscriptionStats?.estimatedMonthlyRevenue || 0) * 12)}
                icon={Euro}
                color="yellow"
              />
              <StatCard
                title="ARPU"
                value={formatPrice(
                  subscriptionStats?.active > 0
                    ? (subscriptionStats?.estimatedMonthlyRevenue || 0) / subscriptionStats.active
                    : 0
                )}
                icon={DollarSign}
                color="purple"
                subtitle="Par utilisateur"
              />
            </div>

            {/* Revenue Share */}
            <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
              <RevenueShareCard totalRevenue={subscriptionStats?.estimatedMonthlyRevenue || 0} />

              {/* Revenue breakdown by plan */}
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
                          {item.count} abonnés • {percentage.toFixed(1)}%
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Monthly projection */}
            <div className="mt-4 sm:mt-6 card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
              <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
                <div className="p-1.5 sm:p-2 bg-emerald-500/10 rounded-lg sm:rounded-xl shrink-0">
                  <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold text-sm sm:text-base truncate">Projections</h2>
                  <p className="text-[10px] sm:text-xs text-muted-foreground truncate">Basées sur les abonnés actuels</p>
                </div>
              </div>

              <div className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-4">
                <div className="bg-muted/30 rounded-lg sm:rounded-xl p-3 sm:p-4 text-center">
                  <p className="text-[10px] sm:text-xs text-muted-foreground mb-1">Ce mois</p>
                  <p className="text-lg sm:text-2xl font-bold">{formatPrice(subscriptionStats?.estimatedMonthlyRevenue || 0)}</p>
                </div>
                <div className="bg-muted/30 rounded-lg sm:rounded-xl p-3 sm:p-4 text-center">
                  <p className="text-[10px] sm:text-xs text-muted-foreground mb-1">Ce trimestre</p>
                  <p className="text-lg sm:text-2xl font-bold">{formatPrice((subscriptionStats?.estimatedMonthlyRevenue || 0) * 3)}</p>
                </div>
                <div className="bg-muted/30 rounded-lg sm:rounded-xl p-3 sm:p-4 text-center">
                  <p className="text-[10px] sm:text-xs text-muted-foreground mb-1">Ce semestre</p>
                  <p className="text-lg sm:text-2xl font-bold">{formatPrice((subscriptionStats?.estimatedMonthlyRevenue || 0) * 6)}</p>
                </div>
                <div className="bg-muted/30 rounded-lg sm:rounded-xl p-3 sm:p-4 text-center">
                  <p className="text-[10px] sm:text-xs text-muted-foreground mb-1">Cette année</p>
                  <p className="text-lg sm:text-2xl font-bold">{formatPrice((subscriptionStats?.estimatedMonthlyRevenue || 0) * 12)}</p>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Messaging Tab (inline) */}
        {activeTab === 'messaging' && (
          <Suspense fallback={<div className="flex items-center justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>}>
            <AdminMessagingPage embedded />
          </Suspense>
        )}

        {/* Documentation Tab (inline) */}
        {activeTab === 'documentation' && (
          <Suspense fallback={<div className="flex items-center justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>}>
            <AdminDocumentationPage embedded />
          </Suspense>
        )}

        {/* Logs Tab (inline) */}
        {activeTab === 'logs' && (
          <Suspense fallback={<div className="flex items-center justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>}>
            <AdminLogsPage embedded />
          </Suspense>
        )}

        {/* Admins Tab */}
        {activeTab === 'admins' && (
          <>
            <div className="card-premium rounded-xl sm:rounded-2xl p-4 sm:p-6">
              <div className="flex items-center justify-between mb-4 sm:mb-6">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                  <div className="p-1.5 sm:p-2 bg-purple-500/10 rounded-lg sm:rounded-xl shrink-0">
                    <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-semibold text-sm sm:text-base truncate">Super Admins</h2>
                    <p className="text-[10px] sm:text-xs text-muted-foreground truncate">{adminsList.length} admin{adminsList.length > 1 ? 's' : ''} • <span className="text-emerald-400">{connectedAdmins.length} en ligne</span></p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={fetchAdmins}
                    disabled={adminsLoading}
                    className="p-1.5 sm:p-2 rounded-lg hover:bg-muted/50 transition-colors shrink-0"
                  >
                    <RefreshCw className={cn('w-3.5 h-3.5 sm:w-4 sm:h-4', adminsLoading && 'animate-spin')} />
                  </button>
                  {voiceCallCtx?.groupCall && (
                    <button
                      onClick={() => voiceCallCtx.groupCall.createGroupCall()}
                      disabled={voiceCallCtx.groupCall.groupCallState !== 'idle'}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-500/10 text-violet-400 border border-violet-500/20 rounded-lg text-xs font-medium hover:bg-violet-500/20 transition-colors disabled:opacity-50"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Appel groupe</span>
                    </button>
                  )}
                  <button
                    onClick={() => setShowCreateAdmin(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-xs font-medium hover:bg-primary/90 transition-colors"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Nouveau</span>
                  </button>
                </div>
              </div>

              {/* Create Admin Form */}
              {showCreateAdmin && (
                <form onSubmit={handleCreateAdmin} className="mb-4 sm:mb-6 p-4 bg-muted/30 rounded-xl border border-border/50 space-y-3">
                  <h3 className="font-medium text-sm">Créer un nouvel admin</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Nom complet"
                      value={newAdminForm.name}
                      onChange={(e) => setNewAdminForm(prev => ({ ...prev, name: e.target.value }))}
                      required
                      className="px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                    <input
                      type="text"
                      placeholder="Identifiant"
                      value={newAdminForm.username}
                      onChange={(e) => setNewAdminForm(prev => ({ ...prev, username: e.target.value }))}
                      required
                      className="px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                    <input
                      type="email"
                      placeholder="Email (optionnel)"
                      value={newAdminForm.email}
                      onChange={(e) => setNewAdminForm(prev => ({ ...prev, email: e.target.value }))}
                      className="px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                    <input
                      type="password"
                      placeholder="Mot de passe (12+ car.)"
                      value={newAdminForm.password}
                      onChange={(e) => setNewAdminForm(prev => ({ ...prev, password: e.target.value }))}
                      required
                      minLength={12}
                      className="px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                  {adminError && (
                    <p className="text-xs text-red-500 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {adminError}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={createAdminLoading}
                      className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-xs font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
                    >
                      {createAdminLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Créer'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowCreateAdmin(false); setAdminError(''); }}
                      className="px-4 py-2 border border-border rounded-lg text-xs font-medium hover:bg-muted transition-colors"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              )}

              {/* Admin List */}
              {adminsLoading ? (
                <div className="flex items-center justify-center p-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="space-y-2">
                  {adminsList.map((adminItem) => {
                    const isOnline = connectedAdmins.some(ca => ca.id === adminItem.id);
                    return (
                    <div
                      key={adminItem.id}
                      className="flex items-center gap-2 sm:gap-3 p-2.5 sm:p-4 rounded-xl hover:bg-muted/30 transition-colors group"
                    >
                      <div className="relative shrink-0">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg sm:rounded-xl flex items-center justify-center text-white font-bold text-sm sm:text-base">
                          {adminItem.name.charAt(0)}
                        </div>
                        <div className={cn(
                          'absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-card',
                          isOnline ? 'bg-emerald-500' : 'bg-gray-500'
                        )} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                          <p className="font-medium truncate text-sm sm:text-base">{adminItem.name}</p>
                          <span className={cn(
                            'px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-medium rounded-full shrink-0',
                            isOnline ? 'bg-emerald-500/10 text-emerald-400' : 'bg-gray-500/10 text-gray-400'
                          )}>
                            {isOnline ? 'En ligne' : 'Hors ligne'}
                          </span>
                          {adminItem.id === admin?.id && (
                            <span className="px-1.5 py-0.5 text-[9px] font-medium rounded-full bg-primary/10 text-primary shrink-0">
                              Vous
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <p className="text-[10px] sm:text-xs text-muted-foreground truncate">@{adminItem.username}</p>
                          {adminItem.email && (
                            <p className="text-[10px] sm:text-xs text-muted-foreground truncate hidden sm:block">{adminItem.email}</p>
                          )}
                        </div>
                        {adminItem.lastLogin && (
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            Dernière connexion : {formatRelativeTime(adminItem.lastLogin)}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleToggleAdmin(adminItem)}
                          disabled={adminItem.id === admin?.id}
                          className={cn(
                            'p-1.5 sm:p-2 rounded-lg transition-colors disabled:opacity-30',
                            adminItem.isActive ? 'hover:bg-red-500/10' : 'hover:bg-emerald-500/10'
                          )}
                          title={adminItem.isActive ? 'Désactiver' : 'Activer'}
                        >
                          {adminItem.isActive ? (
                            <WifiOff className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-400" />
                          ) : (
                            <Wifi className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />
                          )}
                        </button>
                        <button
                          onClick={() => handleDeleteAdmin(adminItem.id)}
                          disabled={adminItem.id === admin?.id}
                          className="p-1.5 sm:p-2 rounded-lg hover:bg-red-500/10 transition-colors disabled:opacity-30"
                          title="Supprimer"
                        >
                          <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-400" />
                        </button>
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </main>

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
    </div>
  );
};

export default AdminDashboard;

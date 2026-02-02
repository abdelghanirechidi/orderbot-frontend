import { useState, useEffect } from 'react';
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
} from 'lucide-react';
import useAdminStore from '../../stores/adminStore';
import * as adminApi from '../../api/admin';
import { formatPrice, formatRelativeTime } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const StatCard = ({ title, value, icon: Icon, color, trend, subtitle }) => (
  <div className="card-premium rounded-xl sm:rounded-2xl p-3 sm:p-5 group">
    <div className="flex items-start justify-between">
      <div className={cn('p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl', `bg-${color}-500/10`)}>
        <Icon className={cn('w-4 h-4 sm:w-5 sm:h-5', `text-${color}-500`)} />
      </div>
      {trend !== undefined && (
        <span className={cn(
          'text-[10px] sm:text-xs font-medium px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md sm:rounded-lg',
          trend > 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
        )}>
          {trend > 0 ? '+' : ''}{trend}%
        </span>
      )}
    </div>
    <p className="stat-number text-xl sm:text-3xl mt-2 sm:mt-4">{value}</p>
    <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 sm:mt-1">{title}</p>
    {subtitle && <p className="text-[10px] sm:text-xs text-muted-foreground/70 mt-0.5">{subtitle}</p>}
  </div>
);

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
    <div className="flex items-start gap-3 p-3 rounded-xl hover:bg-muted/30 transition-colors">
      <div className={cn('p-2 rounded-lg shrink-0', config.bg)}>
        <Icon className={cn('w-4 h-4', config.color)} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{log.message}</p>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs text-muted-foreground">{log.action}</span>
          <span className="text-xs text-muted-foreground">•</span>
          <span className="text-xs text-muted-foreground">{formatRelativeTime(log.createdAt)}</span>
        </div>
      </div>
    </div>
  );
};

const RestaurantRow = ({ restaurant, onToggle, onView }) => (
  <div className="flex items-center gap-2 sm:gap-4 p-3 sm:p-4 rounded-xl hover:bg-muted/30 transition-colors group">
    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-primary to-orange-400 rounded-lg sm:rounded-xl flex items-center justify-center text-white font-bold text-sm sm:text-base shrink-0">
      {restaurant.name.charAt(0)}
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-1 sm:gap-2 flex-wrap">
        <p className="font-medium truncate text-sm sm:text-base">{restaurant.name}</p>
        <span className={cn(
          'px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-medium rounded-full shrink-0',
          restaurant.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
        )}>
          {restaurant.isActive ? 'Actif' : 'Inactif'}
        </span>
      </div>
      <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
        {restaurant._count?.orders || 0} cmd • {restaurant._count?.menuItems || 0} art.
      </p>
    </div>
    <div className="flex items-center gap-1 sm:gap-2 shrink-0">
      <button
        onClick={() => onView(restaurant)}
        className="p-1.5 sm:p-2 rounded-lg hover:bg-muted/50 transition-colors"
        title="Voir détails"
      >
        <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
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
    <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground hidden sm:block" />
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
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card border border-red-500/20 rounded-2xl w-full max-w-lg shadow-xl shadow-red-500/10 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-6 border-b border-border">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-6 h-6 text-red-500" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-foreground mb-1">
                {isRestaurantDeletion ? 'Supprimer le restaurant' : 'Confirmer la suppression'}
              </h3>
              <p className="text-sm text-muted-foreground">
                Cette action est irréversible et ne peut pas être annulée
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* User info - only show if deleting a user */}
          {!isRestaurantDeletion && (
            <div className="p-4 rounded-xl bg-muted/50 border border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center text-white font-medium">
                  {user.firstName.charAt(0)}{user.lastName?.charAt(0) || ''}
                </div>
                <div>
                  <p className="font-medium text-foreground">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-sm text-muted-foreground">{user.email}</p>
                </div>
              </div>
            </div>
          )}

          {/* Warning message */}
          <div className={cn(
            'p-4 rounded-xl border',
            (isLastUser || isRestaurantDeletion)
              ? 'bg-red-500/5 border-red-500/20'
              : 'bg-amber-500/5 border-amber-500/20'
          )}>
            <div className="flex items-start gap-3">
              <AlertCircle className={cn(
                'w-5 h-5 flex-shrink-0 mt-0.5',
                (isLastUser || isRestaurantDeletion) ? 'text-red-500' : 'text-amber-500'
              )} />
              <div className="flex-1 text-sm">
                {isRestaurantDeletion ? (
                  <>
                    <p className="font-semibold text-red-600 dark:text-red-400 mb-2">
                      ⚠️ Suppression complète du restaurant
                    </p>
                    <p className="text-foreground/80 mb-3">
                      Cette action supprimera définitivement :
                    </p>
                    <ul className="space-y-1.5 text-foreground/70">
                      <li className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                        Le restaurant <span className="font-semibold text-foreground">"{restaurant.name}"</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                        Toutes les commandes et l'historique
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                        Tout le menu et les catégories
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                        Tous les paramètres et la configuration
                      </li>
                    </ul>
                  </>
                ) : isLastUser ? (
                  <>
                    <p className="font-semibold text-red-600 dark:text-red-400 mb-2">
                      ⚠️ Attention : Dernier utilisateur
                    </p>
                    <p className="text-foreground/80 mb-3">
                      Supprimer cet utilisateur entraînera la suppression complète de :
                    </p>
                    <ul className="space-y-1.5 text-foreground/70">
                      <li className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                        Le restaurant <span className="font-semibold text-foreground">"{restaurant.name}"</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                        Toutes les commandes et l'historique
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                        Tout le menu et les catégories
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                        Tous les paramètres et la configuration
                      </li>
                    </ul>
                  </>
                ) : (
                  <p className="text-foreground/80">
                    L'utilisateur sera définitivement supprimé du restaurant.
                    Ses accès au dashboard seront révoqués immédiatement.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Confirmation input */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-foreground">
              Pour confirmer, tapez <span className="font-mono font-bold text-red-500">{CONFIRM_TEXT}</span>
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="Tapez ici..."
              className={cn(
                'w-full px-4 py-3 rounded-xl border bg-background text-foreground',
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
              <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                Le texte ne correspond pas exactement
              </p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="p-6 border-t border-border flex items-center gap-3">
          <button
            onClick={onCancel}
            disabled={isDeleting}
            className="flex-1 px-4 py-2.5 rounded-xl border border-border bg-background text-foreground font-medium hover:bg-muted transition-colors disabled:opacity-50"
          >
            Annuler
          </button>
          <button
            onClick={onConfirm}
            disabled={!isConfirmValid || isDeleting}
            className={cn(
              'flex-1 px-4 py-2.5 rounded-xl font-medium transition-all',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              isConfirmValid && !isDeleting
                ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20'
                : 'bg-red-500/50 text-white cursor-not-allowed'
            )}
          >
            {isDeleting ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Suppression...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <Trash2 className="w-4 h-4" />
                Supprimer définitivement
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

    // Check if it's a restaurant deletion (no users) or user deletion
    const isRestaurantDeletion = userToDelete.isRestaurantDeletion;
    const isLastUser = restaurant.users?.length === 1;
    setDeletingUserId(isRestaurantDeletion ? 'restaurant' : userToDelete.id);

    try {
      if (isRestaurantDeletion) {
        // Direct restaurant deletion (no users)
        await adminApi.deleteRestaurant(restaurant.id);
      } else {
        // User deletion (will also delete restaurant if last user)
        await onDeleteUser(userToDelete.id);
      }
      setUserToDelete(null);
      if (isLastUser || isRestaurantDeletion) {
        onClose(); // Close modal if restaurant was deleted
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-y-auto">
        <div className="sticky top-0 bg-card border-b border-border p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-primary to-orange-400 rounded-xl flex items-center justify-center text-white font-bold text-lg">
              {restaurant.name.charAt(0)}
            </div>
            <div>
              <h2 className="text-lg font-semibold">{restaurant.name}</h2>
              <p className="text-sm text-muted-foreground">{restaurant.email || 'Pas d\'email'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-muted/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-muted/30 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold">{restaurant._count?.orders || 0}</p>
              <p className="text-xs text-muted-foreground">Commandes</p>
            </div>
            <div className="bg-muted/30 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold">{restaurant._count?.menuItems || 0}</p>
              <p className="text-xs text-muted-foreground">Articles</p>
            </div>
            <div className="bg-muted/30 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold">{restaurant._count?.users || 0}</p>
              <p className="text-xs text-muted-foreground">Utilisateurs</p>
            </div>
            <div className="bg-muted/30 rounded-xl p-4 text-center">
              <span className={cn(
                'inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium',
                restaurant.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
              )}>
                {restaurant.isActive ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                {restaurant.isActive ? 'Actif' : 'Inactif'}
              </span>
            </div>
          </div>

          {/* Plan info */}
          {restaurant.subscription && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-purple-500/10 border border-purple-500/20">
              {restaurant.subscription.plan?.code === 'BASIC' && <Zap className="w-4 h-4 text-gray-400" />}
              {restaurant.subscription.plan?.code === 'PRO' && <Sparkles className="w-4 h-4 text-yellow-400" />}
              {restaurant.subscription.plan?.code === 'ULTRA' && <Crown className="w-4 h-4 text-purple-400" />}
              <span className="text-sm font-medium">{restaurant.subscription.plan?.name || 'Plan'}</span>
              <span className="text-xs text-muted-foreground">• {restaurant.subscription.status}</span>
            </div>
          )}

          {/* Informations */}
          <div className="space-y-3">
            <h3 className="font-medium">Informations</h3>
            <div className="bg-muted/20 rounded-xl p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Téléphone</span>
                <span>{restaurant.phone || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">WhatsApp</span>
                <span>{restaurant.whatsappNumber || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Adresse</span>
                <span>{restaurant.address || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Créé le</span>
                <span>{new Date(restaurant.createdAt).toLocaleDateString('fr-FR')}</span>
              </div>
              {restaurant.totalRevenue !== undefined && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Chiffre d'affaires</span>
                  <span className="font-medium">{formatPrice(restaurant.totalRevenue)}</span>
                </div>
              )}
            </div>
          </div>

          {/* WhatsApp Business API Configuration - Admin Only */}
          {isPro && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-green-500" />
                <h3 className="font-medium">WhatsApp Business API</h3>
              </div>
              <div className="bg-green-500/5 border border-green-500/20 rounded-xl p-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Phone Number ID
                  </label>
                  <input
                    type="text"
                    value={whatsappConfig.phoneNumberId}
                    onChange={(e) => setWhatsappConfig(prev => ({ ...prev, phoneNumberId: e.target.value }))}
                    placeholder="123456789012345"
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-green-500/50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Business Account ID
                  </label>
                  <input
                    type="text"
                    value={whatsappConfig.businessAccountId}
                    onChange={(e) => setWhatsappConfig(prev => ({ ...prev, businessAccountId: e.target.value }))}
                    placeholder="123456789012345"
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-green-500/50"
                  />
                </div>
                <button
                  onClick={handleWhatsAppSave}
                  disabled={isSaving}
                  className={cn(
                    'w-full py-2 rounded-lg text-sm font-medium transition-all',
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
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4">
              <div className="flex items-center gap-2 text-amber-500">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm font-medium">Plan PRO ou ULTRA requis</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                La configuration WhatsApp Business API nécessite un abonnement PRO ou ULTRA.
              </p>
            </div>
          )}

          {/* Users */}
          {restaurant.users && restaurant.users.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-medium">Utilisateurs ({restaurant.users.length})</h3>
              <div className="space-y-2">
                {restaurant.users.map((user) => (
                  <div key={user.id} className="bg-muted/20 rounded-xl p-3 flex items-center gap-3">
                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                      <span className="text-xs font-medium text-primary">
                        {(user.firstName?.[0] || '') + (user.lastName?.[0] || '')}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{user.firstName} {user.lastName}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                    <span className={cn(
                      'px-2 py-0.5 text-[10px] font-medium rounded-full shrink-0',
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
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
              {restaurant.users.length === 1 && (
                <p className="text-xs text-amber-500 flex items-center gap-1.5 px-2">
                  <AlertTriangle className="w-3 h-3" />
                  Supprimer le dernier utilisateur supprimera tout le restaurant
                </p>
              )}
            </div>
          )}

          {/* No users - option to delete restaurant */}
          {(!restaurant.users || restaurant.users.length === 0) && (
            <div className="space-y-3">
              <h3 className="font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Aucun utilisateur
              </h3>
              <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-4">
                <p className="text-sm text-muted-foreground mb-4">
                  Ce restaurant n'a aucun utilisateur associé. Vous pouvez le supprimer définitivement.
                </p>
                <button
                  onClick={() => setUserToDelete({ isRestaurantDeletion: true })}
                  disabled={deletingUserId !== null}
                  className="w-full px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deletingUserId ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Suppression...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      Supprimer le restaurant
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

  // Calculate trial days remaining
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
        'flex items-center gap-2 sm:gap-4 p-3 sm:p-4 rounded-xl border transition-all',
        showActions ? 'bg-muted/50 border-primary/30' : 'hover:bg-muted/30 border-transparent hover:border-border/50'
      )}>
        {/* Plan icon */}
        <div className={cn('w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br rounded-xl flex items-center justify-center shrink-0 shadow-lg', plan.bg)}>
          <PlanIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
        </div>

        {/* Restaurant info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold truncate text-sm sm:text-base">{subscription.restaurant?.name || 'Restaurant inconnu'}</p>
            <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 text-[10px] sm:text-xs font-medium rounded-full border', status.color)}>
              <StatusIcon className="w-3 h-3" />
              {status.label}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className={cn('inline-flex items-center gap-1 text-xs font-medium', plan.color)}>
              <PlanIcon className="w-3 h-3" />
              {subscription.plan?.name || 'Plan inconnu'}
            </span>
            <span className="text-[10px] sm:text-xs text-muted-foreground">
              {formatPrice(subscription.plan?.price || 0)}/mois
            </span>
            {subscription.status === 'TRIAL' && trialDaysRemaining !== null && (
              <span className="text-[10px] sm:text-xs text-blue-400 font-medium">
                • {trialDaysRemaining}j restants
              </span>
            )}
            {subscription.stripeSubscriptionId && (
              <span className="text-[10px] text-muted-foreground">• Stripe ✓</span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowActions(!showActions)}
            disabled={isUpdating}
            className={cn(
              'px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-all',
              showActions
                ? 'bg-primary text-primary-foreground'
                : 'bg-primary/10 text-primary hover:bg-primary/20',
              isUpdating && 'opacity-50 cursor-not-allowed'
            )}
          >
            {isUpdating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : showActions ? (
              'Fermer'
            ) : (
              'Gérer'
            )}
          </button>
        </div>
      </div>

      {/* Actions panel - slide down */}
      {showActions && (
        <div className="mt-2 p-4 bg-muted/30 border border-border/50 rounded-xl animate-in slide-in-from-top-2">
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Status change */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                <Activity className="w-3 h-3" />
                Changer le statut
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
                        'flex items-center gap-1.5 px-2.5 py-2 text-xs rounded-lg transition-all border',
                        subscription.status === key
                          ? cn(config.color, 'cursor-not-allowed')
                          : 'border-border/50 hover:bg-muted/50 hover:border-border'
                      )}
                    >
                      <Icon className="w-3 h-3" />
                      {config.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Plan change */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1">
                <CreditCard className="w-3 h-3" />
                Changer le plan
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
                        'w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg transition-all border',
                        isCurrentPlan
                          ? 'bg-primary/10 border-primary/30 cursor-not-allowed'
                          : 'border-border/50 hover:bg-muted/50 hover:border-border'
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <PIcon className={cn('w-4 h-4', planConfig[p.code]?.color)} />
                        <span className="font-medium">{p.name}</span>
                      </span>
                      <span className="text-muted-foreground">{formatPrice(p.price)}/mois</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Additional info */}
          <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between text-[10px] text-muted-foreground">
            <span>ID: {subscription.id.slice(0, 8)}...</span>
            <span>Créé le {new Date(subscription.createdAt || subscription.startDate).toLocaleDateString('fr-FR')}</span>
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
    <div className="card-premium rounded-2xl p-4 sm:p-6">
      <div className="flex items-center gap-3 mb-4 sm:mb-6">
        <div className="p-2 bg-emerald-500/10 rounded-xl">
          <PieChart className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <h2 className="font-semibold text-sm sm:text-base">Partage des revenus</h2>
          <p className="text-[10px] sm:text-xs text-muted-foreground">50/50 entre associés</p>
        </div>
      </div>

      <div className="space-y-3 sm:space-y-4">
        {/* Total */}
        <div className="bg-gradient-to-r from-emerald-500/10 to-blue-500/10 rounded-xl p-3 sm:p-4 border border-emerald-500/20">
          <p className="text-[10px] sm:text-xs text-muted-foreground mb-1">Revenu mensuel total</p>
          <p className="text-2xl sm:text-3xl font-bold gradient-text">{formatPrice(totalRevenue)}</p>
        </div>

        {/* Shares */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-muted/30 rounded-xl p-3 sm:p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-[10px] sm:text-xs font-bold shrink-0">
                WM
              </div>
              <span className="text-xs sm:text-sm font-medium truncate">Walid M.</span>
            </div>
            <p className="text-xl sm:text-2xl font-bold">{formatPrice(walidShare)}</p>
            <p className="text-[10px] sm:text-xs text-muted-foreground">50% des revenus</p>
          </div>

          <div className="bg-muted/30 rounded-xl p-3 sm:p-4">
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

  const handleViewRestaurant = async (restaurant) => {
    try {
      const details = await adminApi.getRestaurantDetails(restaurant.id);
      setSelectedRestaurant(details);
    } catch (error) {
      console.error('Failed to get restaurant details:', error);
      setSelectedRestaurant(restaurant);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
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
  }, [activeTab]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-red-500/20 border-t-red-500 rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-sm text-muted-foreground">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-40 glass border-b border-border/50">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-lg sm:rounded-xl flex items-center justify-center shadow-lg shadow-red-500/25">
                <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold font-display">Admin</h1>
                <p className="text-[9px] sm:text-[10px] text-muted-foreground hidden sm:block">OrderBot System</p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={handleRefresh}
                disabled={refreshing}
                className="p-2 sm:p-2.5 rounded-lg sm:rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors"
                title="Rafraîchir"
              >
                <RefreshCw className={cn('w-4 h-4 sm:w-5 sm:h-5', refreshing && 'animate-spin')} />
              </button>

              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 rounded-full">
                <span className="w-2 h-2 bg-emerald-500 rounded-full pulse-live" />
                <span className="text-xs font-medium text-emerald-400">{onlineCount} en ligne</span>
              </div>

              {/* Mobile online indicator */}
              <div className="flex sm:hidden items-center gap-1 px-2 py-1 bg-emerald-500/10 rounded-full">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full pulse-live" />
                <span className="text-[10px] font-medium text-emerald-400">{onlineCount}</span>
              </div>

              <div className="flex items-center gap-1 sm:gap-2 pl-2 sm:pl-3 border-l border-border/50">
                <span className="text-xs sm:text-sm font-medium hidden sm:block">{admin?.name}</span>
                <button
                  onClick={handleLogout}
                  className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl hover:bg-red-500/10 text-muted-foreground hover:text-red-400 transition-colors"
                  title="Déconnexion"
                >
                  <LogOut className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-border/50 bg-card/50">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex gap-0.5 sm:gap-1 py-2 overflow-x-auto scrollbar-none -mx-1 px-1">
            <button
              onClick={() => setActiveTab('overview')}
              className={cn(
                'px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5',
                activeTab === 'overview'
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-muted/50 text-muted-foreground'
              )}
            >
              <Store className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Vue d'ensemble</span>
              <span className="sm:hidden">Accueil</span>
            </button>
            <button
              onClick={() => setActiveTab('subscriptions')}
              className={cn(
                'px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5',
                activeTab === 'subscriptions'
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-muted/50 text-muted-foreground'
              )}
            >
              <CreditCard className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Abonnements</span>
              <span className="sm:hidden">Abo</span>
            </button>
            <button
              onClick={() => setActiveTab('revenue')}
              className={cn(
                'px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5',
                activeTab === 'revenue'
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-muted/50 text-muted-foreground'
              )}
            >
              <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>Revenus</span>
            </button>
            <button
              onClick={() => navigate('/admin/messaging')}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 hover:bg-muted/50 text-muted-foreground"
            >
              <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Messages</span>
              <span className="sm:hidden">Msg</span>
            </button>
            <button
              onClick={() => navigate('/admin/documentation')}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 hover:bg-muted/50 text-muted-foreground"
            >
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Documentation</span>
              <span className="sm:hidden">Docs</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <>
            {/* Stats Grid */}
            <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4 mb-6 sm:mb-8">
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
              <div className="lg:col-span-3 card-premium rounded-2xl p-4 sm:p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-xl">
                      <Store className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h2 className="font-semibold">Restaurants</h2>
                      <p className="text-xs text-muted-foreground">
                        {overview?.stats.activeRestaurants || 0} actifs sur {overview?.stats.totalRestaurants || 0}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 max-h-[400px] overflow-y-auto scrollbar-thin">
                  {restaurants.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground">
                      <Store className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                      <p>Aucun restaurant</p>
                    </div>
                  ) : (
                    restaurants.map((restaurant) => (
                      <RestaurantRow
                        key={restaurant.id}
                        restaurant={restaurant}
                        onToggle={handleToggleRestaurant}
                        onView={handleViewRestaurant}
                      />
                    ))
                  )}
                </div>
              </div>

              {/* Activity Logs */}
              <div className="lg:col-span-2 card-premium rounded-2xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-500/10 rounded-xl">
                      <Activity className="w-5 h-5 text-blue-400" />
                    </div>
                    <div>
                      <h2 className="font-semibold">Activité récente</h2>
                      <p className="text-xs text-muted-foreground">Logs système</p>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/admin/logs')}
                    className="text-xs text-primary hover:text-primary/80 font-medium transition-colors"
                  >
                    Voir tout
                  </button>
                </div>

                <div className="space-y-1 max-h-[400px] overflow-y-auto scrollbar-thin">
                  {overview?.recentLogs?.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground">
                      <Activity className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                      <p>Aucune activité</p>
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
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-3 mt-6">
              <div className="card-premium rounded-2xl p-5">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-500/10 rounded-xl">
                    <Clock className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <p className="stat-number text-2xl">{overview?.stats.ordersToday || 0}</p>
                    <p className="text-xs text-muted-foreground">Commandes aujourd'hui</p>
                  </div>
                </div>
              </div>

              <div className="card-premium rounded-2xl p-5">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-500/10 rounded-xl">
                    <Wifi className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <p className="stat-number text-2xl">{onlineCount}</p>
                    <p className="text-xs text-muted-foreground">Restaurants connectés</p>
                  </div>
                </div>
              </div>

              <div className="card-premium rounded-2xl p-5">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-yellow-500/10 rounded-xl">
                    <Euro className="w-5 h-5 text-yellow-400" />
                  </div>
                  <div>
                    <p className="stat-number text-2xl">
                      {formatPrice((overview?.stats.totalRevenue || 0) / Math.max(overview?.stats.totalOrders || 1, 1))}
                    </p>
                    <p className="text-xs text-muted-foreground">Panier moyen global</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Blocked Phones Section */}
            <div className="mt-6">
              <div className="card-premium rounded-2xl p-4 sm:p-6">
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
                      'p-3 rounded-lg flex items-center gap-2 text-sm mb-4 animate-in fade-in slide-in-from-top-2 duration-300',
                      unblockNotification.type === 'success'
                        ? 'bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400'
                        : 'bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400'
                    )}
                  >
                    {unblockNotification.type === 'success' ? (
                      <CheckCircle className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{unblockNotification.message}</span>
                  </div>
                )}

                {blockedPhonesLoading ? (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : blockedPhones.length === 0 ? (
                  <div className="text-center p-8 rounded-xl bg-muted/30">
                    <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">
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
                          className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 sm:p-4 rounded-xl bg-red-500/10 border border-red-500/20"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <p className="text-sm sm:text-base font-medium font-mono truncate">{blocked.phone}</p>
                              {blocked.restaurant && (
                                <span className="px-2 py-0.5 text-[10px] sm:text-xs rounded-full bg-muted/50 text-muted-foreground shrink-0">
                                  {blocked.restaurant.name}
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] sm:text-xs text-muted-foreground truncate">
                              Raison: {blocked.reason}
                            </p>
                            <p className="text-[10px] sm:text-xs text-red-600 dark:text-red-400 mt-1">
                              Expire dans {expiresIn} minute{expiresIn > 1 ? 's' : ''}
                            </p>
                          </div>
                          <button
                            onClick={() => handleUnblockPhone(blocked.phone, blocked.restaurantId)}
                            disabled={isUnblocking}
                            className="px-3 py-2 rounded-lg border border-border bg-background hover:bg-muted transition-colors disabled:opacity-50 flex items-center justify-center gap-2 shrink-0 w-full sm:w-auto"
                          >
                            {isUnblocking ? (
                              <Loader2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                            ) : (
                              <>
                                <CheckCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                <span className="text-xs sm:text-sm">Débloquer</span>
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
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-5 mb-8">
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
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-3 mb-8">
                {subscriptionStats.byPlan.map((item) => (
                  <div key={item.plan?.id} className="card-premium rounded-2xl p-5">
                    <div className="flex items-center gap-3 mb-3">
                      {item.plan?.code === 'BASIC' && <Zap className="w-5 h-5 text-gray-400" />}
                      {item.plan?.code === 'PRO' && <Sparkles className="w-5 h-5 text-yellow-400" />}
                      {item.plan?.code === 'ULTRA' && <Crown className="w-5 h-5 text-purple-400" />}
                      <span className="font-medium">{item.plan?.name || 'Plan inconnu'}</span>
                    </div>
                    <p className="text-3xl font-bold">{item.count}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatPrice(item.plan?.price || 0)}/mois • {formatPrice((item.plan?.price || 0) * item.count)}/mois total
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Subscriptions List */}
            <div className="card-premium rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-500/10 rounded-xl">
                    <CreditCard className="w-5 h-5 text-purple-400" />
                  </div>
                  <div>
                    <h2 className="font-semibold">Tous les abonnements</h2>
                    <p className="text-xs text-muted-foreground">Gérer les abonnements Stripe</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2 max-h-[500px] overflow-y-auto scrollbar-thin">
                {subscriptions.length === 0 ? (
                  <div className="text-center py-10 text-muted-foreground">
                    <CreditCard className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                    <p>Aucun abonnement</p>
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
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-8">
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
            <div className="grid gap-6 lg:grid-cols-2">
              <RevenueShareCard totalRevenue={subscriptionStats?.estimatedMonthlyRevenue || 0} />

              {/* Revenue breakdown by plan */}
              <div className="card-premium rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-blue-500/10 rounded-xl">
                    <PieChart className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h2 className="font-semibold">Répartition par plan</h2>
                    <p className="text-xs text-muted-foreground">Revenus mensuels par type</p>
                  </div>
                </div>

                <div className="space-y-4">
                  {subscriptionStats?.byPlan?.map((item) => {
                    const planRevenue = (item.plan?.price || 0) * item.count;
                    const totalRevenue = subscriptionStats?.estimatedMonthlyRevenue || 1;
                    const percentage = totalRevenue > 0 ? (planRevenue / totalRevenue) * 100 : 0;

                    return (
                      <div key={item.plan?.id} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium">{item.plan?.name || 'Plan'}</span>
                          <span>{formatPrice(planRevenue)}/mois</span>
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
                        <p className="text-xs text-muted-foreground">
                          {item.count} abonnés • {percentage.toFixed(1)}%
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Monthly projection */}
            <div className="mt-6 card-premium rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-emerald-500/10 rounded-xl">
                  <TrendingUp className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h2 className="font-semibold">Projections</h2>
                  <p className="text-xs text-muted-foreground">Basées sur les abonnés actuels</p>
                </div>
              </div>

              <div className="grid gap-4 grid-cols-2 sm:grid-cols-4">
                <div className="bg-muted/30 rounded-xl p-4 text-center">
                  <p className="text-xs text-muted-foreground mb-1">Ce mois</p>
                  <p className="text-xl sm:text-2xl font-bold">{formatPrice(subscriptionStats?.estimatedMonthlyRevenue || 0)}</p>
                </div>
                <div className="bg-muted/30 rounded-xl p-4 text-center">
                  <p className="text-xs text-muted-foreground mb-1">Ce trimestre</p>
                  <p className="text-xl sm:text-2xl font-bold">{formatPrice((subscriptionStats?.estimatedMonthlyRevenue || 0) * 3)}</p>
                </div>
                <div className="bg-muted/30 rounded-xl p-4 text-center">
                  <p className="text-xs text-muted-foreground mb-1">Ce semestre</p>
                  <p className="text-xl sm:text-2xl font-bold">{formatPrice((subscriptionStats?.estimatedMonthlyRevenue || 0) * 6)}</p>
                </div>
                <div className="bg-muted/30 rounded-xl p-4 text-center">
                  <p className="text-xs text-muted-foreground mb-1">Cette année</p>
                  <p className="text-xl sm:text-2xl font-bold">{formatPrice((subscriptionStats?.estimatedMonthlyRevenue || 0) * 12)}</p>
                </div>
              </div>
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
            // Refresh the restaurant details
            const details = await adminApi.getRestaurantDetails(restaurantId);
            setSelectedRestaurant(details);
          }}
          onDeleteUser={async (userId) => {
            await adminApi.deleteUser(userId);
            // Refresh data after deletion
            fetchData();
            // Refresh the restaurant details if still exists
            try {
              const details = await adminApi.getRestaurantDetails(selectedRestaurant.id);
              setSelectedRestaurant(details);
            } catch {
              // Restaurant was deleted (last user)
              setSelectedRestaurant(null);
            }
          }}
        />
      )}
    </div>
  );
};

export default AdminDashboard;

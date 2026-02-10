import { useState, useEffect } from 'react';
import { X, MessageCircle, AlertTriangle, Sparkles, Crown, Zap, Loader2, Trash2, AlertCircle } from 'lucide-react';
import { cn } from '../../utils/cn';
import { formatPrice } from '../../utils/formatters';
import * as adminApi from '../../api/admin';
import DeleteUserModal from './DeleteUserModal';

const RestaurantDetailModal = ({ restaurant, onClose, onWhatsAppUpdate, onDeleteUser }) => {
  const [whatsappConfig, setWhatsappConfig] = useState({
    phoneNumberId: restaurant?.whatsapp?.phoneNumberId || '',
    businessAccountId: restaurant?.whatsapp?.businessAccountId || '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState(null);
  const [userToDelete, setUserToDelete] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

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

  useEffect(() => {
    if (restaurant?.whatsapp) {
      setWhatsappConfig({
        phoneNumberId: restaurant.whatsapp.phoneNumberId || '',
        businessAccountId: restaurant.whatsapp.businessAccountId || '',
      });
    }
  }, [restaurant]);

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
    <div className="fixed inset-0 z-50 rdm-overlay" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />

      <div
        className="absolute right-0 top-0 bottom-0 w-full sm:w-[420px] md:w-[460px] bg-card/95 backdrop-blur-2xl border-l border-white/[0.06] shadow-[-20px_0_60px_-15px_rgba(0,0,0,0.3)] overflow-hidden rdm-slide-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 border-b border-white/[0.06]">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/[0.06] via-orange-500/[0.04] to-primary/[0.06]" />
          <div className="relative flex items-center gap-3 px-4 sm:px-5 py-3.5 sm:py-4">
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] flex items-center justify-center text-muted-foreground hover:text-foreground transition-all active:scale-90 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-orange-400 rounded-xl flex items-center justify-center text-white font-bold text-base shadow-lg shadow-primary/20 shrink-0">
              {restaurant.name.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm sm:text-[15px] font-bold truncate">{restaurant.name}</h2>
              <p className="text-[11px] text-muted-foreground truncate">{restaurant.email || "Pas d'email"}</p>
            </div>
            <span className={cn(
              'px-2 py-1 rounded-lg text-[10px] font-semibold shrink-0',
              restaurant.isActive
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/15'
                : 'bg-red-500/10 text-red-400 border border-red-500/15'
            )}>
              {restaurant.isActive ? 'Actif' : 'Inactif'}
            </span>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="overflow-y-auto h-[calc(100%-68px)] scrollbar-thin">
          <div className="p-4 sm:p-5 space-y-4">
            {/* Stats row */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: restaurant._count?.orders || 0, label: 'Commandes' },
                { value: restaurant._count?.menuItems || 0, label: 'Articles' },
                { value: restaurant._count?.users || 0, label: 'Utilisateurs' },
              ].map((stat) => (
                <div key={stat.label} className="bg-white/[0.03] border border-white/[0.04] rounded-xl p-3 text-center">
                  <p className="text-lg sm:text-xl font-bold">{stat.value}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{stat.label}</p>
                </div>
              ))}
            </div>

            {/* Plan badge */}
            {restaurant.subscription && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.04]">
                {restaurant.subscription.plan?.code === 'BASIC' && <Zap className="w-3.5 h-3.5 text-gray-400 shrink-0" />}
                {restaurant.subscription.plan?.code === 'PRO' && <Sparkles className="w-3.5 h-3.5 text-yellow-400 shrink-0" />}
                {restaurant.subscription.plan?.code === 'ULTRA' && <Crown className="w-3.5 h-3.5 text-purple-400 shrink-0" />}
                <span className="text-xs font-semibold truncate">{restaurant.subscription.plan?.name || 'Plan'}</span>
                <span className="text-[10px] text-muted-foreground ml-auto shrink-0">{restaurant.subscription.status}</span>
              </div>
            )}

            {/* Info section */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2.5 px-0.5">Informations</p>
              <div className="rounded-xl border border-white/[0.04] overflow-hidden">
                {[
                  { label: 'Telephone', value: restaurant.phone || '-' },
                  { label: 'WhatsApp', value: restaurant.whatsappNumber || '-' },
                  { label: 'Adresse', value: restaurant.address || '-' },
                  { label: 'Cree le', value: new Date(restaurant.createdAt).toLocaleDateString('fr-FR') },
                  ...(restaurant.totalRevenue !== undefined ? [{ label: 'CA total', value: formatPrice(restaurant.totalRevenue), bold: true }] : []),
                ].map((item, idx) => (
                  <div key={item.label} className={cn(
                    'flex items-center justify-between gap-3 px-3.5 py-2.5',
                    idx > 0 && 'border-t border-white/[0.03]'
                  )}>
                    <span className="text-[11px] text-muted-foreground shrink-0">{item.label}</span>
                    <span className={cn('text-[11px] sm:text-xs truncate text-right', item.bold && 'font-semibold text-foreground')}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* WhatsApp Business API */}
            {isPro && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 mb-2.5 px-0.5 flex items-center gap-1.5">
                  <MessageCircle className="w-3 h-3" />
                  WhatsApp Business API
                </p>
                <div className="rounded-xl border border-emerald-500/15 bg-emerald-500/[0.03] p-3.5 space-y-3">
                  <div>
                    <label className="block text-[10px] font-medium text-muted-foreground mb-1.5">Phone Number ID</label>
                    <input
                      type="text"
                      value={whatsappConfig.phoneNumberId}
                      onChange={(e) => setWhatsappConfig(prev => ({ ...prev, phoneNumberId: e.target.value }))}
                      placeholder="123456789012345"
                      className="w-full px-3 py-2 bg-background/50 border border-white/[0.06] rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500/30"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-muted-foreground mb-1.5">Business Account ID</label>
                    <input
                      type="text"
                      value={whatsappConfig.businessAccountId}
                      onChange={(e) => setWhatsappConfig(prev => ({ ...prev, businessAccountId: e.target.value }))}
                      placeholder="123456789012345"
                      className="w-full px-3 py-2 bg-background/50 border border-white/[0.06] rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500/30"
                    />
                  </div>
                  <button
                    onClick={handleWhatsAppSave}
                    disabled={isSaving}
                    className={cn(
                      'w-full py-2 rounded-lg text-xs font-semibold transition-all active:scale-[0.98]',
                      saveSuccess
                        ? 'bg-emerald-500 text-white'
                        : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/25',
                      isSaving && 'opacity-50 cursor-not-allowed'
                    )}
                  >
                    {isSaving ? 'Enregistrement...' : saveSuccess ? 'Enregistre !' : 'Enregistrer'}
                  </button>
                </div>
              </div>
            )}

            {!isPro && (
              <div className="rounded-xl border border-amber-500/15 bg-amber-500/[0.03] p-3.5">
                <div className="flex items-center gap-2 text-amber-400 mb-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-xs font-semibold">Plan PRO ou ULTRA requis</span>
                </div>
                <p className="text-[10px] text-muted-foreground">
                  La configuration WhatsApp Business API necessite un abonnement PRO ou ULTRA.
                </p>
              </div>
            )}

            {/* Users */}
            {restaurant.users && restaurant.users.length > 0 && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2.5 px-0.5">
                  Utilisateurs ({restaurant.users.length})
                </p>
                <div className="space-y-1.5">
                  {restaurant.users.map((user) => (
                    <div key={user.id} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.04] hover:bg-white/[0.05] transition-colors">
                      <div className="w-8 h-8 bg-gradient-to-br from-primary/20 to-orange-400/20 rounded-lg flex items-center justify-center shrink-0">
                        <span className="text-[10px] font-bold text-primary">
                          {(user.firstName?.[0] || '') + (user.lastName?.[0] || '')}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{user.firstName} {user.lastName}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{user.email}</p>
                      </div>
                      <span className={cn(
                        'w-2 h-2 rounded-full shrink-0',
                        user.isActive ? 'bg-emerald-500' : 'bg-red-500'
                      )} title={user.isActive ? 'Actif' : 'Inactif'} />
                      <button
                        onClick={() => handleDeleteUser(user)}
                        disabled={deletingUserId === user.id}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50 shrink-0"
                        title="Supprimer"
                      >
                        {deletingUserId === user.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
                {restaurant.users.length === 1 && (
                  <p className="text-[10px] text-amber-400 flex items-center gap-1.5 px-1 mt-2">
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    Supprimer le dernier utilisateur supprimera le restaurant
                  </p>
                )}
              </div>
            )}

            {/* No users */}
            {(!restaurant.users || restaurant.users.length === 0) && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-red-400 mb-2.5 px-0.5 flex items-center gap-1.5">
                  <AlertTriangle className="w-3 h-3" />
                  Aucun utilisateur
                </p>
                <div className="rounded-xl border border-red-500/15 bg-red-500/[0.03] p-3.5">
                  <p className="text-[11px] text-muted-foreground mb-3">
                    Ce restaurant n'a aucun utilisateur. Vous pouvez le supprimer.
                  </p>
                  <button
                    onClick={() => setUserToDelete({ isRestaurantDeletion: true })}
                    disabled={deletingUserId !== null}
                    className="w-full py-2 rounded-lg bg-red-500/15 text-red-400 border border-red-500/20 hover:bg-red-500/25 font-semibold text-xs transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {deletingUserId ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5" />
                        Supprimer le restaurant
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete confirmation modal */}
      {userToDelete && (
        <DeleteUserModal
          user={userToDelete.isRestaurantDeletion ? { firstName: restaurant.name, lastName: '', email: restaurant.email || 'N/A' } : userToDelete}
          restaurant={restaurant}
          onConfirm={confirmDeleteUser}
          onCancel={() => setUserToDelete(null)}
          isDeleting={deletingUserId !== null}
        />
      )}

      <style>{`
        .rdm-overlay { animation: rdmFadeIn 0.2s ease-out; }
        .rdm-slide-in { animation: rdmSlideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1); }
        @keyframes rdmFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes rdmSlideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
      `}</style>
    </div>
  );
};

export default RestaurantDetailModal;

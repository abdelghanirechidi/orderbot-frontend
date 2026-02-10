import { useState } from 'react';
import { AlertTriangle, AlertCircle, Loader2, Trash2 } from 'lucide-react';
import { cn } from '../../utils/cn';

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
                    <p className="font-semibold text-red-600 dark:text-red-400 mb-2">Suppression complète du restaurant</p>
                    <p className="text-foreground/80 mb-2 sm:mb-3">Cette action supprimera définitivement :</p>
                    <ul className="space-y-1 sm:space-y-1.5 text-foreground/70">
                      <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" /><span className="break-words">Le restaurant <span className="font-semibold text-foreground">"{restaurant.name}"</span></span></li>
                      <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" /><span>Toutes les commandes et l'historique</span></li>
                      <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" /><span>Tout le menu et les catégories</span></li>
                      <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" /><span>Tous les paramètres</span></li>
                    </ul>
                  </>
                ) : isLastUser ? (
                  <>
                    <p className="font-semibold text-red-600 dark:text-red-400 mb-2">Attention : Dernier utilisateur</p>
                    <p className="text-foreground/80 mb-2 sm:mb-3">Supprimer cet utilisateur entraînera la suppression complète de :</p>
                    <ul className="space-y-1 sm:space-y-1.5 text-foreground/70">
                      <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" /><span className="break-words">Le restaurant <span className="font-semibold text-foreground">"{restaurant.name}"</span></span></li>
                      <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" /><span>Toutes les commandes</span></li>
                      <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" /><span>Tout le menu</span></li>
                      <li className="flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" /><span>Tous les paramètres</span></li>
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
                isConfirmValid ? 'border-red-500 focus:ring-red-500/20' : 'border-border focus:ring-primary/20'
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

export default DeleteUserModal;

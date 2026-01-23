import { Lock, Crown, Sparkles } from 'lucide-react';
import useSubscriptionStore from '../../stores/subscriptionStore';
import { cn } from '../../utils/cn';

/**
 * Composant pour bloquer l'accès aux fonctionnalités selon le plan
 *
 * @param {string} feature - Nom de la fonctionnalité requise
 * @param {string} requiredPlan - Plan minimum requis (BASIC, PRO, ULTRA)
 * @param {React.ReactNode} children - Contenu à afficher si autorisé
 * @param {React.ReactNode} fallback - Contenu alternatif si non autorisé
 * @param {boolean} showLock - Afficher un overlay de verrouillage
 */
const FeatureGate = ({
  feature,
  requiredPlan,
  children,
  fallback,
  showLock = true,
  className,
}) => {
  const { hasFeature, isPlanAtLeast, getPlanName } = useSubscriptionStore();

  // Vérifier l'accès
  const hasAccess = feature
    ? hasFeature(feature)
    : requiredPlan
      ? isPlanAtLeast(requiredPlan)
      : true;

  if (hasAccess) {
    return children;
  }

  // Si fallback fourni, l'afficher
  if (fallback) {
    return fallback;
  }

  // Sinon afficher l'overlay de verrouillage
  if (!showLock) {
    return null;
  }

  const planNames = {
    BASIC: 'Basique',
    PRO: 'Pro',
    ULTRA: 'Ultra',
  };

  return (
    <div className={cn('relative', className)}>
      {/* Contenu flouté */}
      <div className="blur-sm pointer-events-none opacity-50">
        {children}
      </div>

      {/* Overlay */}
      <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg">
        <div className="text-center p-6">
          <div className="w-14 h-14 mx-auto mb-4 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg shadow-orange-500/30">
            {requiredPlan === 'ULTRA' ? (
              <Crown className="w-7 h-7 text-white" />
            ) : requiredPlan === 'PRO' ? (
              <Sparkles className="w-7 h-7 text-white" />
            ) : (
              <Lock className="w-7 h-7 text-white" />
            )}
          </div>
          <h3 className="font-semibold text-lg mb-1">
            Fonctionnalité {planNames[requiredPlan] || 'Premium'}
          </h3>
          <p className="text-sm text-muted-foreground mb-4">
            Passez au plan {planNames[requiredPlan]} pour débloquer cette fonctionnalité
          </p>
          <p className="text-xs text-muted-foreground">
            Votre plan actuel : <span className="font-medium text-foreground">{getPlanName()}</span>
          </p>
        </div>
      </div>
    </div>
  );
};

/**
 * Hook pour vérifier l'accès à une fonctionnalité
 */
export const useFeatureAccess = (feature) => {
  const { hasFeature } = useSubscriptionStore();
  return hasFeature(feature);
};

/**
 * Hook pour vérifier le niveau de plan
 */
export const usePlanAccess = (requiredPlan) => {
  const { isPlanAtLeast } = useSubscriptionStore();
  return isPlanAtLeast(requiredPlan);
};

export default FeatureGate;

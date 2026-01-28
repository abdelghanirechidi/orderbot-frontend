import { useState } from 'react';
import { Clock, X, CreditCard, Sparkles } from 'lucide-react';
import { Button } from '../ui/button';
import * as stripeApi from '../../api/stripe';
import useSubscriptionStore from '../../stores/subscriptionStore';
import { cn } from '../../utils/cn';

const TrialBanner = () => {
  const { isTrial, trialDaysRemaining, plan } = useSubscriptionStore();

  // IMPORTANT: Persist dismiss state per session (not per page navigation)
  // Only show again after user logs out and back in
  const dismissKey = `trial-banner-dismissed`;
  const [isDismissed, setIsDismissed] = useState(() => {
    return sessionStorage.getItem(dismissKey) === 'true';
  });

  const [isLoading, setIsLoading] = useState(false);

  // Handle dismiss - persist to session storage
  const handleDismiss = () => {
    sessionStorage.setItem(dismissKey, 'true');
    setIsDismissed(true);
  };

  // Ne pas afficher si pas en période d'essai ou si fermé
  if (!isTrial || isDismissed) {
    return null;
  }

  const handleUpgrade = async () => {
    setIsLoading(true);
    try {
      // Rediriger vers Stripe pour choisir un plan payant
      const result = await stripeApi.createCheckoutSession('PRO');
      if (result.url) {
        window.location.href = result.url;
      }
    } catch (error) {
      console.error('Erreur lors de la création de la session:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Couleur selon les jours restants
  const isUrgent = trialDaysRemaining <= 2;
  const isWarning = trialDaysRemaining <= 4 && trialDaysRemaining > 2;

  return (
    <div
      className={cn(
        'relative mb-4 rounded-xl p-4 border',
        isUrgent && 'bg-red-500/10 border-red-500/30',
        isWarning && 'bg-yellow-500/10 border-yellow-500/30',
        !isUrgent && !isWarning && 'bg-blue-500/10 border-blue-500/30'
      )}
    >
      <button
        onClick={handleDismiss}
        className="absolute top-2 right-2 p-1 rounded-lg hover:bg-muted/50 transition-colors"
      >
        <X className="w-4 h-4 text-muted-foreground" />
      </button>

      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-center gap-3 flex-1">
          <div
            className={cn(
              'p-2 rounded-xl',
              isUrgent && 'bg-red-500/20',
              isWarning && 'bg-yellow-500/20',
              !isUrgent && !isWarning && 'bg-blue-500/20'
            )}
          >
            <Clock
              className={cn(
                'w-5 h-5',
                isUrgent && 'text-red-500',
                isWarning && 'text-yellow-500',
                !isUrgent && !isWarning && 'text-blue-500'
              )}
            />
          </div>
          <div>
            <p className="font-medium">
              {isUrgent ? (
                <>
                  <span className="text-red-500">Attention !</span> Votre essai gratuit expire{' '}
                  {trialDaysRemaining === 0
                    ? "aujourd'hui"
                    : trialDaysRemaining === 1
                    ? 'demain'
                    : `dans ${trialDaysRemaining} jours`}
                </>
              ) : (
                <>
                  Vous êtes en période d'essai gratuit - <span className="font-bold">{trialDaysRemaining} jour{trialDaysRemaining > 1 ? 's' : ''} restant{trialDaysRemaining > 1 ? 's' : ''}</span>
                </>
              )}
            </p>
            <p className="text-sm text-muted-foreground mt-0.5">
              Plan {plan?.name || 'Basique'} • Passez à un forfait payant pour continuer après l'essai
            </p>
          </div>
        </div>

        <Button
          onClick={handleUpgrade}
          disabled={isLoading}
          className={cn(
            'shrink-0',
            isUrgent && 'bg-red-500 hover:bg-red-600',
            isWarning && 'bg-yellow-500 hover:bg-yellow-600 text-black',
            !isUrgent && !isWarning && 'bg-blue-500 hover:bg-blue-600'
          )}
        >
          {isLoading ? (
            'Chargement...'
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Choisir un forfait
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export default TrialBanner;

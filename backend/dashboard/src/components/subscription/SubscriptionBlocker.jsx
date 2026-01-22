import { useState } from 'react';
import { CreditCard, AlertTriangle, Lock, RefreshCw, Crown, Zap, Star, Check, LogOut } from 'lucide-react';
import { Button } from '../ui/button';
import * as stripeApi from '../../api/stripe';
import useSubscriptionStore from '../../stores/subscriptionStore';
import useAuthStore from '../../stores/authStore';
import { cn } from '../../utils/cn';

const PLANS = [
  {
    code: 'BASIC',
    name: 'Basique',
    price: 39,
    icon: Star,
    color: 'border-slate-400',
    bgColor: 'bg-slate-500/10',
    iconColor: 'text-slate-400',
    description: 'Commandes manuelles',
    features: [
      'Numérisation des commandes',
      'Gestion du menu',
      'Tableau de bord simple',
      'Historique des commandes',
      'Support par email',
    ],
  },
  {
    code: 'PRO',
    name: 'Pro',
    price: 89,
    icon: Zap,
    color: 'border-orange-500',
    bgColor: 'bg-orange-500/10',
    iconColor: 'text-orange-500',
    popular: true,
    description: 'WhatsApp inclus',
    features: [
      'Tout du plan Basique',
      'Commandes WhatsApp',
      'Chatbot personnalisé',
      'Statistiques avancées',
      'Notifications temps réel',
      'Support prioritaire',
    ],
  },
  {
    code: 'ULTRA',
    name: 'Ultra',
    price: 179,
    icon: Crown,
    color: 'border-purple-500',
    bgColor: 'bg-purple-500/10',
    iconColor: 'text-purple-500',
    description: 'Support dédié',
    features: [
      'Tout du plan Pro',
      'Maintenance dédiée',
      'Accès en avant-première',
      'Configuration sur mesure',
      'Formation personnalisée',
      'Support téléphonique 7j/7',
    ],
  },
];

const SubscriptionBlocker = ({ children }) => {
  const { isValid, validityReason, plan } = useSubscriptionStore();
  const { logout } = useAuthStore();
  const [isLoading, setIsLoading] = useState(null);

  // Si l'abonnement est valide, afficher le contenu normalement
  if (isValid) {
    return children;
  }

  const handleSelectPlan = async (planCode) => {
    setIsLoading(planCode);
    try {
      const result = await stripeApi.createCheckoutSession(planCode);
      if (result.url) {
        window.location.href = result.url;
      }
    } catch (error) {
      console.error('Erreur lors de la création de la session de paiement:', error);
    } finally {
      setIsLoading(null);
    }
  };

  const handleManageSubscription = async () => {
    setIsLoading('portal');
    try {
      const result = await stripeApi.createPortalSession();
      if (result.url) {
        window.location.href = result.url;
      }
    } catch (error) {
      console.error('Erreur lors de l\'ouverture du portail:', error);
    } finally {
      setIsLoading(null);
    }
  };

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  // Message selon la raison
  const getMessage = () => {
    switch (validityReason) {
      case 'PAYMENT_REQUIRED':
        return {
          icon: CreditCard,
          title: 'Choisissez votre forfait',
          description: 'Pour accéder à votre tableau de bord, veuillez sélectionner et payer un abonnement.',
          showPlans: true,
        };
      case 'TRIAL_EXPIRED':
        return {
          icon: CreditCard,
          title: 'Période d\'essai terminée',
          description: 'Votre essai gratuit de 7 jours est terminé. Choisissez un forfait pour continuer à utiliser OrderBot.',
          showPlans: true,
        };
      case 'PAYMENT_PAST_DUE':
        return {
          icon: AlertTriangle,
          title: 'Paiement en retard',
          description: 'Votre dernier paiement a échoué. Mettez à jour vos informations de paiement.',
          showPlans: false,
        };
      case 'SUBSCRIPTION_CANCELLED':
        return {
          icon: Lock,
          title: 'Abonnement annulé',
          description: 'Votre abonnement a été annulé. Choisissez un nouveau plan pour continuer.',
          showPlans: true,
        };
      case 'SUBSCRIPTION_EXPIRED':
        return {
          icon: Lock,
          title: 'Abonnement expiré',
          description: 'Votre abonnement a expiré. Renouvelez-le pour continuer.',
          showPlans: true,
        };
      default:
        return {
          icon: AlertTriangle,
          title: 'Problème d\'abonnement',
          description: 'Un problème est survenu avec votre abonnement.',
          showPlans: true,
        };
    }
  };

  const content = getMessage();
  const Icon = content.icon;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-lg">O</span>
            </div>
            <span className="font-bold text-xl">OrderBot</span>
          </div>
          <Button variant="ghost" onClick={handleLogout} className="text-muted-foreground">
            <LogOut className="w-4 h-4 mr-2" />
            Déconnexion
          </Button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-12">
        {/* Title */}
        <div className="text-center mb-12">
          <div className={cn(
            'w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6',
            validityReason === 'PAYMENT_REQUIRED' ? 'bg-orange-500/10' : 'bg-red-500/10'
          )}>
            <Icon className={cn(
              'w-10 h-10',
              validityReason === 'PAYMENT_REQUIRED' ? 'text-orange-500' : 'text-red-500'
            )} />
          </div>
          <h1 className="text-3xl font-bold mb-3">{content.title}</h1>
          <p className="text-muted-foreground max-w-lg mx-auto">{content.description}</p>
        </div>

        {/* Plans */}
        {content.showPlans && (
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            {PLANS.map((planItem) => {
              const PlanIcon = planItem.icon;
              const isCurrentPlan = plan?.code === planItem.code;
              const isPlanLoading = isLoading === planItem.code;

              return (
                <div
                  key={planItem.code}
                  className={cn(
                    'relative bg-card rounded-2xl border-2 p-6 transition-all',
                    planItem.popular ? planItem.color : 'border-border',
                    isCurrentPlan && 'ring-2 ring-primary'
                  )}
                >
                  {planItem.popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-orange-500 text-white text-xs font-bold rounded-full">
                      Populaire
                    </span>
                  )}

                  <div className="flex items-center gap-3 mb-4">
                    <div className={cn('p-2 rounded-xl', planItem.bgColor)}>
                      <PlanIcon className={cn('w-6 h-6', planItem.iconColor)} />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">{planItem.name}</h3>
                      <p className="text-sm text-muted-foreground">{planItem.description}</p>
                    </div>
                  </div>

                  <div className="mb-6">
                    <span className="text-4xl font-bold">{planItem.price}€</span>
                    <span className="text-muted-foreground">/mois</span>
                  </div>

                  <ul className="space-y-3 mb-6">
                    {planItem.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm">
                        <Check className={cn('w-4 h-4 mt-0.5 shrink-0', planItem.iconColor)} />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <Button
                    onClick={() => handleSelectPlan(planItem.code)}
                    disabled={isPlanLoading || isLoading === 'portal'}
                    className={cn(
                      'w-full',
                      planItem.popular && 'bg-orange-500 hover:bg-orange-600'
                    )}
                    variant={planItem.popular ? 'default' : 'outline'}
                  >
                    {isPlanLoading ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        Chargement...
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4 mr-2" />
                        Choisir ce plan
                      </>
                    )}
                  </Button>
                </div>
              );
            })}
          </div>
        )}

        {/* Portal button for payment issues */}
        {!content.showPlans && (
          <div className="text-center">
            <Button
              onClick={handleManageSubscription}
              disabled={isLoading === 'portal'}
              size="lg"
              className="h-12 px-8"
            >
              {isLoading === 'portal' ? (
                <>
                  <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                  Chargement...
                </>
              ) : (
                <>
                  <CreditCard className="w-5 h-5 mr-2" />
                  Mettre à jour le paiement
                </>
              )}
            </Button>
          </div>
        )}

        {/* Help */}
        <p className="text-center text-sm text-muted-foreground mt-8">
          Besoin d'aide ? Contactez-nous à{' '}
          <a href="mailto:support@orderbot.app" className="text-primary hover:underline">
            support@orderbot.app
          </a>
        </p>
      </div>
    </div>
  );
};

export default SubscriptionBlocker;

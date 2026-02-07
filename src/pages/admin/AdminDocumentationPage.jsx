import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Shield,
  Store,
  Users,
  CreditCard,
  MessageCircle,
  Settings,
  Activity,
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  Search,
  Zap,
  Sparkles,
  Crown,
  Phone,
  Mail,
  Globe,
} from 'lucide-react';
import { cn } from '../../utils/cn';

const DocSection = ({ title, icon: Icon, children, defaultOpen = false }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border border-border/50 rounded-xl overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 bg-muted/30 hover:bg-muted/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <Icon className="w-4 h-4 text-primary" />
          </div>
          <span className="font-semibold text-sm sm:text-base">{title}</span>
        </div>
        {isOpen ? (
          <ChevronDown className="w-5 h-5 text-muted-foreground" />
        ) : (
          <ChevronRight className="w-5 h-5 text-muted-foreground" />
        )}
      </button>
      {isOpen && (
        <div className="p-4 sm:p-6 space-y-4 animate-in slide-in-from-top-2">
          {children}
        </div>
      )}
    </div>
  );
};

const InfoBox = ({ type = 'info', children }) => {
  const config = {
    info: { bg: 'bg-blue-500/10 border-blue-500/20', icon: Activity, color: 'text-blue-400' },
    warning: { bg: 'bg-yellow-500/10 border-yellow-500/20', icon: AlertTriangle, color: 'text-yellow-400' },
    success: { bg: 'bg-emerald-500/10 border-emerald-500/20', icon: CheckCircle, color: 'text-emerald-400' },
  };
  const { bg, icon: Icon, color } = config[type];

  return (
    <div className={cn('flex items-start gap-3 p-3 rounded-lg border', bg)}>
      <Icon className={cn('w-4 h-4 mt-0.5 shrink-0', color)} />
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  );
};

const AdminDocumentationPage = ({ embedded = false }) => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <div className={cn(!embedded && "min-h-screen", "bg-background")}>
      {/* Header */}
      {!embedded && (
        <header className="sticky top-0 z-40 glass border-b border-border/50">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-14 sm:h-16">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => navigate('/admin/dashboard')}
                  className="p-2 rounded-xl hover:bg-muted/50 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-red-500 to-red-600 rounded-lg sm:rounded-xl flex items-center justify-center shadow-lg shadow-red-500/25">
                    <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  </div>
                  <div>
                    <h1 className="text-base sm:text-lg font-bold font-display">Documentation</h1>
                    <p className="text-[9px] sm:text-[10px] text-muted-foreground hidden sm:block">Guide Admin OrderBot</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>
      )}

      {/* Content */}
      <main className={cn("max-w-4xl mx-auto px-4 sm:px-6 lg:px-8", embedded ? "py-4" : "py-6 sm:py-8")}>
        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Rechercher dans la documentation..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-muted/30 border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50"
          />
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          <a href="#restaurants" className="p-4 bg-muted/30 rounded-xl hover:bg-muted/50 transition-colors text-center">
            <Store className="w-6 h-6 mx-auto mb-2 text-orange-400" />
            <span className="text-xs font-medium">Restaurants</span>
          </a>
          <a href="#subscriptions" className="p-4 bg-muted/30 rounded-xl hover:bg-muted/50 transition-colors text-center">
            <CreditCard className="w-6 h-6 mx-auto mb-2 text-purple-400" />
            <span className="text-xs font-medium">Abonnements</span>
          </a>
          <a href="#messaging" className="p-4 bg-muted/30 rounded-xl hover:bg-muted/50 transition-colors text-center">
            <MessageCircle className="w-6 h-6 mx-auto mb-2 text-blue-400" />
            <span className="text-xs font-medium">Messages</span>
          </a>
          <a href="#whatsapp" className="p-4 bg-muted/30 rounded-xl hover:bg-muted/50 transition-colors text-center">
            <Phone className="w-6 h-6 mx-auto mb-2 text-green-400" />
            <span className="text-xs font-medium">WhatsApp</span>
          </a>
        </div>

        {/* Documentation Sections */}
        <div className="space-y-4">
          <DocSection title="Vue d'ensemble" icon={Shield} defaultOpen={true}>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Le panneau d'administration OrderBot vous permet de gérer l'ensemble de la plateforme :
              restaurants, abonnements, utilisateurs et communications.
            </p>
            <InfoBox type="info">
              Connectez-vous avec votre compte super-admin pour accéder à toutes les fonctionnalités.
            </InfoBox>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
              <div className="p-4 bg-muted/20 rounded-xl">
                <h4 className="font-medium text-sm mb-2">Accès rapide</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Dashboard : Vue globale</li>
                  <li>• Abonnements : Gestion Stripe</li>
                  <li>• Revenus : Statistiques financières</li>
                  <li>• Messages : Support client</li>
                </ul>
              </div>
              <div className="p-4 bg-muted/20 rounded-xl">
                <h4 className="font-medium text-sm mb-2">Statistiques clés</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Nombre de restaurants</li>
                  <li>• Commandes totales</li>
                  <li>• Revenus mensuels</li>
                  <li>• Restaurants connectés</li>
                </ul>
              </div>
            </div>
          </DocSection>

          <DocSection title="Gestion des restaurants" icon={Store} id="restaurants">
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              Gérez tous les restaurants inscrits sur la plateforme. Vous pouvez activer/désactiver
              un restaurant, voir ses détails et configurer son intégration WhatsApp.
            </p>
            <h4 className="font-medium text-sm mb-2">Actions disponibles :</h4>
            <ul className="text-sm text-muted-foreground space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5" />
                <span><strong>Activer/Désactiver</strong> - Suspendre temporairement un restaurant</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5" />
                <span><strong>Voir détails</strong> - Accéder aux informations complètes</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5" />
                <span><strong>Configurer WhatsApp</strong> - Ajouter les IDs WhatsApp Business API (PRO/ULTRA)</span>
              </li>
            </ul>
            <InfoBox type="warning">
              La désactivation d'un restaurant suspend toutes ses opérations mais ne supprime pas ses données.
            </InfoBox>
          </DocSection>

          <DocSection title="Gestion des abonnements" icon={CreditCard} id="subscriptions">
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              Gérez les abonnements Stripe des restaurants. Changez les statuts et les plans manuellement si nécessaire.
            </p>

            <h4 className="font-medium text-sm mb-3">Plans disponibles :</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <div className="p-3 bg-gray-500/10 border border-gray-500/20 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <Zap className="w-4 h-4 text-gray-400" />
                  <span className="font-medium text-sm">Basic</span>
                </div>
                <p className="text-xs text-muted-foreground">0€/mois - Fonctionnalités de base</p>
              </div>
              <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-yellow-400" />
                  <span className="font-medium text-sm">Pro</span>
                </div>
                <p className="text-xs text-muted-foreground">89€/mois - WhatsApp Business API</p>
              </div>
              <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl">
                <div className="flex items-center gap-2 mb-2">
                  <Crown className="w-4 h-4 text-purple-400" />
                  <span className="font-medium text-sm">Ultra</span>
                </div>
                <p className="text-xs text-muted-foreground">149€/mois - Toutes les fonctionnalités</p>
              </div>
            </div>

            <h4 className="font-medium text-sm mb-2">Statuts d'abonnement :</h4>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li><span className="text-emerald-400 font-medium">ACTIVE</span> - Abonnement payé et actif</li>
              <li><span className="text-blue-400 font-medium">TRIAL</span> - Période d'essai (7 jours)</li>
              <li><span className="text-yellow-400 font-medium">PENDING</span> - En attente de paiement</li>
              <li><span className="text-orange-400 font-medium">PAST_DUE</span> - Paiement en retard</li>
              <li><span className="text-red-400 font-medium">CANCELLED</span> - Abonnement annulé</li>
              <li><span className="text-gray-400 font-medium">EXPIRED</span> - Abonnement expiré</li>
            </ul>

            <InfoBox type="info">
              Les abonnements en PENDING pendant plus de 24h sont automatiquement rétrogradés vers BASIC TRIAL.
            </InfoBox>
          </DocSection>

          <DocSection title="Messagerie" icon={MessageCircle} id="messaging">
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              Communiquez avec les restaurants via le système de messagerie intégré. Répondez aux questions
              et fournissez du support technique.
            </p>
            <h4 className="font-medium text-sm mb-2">Fonctionnalités :</h4>
            <ul className="text-sm text-muted-foreground space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5" />
                <span>Messages texte et images</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5" />
                <span>Notifications en temps réel</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5" />
                <span>Fermeture des tickets résolus</span>
              </li>
            </ul>
            <InfoBox type="success">
              Les conversations fermées sont automatiquement supprimées après 7 jours.
            </InfoBox>
          </DocSection>

          <DocSection title="Configuration WhatsApp Business API" icon={Phone} id="whatsapp">
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              Configurez l'intégration WhatsApp Business API pour les restaurants PRO et ULTRA.
              Cette configuration permet aux restaurants de recevoir des commandes via WhatsApp.
            </p>
            <h4 className="font-medium text-sm mb-2">Prérequis :</h4>
            <ul className="text-sm text-muted-foreground space-y-2 mb-4">
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5" />
                <span>Compte WhatsApp Business approuvé</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5" />
                <span>Phone Number ID du numéro WhatsApp</span>
              </li>
              <li className="flex items-start gap-2">
                <ChevronRight className="w-4 h-4 text-primary mt-0.5" />
                <span>Business Account ID</span>
              </li>
            </ul>
            <h4 className="font-medium text-sm mb-2">Comment configurer :</h4>
            <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
              <li>Accédez aux détails du restaurant</li>
              <li>Vérifiez que le restaurant a un plan PRO ou ULTRA</li>
              <li>Entrez le Phone Number ID et Business Account ID</li>
              <li>Cliquez sur "Enregistrer la configuration"</li>
            </ol>
            <InfoBox type="warning">
              Ces identifiants sont sensibles. Ne les partagez jamais avec les restaurants directement.
            </InfoBox>
          </DocSection>

          <DocSection title="Revenus et statistiques" icon={Activity}>
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              L'onglet Revenus affiche les statistiques financières de la plateforme, incluant
              le partage 50/50 entre associés.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-muted/20 rounded-xl">
                <h4 className="font-medium text-sm mb-2">Métriques clés</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Revenu mensuel</li>
                  <li>• Revenu annuel estimé</li>
                  <li>• ARPU (par utilisateur)</li>
                  <li>• Répartition par plan</li>
                </ul>
              </div>
              <div className="p-4 bg-muted/20 rounded-xl">
                <h4 className="font-medium text-sm mb-2">Projections</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Mensuelle</li>
                  <li>• Trimestrielle</li>
                  <li>• Semestrielle</li>
                  <li>• Annuelle</li>
                </ul>
              </div>
            </div>
          </DocSection>

          <DocSection title="Contact support" icon={Mail}>
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              Pour toute question technique ou assistance, utilisez les canaux suivants :
            </p>
            <div className="space-y-3">
              <a href="mailto:support@orderbot.fr" className="flex items-center gap-3 p-3 bg-muted/20 rounded-xl hover:bg-muted/30 transition-colors">
                <Mail className="w-5 h-5 text-primary" />
                <div>
                  <p className="text-sm font-medium">Email</p>
                  <p className="text-xs text-muted-foreground">support@orderbot.fr</p>
                </div>
              </a>
              <a href="https://orderbot.fr" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 bg-muted/20 rounded-xl hover:bg-muted/30 transition-colors">
                <Globe className="w-5 h-5 text-primary" />
                <div>
                  <p className="text-sm font-medium">Site web</p>
                  <p className="text-xs text-muted-foreground">orderbot.fr</p>
                </div>
              </a>
            </div>
          </DocSection>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-6 border-t border-border/50 text-center">
          <p className="text-xs text-muted-foreground">
            OrderBot Admin Documentation v1.0 • Dernière mise à jour : Janvier 2026
          </p>
        </div>
      </main>
    </div>
  );
};

export default AdminDocumentationPage;

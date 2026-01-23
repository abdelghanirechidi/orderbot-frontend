import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Book,
  ChevronDown,
  ChevronRight,
  Smartphone,
  Settings,
  ShoppingCart,
  BarChart3,
  CreditCard,
  MessageCircle,
  Users,
  Bell,
  Globe,
  Shield,
  HelpCircle,
  ExternalLink,
  Search,
  CheckCircle,
  ArrowRight,
  Zap,
  Sparkles,
  Crown,
  Home,
  Menu,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { cn } from '../utils/cn';

// Quick action cards data - these link to app pages
const quickActions = [
  {
    id: 'dashboard',
    title: 'Tableau de bord',
    description: 'Gérer vos commandes',
    icon: ShoppingCart,
    color: 'from-orange-500 to-amber-500',
    href: '/app/dashboard',
  },
  {
    id: 'menu',
    title: 'Menu',
    description: 'Configurer vos produits',
    icon: Menu,
    color: 'from-blue-500 to-cyan-500',
    href: '/app/menu',
  },
  {
    id: 'stats',
    title: 'Statistiques',
    description: 'Analyser vos ventes',
    icon: BarChart3,
    color: 'from-emerald-500 to-green-500',
    href: '/app/stats',
  },
  {
    id: 'settings',
    title: 'Paramètres',
    description: 'Configurer votre compte',
    icon: Settings,
    color: 'from-gray-500 to-slate-500',
    href: '/app/settings',
  },
];

const sections = [
  {
    id: 'getting-started',
    title: 'Premiers pas',
    icon: Home,
    color: 'bg-blue-500/10 text-blue-500',
    content: [
      {
        title: 'Bienvenue sur OrderBot ! 👋',
        body: `OrderBot est votre assistant de gestion de commandes pour restaurants, snacks et pizzerias.

Avec OrderBot, vous pouvez :
• Recevoir des commandes automatiquement via WhatsApp
• Gérer votre menu en temps réel
• Suivre vos statistiques de vente
• Configurer vos options de livraison`,
      },
      {
        title: 'Démarrage rapide',
        type: 'steps',
        steps: [
          { text: 'Complétez votre profil restaurant', done: true },
          { text: 'Ajoutez vos catégories et produits', done: false },
          { text: 'Configurez vos options de livraison', done: false },
          { text: 'Activez WhatsApp (PRO/ULTRA)', done: false },
        ],
      },
    ],
  },
  {
    id: 'dashboard',
    title: 'Tableau de bord',
    icon: ShoppingCart,
    color: 'bg-orange-500/10 text-orange-500',
    content: [
      {
        title: 'Les statuts de commande',
        type: 'status-list',
        statuses: [
          { status: 'Nouvelle', color: 'bg-blue-500', desc: 'Commande reçue, en attente de validation' },
          { status: 'Acceptée', color: 'bg-emerald-500', desc: 'Commande validée, prête à préparer' },
          { status: 'En préparation', color: 'bg-yellow-500', desc: 'En cours de préparation en cuisine' },
          { status: 'Prête', color: 'bg-purple-500', desc: 'Terminée, en attente de livraison/retrait' },
          { status: 'En livraison', color: 'bg-cyan-500', desc: 'En cours de livraison au client' },
          { status: 'Livrée', color: 'bg-gray-500', desc: 'Commande terminée et livrée' },
        ],
      },
      {
        title: 'Gestion des commandes',
        body: `**Changer le statut** : Cliquez sur le bouton de statut pour faire avancer la commande.

**Voir les détails** : Cliquez sur une commande pour voir tous les détails.

**Imprimer le ticket** : Depuis les détails, vous pouvez imprimer un ticket.

**Annuler** : Utilisez le bouton d'annulation et indiquez la raison.`,
      },
      {
        title: 'Commande manuelle',
        body: `Créez des commandes pour les appels téléphoniques ou sur place :

1. Cliquez sur "Nouvelle commande"
2. Sélectionnez les articles du menu
3. Ajoutez les informations client
4. Choisissez le type (livraison, retrait, sur place)
5. Validez la commande`,
      },
    ],
  },
  {
    id: 'menu',
    title: 'Gestion du menu',
    icon: Menu,
    color: 'bg-blue-500/10 text-blue-500',
    content: [
      {
        title: 'Catégories',
        body: `Organisez votre menu en catégories (Pizzas, Burgers, Boissons...).

**Ajouter une catégorie** :
1. Cliquez sur "Ajouter une catégorie"
2. Entrez le nom
3. Définissez l'ordre d'affichage

**Réorganiser** : Glissez-déposez les catégories pour changer leur ordre.`,
      },
      {
        title: 'Articles du menu',
        body: `**Ajouter un article** :
1. Sélectionnez une catégorie
2. Cliquez sur "Ajouter un article"
3. Remplissez : nom, description, prix
4. Ajoutez une image (optionnel)

**Disponibilité** : Activez/désactivez un article avec le toggle.`,
      },
      {
        title: 'Produits composables',
        type: 'tip',
        body: `Pour les produits personnalisables (kebabs, pizzas...) :

• Activez "Produit composable"
• Ajoutez les groupes d'options (Ingrédients, Sauces...)
• Définissez les options avec leurs suppléments de prix`,
      },
    ],
  },
  {
    id: 'whatsapp',
    title: 'WhatsApp Business',
    icon: MessageCircle,
    color: 'bg-green-500/10 text-green-500',
    content: [
      {
        title: 'Configuration (PRO/ULTRA)',
        type: 'warning',
        body: `La configuration WhatsApp Business API est effectuée par notre équipe technique.

Contactez le support pour activer WhatsApp sur votre compte.`,
      },
      {
        title: 'Comment ça marche ?',
        type: 'flow',
        steps: [
          'Le client envoie "bonjour" sur WhatsApp',
          'Le chatbot affiche votre menu',
          'Le client sélectionne ses articles',
          'Il confirme et paie (si activé)',
          'La commande apparaît sur votre dashboard !',
        ],
      },
      {
        title: 'Commandes du chatbot',
        type: 'commands',
        commands: [
          { cmd: 'menu', desc: 'Afficher le menu complet' },
          { cmd: 'panier', desc: 'Voir le panier actuel' },
          { cmd: 'annuler', desc: 'Annuler et recommencer' },
          { cmd: 'aide', desc: 'Afficher l\'aide' },
        ],
      },
    ],
  },
  {
    id: 'stats',
    title: 'Statistiques',
    icon: BarChart3,
    color: 'bg-emerald-500/10 text-emerald-500',
    content: [
      {
        title: 'Métriques clés',
        type: 'metrics',
        metrics: [
          { label: 'Chiffre d\'affaires', desc: 'Total des ventes sur la période' },
          { label: 'Commandes', desc: 'Nombre de commandes reçues' },
          { label: 'Panier moyen', desc: 'Montant moyen par commande' },
          { label: 'Produits populaires', desc: 'Vos best-sellers' },
        ],
      },
      {
        title: 'Filtres et périodes',
        body: `Analysez vos données par période :

• Aujourd'hui
• Cette semaine
• Ce mois
• Période personnalisée

Les graphiques s'adaptent automatiquement.`,
      },
    ],
  },
  {
    id: 'subscription',
    title: 'Abonnements',
    icon: CreditCard,
    color: 'bg-purple-500/10 text-purple-500',
    content: [
      {
        title: 'Nos forfaits',
        type: 'plans',
        plans: [
          {
            name: 'Basique',
            price: '0€',
            icon: Zap,
            color: 'text-gray-400',
            features: ['Commandes manuelles', 'Gestion du menu', 'Tableau de bord', 'Historique'],
          },
          {
            name: 'Pro',
            price: '89€',
            icon: Sparkles,
            color: 'text-yellow-500',
            recommended: true,
            features: ['Tout du Basique', 'Commandes WhatsApp', 'Chatbot personnalisé', 'Stats avancées'],
          },
          {
            name: 'Ultra',
            price: '149€',
            icon: Crown,
            color: 'text-purple-500',
            features: ['Tout du Pro', 'Support dédié 7j/7', 'Configuration sur mesure', 'Formation'],
          },
        ],
      },
      {
        title: 'Gestion de l\'abonnement',
        body: `Dans Paramètres > Abonnement :

• **Changer de plan** - Upgrade ou downgrade
• **Gérer le paiement** - Modifier la carte
• **Voir les factures** - Historique des paiements
• **Annuler** - Résilier l'abonnement`,
      },
    ],
  },
  {
    id: 'settings',
    title: 'Paramètres',
    icon: Settings,
    color: 'bg-gray-500/10 text-gray-500',
    content: [
      {
        title: 'Informations restaurant',
        body: `Configurez les informations de base :

• Nom du restaurant
• Téléphone
• Numéro WhatsApp
• Adresse
• Email de contact`,
      },
      {
        title: 'Options de livraison',
        body: `**Livraison à domicile**
• Rayon de livraison (km)
• Frais de livraison
• Commande minimum

**Click & Collect**
• Temps de préparation estimé

**Sur place**
• Activer/désactiver`,
      },
      {
        title: 'Notifications',
        body: `Configurez les alertes :

• **Son** - Notification sonore pour les nouvelles commandes
• **Navigateur** - Notifications push
• **Test** - Tester les notifications`,
      },
    ],
  },
  {
    id: 'account',
    title: 'Compte',
    icon: Users,
    color: 'bg-indigo-500/10 text-indigo-500',
    content: [
      {
        title: 'Vérification email',
        body: `Pour sécuriser votre compte :

1. Allez dans Paramètres > Vérification
2. Cliquez sur "Envoyer un code"
3. Entrez le code reçu par email
4. Votre compte est vérifié !`,
      },
      {
        title: 'Suppression du compte',
        type: 'danger',
        body: `Pour supprimer définitivement votre compte :

1. Paramètres > Zone de danger
2. Cliquez sur "Supprimer mon compte"
3. Confirmez avec "SUPPRIMER MON COMPTE"
4. Entrez votre mot de passe

⚠️ Cette action est irréversible.`,
      },
    ],
  },
];

// Content renderers
const ContentRenderer = ({ item }) => {
  if (item.type === 'steps') {
    return (
      <div className="space-y-2">
        <h4 className="font-medium text-sm mb-3">{item.title}</h4>
        {item.steps.map((step, idx) => (
          <div key={idx} className="flex items-center gap-3 p-2 rounded-lg bg-muted/30">
            <div className={cn(
              'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold',
              step.done ? 'bg-emerald-500/20 text-emerald-500' : 'bg-muted text-muted-foreground'
            )}>
              {step.done ? <CheckCircle className="w-4 h-4" /> : idx + 1}
            </div>
            <span className={cn('text-sm', step.done && 'line-through text-muted-foreground')}>{step.text}</span>
          </div>
        ))}
      </div>
    );
  }

  if (item.type === 'status-list') {
    return (
      <div className="space-y-2">
        <h4 className="font-medium text-sm mb-3">{item.title}</h4>
        <div className="grid gap-2">
          {item.statuses.map((s, idx) => (
            <div key={idx} className="flex items-center gap-3 p-2 rounded-lg bg-muted/30">
              <div className={cn('w-3 h-3 rounded-full', s.color)} />
              <span className="font-medium text-sm min-w-[100px]">{s.status}</span>
              <span className="text-xs text-muted-foreground">{s.desc}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (item.type === 'tip') {
    return (
      <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
        <div className="flex items-center gap-2 text-blue-500 mb-2">
          <Info className="w-4 h-4" />
          <h4 className="font-medium text-sm">{item.title}</h4>
        </div>
        <p className="text-sm text-muted-foreground whitespace-pre-line">{item.body}</p>
      </div>
    );
  }

  if (item.type === 'warning') {
    return (
      <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">
        <div className="flex items-center gap-2 text-yellow-500 mb-2">
          <AlertTriangle className="w-4 h-4" />
          <h4 className="font-medium text-sm">{item.title}</h4>
        </div>
        <p className="text-sm text-muted-foreground whitespace-pre-line">{item.body}</p>
      </div>
    );
  }

  if (item.type === 'danger') {
    return (
      <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4">
        <div className="flex items-center gap-2 text-red-500 mb-2">
          <AlertTriangle className="w-4 h-4" />
          <h4 className="font-medium text-sm">{item.title}</h4>
        </div>
        <p className="text-sm text-muted-foreground whitespace-pre-line">{item.body}</p>
      </div>
    );
  }

  if (item.type === 'flow') {
    return (
      <div className="space-y-2">
        <h4 className="font-medium text-sm mb-3">{item.title}</h4>
        <div className="space-y-2">
          {item.steps.map((step, idx) => (
            <div key={idx} className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold">
                {idx + 1}
              </div>
              <span className="text-sm">{step}</span>
              {idx < item.steps.length - 1 && <ArrowRight className="w-4 h-4 text-muted-foreground ml-auto" />}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (item.type === 'commands') {
    return (
      <div className="space-y-2">
        <h4 className="font-medium text-sm mb-3">{item.title}</h4>
        <div className="grid grid-cols-2 gap-2">
          {item.commands.map((c, idx) => (
            <div key={idx} className="p-3 rounded-lg bg-muted/30">
              <code className="text-xs font-mono text-primary bg-primary/10 px-2 py-0.5 rounded">{c.cmd}</code>
              <p className="text-xs text-muted-foreground mt-1">{c.desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (item.type === 'metrics') {
    return (
      <div className="space-y-2">
        <h4 className="font-medium text-sm mb-3">{item.title}</h4>
        <div className="grid grid-cols-2 gap-2">
          {item.metrics.map((m, idx) => (
            <div key={idx} className="p-3 rounded-lg bg-muted/30">
              <p className="font-medium text-sm">{m.label}</p>
              <p className="text-xs text-muted-foreground">{m.desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (item.type === 'plans') {
    return (
      <div className="space-y-2">
        <h4 className="font-medium text-sm mb-3">{item.title}</h4>
        <div className="grid gap-3">
          {item.plans.map((plan, idx) => {
            const Icon = plan.icon;
            return (
              <div key={idx} className={cn(
                'p-4 rounded-xl border',
                plan.recommended ? 'border-primary bg-primary/5' : 'border-border bg-muted/30'
              )}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Icon className={cn('w-5 h-5', plan.color)} />
                    <span className="font-semibold">{plan.name}</span>
                    {plan.recommended && (
                      <span className="text-[10px] bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                        Recommandé
                      </span>
                    )}
                  </div>
                  <span className="font-bold text-lg">{plan.price}<span className="text-xs text-muted-foreground">/mois</span></span>
                </div>
                <ul className="grid grid-cols-2 gap-1">
                  {plan.features.map((f, i) => (
                    <li key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CheckCircle className="w-3 h-3 text-emerald-500" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Default text content
  return (
    <div>
      <h4 className="font-medium text-sm mb-2">{item.title}</h4>
      <div className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">
        {item.body.split(/(\*\*.*?\*\*)/).map((part, i) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={i} className="text-foreground font-medium">
                {part.slice(2, -2)}
              </strong>
            );
          }
          return part;
        })}
      </div>
    </div>
  );
};

const DocumentationPage = () => {
  const navigate = useNavigate();
  const [expandedSections, setExpandedSections] = useState(['getting-started']);
  const [searchQuery, setSearchQuery] = useState('');

  const toggleSection = (sectionId) => {
    setExpandedSections((prev) =>
      prev.includes(sectionId)
        ? prev.filter((id) => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const filteredSections = sections.filter((section) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      section.title.toLowerCase().includes(query) ||
      section.content.some(
        (item) =>
          item.title?.toLowerCase().includes(query) ||
          item.body?.toLowerCase().includes(query)
      )
    );
  });

  return (
    <div className="pb-20 lg:pb-0 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6 sm:mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 sm:p-2.5 rounded-xl bg-primary/10">
            <Book className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">Documentation</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Guide complet pour utiliser OrderBot
            </p>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
        <input
          type="text"
          placeholder="Rechercher dans la documentation..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 sm:py-3 bg-muted/30 border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50"
        />
      </div>

      {/* Quick actions - navigate to app pages */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 mb-6 sm:mb-8">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              onClick={() => navigate(action.href)}
              className="group p-3 sm:p-4 rounded-xl bg-card border border-border hover:border-primary/50 transition-all hover:shadow-lg"
            >
              <div className={cn('w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-br flex items-center justify-center mb-2 sm:mb-3 group-hover:scale-110 transition-transform', action.color)}>
                <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </div>
              <p className="font-medium text-xs sm:text-sm">{action.title}</p>
              <p className="text-[10px] sm:text-xs text-muted-foreground">{action.description}</p>
            </button>
          );
        })}
      </div>

      {/* Sections */}
      <div className="space-y-3 sm:space-y-4">
        {filteredSections.map((section) => {
          const Icon = section.icon;
          const isExpanded = expandedSections.includes(section.id);

          return (
            <div key={section.id} id={section.id} className="border border-border/50 rounded-xl overflow-hidden bg-card">
              <button
                onClick={() => toggleSection(section.id)}
                className="w-full flex items-center justify-between p-3 sm:p-4 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-2 sm:gap-3">
                  <div className={cn('p-1.5 sm:p-2 rounded-lg', section.color)}>
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <span className="font-semibold text-sm sm:text-base">{section.title}</span>
                </div>
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
                ) : (
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
                )}
              </button>

              {isExpanded && (
                <div className="p-3 sm:p-4 pt-0 space-y-4 animate-in slide-in-from-top-2">
                  {section.content.map((item, idx) => (
                    <ContentRenderer key={idx} item={item} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Help footer */}
      <div className="mt-6 sm:mt-8 p-4 sm:p-6 rounded-xl bg-gradient-to-br from-primary/10 to-orange-500/10 border border-primary/20">
        <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
            <HelpCircle className="w-6 h-6 sm:w-7 sm:h-7 text-primary" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold mb-1">Besoin d'aide ?</h3>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Notre équipe support est là pour vous aider avec toutes vos questions.
            </p>
          </div>
          <button
            onClick={() => navigate('/app/messaging')}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Contacter le support
          </button>
        </div>
      </div>

      {/* Version footer */}
      <div className="mt-6 text-center">
        <p className="text-xs text-muted-foreground">
          OrderBot Documentation v1.0 • Dernière mise à jour : Janvier 2026
        </p>
      </div>
    </div>
  );
};

export default DocumentationPage;

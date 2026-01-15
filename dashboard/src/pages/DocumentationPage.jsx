import { useState } from 'react';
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
} from 'lucide-react';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { cn } from '../utils/cn';

const sections = [
  {
    id: 'getting-started',
    title: 'Premiers pas',
    icon: Book,
    content: [
      {
        title: 'Bienvenue sur OrderBot',
        body: `OrderBot est une solution complète de gestion de commandes pour restaurants, snacks et pizzerias.

L'application vous permet de :
• Recevoir des commandes automatiquement via WhatsApp (PRO/ULTRA)
• Gérer votre menu en temps réel
• Suivre vos statistiques de vente
• Configurer vos options de livraison et retrait`,
      },
      {
        title: 'Configuration initiale',
        body: `1. **Créez votre compte** sur la page d'inscription
2. **Choisissez votre forfait** (Basique, Pro ou Ultra)
3. **Complétez les informations** de votre restaurant dans Paramètres
4. **Ajoutez votre menu** avec vos catégories et produits
5. **Configurez WhatsApp** (PRO/ULTRA) pour recevoir les commandes automatiquement`,
      },
    ],
  },
  {
    id: 'dashboard',
    title: 'Tableau de bord',
    icon: ShoppingCart,
    content: [
      {
        title: 'Vue d\'ensemble',
        body: `Le tableau de bord affiche toutes vos commandes en cours. Les commandes sont organisées par statut :

• **Nouvelle** - Commande juste reçue, en attente de validation
• **Acceptée** - Commande validée, prête à être préparée
• **En préparation** - Commande en cours de préparation en cuisine
• **Prête** - Commande terminée, en attente de livraison/retrait
• **En livraison** - Commande en cours de livraison
• **Livrée** - Commande terminée et livrée au client`,
      },
      {
        title: 'Gestion des commandes',
        body: `**Changer le statut :** Cliquez sur le bouton de statut pour faire avancer la commande.

**Voir les détails :** Cliquez sur une commande pour voir tous les détails (articles, client, adresse).

**Imprimer le ticket :** Depuis les détails, vous pouvez imprimer un ticket de commande.

**Annuler une commande :** Utilisez le bouton d'annulation et indiquez la raison.`,
      },
      {
        title: 'Créer une commande manuelle',
        body: `Vous pouvez créer des commandes manuellement (téléphone, sur place) :

1. Cliquez sur "Nouvelle commande"
2. Sélectionnez les articles du menu
3. Ajoutez les informations client (optionnel)
4. Choisissez le type (livraison, retrait, sur place)
5. Validez la commande`,
      },
    ],
  },
  {
    id: 'menu',
    title: 'Gestion du menu',
    icon: Settings,
    content: [
      {
        title: 'Catégories',
        body: `Organisez votre menu en catégories (Pizzas, Burgers, Boissons, etc.).

**Ajouter une catégorie :**
1. Cliquez sur "Ajouter une catégorie"
2. Entrez le nom de la catégorie
3. Définissez l'ordre d'affichage

**Réorganiser :** Glissez-déposez les catégories pour changer leur ordre.`,
      },
      {
        title: 'Articles du menu',
        body: `**Ajouter un article :**
1. Sélectionnez une catégorie
2. Cliquez sur "Ajouter un article"
3. Remplissez : nom, description, prix
4. Ajoutez une image (optionnel)
5. Configurez les options de personnalisation si nécessaire

**Disponibilité :** Activez/désactivez rapidement un article avec le toggle.

**Modifier/Supprimer :** Utilisez les boutons sur chaque carte d'article.`,
      },
      {
        title: 'Produits composables',
        body: `Pour les produits personnalisables (kebabs, sandwichs, pizzas) :

1. Activez "Produit composable" lors de la création
2. Ajoutez les groupes d'options (Ingrédients, Sauces, etc.)
3. Définissez les options disponibles avec leurs suppléments de prix
4. Configurez les sélections min/max pour chaque groupe`,
      },
    ],
  },
  {
    id: 'whatsapp',
    title: 'WhatsApp Business',
    icon: MessageCircle,
    content: [
      {
        title: 'Configuration (PRO/ULTRA)',
        body: `Pour activer les commandes WhatsApp automatiques :

1. Créez un compte Meta Business Suite
2. Configurez WhatsApp Business API
3. Récupérez vos identifiants :
   • Phone Number ID
   • Access Token
   • Verify Token
4. Entrez ces informations dans Paramètres > WhatsApp Business API`,
      },
      {
        title: 'Fonctionnement du chatbot',
        body: `Le chatbot WhatsApp guide vos clients :

1. **Accueil** - Message de bienvenue avec le menu
2. **Sélection** - Le client choisit ses articles
3. **Personnalisation** - Options pour les produits composables
4. **Panier** - Récapitulatif et modification possible
5. **Informations** - Collecte nom, adresse, téléphone
6. **Confirmation** - Validation finale de la commande

La commande apparaît instantanément sur votre dashboard !`,
      },
      {
        title: 'Commandes globales',
        body: `Les clients peuvent utiliser ces commandes à tout moment :

• **"menu"** - Afficher le menu complet
• **"panier"** - Voir le panier actuel
• **"annuler"** - Annuler et recommencer
• **"aide"** - Afficher l'aide`,
      },
    ],
  },
  {
    id: 'stats',
    title: 'Statistiques',
    icon: BarChart3,
    content: [
      {
        title: 'Vue d\'ensemble',
        body: `La page Statistiques affiche vos performances :

• **Chiffre d'affaires** - Total des ventes sur la période
• **Nombre de commandes** - Volume de commandes
• **Panier moyen** - Montant moyen par commande
• **Taux de conversion** - Commandes livrées vs totales`,
      },
      {
        title: 'Filtres et périodes',
        body: `Analysez vos données par période :

• Aujourd'hui
• Cette semaine
• Ce mois
• Période personnalisée

Les graphiques s'adaptent automatiquement à la période sélectionnée.`,
      },
      {
        title: 'Produits populaires',
        body: `Identifiez vos best-sellers :

• Top des articles les plus commandés
• Chiffre d'affaires par catégorie
• Heures de pointe
• Jours les plus actifs`,
      },
    ],
  },
  {
    id: 'subscription',
    title: 'Abonnements',
    icon: CreditCard,
    content: [
      {
        title: 'Forfaits disponibles',
        body: `**Basique (39€/mois)**
• Commandes manuelles
• Gestion du menu
• Tableau de bord simple
• Historique des commandes

**Pro (89€/mois)** ⭐ Recommandé
• Tout du plan Basique
• Commandes WhatsApp automatiques
• Chatbot personnalisé
• Statistiques avancées
• Notifications temps réel

**Ultra (179€/mois)**
• Tout du plan Pro
• Support dédié 7j/7
• Configuration sur mesure
• Formation personnalisée`,
      },
      {
        title: 'Gestion de l\'abonnement',
        body: `Dans Paramètres > Abonnement :

• **Changer de plan** - Upgrade ou downgrade à tout moment
• **Gérer le paiement** - Modifier la carte bancaire
• **Voir les factures** - Historique des paiements
• **Annuler** - Résilier l'abonnement`,
      },
    ],
  },
  {
    id: 'settings',
    title: 'Paramètres',
    icon: Settings,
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
• Temps estimé

**Click & Collect**
• Temps de préparation estimé

**Sur place**
• Activer/désactiver`,
      },
      {
        title: 'Notifications',
        body: `Configurez les alertes :

• **Son** - Notification sonore pour les nouvelles commandes
• **Navigateur** - Notifications push du navigateur
• **Test** - Tester les notifications`,
      },
    ],
  },
  {
    id: 'account',
    title: 'Compte',
    icon: Users,
    content: [
      {
        title: 'Vérification email',
        body: `Pour sécuriser votre compte :

1. Allez dans Paramètres > Vérification du compte
2. Cliquez sur "Envoyer un code de vérification"
3. Entrez le code reçu par email
4. Votre compte est vérifié !

Note : Si vous changez d'email, vous devrez le re-vérifier.`,
      },
      {
        title: 'Langue',
        body: `Changez la langue de l'interface :

• Français
• English
• العربية
• हिन्दी
• 中文

La langue est sauvegardée sur votre compte.`,
      },
      {
        title: 'Suppression du compte',
        body: `Pour supprimer définitivement votre compte :

1. Allez dans Paramètres > Zone de danger
2. Cliquez sur "Supprimer mon compte"
3. Tapez "SUPPRIMER MON COMPTE" pour confirmer
4. Entrez votre mot de passe
5. Confirmez la suppression

⚠️ Cette action est irréversible. Toutes vos données seront supprimées.`,
      },
    ],
  },
  {
    id: 'support',
    title: 'Support',
    icon: HelpCircle,
    content: [
      {
        title: 'Contact',
        body: `Besoin d'aide ? Contactez-nous :

📧 **Email** : support@orderbot.app
📞 **Téléphone** : +33 1 23 45 67 89 (Ultra uniquement)

Temps de réponse :
• Basique : 48h
• Pro : 24h
• Ultra : 4h`,
      },
      {
        title: 'FAQ',
        body: `**Q: Comment modifier une commande en cours ?**
R: Cliquez sur la commande puis utilisez les options de modification.

**Q: Les clients peuvent-ils annuler une commande ?**
R: Oui, via WhatsApp avec la commande "annuler".

**Q: Comment récupérer mon mot de passe ?**
R: Utilisez le lien "Mot de passe oublié" sur la page de connexion.

**Q: Puis-je avoir plusieurs restaurants ?**
R: Contactez le support pour les offres multi-établissements.`,
      },
    ],
  },
];

const DocumentationPage = () => {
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
          item.title.toLowerCase().includes(query) ||
          item.body.toLowerCase().includes(query)
      )
    );
  });

  return (
    <div className="pb-20 lg:pb-0 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2.5 rounded-xl bg-primary/10">
            <Book className="w-6 h-6 text-primary" />
          </div>
          <h1 className="text-2xl font-bold">Documentation</h1>
        </div>
        <p className="text-muted-foreground">
          Guide complet pour utiliser OrderBot et gérer votre restaurant efficacement.
        </p>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Rechercher dans la documentation..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 h-12"
        />
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {sections.slice(0, 4).map((section) => {
          const Icon = section.icon;
          return (
            <button
              key={section.id}
              onClick={() => {
                setExpandedSections([section.id]);
                document.getElementById(section.id)?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-card border border-border hover:border-primary/50 transition-colors"
            >
              <Icon className="w-5 h-5 text-primary" />
              <span className="text-sm font-medium">{section.title}</span>
            </button>
          );
        })}
      </div>

      {/* Sections */}
      <div className="space-y-4">
        {filteredSections.map((section) => {
          const Icon = section.icon;
          const isExpanded = expandedSections.includes(section.id);

          return (
            <Card key={section.id} id={section.id}>
              <button
                onClick={() => toggleSection(section.id)}
                className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors rounded-t-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <span className="font-semibold text-lg">{section.title}</span>
                </div>
                {isExpanded ? (
                  <ChevronDown className="w-5 h-5 text-muted-foreground" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-muted-foreground" />
                )}
              </button>

              {isExpanded && (
                <CardContent className="pt-0 pb-6">
                  <div className="space-y-6 pl-12">
                    {section.content.map((item, idx) => (
                      <div key={idx}>
                        <h3 className="font-semibold text-base mb-2">{item.title}</h3>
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
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {/* Help footer */}
      <div className="mt-8 p-6 rounded-xl bg-primary/5 border border-primary/20 text-center">
        <HelpCircle className="w-8 h-8 text-primary mx-auto mb-3" />
        <h3 className="font-semibold mb-2">Besoin d'aide supplémentaire ?</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Notre équipe support est là pour vous aider.
        </p>
        <a
          href="mailto:support@orderbot.app"
          className="inline-flex items-center gap-2 text-primary hover:underline"
        >
          Contacter le support
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
};

export default DocumentationPage;

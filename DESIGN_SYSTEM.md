# 🎨 Dashboard Design System Premium

Système de design cohérent et moderne pour toutes les pages du dashboard OrderBot.

## 📁 Architecture

```
dashboard/
├── src/
│   ├── styles/
│   │   └── Dashboard.css          # ⭐ Système global (1000+ lignes)
│   ├── pages/
│   │   ├── DashboardPage.css      # Styles page commandes
│   │   ├── MenuWebview.css        # ✅ Déjà redesigné
│   │   └── admin/
│   │       └── AdminDashboard.css # ✅ Déjà redesigné
```

---

## 🎯 Philosophie de design

### ✨ Glassmorphism Premium
- `backdrop-filter: blur(20-24px)` partout
- Borders transparents subtils (`rgba(255, 255, 255, 0.08)`)
- Shadows élaborés pour profondeur et élévation

### 🎭 Animations fluides
- Transitions `cubic-bezier(0.4, 0, 0.2, 1)`
- Stagger animations pour listes
- CSS-only (pas de JS) pour performance 60fps

### 🎨 Palette cohérente
- **Primary**: Orange `#f97316` (actions principales)
- **Dark theme**: Backgrounds noirs avec profondeur
- **Statuts**: Couleurs distinctives par état

### 📱 Responsive mobile-first
- Breakpoints: `640px`, `768px`, `1024px`
- Utility classes: `.hide-mobile`, `.show-mobile`
- Padding/gaps adaptatifs

---

## 🧩 Composants globaux

### 1. Cartes (Cards)

```css
.card-dashboard {
  /* Carte premium de base */
  background: var(--dashboard-bg-card);
  border: 1px solid var(--dashboard-border);
  border-radius: var(--dashboard-radius-xl);
  box-shadow: var(--dashboard-shadow-md);
}

.card-dashboard-glass {
  /* Carte avec effet verre */
  background: var(--dashboard-bg-glass);
  backdrop-filter: blur(20px);
}

.card-dashboard-elevated {
  /* Carte surélevée */
  background: var(--dashboard-bg-elevated);
  box-shadow: var(--dashboard-shadow-lg);
}
```

**Effets hover automatiques:**
- Border gradient reveal
- Lift avec `translateY(-2px)`
- Shadow intensifiée

### 2. Boutons (Buttons)

```css
.btn-dashboard {
  /* Bouton de base */
}

.btn-primary {
  /* Bouton action principale - gradient orange */
  background: linear-gradient(135deg, #f97316, #ea580c);
}

.btn-secondary {
  /* Bouton secondaire */
  background: var(--dashboard-bg-elevated);
}

.btn-ghost {
  /* Bouton transparent */
  background: transparent;
}

.btn-success {
  /* Bouton succès - vert */
}

.btn-danger {
  /* Bouton danger - rouge */
}
```

**Tailles:**
- `.btn-sm` - Small
- `.btn-dashboard` - Normal (défaut)
- `.btn-lg` - Large

**Effet shine animé automatique** sur hover

### 3. Badges de statut

```css
.status-badge {
  /* Badge avec pulse animation */
}

/* Variantes par statut commande */
.status-new        /* Bleu - Nouvelles */
.status-preparing  /* Orange - En préparation */
.status-ready      /* Vert - Prêtes */
.status-delivering /* Violet - Livraison */
.status-delivered  /* Vert foncé - Livrées */
.status-cancelled  /* Rouge - Annulées */
```

Chaque badge a un **pulse animé** avec `::before`

### 4. Inputs & Forms

```css
.input-dashboard {
  /* Input stylisé premium */
}

.input-group {
  /* Groupe avec icône */
}

.input-icon {
  /* Icône dans input */
}

.label-dashboard {
  /* Label formulaire */
}

.form-error {
  /* Message d'erreur */
}
```

**Focus states:**
- Border primary
- Glow shadow
- Background change

### 5. Modaux (Modals)

```css
.modal-overlay {
  /* Overlay avec blur */
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(12px);
}

.modal-content {
  /* Contenu modal */
}

.modal-header {
  /* Header glassmorphe */
}

.modal-body {
  /* Corps modal */
}

.modal-footer {
  /* Footer avec actions */
}
```

**Animations:**
- Fade in pour overlay
- Slide up + scale pour content

---

## 🎨 Variables CSS (Design Tokens)

### Couleurs

```css
/* Primary */
--dashboard-primary: #f97316;
--dashboard-primary-dark: #ea580c;
--dashboard-primary-light: #fb923c;
--dashboard-primary-glow: rgba(249, 115, 22, 0.15);

/* Backgrounds */
--dashboard-bg-dark: #09090b;
--dashboard-bg-card: #18181b;
--dashboard-bg-elevated: #27272a;
--dashboard-bg-hover: #3f3f46;
--dashboard-bg-glass: rgba(255, 255, 255, 0.03);

/* Text */
--dashboard-text-primary: #fafafa;
--dashboard-text-secondary: #a1a1aa;
--dashboard-text-muted: #71717a;

/* Borders */
--dashboard-border: rgba(255, 255, 255, 0.08);
--dashboard-border-strong: rgba(255, 255, 255, 0.12);

/* Status Colors */
--dashboard-success: #22c55e;
--dashboard-warning: #eab308;
--dashboard-error: #ef4444;
--dashboard-info: #3b82f6;
```

### Spacing

```css
--dashboard-spacing-xs: 0.25rem;   /* 4px */
--dashboard-spacing-sm: 0.5rem;    /* 8px */
--dashboard-spacing-md: 1rem;      /* 16px */
--dashboard-spacing-lg: 1.5rem;    /* 24px */
--dashboard-spacing-xl: 2rem;      /* 32px */
--dashboard-spacing-2xl: 3rem;     /* 48px */
```

### Border Radius

```css
--dashboard-radius-sm: 8px;
--dashboard-radius-md: 12px;
--dashboard-radius-lg: 16px;
--dashboard-radius-xl: 20px;
--dashboard-radius-2xl: 24px;
```

### Transitions

```css
--dashboard-transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1);
--dashboard-transition-base: 250ms cubic-bezier(0.4, 0, 0.2, 1);
--dashboard-transition-slow: 400ms cubic-bezier(0.4, 0, 0.2, 1);
```

---

## 🎭 Animations

### Keyframes disponibles

```css
@keyframes fadeIn { /* Apparition douce */ }
@keyframes fadeInUp { /* Apparition avec slide up */ }
@keyframes slideInRight { /* Slide depuis droite */ }
@keyframes slideInLeft { /* Slide depuis gauche */ }
@keyframes scaleIn { /* Zoom in */ }
@keyframes spin { /* Rotation continue */ }
@keyframes pulse { /* Pulsation */ }
@keyframes ping { /* Ping radar */ }
```

### Classes utilitaires

```css
.animate-fade-in          /* fadeIn 0.4s */
.animate-fade-in-up       /* fadeInUp 0.6s */
.animate-slide-in-right   /* slideInRight 0.4s */
.animate-slide-in-left    /* slideInLeft 0.4s */
.animate-scale-in         /* scaleIn 0.3s */
```

### Stagger animations

```css
.stagger-item:nth-child(1) { animation-delay: 0.05s; }
.stagger-item:nth-child(2) { animation-delay: 0.1s; }
.stagger-item:nth-child(3) { animation-delay: 0.15s; }
/* ... jusqu'à 6 */
```

---

## 📏 Typographie

### Familles de polices

```css
/* Headings & Display */
font-family: 'Outfit', sans-serif;
font-weight: 700-900;
letter-spacing: -0.03em;

/* Body & Content */
font-family: 'Inter', sans-serif;
font-weight: 400-700;
```

### Classes de titres

```css
.heading-display  /* 2-3.5rem, poids 900, gradient */
.heading-xl       /* 1.75-2.5rem, poids 800 */
.heading-lg       /* 1.5-2rem, poids 700 */
.heading-md       /* 1.25-1.5rem, poids 600 */
.heading-sm       /* 1.125rem, poids 600 */
```

### Effets texte

```css
.text-gradient {
  /* Gradient orange sur texte */
  background: linear-gradient(135deg, #f97316, #fb923c);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
```

---

## 🔧 Utilities

### Layout

```css
.dashboard-page { /* Container page complet */ }
.dashboard-container { /* Container avec max-width */ }
```

### Effets de verre

```css
.glass-effect { /* Blur 20px */ }
.glass-effect-strong { /* Blur 24px */ }
```

### Texte

```css
.text-muted      /* Couleur mutée */
.text-secondary  /* Couleur secondaire */
.truncate        /* Tronque avec ... */
.line-clamp-2    /* Limite à 2 lignes */
.line-clamp-3    /* Limite à 3 lignes */
```

### Grid system

```css
.grid-dashboard { /* Grid de base */ }
.grid-cols-2    /* 2 colonnes */
.grid-cols-3    /* 3 colonnes */
.grid-cols-4    /* 4 colonnes */
```

### Responsive

```css
.hide-mobile   /* Masqué sur mobile */
.show-mobile   /* Affiché sur mobile uniquement */
.hide-tablet   /* Masqué sur tablette */
.show-tablet   /* Affiché sur tablette uniquement */
```

### Scrollbar

```css
.scrollbar-custom { /* Scrollbar stylisé */ }
.scrollbar-thin   /* Scrollbar fin */
```

---

## 📦 Pages redesignées

### ✅ Complètes

1. **MenuWebview.css** (1524 lignes)
   - Design e-commerce premium
   - Outfit + Inter typographie
   - Recherche améliorée avec animations
   - Catégories avec gradients
   - Cards produits avec hover zoom

2. **AdminDashboard.css** (1500+ lignes)
   - Interface admin premium
   - Rouge primary (#ef4444)
   - Header glassmorphe animé
   - Stat cards avec stagger animations
   - Tabs avec gradients

3. **Dashboard.css** (1000+ lignes)
   - Système global réutilisable
   - Tous les composants de base
   - Variables CSS complètes
   - Animations optimisées

4. **DashboardPage.css** (500+ lignes)
   - Status cards interactifs
   - Command bar glassmorphe
   - Floating elements
   - Pagination premium

### 🔄 À migrer (CSS existe, JSX à updater)

- **DashboardPage.jsx** - Remplacer Tailwind par classes CSS

### 📋 À créer

Les pages suivantes ont besoin de leur CSS dédié:
- MenuPage.css
- StatsPage.css
- SettingsPage.css
- LoginPage.css
- StockPage.css
- ProfilePage.css
- MessagingPage.css
- CookModePage.css
- DocumentationPage.css
- etc.

---

## 🚀 Guide de migration

### Étape 1: Créer le fichier CSS

```css
/* src/pages/MaPage.css */
@import '../styles/Dashboard.css';

/* Styles spécifiques à la page */
.ma-page-specific-class {
  /* ... */
}
```

### Étape 2: Importer dans le JSX

```jsx
import './MaPage.css';
```

### Étape 3: Remplacer les classes

**Avant (Tailwind):**
```jsx
<div className="bg-card/50 border border-border rounded-xl p-4">
```

**Après (CSS Premium):**
```jsx
<div className="card-dashboard">
  {/* padding géré par le CSS */}
</div>
```

### Étape 4: Utiliser les composants

```jsx
<button className="btn-primary">
  Cliquez ici
</button>

<span className="status-badge status-new">
  Nouvelle
</span>

<div className="modal-overlay">
  <div className="modal-content">
    <div className="modal-header">...</div>
    <div className="modal-body">...</div>
    <div className="modal-footer">...</div>
  </div>
</div>
```

---

## 🎯 Avantages du nouveau système

### ✅ Cohérence visuelle
- Toutes les pages partagent le même design language
- Variables CSS garantissent cohérence des couleurs/spacing

### ⚡ Performance
- CSS-only animations (60fps garanti)
- Pas de JS pour les transitions
- Optimisé pour le render

### 🔧 Maintenabilité
- Un seul endroit pour modifier le design
- Classes réutilisables
- Documentation complète

### 📱 Responsive natif
- Mobile-first par défaut
- Breakpoints cohérents
- Utilities responsive

### 🎨 Premium look
- Glassmorphism moderne
- Animations fluides
- Micro-interactions polish

---

## 📝 Checklist de migration

- [x] MenuWebview - Design e-commerce ✅
- [x] AdminDashboard - Interface admin premium ✅
- [x] Dashboard.css - Système global ✅
- [x] DashboardPage.css - Styles page commandes ✅
- [ ] DashboardPage.jsx - Migration JSX vers CSS
- [ ] MenuPage - Gestion menu
- [ ] StatsPage - Statistiques
- [ ] SettingsPage - Paramètres
- [ ] LoginPage - Connexion
- [ ] Autres pages...

---

## 🎨 Exemples visuels

### Status Cards (DashboardPage)
```jsx
<button className="status-card-button status-card-new status-card-active">
  {/* Pulse indicator si nouvelles commandes */}
  <span className="status-pulse" />

  <div className="status-card-icon-wrapper">
    <Zap className="status-card-icon" />
  </div>

  <div className="status-card-content">
    <p className="status-card-count">5</p>
    <p className="status-card-label">Nouvelles</p>
  </div>
</button>
```

### Premium Card
```jsx
<div className="card-dashboard card-dashboard-glass">
  {/* Contenu avec glassmorphism */}
</div>
```

### Bouton avec shine
```jsx
<button className="btn-primary btn-lg">
  {/* Effet shine animé automatique */}
  Commander
</button>
```

---

**Créé avec ❤️ pour OrderBot Dashboard**
**Design by Claude Sonnet 4.5**

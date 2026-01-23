# 🧪 Rapport de test complet - SnackSapp

**Date**: 2026-01-12
**Statut**: Tests automatisés et corrections appliquées

---

## ✅ Serveurs

### Backend (Port 3000)
- ✅ Démarrage: **OK**
- ✅ Base de données SQLite: **Connectée**
- ⚠️ Redis: **Non disponible** (utilise in-memory store - OK pour dev)
- ✅ Socket.io: **Fonctionnel** (utilisateur connecté)

### Frontend (Port 5173)
- ✅ Démarrage Vite: **OK** (190ms)
- ✅ URL: http://localhost:5173

---

## 🐛 Bugs trouvés et corrigés

### 1. ✅ CORRIGÉ - OrderQueue drag & drop ne fonctionnait pas
**Problème**: Les props `onDragStart` et `onDragEnd` n'étaient pas passées à travers la chaîne de composants.

**Solution**:
- Ajouté les props manquantes dans `OrderQueueItem` et `OrderQueueColumn`
- Passé les handlers depuis le parent jusqu'aux items

**Fichier**: `dashboard/src/components/orders/OrderQueue.jsx`

---

### 2. ✅ CORRIGÉ - Format ID commande n'était pas correct
**Problème**: Certaines commandes avaient des IDs simples (9, 10, 11) au lieu du format `CMDXXXXXXXXXX`.

**Solution**:
- Créé `generateOrderNumber()` dans `orderService.js` qui génère `CMD` + 10 caractères aléatoires
- Migration automatique de 22 commandes effectuée via `fix-old-orders.js`

**Fichiers**:
- `backend/src/services/orderService.js:17-24`
- `backend/fix-old-orders.js` (script de migration)

**Résultat**: Toutes les commandes ont maintenant le format `CMDXXXXXX`

---

### 3. ✅ CORRIGÉ - customerCode manquant sur toutes les commandes
**Problème**: Le champ `customerCode` était NULL sur toutes les anciennes commandes.

**Solution**:
- Ajouté `customerCode` au schéma Prisma
- Créé `generateCustomerCode()` qui génère un code 001-999 (reset quotidien)
- Migration automatique: attribution de codes séquentiels aux anciennes commandes

**Fichiers**:
- `backend/prisma/schema.prisma` (ajout du champ)
- `backend/src/services/orderService.js:27-44`
- `backend/fix-old-orders.js` (migration)

**Résultat**: Toutes les commandes ont maintenant un customerCode (001, 002, 003, etc.)

---

### 4. ✅ CORRIGÉ - Doublons de commandes lors de l'ajout
**Problème**: Les nouvelles commandes apparaissaient en double à cause de la race condition entre Socket.io et la réponse API.

**Solution**:
- Ajouté une vérification d'existence dans `addOrder()` du store
- Si l'ordre existe déjà (même ID), on ne l'ajoute pas

**Fichier**: `dashboard/src/stores/ordersStore.js:25-28`

```javascript
addOrder: (order) => set((state) => {
  // Éviter les doublons (peut arriver avec Socket.io + API response)
  const exists = state.orders.some((o) => o.id === order.id);
  if (exists) {
    return state;
  }
  // ... ajouter la commande
}),
```

---

### 5. ✅ CORRIGÉ - Impossible d'ajouter des articles au menu
**Problème**: Aucune interface pour créer des catégories, donc impossible d'ajouter des articles.

**Solution**:
- Ajouté un bouton "Catégorie" dans MenuPage
- Modal de création/modification de catégorie
- Avertissement si aucune catégorie n'existe
- Bouton "Article" désactivé tant qu'il n'y a pas de catégorie
- Affichage des catégories vides
- Possibilité de modifier/supprimer les catégories

**Fichier**: `dashboard/src/pages/MenuPage.jsx`

**Nouvelles fonctionnalités**:
- Création de catégorie
- Modification de catégorie (hover sur nom)
- Suppression de catégorie (si vide)
- Warning si tentative de suppression d'une catégorie avec articles

---

### 6. ✅ AMÉLIORÉ - Affichage du customerCode dans l'interface
**Problème**: Le customerCode n'était pas affiché de manière esthétique.

**Solution**:
- Badge orange bien visible dans `OrderDetails.jsx`
- Badge orange dans les cartes `OrderQueue.jsx`
- Format `#XXX` pour faciliter la lecture

**Fichiers**:
- `dashboard/src/components/orders/OrderDetails.jsx:42-46`
- `dashboard/src/components/orders/OrderQueue.jsx:134-142`

---

## 📊 État de la base de données

### Utilisateurs: 4
- test.restaurant@example.com - Chez Jean Pizza
- test@gmail.com - pizza test
- sneux@mail.com - La Sneuxance
- karimbenzema@nueve.agency - Nueve

### Catégories: 13
Réparties entre les 4 restaurants (Plats, Boissons, Desserts, Tex mex)

### Articles menu: 15
- Pizzas (Margherita, 4 Fromages, Reine, au chocolat)
- Kebabs
- Boissons (Coca-Cola, Eau, Jus d'orange)
- Desserts (Tiramisu, Glace, Tiramisu speculoos)
- Nugget

### Commandes: 22+
Toutes migrées avec le nouveau format (CMDXXXX + code client)

---

## 🎨 Améliorations ergonomiques apportées

### OrderQueue
- Affichage proéminent du code client (#001, #002, etc.) dans un badge orange
- Timer en temps réel avec code couleur (vert < 5min, orange 5-10min, rouge > 15min)
- Bordure colorée selon le temps écoulé
- Drag & drop fluide avec feedback visuel

### MenuPage
- Warning clair si aucune catégorie
- Compteur d'articles par catégorie
- Boutons hover pour modifier/supprimer catégories
- Section "Catégories vides" pour voir toutes les catégories

### OrderDetails
- Code client visible en gros (#XXX)
- Numéro de commande technique (CMDXXXX) plus discret
- Status badge coloré

---

## ⚠️ Points d'attention pour tests manuels

### À tester via l'interface web:

1. **Gestion des catégories** (http://localhost:5173)
   - [ ] Créer une nouvelle catégorie
   - [ ] Modifier une catégorie existante
   - [ ] Tenter de supprimer une catégorie avec articles (doit bloquer)
   - [ ] Supprimer une catégorie vide

2. **Gestion des articles**
   - [ ] Créer un article dans chaque catégorie
   - [ ] Modifier un article
   - [ ] Toggle disponibilité
   - [ ] Supprimer un article

3. **Création de commande manuelle**
   - [ ] Créer une commande
   - [ ] Vérifier que orderNumber commence par "CMD"
   - [ ] Vérifier que customerCode est au format XXX (3 chiffres)
   - [ ] Vérifier qu'il n'y a pas de doublon

4. **File d'attente**
   - [ ] Drag & drop d'une commande NEW → ACCEPTED
   - [ ] Drag & drop ACCEPTED → PREPARING
   - [ ] Drag & drop PREPARING → READY
   - [ ] Drag & drop arrière (ex: PREPARING → ACCEPTED)
   - [ ] Vérifier que le code client s'affiche bien
   - [ ] Vérifier que le timer fonctionne en temps réel

5. **Détails de commande**
   - [ ] Cliquer sur une commande
   - [ ] Vérifier l'affichage du code client
   - [ ] Vérifier tous les détails (client, articles, prix)
   - [ ] Modifier le statut

6. **Real-time (Socket.io)**
   - [ ] Ouvrir deux fenêtres du dashboard
   - [ ] Créer une commande dans la première
   - [ ] Vérifier qu'elle apparaît instantanément dans la seconde
   - [ ] Pas de doublon

---

## 🔄 Transitions de statuts (bidirectionnel)

```
NEW ↔ ACCEPTED ↔ PREPARING ↔ READY ↔ DELIVERING → DELIVERED
  ↓      ↓          ↓         ↓         ↓
CANCELLED (terminal)
```

---

## 📝 Commandes de test utiles

### Backend
```bash
cd backend
npm run dev                  # Démarrer le serveur
node check-db.js            # Vérifier la BDD
node fix-old-orders.js      # Migrer les anciennes commandes
npx prisma studio           # Interface graphique BDD
```

### Frontend
```bash
cd dashboard
npm run dev                 # Démarrer Vite
npm run build              # Build production
```

---

## ✨ Résumé des corrections

| Bug | Statut | Impact | Fichiers modifiés |
|-----|--------|--------|-------------------|
| OrderQueue drag & drop | ✅ Corrigé | Critique | OrderQueue.jsx |
| Format orderNumber | ✅ Corrigé | Important | orderService.js, schema.prisma |
| customerCode manquant | ✅ Corrigé | Important | orderService.js, schema.prisma |
| Doublons commandes | ✅ Corrigé | Moyen | ordersStore.js |
| Ajout articles impossible | ✅ Corrigé | Bloquant | MenuPage.jsx |
| Affichage customerCode | ✅ Amélioré | Ergonomie | OrderDetails.jsx, OrderQueue.jsx |

---

## 🚀 Prochaines étapes recommandées

1. Tests manuels complets via l'interface
2. Tests sur mobile/responsive
3. Tests de performance (nombreuses commandes)
4. Tests WhatsApp (intégration chatbot)
5. Tests de charge (Socket.io avec multiples connexions)

---

**Note**: Tous les serveurs sont actuellement en cours d'exécution et prêts pour les tests manuels.

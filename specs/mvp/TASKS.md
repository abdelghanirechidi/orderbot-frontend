# TASKS.md - Tâches Actionnables OrderBot

## PHASE 1 : SETUP PROJET (Jour 1)

### Backend Setup

Task 1.1 : Initialiser projet Node.js
- Créer dossier backend/
- npm init -y
- Créer structure dossiers :
  backend/
    src/
      routes/
      controllers/
      services/
      middleware/
      utils/
      config/
    tests/
- Installer dependencies :
  npm install express prisma @prisma/client twilio socket.io jsonwebtoken bcrypt dotenv cors helmet express-rate-limit redis winston joi
- Installer dev dependencies :
  npm install -D nodemon eslint prettier vitest

Task 1.2 : Configurer PostgreSQL et Prisma
- Créer fichier prisma/schema.prisma
- Copier schéma BDD complet (tables restaurants, users, orders, menu_items, etc.)
- Créer fichier .env avec DATABASE_URL
- Exécuter : npx prisma migrate dev --name init
- Exécuter : npx prisma generate

Task 1.3 : Setup Redis
- Installer Redis localement (ou Docker: docker run -d -p 6379:6379 redis)
- Créer src/config/redis.js avec connexion
- Tester connexion dans index.js

Task 1.4 : Configuration Express
- Créer src/index.js
- Setup Express avec :
  - cors (origin: process.env.DASHBOARD_URL)
  - helmet (sécurité headers)
  - express.json() (parse JSON)
  - express-rate-limit (100 req/15min par IP)
- Setup logging avec Winston
- Setup error handler global
- Tester serveur : node src/index.js (port 3000)

Task 1.5 : Configuration Twilio
- Créer compte Twilio (https://www.twilio.com/try-twilio)
- Activer WhatsApp Sandbox pour tests
- Copier Account SID et Auth Token dans .env
- Créer src/config/twilio.js avec client Twilio
- Tester envoi message simple

### Frontend Setup

Task 1.6 : Initialiser projet React
- npm create vite@latest dashboard -- --template react
- cd dashboard && npm install
- Installer dependencies :
  npm install react-router-dom zustand axios socket.io-client date-fns recharts lucide-react clsx tailwind-merge
- Installer Radix UI :
  npm install @radix-ui/react-dialog @radix-ui/react-dropdown-menu @radix-ui/react-select @radix-ui/react-switch @radix-ui/react-tabs @radix-ui/react-toast
- Installer dev dependencies :
  npm install -D tailwindcss autoprefixer postcss @testing-library/react vitest

Task 1.7 : Configuration Tailwind CSS
- npx tailwindcss init -p
- Configurer tailwind.config.js avec paths
- Ajouter directives Tailwind dans src/index.css
- Tester avec composant simple

Task 1.8 : Setup shadcn/ui
- npx shadcn-ui@latest init
- Installer composants de base :
  npx shadcn-ui@latest add button
  npx shadcn-ui@latest add input
  npx shadcn-ui@latest add card
  npx shadcn-ui@latest add dialog
  npx shadcn-ui@latest add badge
  npx shadcn-ui@latest add select
  npx shadcn-ui@latest add switch
  npx shadcn-ui@latest add tabs
  npx shadcn-ui@latest add toast

Task 1.9 : Configuration Variables d'Environnement
- Créer .env.local dans frontend :
  VITE_API_URL=http://localhost:3000/api
  VITE_WS_URL=http://localhost:3000
- Créer .env dans backend (déjà fait en 1.2)
- Ajouter .env à .gitignore

---

## PHASE 2 : AUTHENTIFICATION (Jour 2)

### Backend Auth

Task 2.1 : Créer modèle et routes Auth
- Créer src/routes/auth.js avec :
  POST /api/auth/register
  POST /api/auth/login
  GET /api/auth/me
  POST /api/auth/logout
- Créer src/controllers/authController.js
- Créer src/services/authService.js

Task 2.2 : Implémenter Register
- Dans authService.register() :
  1. Valider données (Joi schema)
  2. Vérifier email n'existe pas déjà
  3. Hash password avec bcrypt (10 rounds)
  4. Créer restaurant dans BDD (Prisma)
  5. Créer user admin dans BDD
  6. Créer settings par défaut
  7. Générer JWT token
  8. Retourner { token, user, restaurant }
- Tester avec Postman

Task 2.3 : Implémenter Login
- Dans authService.login() :
  1. Trouver user par email
  2. Comparer password avec bcrypt
  3. Si invalide : throw error 401
  4. Générer JWT token
  5. Retourner { token, user }
- Tester avec Postman

Task 2.4 : Middleware d'authentification
- Créer src/middleware/auth.js
- Fonction authenticateToken() :
  1. Extraire token depuis header Authorization
  2. Vérifier token avec jwt.verify()
  3. Si valide : attacher user à req.user
  4. Si invalide : 403 Forbidden
- Appliquer middleware sur routes protégées

Task 2.5 : Route GET /auth/me
- Utiliser middleware authenticateToken
- Retourner infos user + restaurant depuis req.user
- Tester avec Postman + token

### Frontend Auth

Task 2.6 : Créer authStore (Zustand)
- Créer src/stores/authStore.js
- State : { token, user, isAuthenticated }
- Actions : login(), logout(), setUser()
- Persister dans localStorage avec middleware persist

Task 2.7 : Créer API client Axios
- Créer src/api/client.js
- Configurer baseURL depuis env
- Interceptor request : ajouter token automatiquement
- Interceptor response : gérer 401 (logout auto)

Task 2.8 : Créer API auth functions
- Créer src/api/auth.js
- Fonctions : register(), login(), getMe(), logout()
- Utiliser client Axios configuré

Task 2.9 : Page Login
- Créer src/pages/LoginPage.jsx
- Formulaire : email, password
- Validation basique (required)
- Au submit :
  1. Appeler api.auth.login()
  2. Si succès : authStore.login() + redirect /dashboard
  3. Si erreur : afficher message
- Gérer loading state

Task 2.10 : Protected Routes
- Créer src/components/ProtectedRoute.jsx
- Si !isAuthenticated : redirect vers /login
- Entourer routes dashboard avec ProtectedRoute

Task 2.11 : Hook useAuth
- Créer src/hooks/useAuth.js
- Au mount : appeler getMe() si token existe
- Retourner { user, loading, isAuthenticated }
- Gérer erreur : logout si token invalide

---

## PHASE 3 : CHATBOT WHATSAPP (Jours 3-4)

### Backend Chatbot

Task 3.1 : Webhook Twilio
- Créer src/routes/whatsapp.js
- POST /api/whatsapp/webhook (recevoir messages)
- GET /api/whatsapp/webhook (validation Twilio)
- Créer src/controllers/whatsappController.js

Task 3.2 : Session Management Redis
- Créer src/services/sessionService.js
- Fonctions :
  - getSession(phone) : récupérer depuis Redis
  - saveSession(session) : sauvegarder avec TTL 1h
  - deleteSession(phone) : supprimer
- Structure session :
  { phone, restaurantId, state, cart, orderData, lastActivity }

Task 3.3 : State Machine
- Créer src/services/chatbot/states.js
- Définir constantes STATES (INITIAL, MENU_SHOWN, ORDERING, etc.)
- Créer src/services/chatbot/stateMachine.js
- Fonction handleMessage(from, text, restaurantId) :
  1. Récupérer/créer session
  2. Checker commandes globales (annuler, menu)
  3. Router vers handler selon state
  4. Sauvegarder session
  5. Retourner réponse

Task 3.4 : Handlers par état
- Créer src/services/chatbot/handlers/
- Fichiers :
  - initialHandler.js : état INITIAL
  - menuHandler.js : état MENU_SHOWN
  - orderingHandler.js : état ORDERING
  - cartHandler.js : état CONFIRMING_CART
  - collectHandler.js : états COLLECTING_*
  - paymentHandler.js : état COLLECTING_PAYMENT
- Chaque handler : async function(session, message, context)

Task 3.5 : Menu Service
- Créer src/services/menuService.js
- getFormattedMenu(restaurantId) :
  1. Récupérer items + categories depuis Prisma
  2. Grouper par catégorie
  3. Formater en texte WhatsApp lisible avec emojis
  4. Retourner string

Task 3.6 : Ordering Logic
- Dans orderingHandler.js :
- Parser numéros items (regex /\d+/g)
- Valider items existent et disponibles
- Construire cart avec : itemId, name, quantity, price
- Calculer subtotal
- Formater panier pour affichage
- Passer à état CONFIRMING_CART

Task 3.7 : Order Creation
- Créer src/services/orderService.js
- createOrder(sessionData) :
  1. Créer/trouver customer dans BDD
  2. Générer order_number unique (CMD + 6 chiffres)
  3. Calculer totaux (subtotal + delivery_fee)
  4. Créer order dans Prisma
  5. Créer order_items liés
  6. Retourner order complet

Task 3.8 : WhatsApp Sender
- Créer src/services/whatsappService.js
- sendMessage(to, body) :
  - Utiliser Twilio client
  - from: TWILIO_WHATSAPP_NUMBER
  - to: format whatsapp:+33...
  - Gérer erreurs et retry
- sendOrderConfirmation(to, order) : formater + envoyer
- sendStatusUpdate(to, status, estimatedTime) : notification

Task 3.9 : Tester Conversation Complète
- Scanner QR code WhatsApp Sandbox Twilio
- Envoyer "Bonjour"
- Tester flow complet :
  1. Accueil
  2. "menu" → affichage
  3. "commander"
  4. "1, 3" → sélection
  5. "oui" → validation
  6. Nom, adresse, téléphone, paiement
  7. Confirmation
- Vérifier order créé en BDD

### Real-time Notifications

Task 3.10 : Setup Socket.io Backend
- Dans src/index.js :
- Initialiser Socket.io sur serveur HTTP
- Configurer CORS (origin: DASHBOARD_URL)
- Créer src/services/socketService.js

Task 3.11 : Auth Socket.io
- Middleware io.use() pour authentifier via token
- Extraire token depuis socket.handshake.auth.token
- Vérifier JWT
- Attacher user à socket.user

Task 3.12 : Rooms par Restaurant
- À la connexion : socket.join(`restaurant_${restaurantId}`)
- Fonction notifyNewOrder(restaurantId, order) :
  - io.to(`restaurant_${restaurantId}`).emit('new_order', data)
- Appeler depuis orderService après création

Task 3.13 : Events Socket
- Définir events :
  - new_order : nouvelle commande créée
  - order_updated : changement statut
  - order_cancelled : annulation
- Émettre depuis services appropriés

---

## PHASE 4 : DASHBOARD - COMMANDES (Jour 5)

### Frontend Orders

Task 4.1 : ordersStore (Zustand)
- Créer src/stores/ordersStore.js
- State : orders[], selectedOrder, filters, pagination, isLoading
- Actions :
  - setOrders(orders)
  - addOrder(order) : ajouter en début
  - updateOrder(id, updates)
  - updateOrderStatus(id, status)
  - removeOrder(id)
  - setFilters(filters)
- Computed : filteredOrders, ordersByStatus

Task 4.2 : API Orders
- Créer src/api/orders.js
- Fonctions :
  - getOrders(filters) : GET /api/orders?status=...
  - getOrderById(id) : GET /api/orders/:id
  - updateOrderStatus(id, status) : PATCH /api/orders/:id/status
  - cancelOrder(id, reason) : POST /api/orders/:id/cancel

Task 4.3 : Hook useRealtime
- Créer src/hooks/useRealtime.js
- Connexion Socket.io au mount
- Auth avec token
- Écouter events :
  - new_order → ordersStore.addOrder() + son + notif
  - order_updated → ordersStore.updateOrder()
- Return { socket, connected }

Task 4.4 : Composant OrderCard
- Créer src/components/orders/OrderCard.jsx
- Props : order, onStatusChange, onViewDetails
- Afficher :
  - Numéro commande + temps relatif
  - Badge statut (couleur selon statut)
  - Nom client
  - Adresse (icône MapPin)
  - Téléphone cliquable (tel:)
  - Liste items (max 3 + lien "voir plus")
  - Total en gras
  - Boutons action selon statut
- Styles Tailwind responsive

Task 4.5 : StatusBadge Component
- Créer src/components/orders/StatusBadge.jsx
- Props : status
- Config couleurs :
  - new: bleu
  - accepted: vert
  - preparing: jaune
  - ready: violet
  - delivering: orange
  - delivered: gris
  - cancelled: rouge
- Return Badge avec classe appropriée

Task 4.6 : OrderFilters Component
- Créer src/components/orders/OrderFilters.jsx
- Input recherche (icône Search)
- Select statut (tous, new, accepted, etc.)
- Debounce search 300ms
- onChange → ordersStore.setFilters()

Task 4.7 : OrderList Component
- Créer src/components/orders/OrderList.jsx
- Utiliser ordersStore.filteredOrders
- Map vers OrderCard
- Si loading : Skeleton
- Si empty : EmptyState
- Gestion status change : appeler API + optimistic update

Task 4.8 : OrderDetails Modal
- Créer src/components/orders/OrderDetails.jsx
- Utiliser Dialog de shadcn
- Afficher :
  - Header : numéro + statut
  - Infos client complètes
  - Liste items détaillée avec quantités
  - Notes spéciales
  - Timeline statuts (si history existe)
  - Total + frais livraison
  - Boutons : Appeler client, Copier adresse
  - Actions : changer statut, annuler

Task 4.9 : Page Dashboard
- Créer src/pages/DashboardPage.jsx
- Layout :
  - Header avec compteur "X nouvelles commandes"
  - OrderFilters
  - OrderList
- useEffect :
  - Charger orders au mount (api.orders.getOrders())
  - Setup useRealtime()
  - Cleanup à l'unmount
- Gérer loading et error states

Task 4.10 : Notification Browser
- Créer src/utils/notifications.js
- requestNotificationPermission() : demander au mount app
- showBrowserNotification(title, body)
- playNotificationSound() : <audio src="/notification.mp3" />
- Ajouter sons dans public/sounds/

### Backend Orders API

Task 4.11 : Routes Orders
- Créer src/routes/orders.js
- GET /api/orders (avec filters, pagination)
- GET /api/orders/:id
- PATCH /api/orders/:id/status
- POST /api/orders/:id/cancel
- Appliquer middleware authenticateToken

Task 4.12 : Orders Controller
- Créer src/controllers/ordersController.js
- getOrders() :
  1. Extraire restaurantId depuis req.user
  2. Parser query params (status, search, page, limit)
  3. Appeler orderService.getOrders()
  4. Retourner { orders, pagination, summary }

Task 4.13 : Orders Service - List
- Dans orderService.js :
- getOrders(restaurantId, filters) :
  1. Build Prisma where clause
  2. Filter par status si fourni
  3. Search dans order_number, customer_name, phone
  4. Include items + category
  5. Paginate (skip, take)
  6. Count par statut pour summary
  7. Return { orders, pagination, summary }

Task 4.14 : Update Order Status
- orderService.updateStatus(orderId, newStatus, restaurantId) :
  1. Vérifier order appartient à restaurant
  2. Valider transition status autorisée
  3. Update dans Prisma
  4. Si accepted : envoyer notif WhatsApp client
  5. Émettre event Socket.io 'order_updated'
  6. Return order updated

Task 4.15 : Cancel Order
- orderService.cancelOrder(orderId, reason, restaurantId) :
  1. Vérifier order existe et pas déjà delivered
  2. Update status='cancelled', cancellation_reason
  3. Envoyer notif WhatsApp client
  4. Émettre event Socket.io
  5. Return order

---

## PHASE 5 : DASHBOARD - MENU (Jour 6)

### Backend Menu API

Task 5.1 : Routes Menu
- Créer src/routes/menu.js
- GET /api/menu/items
- POST /api/menu/items
- PUT /api/menu/items/:id
- PATCH /api/menu/items/:id/toggle-availability
- DELETE /api/menu/items/:id
- GET /api/menu/categories
- POST /api/menu/categories
- PUT /api/menu/categories/:id
- DELETE /api/menu/categories/:id

Task 5.2 : Menu Service - CRUD Items
- Créer src/services/menuService.js (si pas déjà fait)
- getItems(restaurantId, categoryId?) :
  - Include category name
  - Order by display_order
- createItem(data, restaurantId) :
  - Valider avec Joi
  - Create dans Prisma
- updateItem(itemId, data, restaurantId) :
  - Vérifier ownership
  - Update
- toggleAvailability(itemId, restaurantId)
- deleteItem(itemId, restaurantId)

Task 5.3 : Menu Service - Categories
- getCategories(restaurantId)
- createCategory(data, restaurantId)
- updateCategory(categoryId, data, restaurantId)
- deleteCategory(categoryId, restaurantId) :
  - Vérifier aucun item lié (ou SET NULL)

### Frontend Menu

Task 5.4 : menuStore (Zustand)
- Créer src/stores/menuStore.js
- State : items[], categories[], selectedCategory, isLoading
- Actions :
  - setItems(items)
  - setCategories(categories)
  - addItem(item)
  - updateItem(id, updates)
  - deleteItem(id)
  - toggleItemAvailability(id)
- Computed : itemsByCategory

Task 5.5 : API Menu
- Créer src/api/menu.js
- Fonctions :
  - getItems(categoryId?)
  - createItem(data)
  - updateItem(id, data)
  - toggleAvailability(id)
  - deleteItem(id)
  - getCategories()
  - createCategory(data)
  - updateCategory(id, data)
  - deleteCategory(id)

Task 5.6 : MenuItemCard Component
- Créer src/components/menu/MenuItemCard.jsx
- Props : item, onEdit, onToggle, onDelete
- Afficher :
  - Image ou placeholder
  - Nom + description
  - Prix formaté
  - Badge "Rupture" si !is_available
  - Switch toggle disponibilité
  - Boutons : Modifier, Supprimer
- Hover effects

Task 5.7 : AddItemModal Component
- Créer src/components/menu/AddItemModal.jsx
- Form fields :
  - Catégorie (Select)
  - Nom (Input)
  - Description (Textarea)
  - Prix (Input type="number" step="0.01")
  - Disponible (Switch default true)
- Validation avant submit
- Loading state pendant création
- Toast succès/erreur

Task 5.8 : EditItemModal Component
- Créer src/components/menu/EditItemModal.jsx
- Similar à AddItemModal mais pré-rempli
- Props : item, onClose, onSave
- PATCH au submit

Task 5.9 : CategoryList Component
- Créer src/components/menu/CategoryList.jsx
- Liste categories avec :
  - Nom
  - Compteur items
  - Boutons : Modifier, Supprimer
- Bouton "+ Nouvelle catégorie"
- Modale AddCategoryModal

Task 5.10 : MenuList Component
- Créer src/components/menu/MenuList.jsx
- Grouper items par catégorie
- Pour chaque catégorie :
  - Header catégorie
  - Grid MenuItemCard
- Si empty : message + CTA ajouter

Task 5.11 : Page Menu
- Créer src/pages/MenuPage.jsx
- Layout :
  - Header : titre + bouton "Ajouter un article"
  - CategoryList (collapsible sidebar ou section)
  - MenuList principal
- Charger items + categories au mount
- Gérer modals state (open/close)

---

## PHASE 6 : DASHBOARD - LAYOUT & NAV (Jour 7)

### Layout Components

Task 6.1 : Sidebar Component
- Créer src/components/layout/Sidebar.jsx
- Navigation :
  - Logo + nom restaurant
  - Links :
    * Commandes (badge si new > 0)
    * Menu
    * Statistiques
    * Paramètres
  - Footer : user info + logout
- Active link styling
- Icons avec lucide-react

Task 6.2 : Header Component
- Créer src/components/layout/Header.jsx
- Afficher :
  - Titre page courante
  - Icône notifications (badge si nouvelles)
  - Avatar utilisateur + dropdown menu
- Dropdown :
  - Profil
  - Paramètres
  - Déconnexion

Task 6.3 : MainLayout Component
- Créer src/components/layout/MainLayout.jsx
- Structure :
  <div className="flex h-screen">
    <Sidebar />
    <main className="flex-1 overflow-auto">
      <Header />
      <div className="p-8">
        {children}
      </div>
    </main>
  </div>
- Responsive : sidebar cachée sur mobile

Task 6.4 : MobileNav Component
- Créer src/components/layout/MobileNav.jsx
- Bottom bar fixe sur mobile
- Icons navigation principales
- Visible seulement < md breakpoint

Task 6.5 : Router Configuration
- Créer src/router.jsx
- Routes :
  - / → redirect /dashboard
  - /login → LoginPage
  - /dashboard → DashboardPage (protected)
  - /menu → MenuPage (protected)
  - /stats → StatsPage (protected)
  - /settings → SettingsPage (protected)
- Wrapper protected routes avec MainLayout

Task 6.6 : LoadingSpinner Component
- Créer src/components/common/LoadingSpinner.jsx
- Animation spin
- Différentes tailles (sm, md, lg)
- Utilisable partout

Task 6.7 : EmptyState Component
- Créer src/components/common/EmptyState.jsx
- Props : icon, title, description, action?
- Design centré avec illustration
- CTA button optionnel

Task 6.8 : ErrorBoundary
- Créer src/components/common/ErrorBoundary.jsx
- Catch erreurs React
- Afficher fallback UI
- Log erreur (Sentry si configuré)

---

## PHASE 7 : STATISTIQUES (Jour 8)

### Backend Stats API

Task 7.1 : Routes Stats
- Créer src/routes/stats.js
- GET /api/stats/overview?period=today|week|month
- GET /api/stats/top-items?period=month&limit=10
- GET /api/stats/revenue-chart?period=month&granularity=day

Task 7.2 : Stats Service - Overview
- Créer src/services/statsService.js
- getOverview(restaurantId, period) :
  1. Parse period → date_from, date_to
  2. Count orders total
  3. Sum revenue (total)
  4. Avg order value
  5. Count cancelled
  6. Group by status
  7. Group by payment_method
  8. Calculer comparison avec période précédente
  9. Return metrics object

Task 7.3 : Stats Service - Top Items
- getTopItems(restaurantId, period, limit) :
  1. JOIN orders + order_items
  2. WHERE created_at in period
  3. GROUP BY menu_item_id
  4. SUM quantity, SUM revenue
  5. ORDER BY quantity DESC
  6. LIMIT
  7. Include item details
  8. Calculate percentage_of_total

Task 7.4 : Stats Service - Revenue Chart
- getRevenueChart(restaurantId, period, granularity) :
  1. Generate date range selon granularity
  2. Pour chaque point :
     - Count orders
     - Sum revenue
     - Avg order value
  3. Return array of data points

### Frontend Stats

Task 7.5 : Hook useStats
- Créer src/hooks/useStats.js
- Fetch stats selon period sélectionnée
- Auto-refresh toutes les 5 minutes
- Return { overview, topItems, chartData, loading }

Task 7.6 : StatsCards Component
- Créer src/components/stats/StatsCards.jsx
- Grid 4 cartes :
  1. Total commandes (avec trend %)
  2. CA total (avec trend %)
  3. Panier moyen (avec trend %)
  4. Taux annulation (avec trend %)
- Icônes + couleurs selon metric
- Flèches up/down pour trends

Task 7.7 : SalesChart Component
- Créer src/components/stats/SalesChart.jsx
- Utiliser Recharts LineChart
- X axis : dates
- Y axis : CA
- Tooltip avec date formatée
- Responsive container

Task 7.8 : TopItems Component
- Créer src/components/stats/TopItems.jsx
- Liste ordonnée :
  - Position (#1, #2, #3)
  - Nom item
  - Quantité vendue
  - CA généré
  - Barre progression (% du total)
- Badges pour top 3

Task 7.9 : PeriodSelector Component
- Créer src/components/stats/PeriodSelector.jsx
- Tabs : Aujourd'hui | Semaine | Mois | Année
- Active state styling
- onChange → re-fetch stats

Task 7.10 : Page Stats
- Créer src/pages/StatsPage.jsx
- Layout :
  - Header avec PeriodSelector
  - StatsCards en haut
  - Row : SalesChart (2/3) + TopItems (1/3)
  - Section heures de pointe (si temps)
- Charger stats au mount et à chaque changement period

---

## PHASE 8 : PARAMÈTRES (Jour 9)

### Backend Settings API

Task 8.1 : Routes Settings
- Créer src/routes/settings.js
- GET /api/settings
- PUT /api/settings

Task 8.2 : Settings Service
- Créer src/services/settingsService.js
- getSettings(restaurantId) :
  - Récupérer restaurant
  - Récupérer restaurant_settings
  - Combiner et return
- updateSettings(restaurantId, updates) :
  - Update restaurant si updates.restaurant
  - Update restaurant_settings
  - Return settings updated

### Frontend Settings

Task 8.3 : settingsStore (Zustand)
- Créer src/stores/settingsStore.js
- State : settings, isLoading, isSaving
- Actions :
  - setSettings(settings)
  - updateSettings(updates)
- Appeler API au save

Task 8.4 : API Settings
- Créer src/api/settings.js
- getSettings()
- updateSettings(updates)

Task 8.5 : GeneralSettings Component
- Créer src/components/settings/GeneralSettings.jsx
- Form fields :
  - Nom restaurant
  - Téléphone
  - Numéro WhatsApp
  - Adresse
  - Email
- Bouton "Enregistrer"
- Loading state

Task 8.6 : DeliverySettings Component
- Créer src/components/settings/DeliverySettings.jsx
- Switch : Livraison activée
- Si activé :
  - Rayon livraison (km)
  - Frais de livraison (€)
  - Commande minimum (€)
  - Temps moyen livraison (min)
- Switch : Click & Collect activé
- Si activé :
  - Temps moyen préparation (min)

Task 8.7 : NotificationSettings Component
- Créer src/components/settings/NotificationSettings.jsx
- Switch : Son notification
- Switch : Rapport email quotidien
- Si activé :
  - Email pour rapport

Task 8.8 : HoursSettings Component
- Créer src/components/settings/HoursSettings.jsx
- Pour chaque jour semaine :
  - Switch : Ouvert/Fermé
  - Si ouvert : Time inputs (ouverture, fermeture)
- Bouton "Copier vers autres jours"

Task 8.9 : Page Settings
- Créer src/pages/SettingsPage.jsx
- Tabs :
  - Général
  - Livraison
  - Notifications
  - Horaires
- Charger settings au mount
- Bouton global "Enregistrer" (sticky bottom)
- Toast succès après save

---

## PHASE 9 : POLISH & OPTIMISATIONS (Jour 10)

### Optimisations

Task 9.1 : Lazy Loading Routes
- Wrapper routes avec React.lazy()
- Suspense avec LoadingSpinner fallback

Task 9.2 : Debounce Search
- Utiliser useDebouncedCallback dans OrderFilters
- Delay 300ms

Task 9.3 : Optimistic Updates
- Dans updateOrderStatus :
  - Update store immédiatement

Si API error : rollback

Task 9.4 : Error Handling Global

- Créer src/utils/errorHandler.js
- handleApiError(error) :

Parse error response
Show toast with message
Log to console (ou Sentry)


Utiliser partout dans try/catch

Task 9.5 : Loading States

- Ajouter Skeleton components :

OrderCardSkeleton
MenuItemSkeleton
StatsCardSkeleton


- Afficher pendant loading

Task 9.6 : Empty States

- Designs pour :

Aucune commande
Menu vide
Aucune statistique


CTA appropriés

Task 9.7 : Toast Notifications

- Utiliser toast de shadcn/ui
Success : vert
Error : rouge
Info : bleu
Position : top-right

Task 9.8 : Responsive Design

- Tester toutes pages mobile
- Ajuster spacing, font sizes
- Hamburger menu mobile
- Touch-friendly buttons

Task 9.9 : Formatters Utils

Créer src/utils/formatters.js
formatPrice(amount) : 10.50€
formatDate(date) : 10/01/2025 14:30
formatRelativeTime(date) : il y a 5 min
formatPhone(phone) : 06 12 34 56 78

Task 9.10 : Validations Utils

Créer src/utils/validators.js
isValidEmail(email)
isValidPhone(phone)
isValidPrice(price)
Utiliser dans forms


## PHASE 10 : TESTS (Jour 11)
### Tests Backend
Task 10.1 : Setup Tests Backend

Configurer Vitest
Créer tests/setup.js
Mock Prisma, Redis, Twilio

Task 10.2 : Tests Auth Service

tests/services/auth.test.js
Test register : succès + erreurs
Test login : succès + credentials invalides
Test JWT generation

Task 10.3 : Tests Chatbot

tests/services/chatbot.test.js
Test state transitions
Test parsing numéros
Test calcul total
Test format menu

Task 10.4 : Tests Orders API

tests/routes/orders.test.js
Test GET /orders avec filters
Test PATCH /orders/:id/status
Test POST /orders/:id/cancel
Test auth middleware

Tests Frontend
Task 10.5 : Setup Tests Frontend

Configurer Vitest + Testing Library
Créer tests/setup.js
Mock API calls

Task 10.6 : Tests Components

OrderCard.test.jsx :

Affichage correct
Click boutons
Props handling


StatusBadge.test.jsx :

Couleurs selon status



Task 10.7 : Tests Stores

authStore.test.js :

Login updates state
Logout clears state
Persistence


ordersStore.test.js :

Add order
Update status
Filters



Task 10.8 : Tests Hooks

useAuth.test.js :

Fetch user on mount
Redirect si !authenticated



Task 10.9 : Tests E2E (optionnel)

Utiliser Playwright ou Cypress
Test flow complet :

Login
Voir commandes
Accepter commande
Ajouter item menu


Test conversation WhatsApp


## PHASE 11 : DÉPLOIEMENT (Jour 12)
### Préparation
Task 11.1 : Variables d'Environnement Production

Créer .env.production dans backend
Générer nouveau JWT_SECRET (32+ chars random)
Préparer Twilio production (numéro dédié)

Task 11.2 : Build Frontend

npm run build dans dashboard/
Tester build localement : npm run preview
Vérifier aucune erreur console

Task 11.3 : Database Migrations

npx prisma migrate deploy
Seed data si nécessaire (categories par défaut)

Déploiement Railway
Task 11.4 : Backend sur Railway

railway login
railway init
railway add postgresql
railway add redis
Configurer variables env dans dashboard
railway up
Tester endpoints avec URL Railway

Task 11.5 : Frontend sur Vercel

Connecter repo GitHub à Vercel
Build Command : npm run build
Output Directory : dist
Ajouter env vars :

VITE_API_URL (URL Railway backend)
VITE_WS_URL (URL Railway backend)


Deploy
Tester dashboard en ligne

Task 11.6 : Configuration Twilio Production

Acheter numéro WhatsApp dédié (si pas gratuit)
Configurer webhook URL :
https://api-railway.com/api/whatsapp/webhook
Tester avec vrai numéro

Task 11.7 : Monitoring Setup

Créer compte Sentry
Ajouter SENTRY_DSN dans envs
Intégrer dans backend + frontend
Tester erreur tracking

Task 11.8 : Uptime Monitoring

Créer compte Uptime Robot
Ajouter monitor :

URL : https://api-railway.com/health
Interval : 5 minutes


Configurer alertes email

Documentation
Task 11.9 : README.md

Description projet
Prérequis
Installation locale
Configuration env
Scripts npm
Déploiement
Architecture overview

Task 11.10 : API Documentation

Générer Swagger docs
Accessible sur /api-docs
Documenter tous endpoints
Exemples request/response


## PHASE 12 : BETA TEST (Semaines 2-3)
### Préparation Beta
Task 12.1 : Checklist Qualité

 Tous flows fonctionnels
 Responsive testé
 Performance OK (<3s load)
 Aucune erreur console
 Logs propres
 Monitoring actif

Task 12.2 : Onboarding Script

Document pas-à-pas pour restaurateur :

Créer compte
Configurer infos restaurant
Ajouter menu (min 5 items)
Tester avec son propre numéro
Formation dashboard 10 min



Task 12.3 : Support Materials

Vidéo démo 2 min (Loom)
PDF guide rapide dashboard
FAQ (10 questions fréquentes)
Contact support (WhatsApp ou email)

Recrutement Beta Testers
Task 12.4 : Identifier 5 Restaurateurs

Critères :

Relation existante (famille, amis, contacts)
Pizzeria ou snack avec livraison
20-50 commandes/jour
Ouvert à la tech


Approche personnelle (pas email froid)

Task 12.5 : Pitch Beta Test

Email/message personnalisé :
"Je développe solution pour ne plus perdre d'appels.
Cherche 5 restaurants pour tester gratuitement 2 semaines.
Setup en 1h, je m'occupe de tout.
Intéressé ?"
Proposer démo live 15 min

Task 12.6 : Setup Beta Accounts

Pour chaque restaurant :

Créer compte
Configurer menu ensemble
Connecter leur numéro WhatsApp
Tester avec eux en live
Formation dashboard 15 min
Laisser guide PDF



Collecte Feedback
Task 12.7 : Suivi Hebdomadaire

Appel/visite chaque restaurant 1x/semaine
Questions :

Nombre commandes reçues via bot ?
Bugs rencontrés ?
Fonctionnalités manquantes ?
Clarté interface ?
Prêt à payer après test ?



Task 12.8 : Tracking Métriques

Google Sheet avec :

Nom restaurant
Date début beta
Nb commandes/semaine
Bugs reportés
Feature requests
Note satisfaction /5
Prêt à payer ? (oui/non)



Task 12.9 : Itérations Rapides

Fix bugs critiques en 24h
Ajustements UX rapides
Nouvelles features si demande récurrente
Deploy updates fréquents

Task 12.10 : Témoignages

Demander feedback vidéo (60s) après 2 semaines
Questions guidées :

Quel problème ça résout ?
Résultats concrets (CA, temps) ?
Recommanderiez-vous ?


Utiliser pour marketing


## CHECKLIST FINALE AVANT LANCEMENT
### Fonctionnel

 Conversation WhatsApp complète fonctionne
 Dashboard affiche commandes temps réel
 CRUD menu opérationnel
 Stats affichent données correctes
 Paramètres sauvegardés correctement
 Notifications temps réel marchent
 Tous statuts commande gérés

### Technique

 0 erreur console frontend
 0 erreur logs backend
 Database migrations à jour
 Redis fonctionne
 WebSocket stable
 API Twilio connectée
 Monitoring actif (Sentry, Uptime Robot)

### Sécurité

 Passwords hashés (bcrypt)
 JWT tokens sécurisés
 Rate limiting activé
 CORS configuré
 Helmet headers
 Aucune clé API en dur

### UX/UI

 Design responsive mobile
 Loading states partout
 Error messages clairs
 Empty states informatifs
 Formulaires validés
 Toast notifications
 Sons notifications

### Performance

 Dashboard charge <3s
 Bot répond <2s
 Lazy loading routes
 Images optimisées
 Bundle size raisonnable

### Documentation

 README complet
 API docs générées
 Guide onboarding restaurateur
 FAQ rédigée
 Vidéo démo enregistrée

### Business

 Pricing défini
 Stripe/paiement setup (si applicable)
 CGV rédigées (optionnel MVP)
 Support channel défini
 Témoignages beta collectés


## MÉTRIQUES DE SUCCÈS MVP
Semaine 1-2 (Beta) :

 5 restaurants testent activement
 50+ commandes traitées via bot
 0 perte de commande (fiabilité)
 Note satisfaction moyenne >4/5
 Max 5 bugs critiques reportés

Semaine 3-4 (Ajustements) :

 Tous bugs critiques fixés
 3+ feature requests implémentées
 Témoignages vidéo collectés
 3/5 restaurants prêts à payer

Mois 2 (Lancement) :

 10 restaurants payants
 MRR : 1000€+
 Taux churn <10%
 NPS >30
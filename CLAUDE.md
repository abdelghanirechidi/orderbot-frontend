# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SnackSapp (OrderBot) is a WhatsApp-based automated order management SaaS for restaurants, snacks, and pizzerias. Customers order via WhatsApp chatbot; restaurants manage orders through a real-time dashboard.

**Current Status**: Specification phase - ready for implementation following the 12-phase plan in `specs/mvp/TASKS.md`.

## Tech Stack

### Backend
- **Runtime**: Node.js 18+ with Express.js
- **Database**: PostgreSQL 15 with Prisma ORM
- **Cache/Sessions**: Redis (conversation state, TTL 1h)
- **WhatsApp API**: WhatsApp Business Cloud API (NOT Twilio - see ARCHI.md line 13)
- **Real-time**: Socket.io
- **Auth**: JWT + bcrypt
- **Validation**: Joi

### Frontend (Dashboard)
- **Framework**: React 18 with Vite
- **Styling**: Tailwind CSS + shadcn/ui
- **State**: Zustand
- **Routing**: React Router v6
- **HTTP**: Axios
- **Real-time**: Socket.io-client
- **Charts**: Recharts

### Infrastructure
- **Backend**: Railway.app
- **Frontend**: Vercel
- **Monitoring**: Sentry + Uptime Robot

## Project Structure (To Be Created)

```
backend/
├── src/
│   ├── index.js                 # Entry point
│   ├── config/                  # DB, Redis, WhatsApp configs
│   ├── routes/                  # Express routes
│   ├── controllers/             # Request handlers
│   ├── services/                # Business logic
│   │   └── chatbot/
│   │       ├── states.js        # State machine constants
│   │       ├── stateMachine.js  # Message router
│   │       └── handlers/        # Per-state handlers
│   ├── middleware/              # Auth, validation, errors
│   └── utils/
├── prisma/
│   └── schema.prisma
└── tests/

dashboard/
├── src/
│   ├── main.jsx
│   ├── pages/                   # Login, Dashboard, Menu, Stats, Settings
│   ├── components/
│   │   ├── layout/              # Sidebar, Header, MainLayout
│   │   ├── orders/              # OrderCard, OrderList, StatusBadge
│   │   ├── menu/                # MenuItemCard, AddItemModal
│   │   ├── stats/               # StatsCards, SalesChart
│   │   └── settings/
│   ├── stores/                  # Zustand stores
│   ├── api/                     # Axios API calls
│   ├── hooks/                   # useAuth, useRealtime, useStats
│   └── utils/
└── tests/
```

## Commands (Once Implemented)

### Backend
```bash
npm run dev          # Start dev server with nodemon (port 3000)
npm start            # Production start
npm test             # Run Vitest tests
npm run lint         # ESLint check
npm run db:migrate   # Prisma migrations
npm run db:generate  # Generate Prisma client
```

### Frontend
```bash
npm run dev          # Vite dev server (port 5173)
npm run build        # Production build to dist/
npm run preview      # Preview production build
npm test             # Run Vitest tests
npm run lint         # ESLint check
```

## Architecture Patterns

### Chatbot State Machine

States flow: `INITIAL → MENU_SHOWN → ORDERING → CONFIRMING_CART → COLLECTING_* → ORDER_PLACED`

- Sessions stored in Redis with 1h TTL
- Global commands (annuler, menu) override state
- Each state has dedicated handler in `services/chatbot/handlers/`

### Real-time Data Flow

```
WhatsApp message → Webhook POST /api/whatsapp/webhook
  → stateMachine.handleMessage()
    → Create/update order in PostgreSQL
    → socketService.notifyNewOrder(restaurantId, order)
      → Dashboard receives 'new_order' event
        → ordersStore.addOrder() → UI updates
```

### Backend Layer Architecture

```
Routes → Controllers → Services → Prisma/Redis
                    ↓
              Socket.io emissions
```

### Frontend State Management

- `authStore`: Token, user, authentication state
- `ordersStore`: Orders list, filters, real-time updates
- `menuStore`: Menu items, categories, CRUD operations
- `settingsStore`: Restaurant configuration

## Database Schema (Core Tables)

- `restaurants` - Restaurant profiles
- `users` - Admin accounts (linked to restaurant)
- `categories` - Menu categories
- `menu_items` - Menu items with pricing
- `customers` - Customer records (phone-based)
- `orders` - Order records with status
- `order_items` - Line items in orders
- `restaurant_settings` - Delivery config, hours, notifications

Order statuses: `new → accepted → preparing → ready → delivering → delivered` (or `cancelled`)

## Key Implementation Details

### WhatsApp Integration
- Use WhatsApp Business Cloud API directly (not Twilio)
- Webhook receives messages at POST `/api/whatsapp/webhook`
- Response sent back via WhatsApp API

### Session Structure (Redis)
```javascript
{
  phone: "+33612345678",
  restaurantId: "uuid",
  state: "ORDERING",
  cart: [{ itemId, name, quantity, price }],
  orderData: { name, address, phone, paymentMethod },
  lastActivity: "ISO timestamp"
}
```

### Socket.io Authentication
- JWT token passed via `socket.handshake.auth.token`
- Restaurants join room `restaurant_${restaurantId}`
- Events: `new_order`, `order_updated`, `order_cancelled`

## Development Phases

Follow `specs/mvp/TASKS.md` for detailed implementation:
1. Setup (backend + frontend scaffolding)
2. Authentication
3. WhatsApp Chatbot
4. Dashboard Orders
5. Menu Management
6. Layout & Navigation
7. Statistics
8. Settings
9. Polish & Optimizations
10. Testing
11. Deployment
12. Beta Testing

## Environment Variables

### Backend (.env)
```
NODE_ENV=development
PORT=3000
DATABASE_URL=postgresql://...
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret
JWT_EXPIRES_IN=7d
WHATSAPP_ACCESS_TOKEN=...
WHATSAPP_PHONE_NUMBER_ID=...
DASHBOARD_URL=http://localhost:5173
```

### Frontend (.env.local)
```
VITE_API_URL=http://localhost:3000/api
VITE_WS_URL=http://localhost:3000
```

## Reference Documentation

- `specs/IDEA.md` - Problem/solution overview
- `specs/PRD.md` - Product requirements, user stories
- `specs/ARCHI.md` - Technical architecture, code examples
- `specs/mvp/TASKS.md` - Detailed implementation tasks

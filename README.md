<div align="center">

# OrderBot Dashboard

### Restaurant Management Interface

[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind](https://img.shields.io/badge/Tailwind-3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)

<br/>

**Real-time dashboard for managing WhatsApp orders**

[Features](#features) • [Screenshots](#screenshots) • [Installation](#installation) • [Tech Stack](#tech-stack)

</div>

---

## Features

| Feature | Description |
|---------|-------------|
| **Live Orders** | Real-time order notifications via WebSocket |
| **Order Management** | Accept, prepare, deliver - one click status updates |
| **Menu Editor** | Full CRUD for categories and menu items |
| **Analytics** | Sales stats, popular items, revenue charts |
| **Settings** | Restaurant profile, delivery zones, hours |

## Screenshots

<div align="center">

| Orders | Menu | Stats |
|--------|------|-------|
| ![Orders](https://via.placeholder.com/300x200/1a1a2e/eee?text=Orders) | ![Menu](https://via.placeholder.com/300x200/16213e/eee?text=Menu) | ![Stats](https://via.placeholder.com/300x200/0f3460/eee?text=Stats) |

</div>

## Tech Stack

```
Framework       React 18
Build Tool      Vite 5
Styling         Tailwind CSS + shadcn/ui
State           Zustand
Routing         React Router v6
HTTP Client     Axios
Real-time       Socket.io-client
Charts          Recharts
```

## Installation

```bash
# Clone
git clone https://github.com/abdelghanirechidi/orderbot-frontend.git
cd orderbot-frontend

# Install
npm install

# Run
npm run dev
```

## Environment Variables

```env
# API
VITE_API_URL=http://localhost:3000/api

# WebSocket
VITE_WS_URL=http://localhost:3000
```

## Project Structure

```
src/
├── main.jsx                 # Entry point
├── App.jsx                  # Root component + routes
├── pages/
│   ├── Login.jsx
│   ├── Dashboard.jsx        # Orders view
│   ├── Menu.jsx             # Menu management
│   ├── Stats.jsx            # Analytics
│   └── Settings.jsx         # Restaurant config
├── components/
│   ├── layout/
│   │   ├── Sidebar.jsx
│   │   ├── Header.jsx
│   │   └── MainLayout.jsx
│   ├── orders/
│   │   ├── OrderCard.jsx
│   │   ├── OrderList.jsx
│   │   └── StatusBadge.jsx
│   ├── menu/
│   │   ├── MenuItemCard.jsx
│   │   ├── CategoryList.jsx
│   │   └── AddItemModal.jsx
│   └── stats/
│       ├── StatsCards.jsx
│       └── SalesChart.jsx
├── stores/
│   ├── authStore.js         # Auth state
│   ├── ordersStore.js       # Orders + real-time
│   ├── menuStore.js         # Menu items
│   └── settingsStore.js     # Restaurant config
├── api/
│   ├── client.js            # Axios instance
│   ├── auth.js
│   ├── orders.js
│   └── menu.js
├── hooks/
│   ├── useAuth.js
│   ├── useRealtime.js
│   └── useStats.js
└── utils/
    ├── formatters.js
    └── constants.js
```

## Scripts

```bash
npm run dev        # Development server (port 5173)
npm run build      # Production build
npm run preview    # Preview production build
npm run lint       # ESLint check
```

## Real-time Events

```javascript
// Incoming events from server
socket.on('new_order', (order) => { ... })
socket.on('order_updated', (order) => { ... })
socket.on('order_cancelled', (orderId) => { ... })

// Room subscription
socket.emit('join', { restaurantId })
```

## Deployment

Deployed on **Vercel** with automatic deploys from `main` branch.

```bash
# Vercel CLI
vercel --prod
```

---

<div align="center">

**Built with React + Vite + Tailwind**

</div>
# Force rebuild mer.  4 févr. 2026 19:12:29

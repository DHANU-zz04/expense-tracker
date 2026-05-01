# 💸 Spendly — Full-Stack MERN Expense Tracker

A modern, professional expense tracking system built with the MERN stack (MongoDB, Express, React, Node.js). Features a stunning dark/light UI, real-time analytics, budget management, and comprehensive financial reporting.

---

## ✨ Features

### 🎨 UI/UX
- **Dark/Light mode** toggle with persistent preference
- Elegant design with Clash Display + DM Sans typography
- Smooth animations and micro-interactions
- Fully responsive (mobile, tablet, desktop)
- Professional color system with CSS variables

### 💳 Expense Management
- Full CRUD (Create, Read, Update, Delete) for expenses
- Bulk selection and bulk delete
- **Export to CSV** with one click
- Search, filter, and sort with multiple parameters:
  - By category, type (expense/income), payment method
  - By date range, amount range
  - Full-text search on title and description
- Pagination with 15 items per page
- Tag system for custom organization

### 📊 Analytics & Charts (powered by Recharts)
- **Area chart** — Daily expense/income flow
- **Bar chart** — Monthly spending trend (last 6 months)
- **Pie/Donut chart** — Category breakdown with percentages
- **Line chart** — Daily in/out comparison
- **Radar chart** — Spending pattern visualization
- Category detail table with visual progress bars

### 🎯 Budget Management
- Set monthly budgets per category
- Real-time spending vs. budget tracking
- Color-coded progress bars (green/warning/danger)
- Configurable alert thresholds (50–100%)
- Over-budget and near-limit notifications

### 🔐 Authentication
- JWT-based login and registration
- Password strength indicator
- Secure bcrypt password hashing
- Protected routes with auto-redirect
- Profile & password management in Settings

### 📱 Dashboard
- Greeting by time of day
- 4 summary stat cards
- Live daily spending chart
- Donut category chart
- Recent transactions list
- Budget status overview

---

## 🚀 Quick Start

### Prerequisites
- Node.js v18+
- MongoDB (local or MongoDB Atlas)
- npm or yarn

### 1. Clone & Install

```bash
git clone <repo-url>
cd spendly-expense-tracker

# Install all dependencies at once
npm run install:all
```

### 2. Configure Environment

```bash
# Copy the example env file
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/expense_tracker
JWT_SECRET=your_super_secret_jwt_key_change_this
JWT_EXPIRE=7d
NODE_ENV=development
CLIENT_URL=http://localhost:3000
```

### 3. Start Development Servers

```bash
# Run both frontend + backend simultaneously
npm run dev

# Or run separately:
npm run dev:backend    # Backend on port 5000
npm run dev:frontend   # Frontend on port 3000
```

### 4. Open App

Navigate to: **http://localhost:3000**

---

## 📁 Project Structure

```
spendly-expense-tracker/
├── backend/
│   ├── models/
│   │   ├── User.js          # User schema (auth, preferences)
│   │   ├── Expense.js       # Expense schema (15 categories)
│   │   └── Budget.js        # Budget schema (monthly limits)
│   ├── routes/
│   │   ├── auth.js          # Register, Login, Profile, Password
│   │   ├── expenses.js      # CRUD + Analytics aggregations
│   │   └── budgets.js       # Budget CRUD + spending calculation
│   ├── middleware/
│   │   └── auth.js          # JWT verification middleware
│   ├── server.js            # Express app + MongoDB connection
│   ├── .env.example         # Environment variable template
│   └── package.json
│
├── frontend/
│   ├── public/
│   │   └── index.html       # Root HTML with Google Fonts
│   ├── src/
│   │   ├── components/
│   │   │   └── Layout/
│   │   │       └── Layout.js    # Sidebar + mobile nav
│   │   ├── context/
│   │   │   ├── AuthContext.js   # JWT auth state management
│   │   │   └── ThemeContext.js  # Dark/light mode
│   │   ├── pages/
│   │   │   ├── Login.js         # Auth page with visual panel
│   │   │   ├── Register.js      # Registration with pw strength
│   │   │   ├── Dashboard.js     # Overview + charts
│   │   │   ├── Expenses.js      # Full CRUD table + filters
│   │   │   ├── Analytics.js     # 5 chart types + category table
│   │   │   ├── Budgets.js       # Budget cards + progress
│   │   │   └── Settings.js      # Profile, security, prefs
│   │   ├── utils/
│   │   │   ├── api.js           # Axios with JWT interceptors
│   │   │   └── constants.js     # Categories, currencies, helpers
│   │   ├── App.js              # Router + protected routes
│   │   ├── index.js            # React entry point
│   │   └── index.css           # Complete design system
│   └── package.json
│
├── package.json             # Root: scripts + concurrently
└── README.md
```

---

## 🔌 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/profile` | Update profile |
| PUT | `/api/auth/change-password` | Change password |

### Expenses
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/expenses` | List with filters & pagination |
| POST | `/api/expenses` | Create expense |
| GET | `/api/expenses/analytics` | Aggregated analytics data |
| GET | `/api/expenses/:id` | Get single expense |
| PUT | `/api/expenses/:id` | Update expense |
| DELETE | `/api/expenses/:id` | Delete expense |
| DELETE | `/api/expenses/bulk/delete` | Bulk delete |

### Budgets
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/budgets` | Get budgets with spending |
| POST | `/api/budgets` | Create/update budget |
| PUT | `/api/budgets/:id` | Update budget |
| DELETE | `/api/budgets/:id` | Delete budget |

---

## 🌐 Deployment

### Backend (Railway, Render, Heroku)

1. Set environment variables on your platform
2. Set `MONGODB_URI` to your MongoDB Atlas connection string
3. Set `CLIENT_URL` to your frontend domain
4. Deploy the `/backend` folder

### Frontend (Vercel, Netlify)

1. Set `REACT_APP_API_URL` to your backend URL
2. Run `npm run build` in `/frontend`
3. Deploy the `/frontend/build` folder

---

## 🗄️ MongoDB Schema Overview

### User
```js
{ name, email, password (hashed), currency, monthlyBudget, theme, notifications }
```

### Expense
```js
{ user, title, amount, category, type, date, description, paymentMethod, tags, isRecurring }
```

### Budget
```js
{ user, category, amount, period, month, year, alertThreshold, color, spent (virtual) }
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router v6 |
| Charts | Recharts |
| Styling | Custom CSS Design System |
| Animations | CSS keyframes |
| HTTP Client | Axios |
| Toast | React Hot Toast |
| Backend | Node.js, Express.js |
| Auth | JWT + bcryptjs |
| Database | MongoDB + Mongoose |
| Validation | express-validator |
| Dev Tools | Nodemon, Concurrently |

---

## 📸 Pages Overview

| Page | Features |
|------|---------|
| **Login** | Split-panel design, validation, demo credentials |
| **Register** | Password strength meter, currency selection |
| **Dashboard** | 4 stats, area chart, donut chart, recent txns, budgets |
| **Expenses** | Filterable table, bulk select, CSV export, add/edit modal |
| **Analytics** | 5 chart types, monthly comparison, category table |
| **Budgets** | Progress cards, color picker, alert thresholds |
| **Settings** | Profile, security, theme, notifications tabs |

---

## 📄 License
MIT — Free for personal and commercial use.

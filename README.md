# CRM — Customer Relationship Management

A clean, minimal CRM built with **React + Vite** (frontend) and **Django REST Framework** (backend).

---

## Features

| Module | Details |
|---|---|
| **Auth** | JWT login / register with auto-refresh |
| **Dashboard** | Stats, pipeline bar chart, deal distribution pie, upcoming tasks |
| **Contacts** | Full CRUD, status filter, company link |
| **Companies** | Full CRUD, contact & deal counts |
| **Deals** | Kanban board + list view, 6 stages, value tracking |
| **Tasks** | Todo list with priority, due dates, overdue alerts, one-click complete |
| **Notes** | Card-grid notes linked to contacts, deals, or companies |

---

## Quick Start

### 1. Backend (Django REST Framework)

```bash
cd backend

# Create & activate virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Run DB migrations (creates db.sqlite3)
python manage.py migrate

# (Optional) Create an admin user
python manage.py createsuperuser

# Start server → http://localhost:8000
python manage.py runserver
```

### 2. Frontend (React + Vite)

```bash
cd frontend

npm install

# Start dev server → http://localhost:5173
npm run dev
```

Open **http://localhost:5173**, register an account, and you're ready.

---

## Project Structure

```
crm/
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── crm_project/          # Django settings, urls, wsgi
│   └── api/                  # Models, serializers, views, urls, admin
└── frontend/
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── context/          # AuthContext (JWT)
        ├── services/         # Axios API client
        ├── components/       # Sidebar, AppShell, Modal
        └── pages/            # Dashboard, Contacts, Companies, Deals, Tasks, Notes
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register/` | Register new user |
| POST | `/api/auth/login/` | Get JWT token pair |
| POST | `/api/auth/refresh/` | Refresh access token |
| GET/PATCH | `/api/auth/profile/` | Current user profile |
| GET | `/api/dashboard/` | Dashboard stats |
| CRUD | `/api/contacts/` | Contacts |
| CRUD | `/api/companies/` | Companies |
| CRUD | `/api/deals/` | Deals |
| CRUD | `/api/tasks/` | Tasks |
| CRUD | `/api/notes/` | Notes |

Admin panel: **http://localhost:8000/admin/**

---

## Tech Stack

**Frontend:** React 18, React Router 6, Recharts, Axios, Vite  
**Backend:** Django 4.2, Django REST Framework 3.15, SimpleJWT, django-cors-headers  
**Database:** SQLite (zero-config) — swap to PostgreSQL by editing `DATABASES` in `settings.py`

# Production Deployment Guide
## Yeneta AI School Platform - Docker Deployment

**Date**: February 12, 2026
**Version**: 2.0.0 (Dockerized)
**Status**: Production Ready

---

## 📋 System Requirements

### **Server Specifications**
- **CPU**: 4+ cores (8+ recommended for AI/ML tasks)
- **RAM**: 8GB minimum (16GB recommended due to ML models)
- **Storage**: 50GB+ (Docker images + Vector DB + Database)
- **OS**: Windows (with Docker Desktop), Ubuntu 22.04 LTS, or any Docker-compatible OS.
- **Software**: 
  - [Docker Engine](https://docs.docker.com/engine/install/)
  - [Docker Compose](https://docs.docker.com/compose/install/)

---

## 🚀 Quick Start (Docker)

The application is fully containerized. A single command sets up:
1.  **Django Backend**: Running with Daphne (ASGI) for HTTP & WebSockets.
2.  **React Frontend**: Built with Vite and served via Nginx.
3.  **Nginx Proxy**: Handles routing, static files, and SSL (if configured).
4.  **Database**: SQLite (default) or PostgreSQL (configurable).
5.  **Vector Store**: Persistent storage for RAG.

### 1. Clone & Configure
```bash
git clone https://github.com/your-org/yeneta-ai-school.git
cd yeneta-ai-school
```

Create a production `.env` file (see `yeneta_backend/.env.example`):
```bash
cp yeneta_backend/.env.example yeneta_backend/.env
# Edit .env with your production keys (OpenAI, Gemini, etc.)
```

### 2. Build & Run
```bash
# Build images and start containers in detached mode
docker compose up -d --build
```

### 3. Verify Deployment
Check if containers are running:
```bash
docker compose ps
```
You should see `yeneta-backend` and `yeneta-frontend` with status `Up`.

- **Frontend**: http://localhost
- **Backend API**: http://localhost/api/
- **Django Admin**: http://localhost/admin/

---

## 🛠️ Post-Deployment Setup

### 1. Database Migrations
Run migrations inside the backend container:
```bash
docker exec -it yeneta-backend python manage.py migrate
```

### 2. Create Admin User
Create a superuser to access the Django admin panel:
```bash
docker exec -it yeneta-backend python manage.py createsuperuser
```

### 3. Static Files
Static files are automatically collected during the build, but you can re-run if needed:
```bash
docker exec -it yeneta-backend python manage.py collectstatic --noinput
```

---

## 📦 Architecture

```mermaid
graph LR
    User --> Nginx["Frontend Container (Nginx :80)"]
    Nginx -- "/api/*, /ws/*" --> Backend["Backend Container (Daphne :8000)"]
    Nginx -- "/*" --> Static["React Build Files"]
    Backend --> DB[(SQLite/Postgres)]
    Backend --> VectorDB[(ChromaDB)]
```

- **Frontend**: Nginx serves the static React build and acts as a reverse proxy.
- **Backend**: Python 3.11 + Django + Daphne (ASGI).
- **Volumes**:
    - `backend-db`: Persists the SQLite database.
    - `backend-media`: Persists user uploads and documents.
    - `backend-logs`: Persists application logs.
    - `backend-vectorstore`: Persists the RAG vector database.

---

## 🔧 Maintenance & Operations

### View Logs
```bash
# All logs
docker compose logs -f

# Backend only
docker compose logs -f backend

# Frontend/Nginx only
docker compose logs -f frontend
```

### Stop Application
```bash
docker compose down
```

### Update Application
```bash
# 1. Pull latest code
git pull origin main

# 2. Rebuild and restart (zero-downtime not guaranteed with this simple setup)
docker compose up -d --build
```

### Backups
Back up the persistent volumes or the specific data directories:
- `yeneta_backend/db.sqlite3` (if using SQLite)
- `yeneta_backend/media/`
- `yeneta_backend/data/`

---

## 🚨 Troubleshooting

### "Container exits immediately"
Check logs:
```bash
docker compose logs backend
```
Common causes: Missing `.env` variables, port conflicts.

### "502 Bad Gateway" on API calls
The backend might still be starting up. Wait approx. 30 seconds for the ML models to load.
Check backend health:
```bash
curl http://localhost/api/users/health-check/
```

### "WebSocket connection failed"
Ensure Nginx is correctly proxying Upgrade headers (already configured in `nginx.conf`).

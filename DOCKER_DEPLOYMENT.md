# Docker Deployment Guide

Panduan lengkap untuk deploy aplikasi SurveyRank menggunakan Docker.

## 📋 Prerequisites

- Docker Engine 20.10+
- Docker Compose 2.0+
- Minimal 2GB RAM
- Minimal 5GB disk space

## 🚀 Quick Start

### 1. Clone Repository

```bash
git clone <repository-url>
cd lomba-survey
```

### 2. Setup Environment Variables

Buat file `.env.production` dari template:

```bash
cp env.production.example .env.production
```

Edit `.env.production` dan isi dengan nilai yang sesuai:

```env
# Database
DATABASE_URL="file:/app/prisma/data/prod.db"

# NextAuth Configuration
NEXTAUTH_URL=https://yourdomain.com
NEXTAUTH_SECRET=generate-random-secret-here

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# OpenRouter API
OPENROUTER_API_KEY=your-openrouter-api-key

# Cron Job Secret
CRON_SECRET=generate-random-secret-here
```

**Tips untuk generate secret:**
```bash
# Generate NEXTAUTH_SECRET
openssl rand -base64 32

# Generate CRON_SECRET
openssl rand -base64 32
```

### 3. Build Docker Image

```bash
docker build -t surveyrank:latest .
```

### 4. Run with Docker Compose

```bash
docker-compose --env-file .env.production up -d
```

Atau tanpa Docker Compose:

```bash
docker run -d \
  --name surveyrank-app \
  -p 3000:3000 \
  --env-file .env.production \
  -v surveyrank-data:/app/prisma/data \
  surveyrank:latest
```

### 5. Initialize Database

Jalankan migrasi Prisma di dalam container:

```bash
docker exec surveyrank-app npx prisma migrate deploy
```

### 6. Verify Deployment

Cek status aplikasi:

```bash
docker ps
docker logs surveyrank-app
```

Akses aplikasi di browser: `http://localhost:3000`

## 🔧 Management Commands

### View Logs

```bash
# Real-time logs
docker-compose logs -f

# Last 100 lines
docker logs --tail 100 surveyrank-app
```

### Restart Application

```bash
docker-compose restart
```

### Stop Application

```bash
docker-compose down
```

### Stop and Remove Data

```bash
docker-compose down -v
```

### Update Application

```bash
# Pull latest code
git pull

# Rebuild image
docker-compose build

# Restart with new image
docker-compose up -d
```

### Database Backup

```bash
# Backup SQLite database
docker exec surveyrank-app cat /app/prisma/data/prod.db > backup-$(date +%Y%m%d).db

# Restore from backup
docker cp backup-20250129.db surveyrank-app:/app/prisma/data/prod.db
docker-compose restart
```

### Access Container Shell

```bash
docker exec -it surveyrank-app sh
```

### Prisma Studio (Database GUI)

```bash
docker exec -it surveyrank-app npx prisma studio
```

Akses di: `http://localhost:5555`

## 🌐 Production Deployment

### Deploy ke VPS/Cloud

1. **Setup Server** (Ubuntu/Debian):

```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo apt-get update
sudo apt-get install docker-compose-plugin
```

2. **Clone & Configure**:

```bash
git clone <repository-url>
cd lomba-survey
cp env.production.example .env.production
nano .env.production  # Edit dengan nilai production
```

3. **Setup Reverse Proxy (Nginx)**:

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

4. **Setup SSL dengan Let's Encrypt**:

```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

5. **Deploy**:

```bash
docker-compose up -d
docker exec surveyrank-app npx prisma migrate deploy
```

### Deploy ke Cloud Platforms

#### Google Cloud Run

```bash
# Build for Cloud Run
gcloud builds submit --tag gcr.io/PROJECT_ID/surveyrank

# Deploy
gcloud run deploy surveyrank \
  --image gcr.io/PROJECT_ID/surveyrank \
  --platform managed \
  --region asia-southeast2 \
  --allow-unauthenticated \
  --set-env-vars="$(cat .env.production | xargs)"
```

#### AWS ECS/Fargate

```bash
# Build and push to ECR
aws ecr get-login-password --region ap-southeast-1 | docker login --username AWS --password-stdin ACCOUNT_ID.dkr.ecr.ap-southeast-1.amazonaws.com
docker build -t surveyrank .
docker tag surveyrank:latest ACCOUNT_ID.dkr.ecr.ap-southeast-1.amazonaws.com/surveyrank:latest
docker push ACCOUNT_ID.dkr.ecr.ap-southeast-1.amazonaws.com/surveyrank:latest
```

#### Railway.app

```bash
# Install Railway CLI
npm i -g @railway/cli

# Login and deploy
railway login
railway init
railway up
```

## 🔒 Security Best Practices

1. **Jangan commit file `.env.production`** ke Git
2. **Gunakan secrets yang kuat** untuk `NEXTAUTH_SECRET` dan `CRON_SECRET`
3. **Aktifkan HTTPS** di production
4. **Backup database** secara berkala
5. **Update dependencies** secara rutin
6. **Monitor logs** untuk aktivitas mencurigakan
7. **Batasi akses** ke port database

## 📊 Monitoring

### Health Check

```bash
curl http://localhost:3000/api/health
```

### Resource Usage

```bash
docker stats surveyrank-app
```

## 🐛 Troubleshooting

### Container tidak start

```bash
# Cek logs
docker logs surveyrank-app

# Cek resource
docker stats
```

### Database error

```bash
# Reset database
docker exec surveyrank-app npx prisma migrate reset

# Re-run migrations
docker exec surveyrank-app npx prisma migrate deploy
```

### Port sudah digunakan

```bash
# Cek port 3000
lsof -i :3000

# Atau ubah port di docker-compose.yml
ports:
  - "8080:3000"
```

## 📝 Environment Variables Reference

| Variable | Required | Description | Default |
|----------|----------|-------------|---------|
| `DATABASE_URL` | Yes | SQLite database path | `file:/app/prisma/data/prod.db` |
| `NEXTAUTH_URL` | Yes | Public URL aplikasi | - |
| `NEXTAUTH_SECRET` | Yes | Secret untuk NextAuth | - |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth Client ID | - |
| `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth Secret | - |
| `OPENROUTER_API_KEY` | Yes | OpenRouter API Key | - |
| `CRON_SECRET` | Yes | Secret untuk cron jobs | - |
| `PORT` | No | Application port | `3000` |
| `NODE_ENV` | No | Environment mode | `production` |

## 📚 Additional Resources

- [Docker Documentation](https://docs.docker.com/)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [Prisma Deployment](https://www.prisma.io/docs/guides/deployment)
- [NextAuth.js Deployment](https://next-auth.js.org/deployment)

## 💡 Tips

- Gunakan **Docker volumes** untuk persist data
- Setup **automated backups** untuk database
- Implementasi **CI/CD pipeline** untuk deployment otomatis
- Monitor **resource usage** dan scale sesuai kebutuhan
- Gunakan **container orchestration** (Kubernetes) untuk scale besar

# 🐳 Docker Quick Start

Panduan cepat untuk menjalankan SurveyRank dengan Docker.

## Prerequisites

- Docker & Docker Compose installed
- Port 3000 tersedia

## Quick Deploy

```bash
# 1. Setup environment
cp env.production.example .env.production
nano .env.production  # Edit dengan konfigurasi Anda

# 2. Deploy dengan script helper
./deploy.sh start
```

Aplikasi akan berjalan di `http://localhost:3000`

## Management Commands

```bash
./deploy.sh build      # Build Docker image
./deploy.sh start      # Start aplikasi
./deploy.sh stop       # Stop aplikasi
./deploy.sh restart    # Restart aplikasi
./deploy.sh logs       # Lihat logs
./deploy.sh status     # Status container
./deploy.sh backup     # Backup database
./deploy.sh update     # Update aplikasi
./deploy.sh clean      # Cleanup resources
```

## Manual Docker Commands

```bash
# Build
docker build -t surveyrank:latest .

# Run
docker run -d \
  --name surveyrank-app \
  -p 3000:3000 \
  --env-file .env.production \
  -v surveyrank-data:/app/prisma/data \
  surveyrank:latest

# Logs
docker logs -f surveyrank-app

# Stop
docker stop surveyrank-app
docker rm surveyrank-app
```

## Docker Compose

```bash
# Start
docker-compose --env-file .env.production up -d

# Stop
docker-compose down

# Logs
docker-compose logs -f

# Restart
docker-compose restart
```

## Environment Variables

Edit `.env.production`:

```env
DATABASE_URL="file:/app/prisma/data/prod.db"
NEXTAUTH_URL=https://yourdomain.com
NEXTAUTH_SECRET=your-secret-here
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
OPENROUTER_API_KEY=your-openrouter-api-key
CRON_SECRET=your-cron-secret
```

Generate secrets:
```bash
openssl rand -base64 32
```

## Database Management

```bash
# Run migrations
docker exec surveyrank-app npx prisma migrate deploy

# Prisma Studio
docker exec -it surveyrank-app npx prisma studio
# Akses: http://localhost:5555

# Backup
docker exec surveyrank-app cat /app/prisma/data/prod.db > backup.db

# Restore
docker cp backup.db surveyrank-app:/app/prisma/data/prod.db
docker-compose restart
```

## Troubleshooting

### Port sudah digunakan
```bash
# Ubah port di docker-compose.yml
ports:
  - "8080:3000"
```

### Container tidak start
```bash
docker logs surveyrank-app
docker-compose down
docker-compose up -d
```

### Reset database
```bash
docker exec surveyrank-app npx prisma migrate reset
```

## Production Deployment

Lihat [DOCKER_DEPLOYMENT.md](./DOCKER_DEPLOYMENT.md) untuk panduan lengkap deployment production, termasuk:
- Deploy ke VPS/Cloud
- Setup Nginx reverse proxy
- SSL dengan Let's Encrypt
- Deploy ke Cloud platforms (GCP, AWS, Railway)
- Security best practices
- Monitoring & backup strategies

## Support

Untuk dokumentasi lengkap, lihat:
- [DOCKER_DEPLOYMENT.md](./DOCKER_DEPLOYMENT.md) - Panduan deployment lengkap
- [Docker Documentation](https://docs.docker.com/)
- [Next.js Deployment](https://nextjs.org/docs/deployment)

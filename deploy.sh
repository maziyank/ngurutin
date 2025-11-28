#!/bin/bash

# SurveyRank Docker Deployment Script
# Usage: ./deploy.sh [command]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Functions
print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_info() {
    echo -e "${YELLOW}ℹ $1${NC}"
}

# Check if .env.production exists
check_env() {
    if [ ! -f .env.production ]; then
        print_error ".env.production file not found!"
        print_info "Creating from template..."
        cp env.production.example .env.production
        print_info "Please edit .env.production with your configuration"
        exit 1
    fi
    print_success "Environment file found"
}

# Build Docker image
build() {
    print_info "Building Docker image..."
    docker build -t surveyrank:latest .
    print_success "Docker image built successfully"
}

# Start containers
start() {
    check_env
    print_info "Starting containers..."
    docker-compose --env-file .env.production up -d
    print_success "Containers started"
    
    # Wait for container to be ready
    sleep 5
    
    # Run migrations
    print_info "Running database migrations..."
    docker exec surveyrank-app npx prisma migrate deploy
    print_success "Database migrations completed"
    
    print_success "Deployment completed!"
    print_info "Application is running at http://localhost:3000"
}

# Stop containers
stop() {
    print_info "Stopping containers..."
    docker-compose down
    print_success "Containers stopped"
}

# Restart containers
restart() {
    print_info "Restarting containers..."
    docker-compose restart
    print_success "Containers restarted"
}

# View logs
logs() {
    docker-compose logs -f
}

# Show status
status() {
    docker-compose ps
}

# Backup database
backup() {
    BACKUP_FILE="backup-$(date +%Y%m%d-%H%M%S).db"
    print_info "Creating database backup..."
    docker exec surveyrank-app cat /app/prisma/data/prod.db > "$BACKUP_FILE"
    print_success "Database backed up to $BACKUP_FILE"
}

# Update application
update() {
    print_info "Updating application..."
    
    # Backup first
    backup
    
    # Pull latest code
    print_info "Pulling latest code..."
    git pull
    
    # Rebuild
    build
    
    # Restart
    print_info "Restarting with new image..."
    docker-compose up -d
    
    # Run migrations
    print_info "Running database migrations..."
    docker exec surveyrank-app npx prisma migrate deploy
    
    print_success "Update completed!"
}

# Clean up
clean() {
    print_info "Cleaning up Docker resources..."
    docker-compose down -v
    docker system prune -f
    print_success "Cleanup completed"
}

# Show help
help() {
    echo "SurveyRank Docker Deployment Script"
    echo ""
    echo "Usage: ./deploy.sh [command]"
    echo ""
    echo "Commands:"
    echo "  build     - Build Docker image"
    echo "  start     - Start containers and run migrations"
    echo "  stop      - Stop containers"
    echo "  restart   - Restart containers"
    echo "  logs      - View container logs"
    echo "  status    - Show container status"
    echo "  backup    - Backup database"
    echo "  update    - Update application (pull, build, restart)"
    echo "  clean     - Clean up Docker resources"
    echo "  help      - Show this help message"
    echo ""
}

# Main script
case "$1" in
    build)
        build
        ;;
    start)
        start
        ;;
    stop)
        stop
        ;;
    restart)
        restart
        ;;
    logs)
        logs
        ;;
    status)
        status
        ;;
    backup)
        backup
        ;;
    update)
        update
        ;;
    clean)
        clean
        ;;
    help|*)
        help
        ;;
esac

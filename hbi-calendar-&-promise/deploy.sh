#!/bin/bash

# HBI Calendar & Promise - Deployment Helper Script
# This script helps with various deployment scenarios

set -e

echo "🚀 HBI Calendar & Promise - Deployment Helper"
echo "=============================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Functions
show_menu() {
    echo -e "${BLUE}Choose a deployment option:${NC}"
    echo ""
    echo "1) Install dependencies & build"
    echo "2) Build for production"
    echo "3) Start local production server"
    echo "4) Build & test Docker image"
    echo "5) Build & start with Docker Compose"
    echo "6) Show deployment status"
    echo "0) Exit"
    echo ""
}

install_and_build() {
    echo -e "${YELLOW}Installing dependencies...${NC}"
    npm install
    echo -e "${YELLOW}Building application...${NC}"
    npm run build
    echo -e "${GREEN}✓ Build complete!${NC}"
}

build_only() {
    echo -e "${YELLOW}Building application...${NC}"
    npm run build
    echo -e "${GREEN}✓ Build complete!${NC}"
}

start_server() {
    echo -e "${YELLOW}Starting production server...${NC}"
    echo -e "${BLUE}Server will run on http://localhost:3000${NC}"
    echo -e "${BLUE}Press Ctrl+C to stop${NC}"
    npm start
}

build_docker() {
    echo -e "${YELLOW}Building Docker image...${NC}"
    docker build -t hbi-calendar:latest .
    echo -e "${GREEN}✓ Docker image built!${NC}"
    echo -e "${BLUE}Run with: docker run -p 3000:3000 -e GEMINI_API_KEY=your_key hbi-calendar:latest${NC}"
}

docker_compose_start() {
    echo -e "${YELLOW}Starting with Docker Compose...${NC}"
    echo -e "${BLUE}Note: Set GEMINI_API_KEY in .env file first${NC}"
    docker-compose up -d
    echo -e "${GREEN}✓ Container started!${NC}"
    echo -e "${BLUE}Access at: http://localhost:3000${NC}"
    echo -e "${BLUE}Stop with: docker-compose down${NC}"
}

show_status() {
    echo -e "${BLUE}Deployment Status:${NC}"
    echo ""
    
    if [ -d "dist" ]; then
        SIZE=$(du -sh dist | cut -f1)
        echo -e "${GREEN}✓${NC} Build directory: dist/ ($SIZE)"
    else
        echo -e "${RED}✗${NC} Build directory not found (run: npm run build)"
    fi
    
    if [ -f "server.js" ]; then
        echo -e "${GREEN}✓${NC} Production server: server.js"
    else
        echo -e "${RED}✗${NC} Production server not found"
    fi
    
    if [ -f "Dockerfile" ]; then
        echo -e "${GREEN}✓${NC} Docker config: Dockerfile"
    else
        echo -e "${RED}✗${NC} Dockerfile not found"
    fi
    
    if [ -f "netlify.toml" ]; then
        echo -e "${GREEN}✓${NC} Netlify config: netlify.toml"
    else
        echo -e "${RED}✗${NC} netlify.toml not found"
    fi
    
    if [ -f "vercel.json" ]; then
        echo -e "${GREEN}✓${NC} Vercel config: vercel.json"
    else
        echo -e "${RED}✗${NC} vercel.json not found"
    fi
    
    if [ -n "$GEMINI_API_KEY" ]; then
        echo -e "${GREEN}✓${NC} Environment: GEMINI_API_KEY is set"
    else
        echo -e "${YELLOW}⚠${NC} Environment: GEMINI_API_KEY not set (needed for verse feature)"
    fi
    
    echo ""
}

# Main menu loop
while true; do
    show_menu
    read -p "Enter option (0-6): " choice
    
    case $choice in
        1) install_and_build ;;
        2) build_only ;;
        3) start_server ;;
        4) build_docker ;;
        5) docker_compose_start ;;
        6) show_status ;;
        0) echo "Exiting..."; exit 0 ;;
        *) echo -e "${RED}Invalid option${NC}" ;;
    esac
    
    echo ""
    read -p "Press Enter to continue..."
    clear
done

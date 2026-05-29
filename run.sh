#!/bin/bash

# MetroMind Run Script

set -e

cd "$(dirname "$0")"

case "$1" in
  backend)
    echo "Starting MetroMind Backend..."
    cd backend
    if [ ! -d "venv" ]; then
      echo "Creating virtual environment..."
      python3 -m venv venv
    fi
    source venv/bin/activate
    pip install -q -r requirements.txt
    echo "Starting server at http://localhost:8000"
    uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
    ;;

  frontend)
    echo "Starting MetroMind Frontend..."
    cd frontend
    if [ ! -d "node_modules" ]; then
      echo "Installing dependencies..."
      npm install
    fi
    echo "Starting dev server at http://localhost:5173"
    npm run dev
    ;;

  install)
    echo "Installing all dependencies..."

    echo "Setting up backend..."
    cd backend
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt

    cd ../frontend
    echo "Setting up frontend..."
    npm install

    echo "Installation complete!"
    ;;

  *)
    echo "MetroMind - Urban Intelligence Platform"
    echo ""
    echo "Usage: ./run.sh [command]"
    echo ""
    echo "Commands:"
    echo "  install   - Install all dependencies"
    echo "  backend   - Start the backend server"
    echo "  frontend  - Start the frontend dev server"
    echo ""
    echo "Quick start:"
    echo "  1. ./run.sh install"
    echo "  2. Open two terminals:"
    echo "     Terminal 1: ./run.sh backend"
    echo "     Terminal 2: ./run.sh frontend"
    ;;
esac

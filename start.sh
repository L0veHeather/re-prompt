#!/bin/bash
# re-prompt 一键启动脚本
# 同时启动后端 (FastAPI) 和前端 (Vite) 开发服务器

set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

# Colors
GREEN='\033[0;32m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${CYAN}  re-prompt 一键启动${NC}"
echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# --- Check Python venv ---
if [ -d "$ROOT_DIR/venv" ]; then
    VENV_DIR="$ROOT_DIR/venv"
elif [ -d "$BACKEND_DIR/venv" ]; then
    VENV_DIR="$BACKEND_DIR/venv"
else
    echo -e "${YELLOW}⚠ 未找到 Python 虚拟环境，正在创建...${NC}"
    python3 -m venv "$ROOT_DIR/venv"
    VENV_DIR="$ROOT_DIR/venv"
    source "$VENV_DIR/bin/activate"
    pip install -r "$BACKEND_DIR/requirements.txt" -q
    echo -e "${GREEN}✓ 虚拟环境创建完成${NC}"
fi

# --- Check node_modules ---
if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
    echo -e "${YELLOW}⚠ 未找到 node_modules，正在安装前端依赖...${NC}"
    cd "$FRONTEND_DIR" && npm install -q
    echo -e "${GREEN}✓ 前端依赖安装完成${NC}"
fi

# --- Start Backend ---
echo -e "${GREEN}▶ 启动后端 (FastAPI) ...${NC}"
source "$VENV_DIR/bin/activate"
cd "$BACKEND_DIR"
uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!

# --- Start Frontend ---
echo -e "${GREEN}▶ 启动前端 (Vite) ...${NC}"
cd "$FRONTEND_DIR"
npm run dev &
FRONTEND_PID=$!

echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  ✓ 后端运行在: http://localhost:8000${NC}"
echo -e "${GREEN}  ✓ 前端运行在: http://localhost:5173${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${YELLOW}  按 Ctrl+C 停止所有服务${NC}"
echo ""

# --- Handle Ctrl+C to kill both ---
cleanup() {
    echo ""
    echo -e "${YELLOW}正在停止服务...${NC}"
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    wait $BACKEND_PID 2>/dev/null
    wait $FRONTEND_PID 2>/dev/null
    echo -e "${GREEN}✓ 所有服务已停止${NC}"
    exit 0
}

trap cleanup SIGINT SIGTERM

# Wait for both processes
wait

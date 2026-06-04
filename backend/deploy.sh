#!/bin/bash
# 阿里云部署脚本

set -e

echo "=== 注安学习助手 部署脚本 ==="

# 1. 构建 Docker 镜像
echo ">>> 构建镜像..."
docker build -t safety-exam-api:latest .

# 2. 启动服务
echo ">>> 启动服务..."
docker-compose -f docker-compose.prod.yml up -d

# 3. 等待数据库就绪
echo ">>> 等待数据库..."
sleep 10

# 4. 运行数据库迁移 + 种子数据
echo ">>> 填充种子数据..."
docker-compose -f docker-compose.prod.yml exec -T api python -m seed_data.run

echo "=== 部署完成 ==="
echo "API: http://localhost:8000"
echo "Docs: http://localhost:8000/docs"

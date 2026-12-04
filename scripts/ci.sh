
#!/usr/bin/env bash

set -Eeuo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HEALTH_URL="http://localhost:8080/api/health"

echo "======================================"
echo "       TASKHUBLY LOCAL CI/CD"
echo "======================================"

cd "$PROJECT_ROOT"

# 1. Verify Docker
echo ""
echo "[1/5] Checking Docker..."
docker info >/dev/null
echo "Docker is available."

# 2. Run tests and frontend build using Node 22
echo ""
echo "[2/5] Running backend tests and frontend build..."

docker run --rm \
  -v "$PROJECT_ROOT:/workspace" \
  --tmpfs /workspace/node_modules:exec \
  -w /workspace \
  node:22-alpine \
  sh -lc "npm ci && npm run ci"

echo "Tests and frontend build passed."

# 3. Build production Docker images
echo ""
echo "[3/5] Building Docker images..."
docker compose build

# 4. Start or update application services
echo ""
echo "[4/5] Starting TaskHubly..."
docker compose up -d

# 5. Verify API health
echo ""
echo "[5/5] Checking application health..."

HEALTHY=false

for attempt in $(seq 1 30); do
  if curl --fail --silent "$HEALTH_URL"; then
    HEALTHY=true
    break
  fi

  echo "Waiting for API... ($attempt/30)"
  sleep 2
done

if [ "$HEALTHY" != true ]; then
  echo "ERROR: TaskHubly health check failed."
  docker compose ps
  exit 1
fi

echo ""
echo ""
echo "======================================"
echo "       TASKHUBLY CI/CD PASSED"
echo "======================================"

docker compose ps

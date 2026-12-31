#!/usr/bin/env bash
# CYINC ECS 日常更新：拉代码 + 同步前端 + 按需重建 API
# 用法（ECS Workbench / SSH）：
#   cd /var/www/cyinc && bash deploy/scripts/ecs-update.sh

set -euo pipefail

APP_ROOT="${APP_ROOT:-/var/www/cyinc}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.prod.yml}"
BRANCH="${BRANCH:-main}"

cd "$APP_ROOT"

# 鍏煎 docker-compose(v1) 涓?docker compose(v2)
if docker compose version >/dev/null 2>&1; then
  DC="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  DC="docker-compose"
else
  echo "ERROR: neither 'docker compose' nor 'docker-compose' found" >&2
  exit 1
fi
echo "==> using compose command: $DC"

echo "==> git pull ($BRANCH)"
git fetch origin

# 首次用更新前的检出版本作为基线。重建成功才推进，失败重试时不能直接用 HEAD 判断。
API_REV_FILE="$(git rev-parse --git-path cyinc-api-revision)"
if [ ! -s "$API_REV_FILE" ]; then
  git rev-parse HEAD > "$API_REV_FILE"
fi
API_REV="$(cat "$API_REV_FILE")"
git reset --hard "origin/$BRANCH"

# 运行时数据（posts.json + Content/）住在独立的 site-data/，与 myweb/ 物理隔离
SITE_DATA="${SITE_DATA:-$APP_ROOT/site-data}"
mkdir -p "$SITE_DATA/Content" "$SITE_DATA/data"

echo "==> sync frontend docs/ -> myweb/ (runtime data lives in site-data/, untouched)"
mkdir -p myweb
# 前端构建产物里的 posts.json/Content 仅为占位，真正运行数据在 site-data/
rsync -a --delete \
  --exclude='data/posts.json' \
  --exclude='Content/' \
  --exclude='uploads/' \
  docs/ myweb/

echo "==> seed missing git-tracked articles in site-data/Content"
for article in Content/*.html; do
  [ -f "$article" ] || continue
  target="$SITE_DATA/Content/${article##*/}"
  [ -e "$target" ] || cp -n -- "$article" "$target"
done
# 首次迁移：若 site-data 空而旧 myweb 有数据，先搬过来（只补不覆盖）
if [ ! -s "$SITE_DATA/data/posts.json" ] && [ -s myweb/data/posts.json ]; then
  echo "   migrate myweb/data/posts.json -> site-data/data/"
  cp -n myweb/data/posts.json "$SITE_DATA/data/posts.json"
fi
if [ -d myweb/Content ]; then
  cp -rn myweb/Content/. "$SITE_DATA/Content/" 2>/dev/null || true
fi

refresh_blog_index() {
  echo "==> refresh published blog previews, sitemap and RSS"
  $DC -f "$COMPOSE_FILE" exec -T api python -m app.services.blog_index
}

# 前端同步会替换静态预览。立即按已发布目录重建，避免下载后端依赖时出现旧订阅和失效链接。
if curl -fsS --max-time 5 http://127.0.0.1:8000/api/health >/dev/null; then
  if [ ! backend/.env -nt "$API_REV_FILE" ] && git diff --quiet "$API_REV" HEAD -- backend "$COMPOSE_FILE"; then
    echo "API healthy, backend unchanged; reusing running container"
    refresh_blog_index
    exit 0
  fi
  refresh_blog_index || echo "Existing API cannot refresh previews; retry after rebuild"
fi

echo "==> docker compose build & up"
# docker-compose v1.29.2 recreate 有 ContainerConfig bug，改用 build + stop + rm + up 规避

# 备份当前运行容器的镜像，用于健康检查失败时回滚
ROLLBACK_IMG="cyinc-api-rollback"
ROLLBACK_SAVED=0
if $DC -f "$COMPOSE_FILE" ps -q api >/dev/null 2>&1; then
  CID=$($DC -f "$COMPOSE_FILE" ps -q api)
  if docker commit "$CID" "$ROLLBACK_IMG" >/dev/null 2>&1; then
    ROLLBACK_SAVED=1
    echo "   rollback snapshot saved: $ROLLBACK_IMG"
  fi
fi

$DC -f "$COMPOSE_FILE" build api
$DC -f "$COMPOSE_FILE" up -d --no-recreate redis
$DC -f "$COMPOSE_FILE" stop api || true
$DC -f "$COMPOSE_FILE" rm -f api || true
$DC -f "$COMPOSE_FILE" up -d --no-deps api

echo "==> wait for API health"
for i in $(seq 1 30); do
  if curl -sf http://127.0.0.1:8000/api/health >/dev/null; then
    echo "API healthy"
    refresh_blog_index
    git rev-parse HEAD > "$API_REV_FILE"
    # 清理回滚快照
    docker rmi "$ROLLBACK_IMG" 2>/dev/null || true
    $DC -f "$COMPOSE_FILE" ps
    echo "Frontend index:"
    head -c 200 myweb/index.html || true
    echo
    exit 0
  fi
  sleep 2
done

echo "ERROR: API health check failed" >&2
$DC -f "$COMPOSE_FILE" logs --tail=80 api

# ── 回滚 ──
if [ "$ROLLBACK_SAVED" = "1" ]; then
  echo "==> rolling back to previous version..."
  $DC -f "$COMPOSE_FILE" stop api || true
  $DC -f "$COMPOSE_FILE" rm -f api || true
  # docker-compose 镜像命名规则：<项目目录名>_<服务名>
  docker tag "$ROLLBACK_IMG" "cyinc_api:latest" 2>/dev/null || true
  $DC -f "$COMPOSE_FILE" up -d --no-deps --no-build api

  echo "==> rollback: waiting for API health..."
  for i in $(seq 1 15); do
    if curl -sf http://127.0.0.1:8000/api/health >/dev/null; then
      echo "Rollback API healthy — previous version restored"
      docker rmi "$ROLLBACK_IMG" 2>/dev/null || true
      exit 1
    fi
    sleep 2
  done
  echo "ERROR: rollback also failed!" >&2
  $DC -f "$COMPOSE_FILE" logs --tail=80 api
fi
exit 1

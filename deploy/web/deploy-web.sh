#!/usr/bin/env bash
# Build the Linear-style web app and ship it to the Contabo Plane stack.
#
#   deploy/web/deploy-web.sh staging      # /opt/plane-staging (127.0.0.1:8095, no workers)
#   deploy/web/deploy-web.sh production   # /opt/plane (plane.falkram.com)
#
# Only the `web` service is custom. The image is plain nginx serving apps/web/build/client,
# tagged with the git commit, and selected by docker-compose.override.yml in the stack folder.
# Rollback: set the previous tag in that override file and `docker compose up -d web`.
# Production also takes a pg_dump into /opt/backups/plane first.
set -euo pipefail

TARGET="${1:-}"
HOST="${PLANE_HOST:-contabo}"
case "$TARGET" in
  staging) STACK=/opt/plane-staging; PROJECT=plane-staging; URL=http://127.0.0.1:8095/ ;;
  production) STACK=/opt/plane; PROJECT=plane; URL=http://127.0.0.1/ ;;
  *) echo "usage: $0 staging|production" >&2; exit 2 ;;
esac

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
SHA="$(git rev-parse --short HEAD)"
if [[ -n "$(git status --porcelain -- apps packages)" ]]; then
  echo "Uncommitted changes in apps/ or packages/: commit first so the tag ($SHA) means something." >&2
  exit 1
fi

echo "==> Building web at $SHA"
pnpm turbo run build --filter=web...

BUILD_DIR="/opt/plane-linear-build/$SHA"
echo "==> Uploading to $HOST:$BUILD_DIR"
ssh "$HOST" "mkdir -p $BUILD_DIR"
rsync -az --delete apps/web/build/client/ "$HOST:$BUILD_DIR/client/"
rsync -az deploy/web/Dockerfile deploy/web/nginx.conf "$HOST:$BUILD_DIR/"

if [[ "$TARGET" == production ]]; then
  echo "==> Backing up the production database"
  ssh "$HOST" "mkdir -p /opt/backups/plane && docker exec plane-plane-db-1 sh -c 'PGPASSWORD=\$POSTGRES_PASSWORD pg_dump -h 127.0.0.1 -U plane -Fc plane' > /opt/backups/plane/plane-\$(date +%Y%m%d-%H%M)-predeploy.dump && ls -la /opt/backups/plane | tail -2"
fi

echo "==> Building image plane-frontend-linear:$SHA and switching $PROJECT to it"
ssh "$HOST" bash -s <<EOF
set -euo pipefail
cd $BUILD_DIR
docker build -q -t plane-frontend-linear:$SHA .
cd $STACK
cp docker-compose.override.yml docker-compose.override.yml.bak-\$(date +%Y%m%d-%H%M%S)
sed -i -E 's#image: plane-frontend-linear:[A-Za-z0-9._-]+#image: plane-frontend-linear:$SHA#' docker-compose.override.yml
docker compose -p $PROJECT up -d web
for i in \$(seq 1 30); do
  s=\$(docker inspect -f '{{.State.Health.Status}}' $PROJECT-web-1 2>/dev/null || true)
  [ "\$s" = healthy ] && break; sleep 2
done
echo "web: \$(docker inspect -f '{{.Config.Image}} {{.State.Health.Status}}' $PROJECT-web-1)"
curl -s -o /dev/null -w "HTTP %{http_code}\n" $URL
EOF

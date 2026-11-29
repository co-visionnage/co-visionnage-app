set -eu
cd "$1"
expected_sha=$2
image_tag=$3
case "$expected_sha" in ''|*[!0-9a-f]*) exit 2 ;; esac
[ "${#expected_sha}" -eq 40 ] || exit 2
[ "$image_tag" = "$(printf '%.7s' "$expected_sha")" ] || exit 2
DEPLOY_LOCK_FILE=${DEPLOY_LOCK_FILE:-"$HOME/.notrecinema-deploy.lock"}
exec 9>"$DEPLOY_LOCK_FILE"
flock -w 300 9
is_current() {
  main_sha=$(git ls-remote https://github.com/co-visionnage/co-visionnage-app.git refs/heads/main | cut -f1)
  [ "$main_sha" = "$expected_sha" ]
}
if ! is_current; then
  printf '%s\n' 'Skipped stale deployment'
  exit 0
fi
export APP_IMAGE_TAG=$image_tag
docker compose -f docker-compose.prod.yml pull app
if ! is_current; then
  printf '%s\n' 'Skipped deployment superseded during image download'
  exit 0
fi
previous_image=$(docker inspect notrecinema-app --format '{{.Config.Image}}' 2>/dev/null || true)
docker compose -f docker-compose.prod.yml up -d --remove-orphans app
for attempt in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
  status=$(curl -sS --max-time 5 -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/) || status=unreachable
  if [ "$status" = 200 ]; then
    sh ./check-posters.sh
    printf '%s\n' 'Deployment healthy'
    exit 0
  fi
  sleep 2
done
if [ -n "$previous_image" ]; then
  APP_IMAGE_TAG=${previous_image##*:}
  export APP_IMAGE_TAG
  docker compose -f docker-compose.prod.yml up -d --remove-orphans app
fi
printf '%s\n' 'Deployment failed health check' >&2
exit 1

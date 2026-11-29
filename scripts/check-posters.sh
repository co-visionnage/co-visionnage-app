set -eu
posters=$(docker exec -i notrecinema-postgres sh -c 'exec psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -At' <<'SQL'
SELECT DISTINCT ON (split_part(image_url, '/', 3)) image_url
FROM public.family_series
WHERE image_url ~ '^https?://'
ORDER BY split_part(image_url, '/', 3), image_url;
SQL
)
if [ -z "$posters" ]; then
  printf '%s\n' 'No remote posters to check'
  exit 0
fi
printf '%s\n' "$posters" | while IFS= read -r poster; do
  case "$poster" in
    https://media.notrecinema.ru/*) provider=storage ;;
    https://image.tmdb.org/*) provider=tmdb ;;
    https://m.media-amazon.com/*) provider=omdb ;;
    https://*.svc.cdn.yandex.net/*|https://image.openmoviedb.com/*|https://kinopoiskapiunofficial.tech/*|https://st.kp.yandex.net/*) provider=kinopoisk ;;
    *) provider=other ;;
  esac
  result=$(curl -sS --max-time 15 --retry 2 --retry-delay 1 --retry-all-errors -G -o /dev/null -w '%{http_code} %{content_type}' --data-urlencode "url=$poster" --data-urlencode 'w=64' --data-urlencode 'q=75' http://127.0.0.1:3000/_next/image) || result=unreachable
  case "$result" in
    '200 image/'*) printf '%s %s\n' "$provider" "$result" ;;
    *) printf '%s %s\n' "$provider" "$result" >&2; exit 1 ;;
  esac
done

#!/bin/zsh
set -eu
cd -- "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v cloudflared >/dev/null; then
  echo "Cần cài Cloudflare Tunnel một lần bằng lệnh brew install cloudflared"
  exit 1
fi
if [[ ! -d node_modules/ws || ! -d node_modules/three || ! -d node_modules/qrcode-generator || ! -d node_modules/@fontsource-variable/nunito || ! -d node_modules/@fontsource-variable/baloo-2 ]]; then
  npm ci --no-audit --no-fund
fi
export HOST=127.0.0.1 PORT="${ONLINE_PORT:-3001}"
log=$(mktemp)
node server.js > "$log" 2>&1 &
game=$!
trap 'kill "$game" ${tunnel:-} 2>/dev/null || true; unlink "$log"' EXIT
trap 'exit 0' INT TERM
for attempt in {1..60}; do
  if grep -q 'localhost:' "$log"; then break; fi
  if ! kill -0 "$game" 2>/dev/null; then cat "$log"; exit 1; fi
  sleep 0.2
done
grep -q 'localhost:' "$log" || exit 1
echo "Đang mở game công khai qua Cloudflare. Giữ cửa sổ này mở, nhấn Control + C để dừng."
for round in {1..3}; do
  : > "$log"
  cloudflared tunnel --url "http://127.0.0.1:$PORT" >> "$log" 2>&1 &
  tunnel=$!
  for attempt in {1..90}; do
    kill -0 "$game" 2>/dev/null || exit 1
    kill -0 "$tunnel" 2>/dev/null || break
    url=$(grep -Eo 'https://[a-z0-9-]+\.trycloudflare\.com' "$log" | head -1)
    if [[ -n "$url" ]]; then
      for check in {1..12}; do
        if curl -fsS --max-time 3 "$url/network.js" 2>/dev/null | grep -q gameOrigin; then
          echo "$url"
          open "$url"
          while kill -0 "$game" 2>/dev/null && kill -0 "$tunnel" 2>/dev/null; do sleep 2; done
          exit 0
        fi
        sleep 1
      done
      break
    fi
    sleep 0.5
  done
  kill "$tunnel" 2>/dev/null || true
  wait "$tunnel" 2>/dev/null || true
  unset tunnel
  echo "Chưa kết nối được Cloudflare (lần $round/3)."
done
cat "$log"
exit 1

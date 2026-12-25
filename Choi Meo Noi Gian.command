#!/bin/zsh
set -eu
cd -- "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
export PORT="${PORT:-3000}"
address="http://localhost:$PORT"
if curl --fail --silent --max-time 2 "$address/" | grep -q 'Mèo Nội Gián'; then
  open "$address/"
  exit 0
fi
if ! command -v node >/dev/null || ! command -v npm >/dev/null; then
  echo "Cần cài Node.js 22 trở lên để mở máy chủ."
  exit 1
fi
if [[ ! -d node_modules/@libsql/client || ! -f node_modules/three/build/three.module.min.js || ! -d node_modules/ws || ! -d node_modules/qrcode-generator || ! -d node_modules/@fontsource-variable/baloo-2 || ! -d node_modules/@fontsource-variable/nunito ]]; then
  npm ci --no-audit --no-fund
fi
echo "Giữ cửa sổ này mở trong khi chơi. Nhấn Control + C để tắt máy chủ."
(
  for attempt in {1..30}; do
    if curl --fail --silent --max-time 1 "$address/" | grep -q 'Mèo Nội Gián'; then
      open "$address/"
      break
    fi
    sleep 0.25
  done
) &
exec node server.js

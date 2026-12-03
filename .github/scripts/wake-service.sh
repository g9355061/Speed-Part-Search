#!/usr/bin/env bash
# Retry only this read-only authenticated request, never a delivery/write POST.
set -euo pipefail
: "${BASE_URL:?缺少 BASE_URL}"
: "${CRON_SECRET:?缺少 CRON_SECRET}"

for attempt in 1 2 3 4 5 6; do
  code=$(curl -sS --connect-timeout 10 --max-time 60 -o /dev/null -w '%{http_code}' \
    -H "x-cron-secret: $CRON_SECRET" \
    "${BASE_URL%/}/api/demand-forecast?mode=cached") || code=000
  if [ "$code" = 200 ]; then
    echo "網站已喚醒，排程授權驗證成功。"
    exit 0
  fi
  # Bad credentials/redirects must fail immediately, rather than hide a config error.
  case "$code" in
    000|408|429|5??) ;;
    *) echo "::error::排程授權或路徑錯誤 HTTP $code"; exit 1 ;;
  esac
  if [ "$attempt" -lt 6 ]; then
    echo "網站尚未就緒 HTTP ${code}（第 ${attempt}/6 次），稍後重試。"
    sleep "${WAKE_RETRY_DELAY_SECONDS:-10}"
  fi
done
echo "::error::六次喚醒嘗試仍未成功，停止排程以避免執行不完整。"
exit 1

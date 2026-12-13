#!/bin/sh
# Web build used by Vercel. EXPO_PUBLIC_DEMO=1 (set only on the demo
# project) builds the portfolio demo; otherwise the real app.
set -e
if [ "$EXPO_PUBLIC_DEMO" = "1" ]; then
  npm run build:demo
else
  npx expo export --platform web
fi

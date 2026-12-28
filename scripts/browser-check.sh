#!/bin/bash
set -eu
python -m http.server 8098 --bind 127.0.0.1 -d connected >/dev/null 2>&1 &
pid=$!
trap 'kill "$pid"' EXIT
sleep 1
kill -0 "$pid"
export CHROME="${CHROME:-$(python -c 'from playwright.sync_api import sync_playwright; p=sync_playwright().start();print(p.chromium.executable_path);p.stop()')}"
for suite in home inbox community worker staff accessibility; do python "tests/$suite.py"; done

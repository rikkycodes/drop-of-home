#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose run --rm --no-deps -u "$(id -u):$(id -g)" -v "$PWD:/work" -w /work api python scripts/public.py

#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
umask 077
if ! docker info >/dev/null 2>&1; then
  echo "Start Docker Desktop and run bash start.sh again."
  exit 1
fi
mode="${1:---upgrade}"
case "$mode" in --fresh|--upgrade) ;; *) echo "Use bash start.sh or bash start.sh --fresh"; exit 2;; esac
old="dropofhomev6-db-1"
if [ ! -e .env ]; then
  if docker volume inspect dropofhomeflagship_pgdata >/dev/null 2>&1; then
    echo "Flagship data exists. Use the original Flagship directory with its .env file."
    exit 1
  fi
  if [ "$mode" = "--upgrade" ] && ! docker exec "$old" pg_isready -U postgres -d drop >/dev/null 2>&1; then
    echo "Start V6 first with docker compose up -d in the old project, then retry. For an empty demo run bash start.sh --fresh."
    exit 1
  fi
  python3 - "$mode" <<'PY'
import sys,secrets,subprocess
keys={k:secrets.token_hex(24) for k in ['DB_PASS','GRAFANA_PASS','JWT_KEY','ADMIN_PASS','HOSPITAL_PASS']}
if sys.argv[1]=='--upgrade':
    for k in ['ADMIN_PASS','HOSPITAL_PASS']:
        value=subprocess.check_output(['docker','exec','dropofhomev6-api-1','printenv',k],text=True).strip()
        if len(value)!=48 or not all(c in '0123456789abcdef' for c in value):
            sys.exit('Unexpected old staff credential format. No data changed.')
        keys[k]=value
with open('.env','x') as f:
    for k,v in keys.items():print(k+'='+v,file=f)
    print('IMPORT_V6='+str(int(sys.argv[1]=='--upgrade')),file=f)
PY
fi
docker compose up -d --build --wait db cache
if grep -qx 'IMPORT_V6=1' .env; then
  marker=$(docker compose exec -T db psql -U postgres -d drop -Atc "SELECT coalesce(to_regclass('public.doh_import_flagship')::text,'')")
  if [ -z "$marker" ]; then
    echo 'Copying an isolated snapshot of your existing demo. V6 will not be modified.'
    docker exec "$old" pg_dump -U postgres -d drop -Fc --no-owner --no-acl > .v6-snapshot.tmp
    mv .v6-snapshot.tmp .v6-snapshot.dump
    docker compose exec -T db pg_restore -U postgres -d drop --no-owner --no-acl --single-transaction < .v6-snapshot.dump
    docker compose exec -T db psql -v ON_ERROR_STOP=1 -U postgres -d drop -c 'CREATE TABLE doh_import_flagship (copied_at timestamptz DEFAULT now()); INSERT INTO doh_import_flagship DEFAULT VALUES;'
  fi
fi
docker compose up --build -d --wait
echo "Drop of Hope Flagship  http://localhost:3007"
echo "API docs          http://localhost:8007/docs"
echo "Use fictional details. Keep .env and .v6-snapshot.dump private."
if [ "${DOH_LITE:-0}" != "1" ]; then
  echo "Starting the local Ollama service. Cited search works while the first model downloads."
  if docker compose --profile ai up -d ollama; then
    for attempt in {1..20}; do
      if docker compose --profile ai exec -T ollama ollama list >/dev/null 2>&1; then break; fi
      sleep 1
    done
    if docker compose --profile ai exec -T ollama ollama show qwen2.5:0.5b >/dev/null 2>&1 || docker compose --profile ai exec -T ollama ollama pull qwen2.5:0.5b; then
      echo 'Local model ready.'
    else
      echo 'Ollama model unavailable. Using local extractive answers.'
    fi
  else
    echo 'Ollama unavailable. Using local extractive answers.'
  fi
fi
if [ "${DOH_LITE:-0}" != "1" ] && [ "${DOH_OPS:-1}" = "1" ]; then
  if docker compose --profile ops up -d --build prometheus grafana mlflow; then
    echo 'Grafana http://localhost:3017/d/home  (admin and GRAFANA_PASS from .env)'
    echo 'MLflow http://localhost:5017  ·  Prometheus http://localhost:9097'
  else
    echo 'Optional monitoring services failed to start. The main app can run independently.'
  fi
fi

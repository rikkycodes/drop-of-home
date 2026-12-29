#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
repo=rikkycodes/drop-of-hope
if ! command -v gh >/dev/null; then brew install gh; fi
gh auth status --hostname github.com >/dev/null 2>&1 || gh auth login --hostname github.com --git-protocol https --web --scopes workflow
[[ "$(gh api user --jq .login)" == rikkycodes ]] || { echo 'Select rikkycodes in GitHub CLI first.'; exit 1; }
if [[ ! -d .git ]]; then
 git init -b main
 git add --pathspec-from-file=RELEASE_FILES
 git add RELEASE_FILES
 git -c user.name=rikkycodes -c user.email=rikkycodes@users.noreply.github.com commit -qm "Release Drop of Hope coordination pilot and local simulator"
fi
[[ "$(git rev-list --count HEAD)" == 1 && "$(git branch --show-current)" == main ]] || { echo 'Use the freshly extracted release.'; exit 1; }
git diff --quiet HEAD --
diff -u RELEASE_FILES <(git ls-files | grep -vx RELEASE_FILES)
if ! gh repo view "$repo" --json visibility >/dev/null 2>&1; then
 gh repo create "$repo" --private --homepage https://drop-of-hope-india.netlify.app/ --description "Blood donor coordination with location-based matching, request tracking and a local ML and retrieval simulator"
fi
[[ "$(gh repo view "$repo" --json visibility --jq .visibility)" == PRIVATE ]] || { echo 'Expected a private repository. Stopping.'; exit 1; }
remote="https://github.com/$repo.git"
if ! git remote get-url origin >/dev/null 2>&1; then git remote add origin "$remote"; fi
[[ "$(git remote get-url --push origin)" == "$remote" ]] || exit 1
gitgh() { git -c credential.helper= -c 'credential.helper=!gh auth git-credential' "$@"; }
gitgh push -u origin main
[[ "$(gitgh ls-remote origin refs/heads/main | cut -f1)" == "$(git rev-parse HEAD)" ]]
echo "Verified private upload to https://github.com/$repo"
gh repo edit "$repo" --add-topic fastapi,postgresql,postgis,redis,docker,rag,xgboost,mlops,supabase,healthcare || echo 'Upload verified. Topics could not be updated.'

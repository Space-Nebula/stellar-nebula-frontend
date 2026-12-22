#!/usr/bin/env bash
set -euo pipefail

usage() {
  cat <<'EOF'
Usage:
  scripts/deploy.sh build
  scripts/deploy.sh vercel [--prod]
  scripts/deploy.sh docker IMAGE

Commands:
  build          Install dependencies and create the local Vite production build.
  vercel         Deploy the linked Vercel project (preview by default).
  vercel --prod  Deploy the linked Vercel project to production.
  docker IMAGE   Build and push the production Docker image with the given tag.
EOF
}

fail() {
  printf 'deploy: %s\n' "$*" >&2
  exit 1
}

repo_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_root"

command_name="${1:-}"
if [[ -z "$command_name" || "$command_name" == "-h" || "$command_name" == "--help" ]]; then
  usage
  exit 0
fi
shift

case "$command_name" in
  build)
    [[ $# -eq 0 ]] || fail "'build' does not accept arguments"
    command -v npm >/dev/null 2>&1 || fail "npm is required"
    npm ci
    npm run build
    ;;
  vercel)
    [[ $# -le 1 ]] || fail "'vercel' accepts only the optional --prod flag"
    production_flag=()
    if [[ $# -eq 1 ]]; then
      [[ "$1" == "--prod" ]] || fail "unknown Vercel option: $1"
      production_flag=(--prod)
    fi
    command -v vercel >/dev/null 2>&1 || fail "install and authenticate the Vercel CLI first"
    vercel deploy --yes "${production_flag[@]}"
    ;;
  docker)
    [[ $# -eq 1 ]] || fail "'docker' requires exactly one image tag"
    image="$1"
    command -v docker >/dev/null 2>&1 || fail "Docker is required"
    docker build --pull --file Dockerfile.prod --tag "$image" .
    docker push "$image"
    ;;
  *)
    usage >&2
    fail "unknown command: $command_name"
    ;;
esac

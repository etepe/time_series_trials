#!/usr/bin/env bash
# =============================================================
# Freeride Viewer - Deploy to Google Cloud Storage
# =============================================================
# Usage: ./deploy-gcp.sh <BUCKET_NAME>
# Example: ./deploy-gcp.sh freeride-viewer
#
# This script:
#   1. Builds the Vite project
#   2. Syncs dist/ to the GCS bucket
#   3. Sets cache headers for optimal performance
# =============================================================

set -euo pipefail

BUCKET_NAME="${1:?Usage: $0 <BUCKET_NAME>}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "${SCRIPT_DIR}")"

cd "${PROJECT_DIR}"

echo "==> Building project..."
npm run build

echo "==> Deploying to gs://${BUCKET_NAME}..."
gsutil -m rsync -r -d dist/ "gs://${BUCKET_NAME}"

echo "==> Setting cache headers..."
# HTML files: short cache (5 min) for quick updates
gsutil -m setmeta -h "Cache-Control:public, max-age=300" "gs://${BUCKET_NAME}/index.html"

# JS/CSS with hashed filenames: long cache (1 year)
gsutil -m setmeta -h "Cache-Control:public, max-age=31536000, immutable" "gs://${BUCKET_NAME}/assets/**" 2>/dev/null || true

echo ""
echo "============================================"
echo "  Deployed successfully!"
echo "  URL: https://storage.googleapis.com/${BUCKET_NAME}/index.html"
echo "============================================"

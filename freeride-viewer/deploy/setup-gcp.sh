#!/usr/bin/env bash
# =============================================================
# Freeride Viewer - Google Cloud Storage Bucket Setup (one-time)
# =============================================================
# Usage: ./setup-gcp.sh <BUCKET_NAME> [REGION]
# Example: ./setup-gcp.sh freeride-viewer europe-west1
#
# Prerequisites:
#   1. gcloud CLI installed: https://cloud.google.com/sdk/docs/install
#   2. Authenticated: gcloud auth login
#   3. Project set: gcloud config set project YOUR_PROJECT_ID
# =============================================================

set -euo pipefail

BUCKET_NAME="${1:?Usage: $0 <BUCKET_NAME> [REGION]}"
REGION="${2:-europe-west1}"

echo "==> Creating GCS bucket: gs://${BUCKET_NAME} in ${REGION}..."
gsutil mb -l "${REGION}" "gs://${BUCKET_NAME}" 2>/dev/null || echo "    Bucket already exists, skipping."

echo "==> Setting public access..."
gsutil iam ch allUsers:objectViewer "gs://${BUCKET_NAME}"

echo "==> Configuring static website hosting..."
gsutil web set -m index.html -e index.html "gs://${BUCKET_NAME}"

echo "==> Enabling CORS for web access..."
cat > /tmp/cors-config.json << 'CORS'
[
  {
    "origin": ["*"],
    "method": ["GET", "HEAD"],
    "responseHeader": ["Content-Type", "Access-Control-Allow-Origin"],
    "maxAgeSeconds": 3600
  }
]
CORS
gsutil cors set /tmp/cors-config.json "gs://${BUCKET_NAME}"
rm /tmp/cors-config.json

echo ""
echo "============================================"
echo "  Bucket setup complete!"
echo "  URL: https://storage.googleapis.com/${BUCKET_NAME}/index.html"
echo ""
echo "  Next steps:"
echo "  1. Run: cd freeride-viewer && ./deploy/deploy-gcp.sh ${BUCKET_NAME}"
echo "  2. Add GitHub Secrets for CI/CD (see deploy-gcp.yml)"
echo "============================================"

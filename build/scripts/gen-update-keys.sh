#!/usr/bin/env bash
# Generate Cybrsoft's update-signing key pairs (primary + secondary/rotation).
# Run ONLY by the one-time setup-update-signing workflow, on GitHub's runner:
# the private keys go straight into repo secrets and are then shredded.
#
# Usage: build/scripts/gen-update-keys.sh <outdir>
# Writes, for NAME in primary secondary:
#   NAME.key.pem   RSA-4096 private key (SECRET — never commit, log or upload)
#   NAME.der       self-signed X.509 certificate, DER: compiled into the updater
#   NAME.pub.pem   public key, PEM: used by `mar -v` in CI
# Refuses to touch an outdir that already has files, so keys can't be
# replaced by accident.
set -euo pipefail
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

OUT="${1:?usage: gen-update-keys.sh <outdir>}"
if [ -d "${OUT}" ] && [ -n "$(ls -A "${OUT}")" ]; then
  die "${OUT} is not empty; refusing to overwrite update-signing keys"
fi
command -v openssl >/dev/null || die "openssl is required"
mkdir -p "${OUT}"
chmod 700 "${OUT}"
umask 077

for name in primary secondary; do
  openssl genrsa -out "${OUT}/${name}.key.pem" 4096 2>/dev/null
  openssl req -new -x509 -key "${OUT}/${name}.key.pem" -sha384 -days 36500 \
    -subj "/O=Cybrsoft/CN=Cybrsoft Browser update signing (${name})" \
    -outform DER -out "${OUT}/${name}.der"
  openssl pkey -in "${OUT}/${name}.key.pem" -pubout -out "${OUT}/${name}.pub.pem"
done
ok "update-signing keys written to ${OUT} (private keys: *.key.pem — keep secret)"

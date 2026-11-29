"""Sign a MAR digest with Cybrsoft's update-signing key.

Usage: sign_digest.py <key.pem> <digest_b64> <out.sig>

<digest_b64> is the output of `mar --hash sha384 unsigned.mar` (mozilla-releng
build-mar): the SHA-384 of the MAR with its signature placeholder in place.
Writes the raw RSA PKCS#1 v1.5 signature over that prehashed digest, which is
what `mar --add-signature` injects and Firefox's updater verifies. Never prints
key material.
"""
import base64
import binascii
import sys

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa, utils


def main(argv):
    if len(argv) != 4:
        sys.exit("usage: sign_digest.py <key.pem> <digest_b64> <out.sig>")
    key_path, digest_b64, out_path = argv[1:]
    try:
        digest = base64.b64decode(digest_b64.strip(), validate=True)
    except (binascii.Error, ValueError):
        sys.exit("digest is not valid base64")
    if len(digest) != 48:
        sys.exit(f"expected a 48-byte SHA-384 digest, got {len(digest)} bytes")
    with open(key_path, "rb") as f:
        key = serialization.load_pem_private_key(f.read(), password=None)
    if not isinstance(key, rsa.RSAPrivateKey) or key.key_size != 4096:
        sys.exit("signing key must be RSA-4096")
    sig = key.sign(digest, padding.PKCS1v15(), utils.Prehashed(hashes.SHA384()))
    with open(out_path, "wb") as f:
        f.write(sig)
    print(f"signed: {len(sig)}-byte signature written to {out_path}")


if __name__ == "__main__":
    main(sys.argv)

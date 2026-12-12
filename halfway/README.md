# Halfway

A private, end-to-end encrypted web app for one couple: live drawing, photos, heartbeats, moods, a shared countdown, daily questions, games, open-when and time-locked letters, voice notes.

Live: https://halfway.ishir1089.workers.dev (deployed by `.github/workflows/deploy-halfway.yml` on every push to `main` touching `halfway/**`).

## How it works

- `app/` is the web app (plain ES modules, no build step), served as Worker static assets with a strict CSP.
- `worker/` is the Cloudflare Worker: `Space` Durable Object (one per couple: member public keys, encrypted store-and-forward queue, push, time-lock shares) and `Directory` (invite lookups, rate limits).
- Every device has non-extractable P-256 ECDH + ECDSA keys. Pairing uses a one-time code (`HW-` + 20 base32 chars); the couple key (256-bit) is wrapped device-to-device and never reaches the server. Items are AES-256-GCM, padded to size buckets, signed per device, and deleted from the relay on delivery (7-day max).
- Local data is encrypted at rest (`app/js/core/store.js`): item contents, photos/voice blobs and incoming chunks are AES-GCM under a random device storage key. That key, the couple keys and the device's private keys sit in a local vault: wrapped by a non-extractable key when the app lock is off, PIN-wrapped (PBKDF2) when it's on. Locking drops them from memory.
- Removing a device rotates the couple key: a new epoch key is ECDH-wrapped to each remaining device in a signed `rekey` item; envelopes carry the epoch (`ep`, signed and bound into the AAD). Old epoch keys are kept to read older items and time-locked letters.
- Photos, drawings and voice notes live only in each phone's IndexedDB. A new phone restores from the partner's phone (Settings → Partner got a new phone), or from an encrypted `.halfway` backup.

## Develop

```
cd halfway/worker && npm ci
npm test                                   # relay + crypto end-to-end tests (node --test)
echo HW_DEV=1 > .dev.vars                  # local only: disables rate limits
npx wrangler dev --port 8787 --ip 127.0.0.1
python3 ../tests/harness.py                # pairs two simulated iPhones through the UI
python3 ../tests/test_us.py                # one test per tab: test_<tab>.py
```

Feature modules follow `FEATURE_API.md`. Never run `wrangler deploy` by hand; push to `main`.

# Meetscalc

A static, single-page JavaScript conversion of the workbook’s `Price model` sheet. The app evaluates the Numbers formulas in the browser and keeps the source’s encrypted label cells as OpenPGP ciphertext. A visitor may decrypt those labels locally with their own key; the page does not save or transmit the key, passphrase, or plaintext.

The Numbers-style sheet view is available at `/meetscalc/beta`. Its source input cells are editable and recalculate the dependent values; the PGP label cells remain ciphertext and the page has no decryption controls. Row and column sizes and visibility are browser-local.

## Run locally

Open `index.html` through a static file server. The page has no build step or runtime service. The OpenPGP.js CDN script is included in the document head with the integrity value supplied for this deployment.

## Formula behavior

- `F3:F8` and `F13` accept only `0` or `1`; invalid entries show the workbook’s `must be 1 or 0` message and make the validated branch report `Fix the inputs`.
- `F9` rounds up to an integer. `F10` rounds up to a multiple of 30 and selects the same threshold formulas as the source.
- `C11` and `C12` derive from `C10`. The amount, share rate, products, nearest-five round-down, and split recalculate on every input edit.
- The seven scale formulas in rows 26–32 retain the source workbook’s unresolved `#REF!` inputs.

## DigitalOcean

`app.yaml` follows the static-site layout used by the supplied DigitalOcean example. It routes `/meetscalc` to the app and redirects `/` on either custom domain to `https://www.yourdaughterisaslut.online/meetscalc`.

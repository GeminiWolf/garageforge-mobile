# Plan: add a car by scanning its licence disc

## Goal

A mechanic points the phone at the licence disc on the windscreen. In about two
seconds the plate, VIN, engine number, colour, make and model are filled in. The
mechanic confirms the catalogue match and saves. Everything happens on the phone;
no outside vehicle database is involved.

## What the disc gives us (verify first)

The licence disc carries a PDF417 barcode. From memory, the disc's barcode is
**plain text** with fields separated by `%`, unlike the driving licence card,
whose barcode is RSA-encrypted. Expected fields, in roughly this order:

| Field                    | Use in GarageForge                      |
| ------------------------ | --------------------------------------- |
| Licence number           | Ignore                                  |
| Registration (plate)     | `plate`                                 |
| Vehicle description      | Ignore (e.g. "Hatch back")              |
| Make                     | Match against catalogue makes           |
| Model / series           | Fuzzy-match against catalogue models    |
| Colour                   | New `colour` field                      |
| VIN                      | New `vin` field (backend already has it)|
| Engine number            | `engineNumber`                          |
| Expiry date              | Optional: "Licence expired" flag        |

**The model year is not on the disc.** The mechanic still picks the year and
version, but make and model arrive pre-selected.

This is unconfirmed. Phase 0 settles it before any code is written.

## User flow

1. **Add car** screen gets a primary **Scan licence disc** button above the
   four catalogue steps. "Choose from the catalogue" and "Type it in" stay as
   they are.
2. **Scanner**: full-screen camera with a wide, short frame guide shaped like a
   PDF417 barcode, a torch toggle (workshops are dim and windscreens glare),
   and "Type it in instead". There is no shutter button: it reads on its own,
   gives a haptic tick, and moves on.
3. **Review**: the same Add car form, pre-filled. Scanned fields show a small
   "From disc" marker and stay editable. Make and model are matched to the
   catalogue (the same step rows, already filled); year and version are
   highlighted as the next things to choose. If the match is unsure, the model
   step stays open with the closest suggestions at the top.
4. **Already in the garage?** Before showing the form, look for the car among
   the saved ones (see "Matching saved cars" below). If it's found: "This car
   is already in your garage. Start a job?" → opens that car. This is the
   common case for a returning customer.
5. Save → the car starts with a job, as now.

## Matching saved cars

Matching runs on the phone against the local store, so it works offline. It
also covers cars added before this feature, which have no VIN.

Check in this order and stop at the first hit:

1. **Plate.** Compare with `squash()` from `src/utils/carInfo.ts`, so
   "CA 123-456" and "ca123456" match.
2. **Engine number.** Already a field, and unique to the engine. Compare after
   upper-casing and stripping spaces.
3. **VIN.** Only for cars saved after this feature ships.
4. **No exact hit.** If saved cars of the same make and model have no plate
   and no VIN, ask "Is it one of these?" and list them with the customer name,
   plate (if any) and last mileage. Offer "No, it's a new car" as the last
   option.

If more than one car matches at the same step (rare, such as a plate moved to
a new car), list them and let the mechanic choose.

### Filling in from the disc

Once a car is matched, the disc's values update it:

- **Blank fields** (VIN, colour, engine number, plate) are filled in straight
  away, with a short note: "Added VIN and colour from the disc."
- **Fields that differ** from what's saved, such as a new plate after a change
  of ownership, are listed with the old and new values side by side, each
  with a checkbox defaulting to off. Nothing is overwritten without the
  mechanic's confirmation.
- The update goes through the normal `updateVehicle` path, so it syncs like
  any other edit.

Older cars pick up their VIN the first time they come back and are scanned. No
one has to go back and enter them by hand.

Wrong barcodes get a clear message: "That's a driving licence. Scan the disc on
the windscreen."

## Build

### Phase 0: confirm the format (needs you)

- Scan 3–5 real discs with any PDF417 reader app and save the raw text (blur or
  change the plate and VIN before sharing them).
- These become test fixtures in `src/utils/__fixtures__/licenceDisc/`.
- If the barcode turns out to be encrypted, stop and reassess: decoding would
  then rely on a key published by reverse engineering, which raises a legal
  question worth answering before shipping.

### Phase 1: parser (pure TypeScript, no UI)

- `src/utils/licenceDisc.ts`: `parseLicenceDisc(raw: string): LicenceDisc | null`.
  It trims, normalises the case, tolerates extra or missing trailing fields,
  rejects anything that isn't a disc, and validates the VIN (17 characters, no
  I/O/Q).
- `src/utils/catalogueMatch.ts`: match the disc's make and model text to
  `MakeOption` / `ModelOption`. Normalise first (upper-case, strip punctuation,
  known aliases like "MERCEDES-BENZ" / "MERCEDES BENZ" and "VW" / "VOLKSWAGEN"),
  then score models by token overlap. Return the best match with a confidence
  level and the top three.
- `src/utils/findScannedCar.ts`: given a `LicenceDisc` and the saved vehicles,
  return an exact match (with the field that matched), several candidates, or
  none. Also `discBackfill(vehicle, disc)`, which splits the disc's values into
  "fill blanks" and "differs from saved".
- Jest tests for all three, using the Phase 0 fixtures. Cover older cars with
  no VIN, a plate typed with spaces, and a plate shared by two cars.

### Phase 2: scanner and review

- Add `react-native-vision-camera` (code scanner, `pdf-417`). Confirm it works
  with RN 0.86 and the new architecture before committing to it; fall back to
  ML Kit or a barcode-only library if not.
- Camera permission: add `NSCameraUsageDescription` ("Scan a car's licence disc
  to fill in its details.") on iOS and `CAMERA` on Android. If permission is
  denied, show an explanation and a link to Settings, with "Type it in instead".
- New `ScanDiscScreen` (modal) that returns a `LicenceDisc` to `AddVehicle`
  via route params.
- `AddVehicleScreen` takes an optional pre-fill, runs the catalogue match, and
  shows the "From disc" markers.
- Run `findScannedCar` before the form. Add an "Is it one of these?" sheet and
  an "Update from disc" sheet for differing fields. Phase 2 can only fill in
  the plate and engine number; VIN and colour come with Phase 3.

### Phase 3: store the new fields

- App: add `vin?` and `colour?` to `Vehicle` / `VehiclePatch`; show them in
  `VehicleDetailsPanel` (VIN in mono, like the engine number).
- Backend (`auto-v-backend`): `vin` exists already. Add a migration
  `0006_vehicle_colour.sql`, add `colour` to the DTO, sync mapping and tests.
- Optional: `licenceExpiresOn`, shown as a quiet "Licence expired" note on the
  car.

### Phase 4: scan to find a returning car

- A scan button on **Find car** that looks the car up by plate or VIN and opens
  it. This reuses the scanner and parser, so it costs little.

## Privacy

- Decoding happens on the device; the raw barcode is never sent anywhere.
- Update `docs/privacy-policy.md`: the camera is used only to read the disc,
  images are not stored, and VIN and colour are now stored and synced.

## Tests and checks

- Parser and matcher unit tests (fixtures, malformed input, a driving licence
  barcode, a partial read).
- On a real phone: scanning through a windscreen, in a dim workshop with the
  torch, a faded or cracked disc, and a declined camera permission.
- The usual `typecheck`, `eslint`, `prettier` and `jest` runs.

## Open questions

1. Is the expiry date worth storing and showing, or is it noise for a mechanic?

Settled: a scan updates an existing car too, but changed values need the
mechanic's confirmation (see "Filling in from the disc").

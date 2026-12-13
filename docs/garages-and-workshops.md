# Plan: personal garages and invite-only workshops

## Goal

- Everyone has a **personal garage** for their own cars. It works as GarageForge
  does now, budget included, with or without an account.
- A user can also belong to one or more **workshops**. A workshop's cars, jobs,
  parts, notes and time are shared by its team.
- Users switch between their personal garage and their workshops from one place.
- Workshops are **invite-only**. The owner and admins invite people by email and
  can remove them at any time.

## Concepts

| Term        | Meaning                                                        |
| ----------- | -------------------------------------------------------------- |
| Garage      | A set of cars and everything under them. Personal or workshop. |
| Personal    | Exactly one per user, only that user, never shared.            |
| Workshop    | Shared. Created by a user who becomes its owner.               |
| Member      | A user in a workshop, with a role.                             |
| Invite      | A pending, single-use offer to join a workshop, tied to an email. |

### Roles

| Role     | Work on cars | Invite and remove people | Delete the workshop, transfer it |
| -------- | ------------ | ------------------------ | -------------------------------- |
| Owner    | Yes          | Yes                      | Yes (only one owner)             |
| Admin    | Yes          | Yes, except the owner    | No                               |
| Mechanic | Yes          | No                       | No                               |

Three roles cover a small workshop. Finer permissions (for example, mechanics
can't delete cars) can come later without a schema change, because the role is
stored as text.

## How it works

### Data belongs to the garage, not the user

Today every row in `garage_vehicles`, `garage_jobs`, `garage_parts`,
`garage_vehicle_notes` and `garage_time_entries` is scoped by `user_id`. That
changes to `garage_id`:

- Add `garage_id` to each table and scope every query by it. Keep `user_id`,
  renamed in meaning to "who made or last changed this", so a workshop can see
  who logged the time or fitted the part.
- The composite foreign keys `(vehicle_id, user_id)` become
  `(vehicle_id, garage_id)`, so a part can only belong to a car in the same
  garage.
- `user_settings` splits:
  - **Garage settings** (currency, units, region, budget) move to a new
    `garage_settings` table keyed by `garage_id`.
  - Anything truly personal stays on the user.

### Own tables, not better-auth's organization plugin

The plan first proposed better-auth's `organization` plugin. Phase 1 uses
our own tables instead (`garages`, `garage_members`, `garage_settings`):

- The plugin exposes a full set of organization endpoints under
  `/api/auth/organization/*` (create, delete, leave, invite, set active and
  more). Each one would need locking down so personal garages stay private.
- With our own tables the database enforces the rules itself: one personal
  garage per user, deleted with them, and a trigger that refuses any other
  member.
- The tables match the rest of the schema (snake_case, `uuid` ids), so the
  garage queries stay simple.

Invites (Phase 2) are a small table of their own: email, role, expiry, a
hashed single-use token.

### Invites

1. Owner or admin opens **Team → Invite**, enters an email and a role.
2. The server creates the invite (expires in 7 days, single use) and emails the
   person.
3. The invitee signs in, or creates an account, **with that same, confirmed
   email**. The invite shows up in the app under the garage switcher ("Join
   Dlamini Motors?"). Accepting adds them as a member.
4. No shareable codes or open links. A forwarded email is useless to anyone
   who can't sign in as the invited address.

Admins can resend or cancel pending invites.

### Removing someone

1. Owner or admin taps the member → **Remove from workshop**, then confirms:
   "Sipho loses access the next time their phone syncs. Work they logged stays
   in the workshop."
2. The server deletes the membership at once. Every later request from that
   user to the workshop gets a 403.
3. On its next sync, the removed person's phone gets "access removed", deletes
   that workshop's data from the device and switches to their personal garage
   with a short message.

**Limit, stated honestly:** a phone that stays offline keeps the workshop data
it already has until it next connects. The server can't reach into an offline
device. Removal does stop all new data and all changes immediately.

People can also leave a workshop themselves. The owner can't leave without
transferring ownership first.

### Sync

- One sync per garage: `POST /api/v1/garages/:garageId/sync`, with its own
  cursor and pending deletions. Each request checks membership first.
- The current `SyncService` keeps its shape: every `userId` scope becomes
  `garageId`, and `userId` is still passed in to stamp who made the change.
- **New risk:** today one person edits their own records, so last write wins
  per row rarely loses anything. In a workshop, two mechanics can edit the same
  part at once, and one edit wins whole. Fine for v1, since most edits are
  status taps, but watch for it. Merging field by field is the fix if it bites.

### The app

- **Local data per garage.** Each garage gets its own persisted store
  (`garage:<id>`) with its own sync state. The app keeps the id of the active
  garage. Switching loads that store; nothing mixes.
- **First launch after the update:** today's local data becomes the personal
  garage, so nothing is lost. Users without an account keep a local-only
  personal garage; workshops need an account.
- **Garage switcher.** The home screen title becomes a button ("My garage ▾",
  "Dlamini Motors ▾"). It opens a sheet listing the user's garages, pending
  invites with a count, and **Create a workshop**.
- **Tabs depend on the garage:**
  - Personal: Garage · Budget · Settings. The customer field is hidden.
  - Workshop: Garage · Parts · Settings. Parts is the workshop-wide parts list
    from the earlier proposal, replacing Budget.
- **Team screen** (Settings → Team, workshops only): members with their roles,
  pending invites, **Invite**, and the remove and role actions for owners and
  admins.
- **Signing out** deletes workshop data from the phone. The personal garage
  stays, as it does now.
- **Deleting an account** is blocked while the user owns a workshop with other
  members. They transfer it or delete it first.

## Build

### Phase 1: backend, garages and scoping

- Migration `0006_garages.sql`: `garages`, `garage_members` (with the
  personal-garage trigger) and `garage_settings`, then:
  - Create a personal garage for every existing user.
  - Add `garage_id` to all garage tables and backfill each row with its
    owner's personal garage.
  - Swap the foreign keys and indexes from `user_id` to `garage_id`.
  - Move `user_settings` into `garage_settings`.
- Scope `GarageService`, `SyncService` and export by garage, with a membership
  guard on `/garages/:garageId/*`.
- Keep the old `/api/v1/garage/sync` working for older app versions by
  pointing it at the user's personal garage.
- e2e tests:
  - A user can't read or write another garage.
  - Existing data survives the migration.
  - The old endpoint still works.

### Phase 2: backend, team and invites

- Endpoints: create a workshop, list my garages and pending invites, invite,
  resend or cancel, accept or decline, change role, remove member, leave,
  transfer ownership.
- Invite email through `MailService`.
- e2e tests:
  - The invite only works for the invited email.
  - It's single use and expires.
  - A mechanic can't invite.
  - A removed member gets 403 on sync.

### Phase 3: app, multiple garages

- A store per garage, the active-garage id, and moving today's data into the
  personal garage.
- Sync per garage. Handle "access removed" by deleting that garage locally.
- Garage switcher sheet, and tabs per garage kind.

### Phase 4: app, team

- Team screen, invite form, accept invites from the switcher, remove and
  change-role flows with confirmations.

### Phase 5: workshop Parts tab

- The workshop-wide parts list in place of Budget for workshops. Budget stays
  as it is for personal garages.

## Open questions

1. Can a user move a car from their personal garage into a workshop (for
   example a mechanic who started tracking a customer's car on their own)?
2. Should mechanics be able to delete cars and jobs, or only owners and admins?
3. Is the workshop a paid tier (for example priced per seat)? It doesn't change
   the build, but it decides whether creating a workshop needs a paywall.
4. Can one user own more than one workshop?

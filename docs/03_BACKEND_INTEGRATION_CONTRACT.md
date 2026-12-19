# Backend Integration Contract (Lead Developer Guide)

This frontend was deliberately decoupled from any backend provider so you can plug in REST, Supabase, Firebase, PostgreSQL/Express, Next.js API routes, etc. **without rewriting the 3D chamber or drawer components**.

---

## 1. The Adapter Boundary (`src/services/registrationService.ts`)
Replace `MockRegistrationService` in `src/services/index.ts` with a real implementation of:

```ts
export interface IRegistrationService {
  getCapacitySnapshot(overrideTables?: number): Promise<ChamberCapacitySnapshot>;
  listTables(overrideTables?: number): Promise<TableAllocationSnapshot[]>;
  submitRegistrationPreview(
    draft: DelegationRegistrationDraft,
  ): Promise<MockSubmissionReceipt>;
}
```
*(You can rename `submitRegistrationPreview` → `submitRegistration` and `isSimulatedPreview` once live persistence is ready, updating the call in `RegisterPage.tsx`.)*

### Status Mapping to Floating `T-XX` Pills & 3D Bench Trim
| `TableAvailabilityStatus` | Legend Dot | Visual Behavior |
|---|---|---|
| `'open'` | Green | Clickable open bench; gold inlay on hover/select |
| `'simulated-hold'` | Amber | Map to **pending verification / temporary hold** in production |
| `'simulated-reserved'` | Slate-blue | Map to **confirmed registered / locked** in production |

*Recommendation:* When wiring real reservations, decide whether `'reserved'` tables should still allow read-only preview (POV camera) while disabling the **Register T-XX →** button in `Parliament3DViewport.tsx` and returning a clear conflict message if another team grabs the table first (`HTTP 409`).

---

## 2. Declarative Form Schema (`src/data/registrationSchema.ts`)
The drawer generates all inputs dynamically from `REGISTRATION_FORM_SCHEMA`:
- `teamFields`: currently `teamName` (required), `proposedPartyName`, `ideology`, `teamLeaderName` (required), `agendaSummary`.
- `memberFields` (rendered per seat `LS-01..03`, `RS-01..02`): currently `fullName` (required), `college` (required), `email`, `phone`, `academicYear`, `branch`.

**Important:** These fields are configurable placeholders, NOT locked final requirements. Edit `REGISTRATION_FORM_SCHEMA` to add/remove fields, mark required inputs, or tweak options (`select`) and the drawer adapts automatically.

---

## 3. Suggested Relational Schema & Concurrency Rules
*(Provider-agnostic sketch — adapt to your chosen backend.)*

- **`chamber_config`**: `id`, `configured_tables` (default `40`, not hardcoded cap), `team_size` (`5`), `lok_sabha_per_team` (`3`), `rajya_sabha_per_team` (`2`), `registration_open` (`boolean`).
- **`tables`**: `table_code` (`UNIQUE`, e.g. `'T-01'`), `table_number`, `ring_number`, `wing` (`'west' | 'east'`), `status` (`'open' | 'hold' | 'reserved'`), `hold_expires_at`, `updated_at`.
- **`registrations`**: `id`, `reference_code` (`UNIQUE`), `table_code` (`UNIQUE FK -> tables` for active non-rejected rows!), `team_name`, `proposed_party_name`, `ideology`, `leader_name`, `agenda_summary`, `verification_status` (`'pending' | 'approved' | 'rejected'`), `created_at`.
- **`registration_members`**: `id`, `registration_id` (`FK`), `seat_number` (`1..5`), `seat_code` (`LS-01..03`, `RS-01..02`), `house` (`'LOK_SABHA' | 'RAJYA_SABHA'`), `full_name`, `college`, `email`, `phone`, `academic_year`, `branch`.

### Critical Backend Integrity Checks
1. **Atomic table locking / unique constraint:** Wrap reservation creation in a DB transaction checking `tables.status = 'open'` so simultaneous submissions cannot double-book `T-01`.
2. **Server-side validation:** Never trust client-side `required` flags or seat counts; verify exactly `3 LOK_SABHA + 2 RAJYA_SABHA = 5` members and validate email/phone/duplicate registrations server-side.
3. **Privacy / PII protection:** `listTables()` returned to the public 3D map must **never** expose participant emails, phone numbers, or personal names. Expose only `tableCode`, `status`, and (if approved for public view) party/team label.
4. **Admin dashboard:** Keep verification, approval/rejection, CSV export, and table re-assignment strictly behind authenticated admin RBAC.

---

## 4. Mounting `/register` Back Into the Full YDS Portal
When combining this page back into the main YDS 2027 React Router app:
```tsx
<Routes>
  {/* Keep /register OUTSIDE MainLayout so no site header or footer covers the 3D chamber */}
  <Route path="/register" element={<RegisterPage />} />

  <Route element={<MainLayout />}>
    <Route path="/" element={<HomePage />} />
    {/* ...other routes */}
  </Route>
</Routes>
```
And ensure `public/assets/yds-crest.png` is present in the main app's `public/assets/` folder. The top-left `←` button already points to `/` via React Router `<Link to="/">`.

---

## 5. Honest Disclosure Text to Update Post-Integration
Once real database persistence is live, update:
- `src/pages/RegisterPage.tsx` footer disclaimer (*"Preview UI only — no backend database is connected..."*).
- `src/components/chamber3d/Parliament3DViewport.tsx` top-left pill (`"Open · Preview"`).
- `src/data/summitConfig.ts` (`features.registrationMode`, `features.registrationDisclosure`).

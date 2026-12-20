# Superannuation Hall: Room Allocation UI

Next.js front end for the hall room allocation system. It covers Release 1 from the requirements: room inventory, the pairing window, student groups, room selection with a 10-minute hold, payment and securing, staff roles, and the core dashboard.

The app runs on **demo data stored in the browser** (localStorage). There is no backend yet. Every screen reads from and writes to one store (`src/lib/store.tsx`), so connecting the Spring Boot API means replacing that store's action bodies with API calls.

## Run it

```bash
cd web
npm install
npm run dev        # http://localhost:3000
```

- **Staff:** go to `/login`, pick a demo account, use any password of 4+ characters, then code `123456`. Switch role from the user menu to see what each officer sees.
- **Students:** go to `/student/login` and pick a demo student, then code `123456`.
  - Kofi has an invitation.
  - Yaw leads a 2 in 1 group.
  - Ama is grouped but hasn't paid.
  - Abena is secured.
  - Kwame registers for the first time.
- **Reset demo data:** in the staff user menu or the student profile.

Open the student portal and the admin in two tabs; changes show up in both.

## Screens

| Area | Route | Requirement |
|---|---|---|
| Landing | `/` | |
| Staff sign in (password + one-time code) | `/login` | TR-23 |
| Dashboard: headline beds, fees, room map, window tracker, alerts, collections, unpaid list, activity | `/admin` | ED-01 to ED-08, ED-10 |
| Blocks & floors | `/admin/blocks` | RA-01 |
| Rooms & beds: table and grid, filters, add, spreadsheet import, status changes | `/admin/rooms` | RA-01, RA-03, RA-04 |
| Students: directory, profile drawer, eligible-list import | `/admin/students` | RA-07, RA-20 |
| Groups & pairing: counters, quick filters, member-level payment | `/admin/groups` | RA-08 to RA-12 |
| Pairing window: schedule, level/block scope, extend, close early, history | `/admin/window` | RA-05, RA-06 |
| Allocations: unpaid/secured views, move or remove with reason | `/admin/allocations` | RA-19 |
| Payments: totals, transactions, manual/bank payment | `/admin/payments` | RA-17, ED-04 |
| Fees & deadline | `/admin/fees` | RA-02, RA-16 |
| Staff & permissions: role templates, blocks, module × action matrix | `/admin/staff` | RA-18, TR-24 |
| Audit log | `/admin/audit` | TR-25 |
| Student sign in / register (ID + phone + SMS code) | `/student/login` | RA-07 |
| Student home: phase tracker and next step | `/student` | RA-15 |
| My group: create, invite, accept, share code, leave | `/student/group` | RA-08, RA-09, RA-11 |
| Choose room with hold countdown | `/student/rooms` | RA-10 |
| Payment: methods, processing, failure, receipt | `/student/pay` | RA-13, RA-14 |
| My room, profile & receipts | `/student/room`, `/student/profile` | RH-05 (partial) |

## Status words

These labels are used on every screen (UI/UX guide §11):

- **Room:** Available · Temporarily held · Awaiting payment · Secured · Occupied · Reserved · Under maintenance.
  - "Awaiting payment" means a group confirmed the room but not every bed is paid.
- **Student:** Registered · In a group · Awaiting payment — not secured · Payment processing · Paid and secured · Checked in.

## Assumptions to confirm with the hall

- Fees are **per bed**, by room type.
- At the deadline, unpaid members lose their beds and paid members keep theirs. What happens to the rest of a partly paid group is still open.
- Room holds last 10 minutes.
- All times are shown in Ghana time (GMT).
- Exports are CSV, which opens in Excel. PDF export is planned with the API.

## Code map

- `src/lib/types.ts`: domain types (mirror the expected API)
- `src/lib/derive.ts`: room and student status rules, totals
- `src/lib/store.tsx`: demo store and actions (one action per future API call)
- `src/lib/seed.ts`: demo data
- `src/lib/roles.ts`: roles, permission templates
- `src/components/ui/*`: design system (buttons, fields, status badges, table, drawer, dialog, toasts)
- `src/components/admin/*`, `src/components/student/*`: portal frames and shared pieces

Design tokens are in `src/app/globals.css`: primary `#174D3A`, background `#F2F5F2`, Inter, outline icons. The crest in `src/components/crest.tsx` is a placeholder until the hall supplies its own.

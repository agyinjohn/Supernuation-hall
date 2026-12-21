# Superannuation Hall: Room Allocation UI

Next.js front end for the hall room allocation system. It covers Release 1 from the requirements (room inventory, the pairing window, student groups, room selection with a 10-minute hold, payment and securing, staff roles, the core dashboard) Release 2 operations (check-in and check-out, the QR allocation letter, maintenance, notices and resident history) and Release 3 extras (waitlist and matching, leftover-bed allocation, swaps, renewal, visitors and complaints).

The app runs on **demo data stored in the browser** (localStorage). There is no backend yet. Every screen reads from and writes to one store (`src/lib/store.tsx`), so connecting the Spring Boot API means replacing that store's action bodies with API calls.

## Run it

```bash
cd web
npm install
npm run dev        # http://localhost:3000
```

- **Staff:** go to `/login`, pick a demo account, use any password of 4+ characters, then code `123456`. Switch role from the user menu to see what each officer sees.
  - Sign in as **Kojo Asare** (technician) to see the "My jobs" view. Porters and technicians have no dashboard, so they land on their first allowed page.
- **Students:** go to `/student/login` and pick a demo student, then code `123456`.
  - Kofi has an invitation.
  - Yaw leads a 2 in 1 group.
  - Ama is grouped but hasn't paid.
  - Abena is secured but hasn't accepted the hall rules, so her allocation letter is locked. Another student has asked to swap rooms with her.
  - Efua (10900006) is checked in, has a repair waiting for her to confirm, a visitor expected, a complaint with a staff reply, and can renew her room.
  - Nana (10900007) has no group and is on the waitlist.
  - Kwame registers for the first time.
- **Reset demo data:** in the staff user menu or the student profile. Demo data is stored under `superannuation-hall-demo-v3`; older demo data is ignored.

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
| My room, profile, receipts and past stays | `/student/room`, `/student/profile` | RH-05 |
| Allocation letter with QR code, hall rules acceptance, print | `/student/letter` | VA-04 to VA-06 |
| Report a repair, track it, confirm the fix | `/student/requests` | VA-09, MT-08 |
| Check-in and check-out: arrivals, key issue, room inventory condition, photos, damage follow-up, letter scan | `/admin/checkin` | VA-07, VA-08 |
| Maintenance: job queue, priority and target times, assignment, status, parts, recurring jobs, technician view | `/admin/maintenance` | MT-01 to MT-09 |
| Notices: hall, block, room or group audience, SMS/email/in-app, schedule, delivery counts | `/admin/notices` | VA-10 |
| Resident history: residents by year, room history, student stays | `/admin/history` | RH-01 to RH-05 |
| Waitlist: queue, matching answers, preview and run leftover-bed allocation | `/admin/waitlist` | VA-01, VA-02, TR-09 |
| Swaps: requests, rule checks, approve or reject | `/admin/swaps` | VA-03 |
| Renewals: window and eligible levels, checks, bulk approve | `/admin/renewals` | VA-13 |
| Visitors: in the hall, expected, walk-ins, sign in and out, log | `/admin/visitors` | VA-11 |
| Complaints: queue, anonymous reports, assign, reply, resolve | `/admin/complaints` | VA-12 |
| Student help: repairs, visitors, complaints, notices | `/student/help` | |
| Join the waitlist with room types and a matching profile | `/student/waitlist` | VA-01 |
| Ask for, accept or decline a room swap | `/student/swap` | VA-03 |
| Keep my room next year | `/student/renew` | VA-13 |
| Register visitors with a pass code | `/student/visitors` | VA-11 |
| Send a complaint, anonymously if needed, and follow replies | `/student/complaints` | VA-12 |

## Status words

These labels are used on every screen (UI/UX guide §11):

- **Room:** Available · Temporarily held · Awaiting payment · Secured · Occupied · Reserved · Under maintenance.
  - "Awaiting payment" means a group confirmed the room but not every bed is paid.
- **Student:** Registered · In a group · Awaiting payment — not secured · Payment processing · Paid and secured · Checked in · Checked out.
- **Maintenance job:** Open · Assigned · In progress · Waiting for parts · Fixed · Closed. Target times: urgent 4 hours, high 1 day, normal 3 days, low 1 week.

## Assumptions to confirm with the hall

- Fees are **per bed**, by room type.
- At the deadline, unpaid members lose their beds and paid members keep theirs. What happens to the rest of a partly paid group is still open.
- Room holds last 10 minutes.
- All times are shown in Ghana time (GMT).
- Damage found at check-out creates a maintenance job automatically. Charging the student for it is not built.
- A room reported as unsafe to use is taken out of allocation only while it is empty.
- Leftover allocation is first come, first served from the waitlist. Each student gets the highest-ranked room type with a free bed for their gender; part-filled rooms are filled first, then matching answers decide. The demo runs it from a button; the API should also run it when the window closes (TR-09).
- Swaps are only between rooms of the same type, so no fee changes hands.
- Renewal needs a paid bed this year, an allowed level and no damage or conduct notes. The demo opens renewal now so it can be tried; the hall sets the real dates.
- Anonymous complaints still record the student so they can follow replies. The API must never return the student to staff. The block is not recorded on anonymous complaints, since in a small block it could identify the student. Students can say where it happened (a place such as Bathrooms, plus optional detail). It is optional, and on anonymous complaints staff see only what the student wrote, never the block.
- The student portal's fifth tab is now Help, as the UI guide recommends. Profile opens from the avatar and from Help.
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

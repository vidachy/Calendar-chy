# My calendar

Interactive browser-only prototype for an inclusive community shared calendar. Built with portable TypeScript calendar logic (`src/calendar/`), local SVG icons, system serif/sans fonts, and warm ivory/teal/mint/apricot visual tokens. No backend, cloud database, authentication, analytics, AI calls, external calendars, or network requests are used.

Simulated starting date: **Monday 11 January 2027** (`Europe/Vienna`, 24-hour time, Monday week start).

## Demo roles (UI simulation only)

Use the role switcher bar below the header at any time:
- **Alex Lindner** — member of Personal, Family, Garden Association, and Quiet Reading Circle
- **Maya Lindner** — family member (Lindner household)
- **Nora Brenner** — coordinator of Lindenhof Garden Association
- **Samira Vogt (Visitor)** — public read-only view; never sees volunteer rosters, private calendars, personal conflicts, or internal notes

## Recommended demo sequence

### 1. Family breakfast (single source of truth & private conflict)
1. Start as **Alex** in Week view (desktop) or Agenda view (mobile).
2. Open **Lindenhof Winter Breakfast** on **Sunday 17 January, 10:00–12:00** (or use **Open Family Breakfast** in the sidebar).
3. Click **Add to Family calendar** (and optionally **Keep a private note in Personal**). Notice it remains **one single occurrence** with separate notes and audiences per calendar.
4. Inside **Family coordination**, view **Going**, **Maybe**, **Cannot go**, and **No reply** separately. Use the quick family member switcher to reply, choose **Going together / Going separately** independently of RSVP, edit the private meeting spot, claim/release the **2 available ride seats** (overbooking is blocked), and claim or add bring items.
5. Click **Simulate move to 11:00–13:00**. The linked event updates once everywhere, the **09:20** departure stays unchanged and is flagged for confirmation, **1 notice** is generated per affected member, and **only Alex** sees the private conflict with `Local aid advice chat` (11:30–12:30).
6. Switch roles to **Maya**, **Nora**, or **Visitor** while the drawer is open to confirm private notes, conflicts, and restricted content stay hidden.

### 2. Volunteer lunch (weekly series & role safety)
1. Open **Community Wednesday Lunch** on **Wednesday 13 January, 12:00–13:30**.
2. As **Alex**, confirm or decline your **Keys** assignment. Declining marks the role **Uncovered** and notifies the coordinator.
3. Switch to **Nora** (coordinator). Fill the **Uncovered** role (for example with **Berta Schuster-Brandstätter** to check long-name layout).
4. Click **Cancel this Wednesday only**. Notice **Wed 13 Jan** is marked cancelled while **Wed 20 Jan**, **Wed 27 Jan**, and later Wednesdays remain active.
5. Switch to **Visitor**. Confirm the volunteer roster, member names, and internal notes are completely hidden.

### 3. Separate group calendars in one central app
All life circles live side-by-side in **My calendar** with strict invite-only access so nothing leaks across groups:
- **Neighbours with kids** (`Sat 16 Jan, 14:30–16:30`) — Alex, Maya, Henrik, and Berta (Tomasz pending). Hidden from Nora and Visitor.
- **Colleagues** (`Thu 14 Jan, 12:30–13:30`) — Alex and Tomasz (Berta pending). Hidden from Maya, Nora, and Visitor.
- **Friends** (`Tue 12 Jan, 18:30–20:30`) — Alex and Nora (Maya pending). Hidden from Visitor; Maya only sees it after accepting in **Sharing & access**.

### 4. Private calendars, invites, notices & multilingual RTL
- Use **New private calendar** and **Sharing & access** to create another private calendar, invite a fictional member, accept pending invites, revoke access, or simulate a member leaving.
- Open **Notices** to inspect unread state, mark items read, toggle **generic notification previews**, adjust reminder settings, and test **quiet hours** by changing the **Demo clock** (for example `23:30`). Urgent changes stay visible during quiet hours while routine reminders are held.
- Switch live between **English** (`en`, LTR), **Deutsch** (`de`, LTR), **فارسی** (`fa`, RTL), **کوردی سۆرانی** (`ckb`, RTL), **Kurdî Kurmancî** (`kmr`, LTR), and **العربية** (`ar`, RTL) from the header language menu. Direction updates automatically and all calendar state is preserved; the **RTL / LTR** button lets you manually override direction for testing.
- Click **Reset demo** to return to the initial sample data.

### Adding more languages later
1. Add the new ISO language code to `Language` in `src/calendar/types.ts`.
2. Add an entry (`code`, `nativeName`, `shortCode`, `dir`, `script`, `intlLocale`) to `LANGUAGE_REGISTRY` in `src/calendar/i18n.ts`.
3. Add weekday/month arrays in `src/calendar/dateUtils.ts` and a partial translation dictionary in `src/calendar/locales/extra.ts` (any omitted key falls back to English automatically).

## Limitations

- All data lives in browser memory and resets when the page reloads or **Reset demo** is clicked.
- Role switching is UI simulation only, not real authentication or server-side access control.
- Actual venue bookings, table reservations, push notifications, emails, and calendar sync are outside scope.
- Essential invitations, responses, and cancellations remain open to all; optional professional scheduling is noted only as a future idea with no paywall.

## Checks performed

- Verified TypeScript type checking (`npm run lint` / `tsc --noEmit`) and production Vite build (`npm run build`).
- Confirmed zero external URLs, remote fonts, image CDNs, analytics, or network calls exist in app source files.
- Verified layout responsiveness structure for narrow mobile (`360px`, Agenda default, horizontal date strip, bottom sheet, sticky Add button with `pb-32` bottom clearance) and desktop (`1280px+`, slim sidebar, 24h week grid with time rail, docked event drawer).
- Note: Interactive visual testing in a live headless browser viewport is outside the available command set here, so please visually spot-check `360px` and `1280px` plus the **RTL** toggle in the preview pane.

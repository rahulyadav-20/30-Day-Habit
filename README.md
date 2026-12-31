# 30-day affirmation plans

You talk with a customer, create their user ID and password, write their plan (with AI help or by hand), and they sign in to use a private 30-day tracker.

| Folder | What is in it |
|---|---|
| `frontend/` | The website and the admin panel (React, built with Vite) |
| `backend/` | The server: sign-in, admin, AI writing and the tracker (Node.js, Express) |
| `supabase/` | The database |
| `old-online-shop/`, `old-nextjs/` | Earlier versions, kept as backups. Delete them when you no longer need them |

## Run it on your computer

Docker Desktop must be open. You need Node 22 or newer.

```
npm install
npx supabase start                  # local database and sign-in
npm run admin -- you@example.com    # once: prints your admin password
npm run dev                         # website at http://localhost:3000
```

The email must be listed in `ADMIN_EMAILS` in `backend/.env`. To use **Write with AI**, add your Claude key there.

## Each new customer

1. Sign in and open **Admin > New customer**. Enter a user ID, what they told you and the amount you received.
2. Copy the sign-in details and send them to the customer. The password is shown only once.
3. Open their plan and press **Write with AI**, or type the lines yourself.
4. Read every day, then press **Approve for customer**.

Forgotten password: open their plan and press **New password**.

## Common affirmations

The ready-made lines (Self-Concept, Love, Money, Health, Specific Person, Forgiveness) are in the `common_lines` database table, one row per topic, day and time of day. Edit a row (locally: http://127.0.0.1:54323) and every customer with that topic sees the change within a minute. Lines written for one customer stay in their own plan.

## Customer tracker

The tracker is React, in `frontend/src/tracker/`, with its own entry page (`frontend/tracker.html`). It has four tabs: Today, My 30 days, Journal and Settings. Today shows the 3D practice (which can be closed), one time of day of lines, and a Start button. "Show the whole day" and "Group lines by" are in Settings. The earlier HTML version is kept in `old-tracker-design/`.

**Admin > Tracker** shows each customer's own 30 days: what they ticked and when they were last active. Their journal is not shown.

## Blog and messages

- **Admin > Blog**: write, preview, publish, unpublish or delete articles. The five starter articles are ordinary posts you can edit.
- **Admin > Messages**: what visitors send from the Contact me page. No email is sent, so check it regularly.

## Change the business details

Name, WhatsApp number, support email, prices and program text are in `backend/src/shared/config.ts`. Look for `PLACEHOLDER`.

## Go live

1. **Supabase**: create a project, then run `npx supabase link` and `npx supabase db push`.
   Under Authentication, turn **off** "Allow new users to sign up". Only you create accounts.
2. **A Node host** (for example Render or Railway): build with `npm install && npm run build`, start with `npm start`.
   Add the values from `backend/.env.example`, with `SITE_URL` set to your domain. `TRUST_PROXY` is the number of proxies in front of the server (1 on most hosts).
3. Run `npm run admin -- you@example.com` with the live settings to create your admin password.

## Tests

```
npm run typecheck
npm test
npm run test:e2e    # full journey; needs the local database and Google Chrome
```

## Daily work in the admin panel

- **Dashboard > Today:** customers who have not started, and those who stopped for 3 days, each with a WhatsApp button.
- **Messages:** reply on WhatsApp, or press **Create customer** to fill the form from the message.
- **New customer:** paste a WhatsApp message to fill the form. After saving, **Send on WhatsApp** sends the user ID and password.

## About me

Edit `about` in `backend/src/shared/config.ts`. Save your photo as `frontend/public/me.jpg` (square), then build again.

## Backup

Once a week, open Docker Desktop and double-click `scripts/backup.command`. The first time, it asks for the Session pooler address (Supabase, Connect). Each time, it asks for the database password. Copies are saved in `ThirtyDays-backups` in your home folder. They hold customers' private writing and sign-ins, so never share them or put them on GitHub.

To put a copy back, make a new Supabase project, then run `1-website.sql` and after it `2-sign-ins.sql` with `psql`. "schema public already exists" is expected.

## Monthly plans

A plan works for 35 days from approval. Then it closes and nothing is deleted. When the customer pays again, open their plan in the admin panel and press **Continue for next month** (the Dashboard lists who is due). The admin’s own plan never closes.

# CoffeeMug

A small storefront for one business. Customers browse listings, fill a cart, and
order over WhatsApp. The owner manages listings, orders, and store details from
an admin area. Built with Next.js and Postgres.

![The CoffeeMug storefront](docs/screenshot.png)

Each business gets its own copy of this repo, with its own database. There is no
multi-store support.

## Setup

You need Node.js 22 or newer and a Postgres database, such as a free
[Neon](https://neon.tech) one.

1. Install the packages:

   ```bash
   npm install
   ```

2. Create `.env.local` in the project root using the variables below.

3. Create the database tables:

   ```bash
   npm run db:migrate
   ```

4. Create your admin account. Public sign-up is turned off, so this is the only
   way to add one. It uses `ADMIN_EMAIL` from `.env.local`:

   ```bash
   ADMIN_PASSWORD='a long password' npm run create-admin
   ```

5. Start the site:

   ```bash
   npm run dev
   ```

6. Sign in at <http://localhost:3000/login>, then open **Settings** and add your
   store name and WhatsApp number. Customers can't order until the WhatsApp
   number is set.

## Environment variables

| Variable | Required | What it is |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Postgres connection string. |
| `BETTER_AUTH_SECRET` | Yes | Random string that signs admin sessions. Make one with `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | Yes | The site's address, such as `http://localhost:3000`. Also used for product links in WhatsApp messages and for share previews, so set it to the real domain in production. |
| `ADMIN_EMAIL` | Yes | The only account allowed into `/admin`. Use lowercase. |
| `NEXT_PUBLIC_CF_BEACON_TOKEN` | No | Turns on [Cloudflare Web Analytics](https://www.cloudflare.com/web-analytics/) for general traffic. Copy the `token` from the snippet Cloudflare gives you. |
| `CLOUDINARY_URL` | For uploads | Copy it from your [Cloudinary](https://cloudinary.com) dashboard. It looks like `cloudinary://<api key>:<api secret>@<cloud name>`. Keep it private. |

Without `CLOUDINARY_URL`, images can still be added by URL.

## Analytics

**Analytics** in the admin area shows revenue, top products, and how many
product views turn into orders. A view is counted once per listing per browser
tab, and your own visits aren't counted while you're signed in as the admin.

## Deploying

Set the same variables on your host for both the build and the running site,
because the build reads listings from the database. Add at least one
listing before the first build, or it will fail. When an update adds files to
`drizzle/`, run `npm run db:migrate` against the live database before deploying.

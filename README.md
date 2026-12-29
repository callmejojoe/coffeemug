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

2. Copy the example settings file, then fill in `.env.local` using the table
   below:

   ```bash
   cp .env.example .env.local
   ```

3. Create the database tables:

   ```bash
   npm run db:migrate
   ```

4. Create your admin account. Public sign-up is turned off, so this is the only
   way to add one. It uses `ADMIN_EMAIL` from `.env.local`, and the password
   needs at least 8 characters:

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
| `STORE_CURRENCY` | No | A three-letter code, such as `USD`. `NGN` if left out. See [Currency and time zone](#currency-and-time-zone). |
| `STORE_TIME_ZONE` | No | A name from [this list](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones), such as `Africa/Accra`. `Africa/Lagos` if left out. |
| `TRUSTED_IP_HEADER` | On a live site | The header your host puts the visitor's IP address in, used to limit orders and sign-in tries. See [Visitor IP addresses](#visitor-ip-addresses). |
| `NEXT_PUBLIC_CF_BEACON_TOKEN` | No | Turns on [Cloudflare Web Analytics](https://www.cloudflare.com/web-analytics/) for general traffic. Copy the `token` from the snippet Cloudflare gives you. |
| `CLOUDINARY_URL` | For uploads | Copy it from your [Cloudinary](https://cloudinary.com) dashboard. It looks like `cloudinary://<api key>:<api secret>@<cloud name>`. Keep it private. |
| `DISCORD_WEBHOOK_URL` | No | Posts a message to a Discord channel for every new order, and when a listing runs low. Make one under the channel's **Integrations** settings. Keep it private. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` | No | Turns on a [Cloudflare Turnstile](https://www.cloudflare.com/products/turnstile/) check that keeps bots from sending orders. Set both or neither. |

Without `CLOUDINARY_URL`, images can still be added by URL.

Uploads that no listing or setting uses any more are deleted from Cloudinary.
Give each copy of the site its own Cloudinary account, because a copy can't see
what another one still uses.

## Currency and time zone

`STORE_CURRENCY` is used for every price. `STORE_TIME_ZONE` sets the times shown
on orders and when a day starts in analytics. Both are built into the site, so
restart `npm run dev`, or deploy again, after changing them. A wrong value stops
the build and says why.

Changing the currency doesn't convert anything: a price of ₦5,000 becomes
$5,000, on past orders too. Pick it before you start selling.

## Privacy

`/privacy` tells customers what is saved, why, who sees it, and how to have it
deleted. It names Discord, Turnstile, Cloudinary, and Cloudflare Web Analytics
only if you use them. The text is in `lib/privacy-data.js`. It is a plain
summary, not legal advice, so check it against the law where you sell.

When a customer asks you to delete their details, open the order and clear their
name, phone number, and notes. That keeps your sales and stock right, while
deleting the order removes it from both. Delete the Discord alert and the
WhatsApp chat too.

## Listing statuses

- **Draft**: private. Its page shows "not found".
- **Available**: in the catalog while stock is above 0.
- **Sold**: out of the catalog, but its page stays up so shared links work.

Changing a listing's URL slug keeps the old links working.

## Options

A listing can have options, such as sizes, under **Options** in its editor. Each
has its own name, price, and stock, and shoppers pick one before adding it to
their cart. The catalog shows the lowest price and the total stock.

If you add options to a listing that people already have in their carts, or
remove one, the cart asks them to choose again. Orders from before then still
work, but paying or cancelling them doesn't change that listing's stock, because
the app can't know which option they were for.

## Stock

Marking an order **Paid** or **Delivered** takes its items out of stock. Moving
it back to **Pending**, cancelling it, or deleting it puts them back, and
changing quantities on a paid order adjusts the difference. An order can't be
marked paid if there isn't enough stock. Listings with unlimited stock are left
alone.

Orders that were already paid before this was added don't change stock, because
theirs was updated by hand.

## Orders by hand

**New order** on the Orders page records a sale made in person or in a DM. Pick
the listings, and change a price if you agreed on another one. The name and
phone number can be left out. These orders count in revenue and in the number of
orders, but not in "Views to orders", which is only about the site.

## Receipts

Paid and delivered orders have a **Share receipt** button. It gives you a link to
a page with the store's name, the order code, the date, the customer's name, what
they paid for, and the total. The phone number and the notes are left out.

Anyone with the link can open it, without signing in. The link can't be guessed,
and search engines are told not to list the page. It stops working when the
order is moved back to pending, cancelled, or deleted.

## Forgotten password

Change the password under **Settings** while signed in. If it's lost, this sets
a new one and signs out every device:

```bash
ADMIN_PASSWORD='a new long password' npm run reset-admin-password
```

## Tests

`npm test` checks the rules for carts, orders, images, and charts. It needs no
database.

## Analytics

**Analytics** in the admin area shows revenue, top products, and how many
product views turn into orders. A view is counted once per listing per browser
tab, and your own visits aren't counted while you're signed in as the admin.

## Deploying

Set the same variables on your host for both the build and the running site,
because the build reads listings from the database. Create the database tables
before the first build. When an update adds files to `drizzle/`, run
`npm run db:migrate` against the live database before deploying.

### Visitor IP addresses

Each visitor can send 10 orders and try to sign in 10 times in 10 minutes.
Visitors are told apart by IP address, so set `TRUSTED_IP_HEADER` to the header
your host writes it to:

| Host | `TRUSTED_IP_HEADER` |
| --- | --- |
| Netlify | `x-nf-client-connection-ip` |
| Vercel | `x-real-ip` |
| Render | `cf-connecting-ip` |
| Cloudflare, or any server reached only through its proxy | `cf-connecting-ip` |
| VPS behind nginx | `x-real-ip`, with `proxy_set_header X-Real-IP $remote_addr;` in the nginx config |
| VPS behind Caddy | Leave it empty |

Only name a header that your host or proxy always sets itself. Visitors can fake
any other one and get around the limits. For the same reason, a VPS has to accept
visitors only through its proxy, never straight to the Next.js port.

When the variable is empty, the last address in `x-forwarded-for` is used. On
Netlify and Render that can be the host's own proxy. All your customers would
then share one order limit, and a stranger's wrong passwords could lock you out
of signing in for 10 minutes.

## Pulling updates into a cloned store

A store that runs from its own copy of this repo can still get later changes.
Add this repo as a second remote, once:

```bash
git remote add upstream https://github.com/callmejojoe/coffeemug.git
```

Then, for each update:

1. Commit your own changes, then merge the update:

   ```bash
   git fetch upstream
   git merge upstream/main
   ```

   If Git reports conflicts, fix them and commit before going on.

2. Install any new packages:

   ```bash
   npm install
   ```

3. Back up the live database, then update its tables. `DATABASE_URL` here
   overrides the one in `.env.local`:

   ```bash
   DATABASE_URL='the live connection string' npm run db:migrate
   ```

4. Check `.env.example` for new variables and add the ones you need to
   `.env.local` and your host.

5. Push to your own repo and deploy.

## License

[MIT](LICENSE)

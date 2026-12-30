# Getting the portal online

This takes about 30 minutes, one time. You'll set up two free services:

- **Supabase** stores logins, designs, captions, notes and photos.
- **Netlify** puts the app on the web.

You never need to paste a password or key into a chat. Keys only go into Supabase and Netlify's own settings pages.

---

## Part 1: Supabase (the database)

1. Go to [supabase.com](https://supabase.com), log in, and click **New project**.
   - **Name:** `hrc-creative`
   - **Database password:** click *Generate a password* and save it in your password manager. You won't need it day to day.
   - **Region:** pick the one closest to Arkansas (for example *East US* or *Central US*).
   - Click **Create new project** and wait a minute or two.
2. Open **SQL Editor** in the left menu, then **New query**.
3. Open [`supabase/schema.sql`](supabase/schema.sql) in GitHub, click the **Copy raw file** button (two overlapping squares, top right), and paste it into the Supabase query box.
4. In the pasted text, find `YOUR-EMAIL-HERE` (near the top) and replace it with **the email you'll log in with**. Keep the single quotes around it.
5. Click **Run**. You should see "Success. No rows returned". This creates the tables, the privacy rules, the file storage, and LaundryMax as your first client.
6. Click **Connect** at the top of the project page (or go to **Project Settings › API Keys**). Keep this tab open. You need two things from it in Part 2:
   - the **Project URL** (looks like `https://abcdefgh.supabase.co`)
   - the **publishable key** (starts with `sb_publishable_`). If you only see an **anon public** key, use that one. Both are safe to use in a website.
   - Don't use the **secret** or **service_role** key anywhere. The app doesn't need it.

## Part 2: Netlify (the website)

1. Go to [netlify.com](https://www.netlify.com), log in, and choose **Add new project › Import an existing project › GitHub**.
2. Allow Netlify to see your GitHub, then pick the **hrccreative/main** repository.
3. Netlify fills in the build settings for you from the `netlify.toml` file. Leave them as they are.
4. Before you click deploy, find **Add environment variables** (or after deploying: **Project configuration › Environment variables**) and add:

   | Key | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | your Project URL from Part 1 |
   | `VITE_SUPABASE_ANON_KEY` | your publishable (or anon) key from Part 1 |

5. Click **Deploy**. After a minute you get an address like `https://something-random.netlify.app`. You can rename it under **Project configuration › Change project name** (for example `hrc-creative.netlify.app`).
6. If you added the variables after the first deploy, go to **Deploys › Trigger deploy › Deploy project** so the site picks them up.

## Part 3: Connect the two

1. Back in Supabase, open **Authentication › URL Configuration**.
2. Set **Site URL** to your Netlify address (for example `https://hrc-creative.netlify.app`).
3. Under **Redirect URLs**, add the same address followed by `/**` (for example `https://hrc-creative.netlify.app/**`). Save.

## Part 4: Your first login

1. Open your Netlify address.
2. Tap **First time here? Create your login**, and use the email you put in the SQL in Part 1.
3. Supabase emails you a confirmation link. Tap it, then log in. You'll land on your owner view with LaundryMax listed.
4. Open LaundryMax › **Brand › Edit brand kit** to add the logo and voice. Then **Designs › Upload a design** to add January's designs, and use **Put it on the calendar** inside a design to schedule it.

## Part 5: Before LaundryMax logs in

Supabase's built-in email only sends to you (the account owner), and only a few an hour. So before you invite LaundryMax, connect a free email sender, so their confirmation and password emails arrive:

1. Make a free account at [resend.com](https://resend.com) (3,000 emails a month free) and add your domain there. Resend shows you a few DNS records to add where your domain is registered.
2. In Supabase, open **Authentication › Emails › SMTP Settings**, turn on **Custom SMTP**, and enter the details Resend gives you. The Resend password (an API key) goes only into this Supabase form.
3. In the portal, open LaundryMax › **Brand › Who can log in**, and add the owner's email.
4. Send them your portal address and tell them to tap **First time here? Create your login** with that email.

If you don't have a domain yet, you can still test everything yourself. Just do this part before LaundryMax starts.

## Part 6: Your own web address (optional)

In Netlify, **Domain management › Add a domain**, type something like `app.hrccreative.com`, and follow the steps. Netlify sets up the secure padlock (HTTPS) for free. Then update the Site URL and Redirect URL in Part 3 to the new address.

---

## What it costs

| | While testing | Once LaundryMax uses it |
|---|---|---|
| Netlify | Free | Personal plan, about $9/month |
| Supabase | Free | Pro plan, about $25/month |
| Resend | Free | Free up to 3,000 emails a month |

On the free Supabase plan, a project pauses after a week with no visits and has no automatic backups, so move to Pro before LaundryMax relies on it.

## When something goes wrong

- **"Almost there" screen:** the two Netlify environment variables are missing or misspelled. Fix them and trigger a new deploy.
- **"You're logged in, but your portal can't open yet":** the screen tells you which fix to run. Usually it's [`supabase/fix-database-access.sql`](supabase/fix-database-access.sql): put your email in place of YOUR-EMAIL-HERE (twice), paste it into Supabase › SQL Editor › New query and press Run, then press Try again in the app.
- **"You're logged in" but no portal:** that email isn't in a client's *Who can log in* list yet, or (for you) it doesn't exactly match the email in Part 1. To fix your own, open Supabase › SQL Editor and run `update public.profiles set role = 'owner' where email = 'you@example.com';` with your email in place of the example.
- **No confirmation email:** check spam. For anyone but you, finish Part 5.
- **Upload fails for a video:** files over 50 MB are blocked on the free plan. Shorter clips work.

---

## Updates

When a new feature needs a database change, it comes with a script in [`supabase/updates`](supabase/updates). Run each one once, in number order: Supabase › SQL Editor › New query, paste, and press Run. They're safe to run twice and never remove your data. (A brand-new setup doesn't need them, because `schema.sql` already includes them.)

- **01-shot-list-and-tasks.sql** adds the monthly shot list and your private task list.
- **02-carousel-slides.sql** lets a Carousel design hold several slides. It doesn't depend on update 1, so the two can run in either order.

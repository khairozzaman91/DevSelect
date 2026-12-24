# DevSelect — Smart Picks for Developers

A lightweight affiliate recommendation website for developer software/tools, coding books, developer gadgets and setup accessories. Frontend: HTML/CSS/JavaScript. Data/auth: Supabase. Hosting: Cloudflare Pages.

## Included
- Public home page with category filters and search
- Product detail/recommendation pages
- About and affiliate disclosure pages
- Admin sign-in, product create/edit/delete, draft/publish and featured toggle
- Product-wise click counts and top 10 products by tracked clicks
- No public visitor accounts and no product-price field

## 1. Create Supabase project
1. Create a Supabase project.
2. Open **SQL Editor** and run all of `supabase-schema.sql`.
3. In **Authentication → Providers → Email**, keep email/password sign-in enabled. Disable public sign-ups (the exact control may appear under Auth settings / sign-up settings).
4. In **Authentication → Users**, manually create your admin user with your email and a strong password. Confirm the user if the dashboard asks.
5. Copy the admin user's UUID. In SQL Editor run:

```sql
insert into public.admin_users (user_id)
values ('PASTE-ADMIN-AUTH-USER-UUID-HERE');
```

Only UUIDs in `admin_users` can manage products. Do not share your password.

## 2. Connect the website
1. Open `js/supabase.js`.
2. Replace `YOUR_SUPABASE_PROJECT_URL` with the Project URL from Supabase **Project Settings → API**.
3. Replace `YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY` with the anon/publishable key from the same page.
4. Never put the `service_role` or secret key in frontend code.

## 3. Run locally
Because JavaScript modules are used, serve the folder with a local web server (do not open index.html directly). For example, with Python installed:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`. The admin page is `/admin.html`.

## 4. Add your first product
1. Sign in at `/admin.html` with the admin account.
2. Fill the product name, category, short description and affiliate URL.
3. Add a clear overview, benefits, features, pros/cons, target audience and compatibility details.
4. Set a unique slug (or leave it blank to auto-generate from the name).
5. Keep **Published** unchecked to save a draft, or check it to publish.
6. Use a full HTTPS image URL. Use images you own or have permission to use.

## 5. Deploy to Cloudflare Pages
1. Push this folder to a GitHub repository.
2. In Cloudflare Dashboard, open **Workers & Pages → Create → Pages → Connect to Git**.
3. Select your repository. Framework preset: **None**. Build command: leave blank. Build output directory: `/` (or the repository root, depending on the Cloudflare form).
4. Deploy. Add your custom domain in Pages → Custom domains if you have one.

## Important notes
- Click tracking records outbound CTA clicks; it does **not** prove a sale or commission. Check Amazon/PartnerStack/Impact or the relevant partner dashboard for conversions and commissions.
- Click tracking is a basic MVP counter and can include repeat clicks, bots or accidental clicks. It is not fraud-proof analytics.
- Affiliate program acceptance, country eligibility, commission rates and link rules vary. Apply and follow each program's current terms before publishing links.
- Clearly disclose affiliate links. Do not claim hands-on testing unless you actually tested the product. Verify features, compatibility, licensing and availability with the vendor/retailer.
- Prices and product details change. This website intentionally has no price field.
- The SQL script is intended for a new, empty Supabase project. Review before running on an existing database.
- Add a contact email to the About/Disclosure pages before public launch, plus privacy policy/terms if your jurisdiction, analytics, hosting or affiliate partners require them.

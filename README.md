# DevSelect — Smart Picks for Developers

**Discover the right tools, books, gadgets, and accessories for your developer journey.**

DevSelect is an affiliate recommendation website designed to help developers discover useful software, programming books, developer gadgets, and workspace accessories.

The platform provides carefully organized product recommendations with practical descriptions, features, benefits, pros and cons, and direct affiliate links.

Our goal is to help developers make informed purchasing decisions without unnecessary noise.

---

## 1. Project Overview

DevSelect is a content-focused affiliate marketing platform targeting developers and technology enthusiasts worldwide, particularly audiences in the USA, UK, Canada, and Australia.

The platform has two main parts:

- **Public Website:** Visitors can browse recommendations and explore product details without creating an account.
- **Admin Dashboard:** Authorized administrators can manage products, upload images, publish recommendations, and monitor product clicks.

Visitors do not need to register or log in.

Only authorized administrators can access the management dashboard.

## 2. Main Features

### Public Website

- Modern and responsive user interface.
- Browse all published recommendations.
- Filter products by category.
- Search products by name.
- Dedicated product details pages.
- Product images and descriptions.
- Features, benefits, pros, and cons.
- Recommended use cases and compatibility information.
- Direct affiliate links.
- Affiliate disclosure page.
- About page.
- No public user registration or login.
- No product prices displayed.

### Product Categories

| Category | Description |
|---|---|
| Software & Developer Tools | Software, applications, and developer services |
| Coding & Programming Books | Programming and technical books |
| Developer Gadgets | Useful gadgets for developers |
| Developer Setup Accessories | Workspace and desk accessories |

### Admin Dashboard

- Secure administrator login using Supabase Authentication.
- Admin allowlist authorization.
- Dashboard statistics.
- Add new products.
- Edit existing products.
- Delete products.
- Upload product images from a local computer.
- Manage product categories.
- Add affiliate URLs.
- Write product descriptions and recommendations.
- Set products as Featured.
- Save products as Draft.
- Publish and unpublish products.
- View product click statistics.
- Monitor popular products.

### Affiliate Link Management

Each product can have its own affiliate URL.

Supported affiliate networks can include:

- Amazon Associates
- PartnerStack
- Other affiliate networks

The administrator provides the affiliate URL when adding or editing a product.

When visitors click the product's affiliate button, they are redirected to the configured affiliate destination.

### Click Tracking

DevSelect records product click events.

The admin dashboard can use this information to identify:

- Total product clicks.
- Popular products.
- Products receiving more visitor interest.
- Products that may need better descriptions or presentation.

Click tracking measures link clicks, not confirmed purchases or affiliate commissions.

---

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Responsive styling and design |
| JavaScript (ES Modules) | Frontend functionality |
| Supabase | Backend services |
| Supabase Auth | Admin authentication |
| PostgreSQL | Database |
| Supabase Storage | Product image storage |
| Row Level Security (RLS) | Database access control |
| Cloudflare Workers | Website hosting and deployment |
| Git & GitHub | Version control and source code management |

## 4. System Architecture

DevSelect uses a lightweight serverless architecture.

```text
                  Visitors
                     |
                     v
              Public Website
                     |
                     v
              JavaScript Modules
                     |
                     v
                Supabase
              /     |      \
             /      |       \
        Database   Storage   Auth
             |       |        |
             v       v        v
         Products  Images   Admin
             |
             v
        Click Events
```

### Public Website Flow

1. Visitor opens the website.
2. JavaScript fetches published products from Supabase.
3. Products are displayed by category.
4. Visitor opens a product details page.
5. Visitor clicks the affiliate button.
6. The click event is recorded.
7. Visitor is redirected to the affiliate destination.

### Admin Flow

1. Administrator opens the admin dashboard.
2. Administrator logs in using Supabase Authentication.
3. The system checks administrator authorization.
4. Authorized administrators can manage products.
5. Product information is stored in PostgreSQL.
6. Product images are stored in Supabase Storage.
7. Published products automatically become available on the public website.

---

## 5. Project Structure

```text
DevSelect/
│
├── index.html
├── product.html
├── about.html
├── disclosure.html
├── admin.html
│
├── styles.css
│
├── js/
│   ├── supabase.js
│   ├── helpers.js
│   ├── public.js
│   ├── product.js
│   └── admin.js
│
├── supabase-schema.sql
│
├── .gitignore
│
└── README.md
```

### File Responsibilities

| File | Responsibility |
|---|---|
| index.html | Public homepage |
| product.html | Product details page |
| about.html | About DevSelect |
| disclosure.html | Affiliate disclosure |
| admin.html | Admin dashboard |
| styles.css | Website styling |
| supabase.js | Supabase client configuration |
| helpers.js | Shared utility functions |
| public.js | Public product listing and filtering |
| product.js | Product details and affiliate click handling |
| admin.js | Admin authentication and product management |
| supabase-schema.sql | Database schema and security policies |

---

## 6. Database Design

DevSelect uses PostgreSQL through Supabase.

### Main Tables

**admin_users**

Stores authorized administrator user IDs.

**products**

Stores product information, including:

- Product name
- Slug
- Category
- Brand
- Image URL
- Short description
- Product overview
- Why we recommend it
- Features
- Pros and cons
- Target users
- Use cases
- Compatibility
- Final thoughts
- Affiliate network
- Affiliate URL
- CTA text
- SEO title
- Meta description
- Featured status
- Publication status
- Created and updated timestamps

**click_events**

Stores product affiliate click events for analytics.

### Product Publication Status

Products can have two main statuses:

- **Draft:** Not visible on the public website.
- **Published:** Automatically available on the public website.

---

## 7. Security

Security is an important part of DevSelect.

Implemented security design includes:

- Supabase Authentication for administrators.
- Admin allowlist authorization.
- PostgreSQL Row Level Security (RLS).
- Public read access restricted to published products.
- Admin-only product management.
- Admin-only access to click analytics.
- Restricted image uploads.
- Public read access to product images.

**Important:** The Supabase publishable key can be used in frontend code. Never expose the Supabase service_role or secret key in browser JavaScript or public GitHub repositories.

---

## 8. Local Development Setup

### Prerequisites

- Node.js
- npm
- Git
- A Supabase project
- VS Code

### Step 1: Clone Repository

```bash
git clone https://github.com/khairozzaman91/DevSelect.git

cd DevSelect
```

### Step 2: Configure Supabase

Open:

```text
js/supabase.js
```

Configure the Supabase project URL and publishable key.

Never add a service_role key to frontend code.

### Step 3: Configure Database

Open the Supabase SQL Editor.

Execute the database schema from:

```text
supabase-schema.sql
```

Ensure the required tables, RLS policies, and administrator authorization are configured.

### Step 4: Configure Storage

Create a Supabase Storage bucket:

```text
product-images
```

Configure public image reading and administrator-only image uploads, updates, and deletions.

### Step 5: Run Locally

Install and run a static development server:

```bash
npx serve . -l 3000
```

Open the website:

```text
http://localhost:3000/index.html
```

Admin dashboard:

```text
http://localhost:3000/admin.html
```

---

## 9. Deployment

DevSelect is hosted using Cloudflare Workers.

Production website:

https://devselect.khairozzaman91.workers.dev

GitHub repository:

https://github.com/khairozzaman91/DevSelect

Deployment must publish the latest project files to Cloudflare.

GitHub pushes only update the repository. The live website changes after a successful deployment, unless automatic GitHub deployment is configured.

---

## 10. Affiliate Disclosure

DevSelect participates in affiliate marketing programs.

Some links on this website may be affiliate links. When visitors purchase products through these links, DevSelect may earn a commission at no additional cost to the buyer.

Our recommendations aim to provide useful product information and help developers make informed decisions.

---

## 11. Future Improvements

Potential future development:

- Advanced product analytics.
- Affiliate network performance tracking.
- SEO improvements.
- Sitemap and robots.txt.
- Better product recommendation filtering.
- Performance optimization.
- More affiliate program integrations.
- Automated content management improvements.
- Enhanced admin dashboard analytics.

---

## 12. Project Goals

DevSelect aims to build a trusted developer-focused recommendation platform.

Our priorities:

1. Provide useful product recommendations.
2. Keep the website simple and easy to navigate.
3. Help developers discover relevant tools and resources.
4. Build organic traffic through content marketing and Pinterest.
5. Generate affiliate revenue through relevant recommendations.
6. Maintain a secure and manageable admin dashboard.

---

## 13. Author

**Md. Khairozzaman**

Backend Developer | Golang

GitHub: https://github.com/khairozzaman91

LinkedIn: https://www.linkedin.com/in/md-khairozzaman

---

**DevSelect — Smart Picks for Developers.**
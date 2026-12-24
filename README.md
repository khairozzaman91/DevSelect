# DevSelect — Smart Picks for Developers

**Discover useful software, programming books, and gadgets for developers.**

DevSelect is a simple affiliate marketing website focused on helping developers discover useful products and resources.

The website primarily targets customers in the **United States (USA)** and other English-speaking markets.

Our goal is to provide helpful product recommendations and generate affiliate commissions through relevant product links.

---

## 1. Main Purpose

DevSelect helps visitors discover products related to software development and programming.

Visitors can:

- Browse recommended products.
- Explore products by category.
- Search for specific products.
- Read product descriptions and features.
- Compare product benefits and limitations.
- Visit retailer websites through affiliate links.

Visitors do not need to create an account or log in.

Product prices are intentionally not displayed because retailer prices may change.

---

## 2. Product Categories

DevSelect focuses on three categories:

| Category | Description |
|---|---|
| Software & Developer Tools | Useful software, applications, and developer services |
| Coding & Programming Books | Programming and technical books |
| Developer Gadgets | Useful gadgets and technology products |

---

## 3. How Affiliate Marketing Works

DevSelect earns revenue through affiliate marketing programs.

Potential affiliate networks include:

- Amazon Associates
- PartnerStack
- Other relevant affiliate programs

### Visitor Journey

1. A visitor discovers a product on DevSelect.
2. The visitor opens its details page.
3. The visitor reads the product information.
4. The visitor clicks the affiliate button.
5. DevSelect records the click event.
6. The visitor is redirected to the retailer's website.
7. If the visitor makes an eligible purchase, DevSelect may earn a commission.

Affiliate commissions depend on the respective affiliate program's terms.

**Note:** Click tracking records link clicks, not confirmed purchases or commissions.

---

## 4. Admin Dashboard — How to Add and Publish Products

The Admin Dashboard allows the website administrator to manage all product recommendations.

Only authorized administrators can access this dashboard.

### Step 1: Admin Login

Open the Admin Dashboard:

```text
https://devselect.khairozzaman91.workers.dev/admin.html
```

Enter the authorized administrator email and password, then click **Login**.

### Step 2: Add a New Product

Open the **Add New Product** section in the dashboard.

Fill in the product form.

| Field | What to Enter |
|---|---|
| Product Name | Full product or book name |
| Brand / Publisher | Brand or publisher name |
| Category | Software, Books, or Gadgets |
| Product Image | Upload the product image |
| Short Description | Brief product introduction |
| Product Overview | Explain what the product does |
| Why We Recommend It | Explain its benefits and usefulness |
| Features | Important product features |
| Pros | Positive aspects |
| Cons | Limitations or things to consider |
| Target Users | Who may benefit from it |
| Use Cases | Where or how it can be used |
| Compatibility | Supported platforms or requirements |
| Final Thoughts | Short concluding recommendation |
| Affiliate Network | Amazon, PartnerStack, etc. |
| Affiliate URL | Your affiliate tracking link |
| CTA Text | Text displayed on the affiliate button |

Only provide accurate product information. Do not include fabricated reviews or unsupported claims.

### Step 3: Upload Product Image

1. Select an image from your computer.
2. Upload it through the product image field.
3. The image is stored in Supabase Storage.
4. The website uses the stored image when displaying the product.

Use a clear and relevant product image.

### Step 4: Add Affiliate Link

1. Obtain the product's affiliate URL from your affiliate network.
2. Select the appropriate affiliate network.
3. Paste the affiliate URL into the Affiliate URL field.
4. Set the CTA button text.

Check that the affiliate URL is correct before publishing.

### Step 5: Save or Publish

The administrator can choose:

**Save as Draft**
- Saves the product information.
- Keeps the product hidden from public visitors.

**Publish**
- Saves the product as published.
- Makes it available on the public website.
- Allows visitors to browse its details and affiliate link.

### Step 6: Verify the Product

After publishing:

1. Open the public homepage.
2. Find the newly published product.
3. Check its title, image, category, and description.
4. Open its details page.
5. Test the affiliate button.

### Step 7: Manage Existing Products

The administrator can:

- Edit product information.
- Update product images.
- Change affiliate URLs.
- Publish draft products.
- Unpublish existing products.
- Delete products.
- Monitor product click statistics.


## 5. Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Website design and responsive layout |
| JavaScript | Website functionality |
| Supabase | Database and managed application services |
| Supabase Authentication | Admin login |
| PostgreSQL | Product and click data |
| Supabase Storage | Product image storage |
| Cloudflare | Website hosting |
| Git & GitHub | Version control |

The website does not require a custom backend server. Supabase provides the managed services used by the application.

---



### Clone the Repository

```bash
git clone https://github.com/khairozzaman91/DevSelect.git

cd DevSelect
```

### Configure Supabase

Open `js/supabase.js` and configure your Supabase project URL and publishable key.

Never expose a Supabase service_role or secret key in frontend code.

### Run Locally

Open a terminal inside the project directory:

```bash
py -m http.server 5500
```

Homepage:

```text
http://localhost:5500/index.html
```

Admin Dashboard:

```text
http://localhost:5500/admin.html
```

---

## 8. Deployment

**Production Website:**

https://devselect.khairozzaman91.workers.dev

**GitHub Repository:**

https://github.com/khairozzaman91/DevSelect

The website is deployed using Cloudflare. Changes pushed to GitHub become available on the live website after a successful deployment.

---

## 9. Affiliate Disclosure

DevSelect participates in affiliate marketing programs.

Some links on this website are affiliate links. If visitors purchase eligible products through these links, DevSelect may earn a commission at no additional cost to the buyer.

Our goal is to provide useful and relevant product information to help visitors make informed decisions.

---

## 10. Marketing Strategy

DevSelect focuses on attracting visitors primarily from the United States through organic marketing.

Main traffic sources:

- Pinterest.
- Search engines.
- Developer-focused content.
- Product recommendation posts.

The focus is on relevant recommendations rather than unrelated products.

---

## 11. Author

**Md. Khairozzaman**

GitHub: https://github.com/khairozzaman91

LinkedIn: https://www.linkedin.com/in/md-khairozzaman

---

**DevSelect — Smart Picks for Developers.**
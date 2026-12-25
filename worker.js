
const SITE_URL = "https://devselect.khairozzaman91.workers.dev";

const SUPABASE_URL =
  "https://tcvzpqluucnpguullayb.supabase.co";

const SUPABASE_ANON_KEY =
  "sb_publishable_SEvM3xLNN8mOiP_K_XWa3A_fxru4VIb";

// =========================================
// XML HELPER
// =========================================

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

// =========================================
// SHORT SLUG
// =========================================

function createShortSlug(slug) {
  return slug.split("-").slice(0, 2).join("-");
}

// =========================================
// SITEMAP
// =========================================

async function generateSitemap() {
  const products = [];

  let offset = 0;
  const limit = 1000;

  while (true) {
    const endpoint = new URL(
      `${SUPABASE_URL}/rest/v1/products`
    );

    endpoint.searchParams.set("select", "slug");
    endpoint.searchParams.set("status", "eq.published");
    endpoint.searchParams.set("order", "created_at.desc");
    endpoint.searchParams.set("limit", String(limit));
    endpoint.searchParams.set("offset", String(offset));

    const response = await fetch(endpoint, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`
      }
    });

    if (!response.ok) {
      throw new Error("Unable to load products for sitemap.");
    }

    const batch = await response.json();

    products.push(...batch);

    if (batch.length < limit) {
      break;
    }

    offset += limit;
  }

  const urls = [
    `${SITE_URL}/`,
    ...products.map(product =>
      `${SITE_URL}/p/${encodeURIComponent(
        createShortSlug(product.slug)
      )}`
    )
  ];

  const uniqueUrls = [...new Set(urls)];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${uniqueUrls.map(url => `
  <url>
    <loc>${escapeXml(url)}</loc>
  </url>
`).join("")}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600"
    }
  });
}

// =========================================
// FIND PUBLISHED PRODUCT
// =========================================

async function findPublishedProduct(slug) {
  const endpoint = new URL(
    `${SUPABASE_URL}/rest/v1/products`
  );

  endpoint.searchParams.set("select", "slug");
  endpoint.searchParams.set("slug", `eq.${slug}`);
  endpoint.searchParams.set("status", "eq.published");
  endpoint.searchParams.set("limit", "1");

  const response = await fetch(endpoint, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`
    }
  });

  if (!response.ok) {
    throw new Error("Product lookup failed.");
  }

  const products = await response.json();

  return products.length > 0 ? products[0].slug : null;
}

// =========================================
// FIND PRODUCT BY SHORT SLUG
// =========================================

async function findProductByShortSlug(shortSlug) {
  const endpoint = new URL(
    `${SUPABASE_URL}/rest/v1/products`
  );

  endpoint.searchParams.set("select", "slug");
  endpoint.searchParams.set(
    "slug",
    `like.${shortSlug}*`
  );
  endpoint.searchParams.set("status", "eq.published");
  endpoint.searchParams.set("limit", "2");

  const response = await fetch(endpoint, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`
    }
  });

  if (!response.ok) {
    throw new Error("Short product lookup failed.");
  }

  const products = await response.json();

  // Avoid opening the wrong product if short slugs collide.
  if (products.length !== 1) {
    return null;
  }

  return products[0].slug;
}

// =========================================
// WORKER
// =========================================

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Sitemap
    if (
      url.pathname === "/sitemap.xml" &&
      (request.method === "GET" || request.method === "HEAD")
    ) {
      try {
        const response = await generateSitemap();

        if (request.method === "HEAD") {
          return new Response(null, {
            status: response.status,
            headers: response.headers
          });
        }

        return response;

      } catch (error) {
        console.error("Sitemap error:", error);

        return new Response(
          "Unable to generate sitemap.",
          { status: 500 }
        );
      }
    }

    // Product URLs
    if (
      request.method === "GET" ||
      request.method === "HEAD"
    ) {
      const segments = url.pathname
        .split("/")
        .filter(Boolean);

      let productSlug = null;

      try {
        // New URL: /p/code-complete
        if (
          segments.length === 2 &&
          segments[0] === "p"
        ) {
          const shortSlug = decodeURIComponent(segments[1]);

          productSlug =
            await findProductByShortSlug(shortSlug);
        }

        // Old URL support: /full-product-slug
        else if (
          segments.length === 1 &&
          !segments[0].includes(".")
        ) {
          const oldSlug = decodeURIComponent(segments[0]);

          productSlug =
            await findPublishedProduct(oldSlug);
        }

        if (productSlug) {
          const productUrl = new URL(
            "/product",
            url.origin
          );

          productUrl.searchParams.set(
            "slug",
            productSlug
          );

          const productRequest = new Request(
            productUrl.toString(),
            request
          );

          return env.ASSETS.fetch(productRequest);
        }

      } catch (error) {
        console.error("Product URL lookup failed:", error);

        return new Response(
          "Unable to load this product right now.",
          {
            status: 503,
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "Cache-Control": "no-store"
            }
          }
        );
      }
    }

    // All other requests use existing static assets
    return env.ASSETS.fetch(request);
  }
};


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
      `${SITE_URL}/${encodeURIComponent(product.slug)}`
    )
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `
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

  return products.length > 0;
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

    // Only GET and HEAD requests can resolve product URLs
    if (
      request.method === "GET" ||
      request.method === "HEAD"
    ) {
      const segments = url.pathname
        .split("/")
        .filter(Boolean);

      // Match a single-segment short URL
      const isShortUrl =
        segments.length === 1 &&
        !segments[0].includes(".");

      if (isShortUrl) {
        let slug;

        try {
          slug = decodeURIComponent(segments[0]);
        } catch {
          return new Response("Invalid URL.", {
            status: 400
          });
        }

        try {
          const exists = await findPublishedProduct(slug);

          if (exists) {
            const productUrl = new URL(
              "/product",
              url.origin
            );

            productUrl.searchParams.set("slug", slug);

            const productRequest = new Request(
              productUrl.toString(),
              request
            );

            return env.ASSETS.fetch(productRequest);
          }

        } catch (error) {
          console.error(
            "Short URL lookup failed:",
            error
          );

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
    }

    // All other requests use existing static assets
    return env.ASSETS.fetch(request);
  }
};

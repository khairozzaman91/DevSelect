
const SITE_URL = "https://devselect.khairozzaman91.workers.dev";

const SUPABASE_URL =
  "https://tcvzpqluucnpguullayb.supabase.co";

const SUPABASE_ANON_KEY =
  "sb_publishable_SEvM3xLNN8mOiP_K_XWa3A_fxru4VIb";

function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function generateSitemap() {
  const allProducts = [];
  const batchSize = 1000;
  let offset = 0;

  while (true) {
    const apiUrl = new URL(
      `${SUPABASE_URL}/rest/v1/products`
    );

    apiUrl.searchParams.set("select", "slug");
    apiUrl.searchParams.set("status", "eq.published");
    apiUrl.searchParams.set("limit", String(batchSize));
    apiUrl.searchParams.set("offset", String(offset));

    const response = await fetch(apiUrl, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`
      }
    });

    if (!response.ok) {
      throw new Error("Could not fetch published products");
    }

    const products = await response.json();

    allProducts.push(...products);

    if (products.length < batchSize) {
      break;
    }

    offset += batchSize;
  }

  const urls = [
    `${SITE_URL}/`,
    ...allProducts
      .filter(product => product.slug)
      .map(product =>
        `${SITE_URL}/product?slug=${encodeURIComponent(product.slug)}`
      )
  ];

  const xmlUrls = urls
    .map(url => `<url><loc>${escapeXml(url)}</loc></url>`)
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlUrls}
</urlset>`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/sitemap.xml") {
      try {
        const sitemap = await generateSitemap();

        return new Response(sitemap, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=300"
          }
        });
      } catch (error) {
        return new Response("Unable to generate sitemap", {
          status: 502
        });
      }
    }

    return env.ASSETS.fetch(request);
  }
};

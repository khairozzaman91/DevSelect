
import { supabase, isConfigured } from "./supabase.js";

import {
  categories,
  lines,
  safeExternal,
  setYears
} from "./helpers.js";

setYears();

const loading = document.querySelector("#product-loading");
const errorBox = document.querySelector("#product-error");
const detail = document.querySelector("#product-detail");

// Get product slug from URL
const params = new URLSearchParams(window.location.search);

const pathSegments = window.location.pathname
  .split("/")
  .filter(Boolean);

const lastPathSegment =
  pathSegments[pathSegments.length - 1] || "";

const isShortProductUrl =
  lastPathSegment !== "product" &&
  !lastPathSegment.includes(".") &&
  pathSegments.length === 1;

const slug = (
  params.get("slug") ||
  params.get("product") ||
  (isShortProductUrl ? lastPathSegment : "")
).trim();

// =========================================
// SEO HELPERS
// =========================================

function setMetaAttribute(attribute, key, value) {
  if (!value) return;

  let element = document.querySelector(
    `meta[${attribute}="${key}"]`
  );

  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }

  element.setAttribute("content", value);
}

function setCanonical(url) {
  let canonical = document.querySelector(
    'link[rel="canonical"]'
  );

  if (!canonical) {
    canonical = document.createElement("link");
    canonical.rel = "canonical";
    document.head.appendChild(canonical);
  }

  canonical.href = url;
}

function updateProductSEO(product) {
  const name = product.name || "Developer Product";

  const description = (
    product.meta_description ||
    product.short_description ||
    `Explore ${name}, its features, benefits, and practical details in this DevSelect recommendation.`
  ).trim();

  const title = (
    product.seo_title ||
    `${name} | DevSelect`
  ).trim();

  // Current product URL
  const pageUrl = new URL(
    `/${encodeURIComponent(product.slug)}`,
    window.location.origin
  ).href;

  // Page title
  document.title = title;

  // Primary SEO
  setMetaAttribute(
    "name",
    "description",
    description
  );

  setMetaAttribute(
    "name",
    "robots",
    "index, follow"
  );

  // Canonical URL
  setCanonical(pageUrl);

  // Open Graph
  setMetaAttribute("property", "og:type", "product");
  setMetaAttribute("property", "og:site_name", "DevSelect");
  setMetaAttribute("property", "og:title", title);
  setMetaAttribute("property", "og:description", description);
  setMetaAttribute("property", "og:url", pageUrl);

  if (product.image_url) {
    setMetaAttribute(
      "property",
      "og:image",
      product.image_url
    );
  }

  // Twitter
  setMetaAttribute("name", "twitter:card", "summary");
  setMetaAttribute("name", "twitter:title", title);
  setMetaAttribute("name", "twitter:description", description);

  if (product.image_url) {
    setMetaAttribute(
      "name",
      "twitter:image",
      product.image_url
    );
  }

  // Product Structured Data
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": name,
    "description": description,
    "url": pageUrl
  };

  if (product.image_url) {
    structuredData.image = [product.image_url];
  }

  if (product.brand) {
    structuredData.brand = {
      "@type": "Brand",
      "name": product.brand
    };
  }

  if (product.category) {
    structuredData.category =
      categories[product.category] || product.category;
  }

  let schemaScript = document.querySelector(
    "#product-structured-data"
  );

  if (!schemaScript) {
    schemaScript = document.createElement("script");
    schemaScript.type = "application/ld+json";
    schemaScript.id = "product-structured-data";
    document.head.appendChild(schemaScript);
  }

  schemaScript.textContent = JSON.stringify(structuredData);
}

// =========================================
// ERROR HANDLING
// =========================================

function showError(message) {
  if (loading) loading.hidden = true;
  if (detail) detail.hidden = true;

  if (errorBox) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  // Do not index unavailable product pages
  setMetaAttribute(
    "name",
    "robots",
    "noindex, follow"
  );

  console.error("Product page:", message);
}

// =========================================
// TEXT HELPERS
// =========================================

function setText(id, value) {
  const element = document.getElementById(id);

  if (element) {
    element.textContent = value || "";
  }
}

function renderList(id, value) {
  const element = document.getElementById(id);

  if (!element) return;

  element.innerHTML = "";

  const items = lines(value);

  items.forEach(item => {
    const li = document.createElement("li");
    li.textContent = item;
    element.appendChild(li);
  });

  const section = element.closest(".detail-section");

  if (section) {
    section.hidden = items.length === 0;
  }
}

function renderTextSection(sectionId, elementId, value) {
  const section = document.getElementById(sectionId);
  const element = document.getElementById(elementId);

  if (!section || !element) return;

  element.textContent = value || "";
  section.hidden = !value;
}

// =========================================
// AFFILIATE BUTTONS & CLICK TRACKING
// =========================================

function setupAffiliateButtons(product) {
  const url = safeExternal(product.affiliate_url);

  const buttons = [
    document.querySelector("#affiliate-button"),
    document.querySelector("#final-affiliate-button")
  ];

  buttons.forEach(button => {
    if (!button) return;

    if (url === "#") {
      button.hidden = true;
      return;
    }

    button.href = url;
    button.target = "_blank";

    button.rel =
      "nofollow sponsored noopener noreferrer";

    button.textContent =
      product.cta_text || "Check Product Details";

    button.addEventListener("click", () => {
      if (!supabase) return;

      supabase
        .from("click_events")
        .insert({
          product_id: product.id
        })
        .then(({ error }) => {
          if (error) {
            console.error(
              "Click tracking failed:",
              error
            );
          }
        });
    });
  });
}

// =========================================
// RENDER PRODUCT
// =========================================

function renderProduct(product) {

  // Update SEO before displaying the product
  updateProductSEO(product);

  setText("detail-name", product.name);

  setText(
    "detail-short-description",
    product.short_description
  );

  setText(
    "detail-brand",
    product.brand ? `Brand: ${product.brand}` : ""
  );

  setText(
    "detail-category",
    categories[product.category] || "Product"
  );

  // Product image
  const image = document.querySelector("#detail-image");

  if (image) {
    if (product.image_url) {
      image.src = product.image_url;
      image.alt = product.name || "Product image";
      image.loading = "eager";
      image.decoding = "async";
      image.hidden = false;
    } else {
      image.hidden = true;
    }
  }

  // Product information
  renderTextSection(
    "overview-section",
    "detail-overview",
    product.overview
  );

  renderTextSection(
    "why-section",
    "detail-why",
    product.why_recommend
  );

  renderList(
    "detail-features",
    product.features
  );

  renderList(
    "detail-pros",
    product.pros
  );

  renderList(
    "detail-cons",
    product.cons
  );

  renderTextSection(
    "who-section",
    "detail-who",
    product.who_should_use
  );

  renderList(
    "detail-use",
    product.use_cases
  );

  renderTextSection(
    "compatibility-section",
    "detail-compatibility",
    product.compatibility
  );

  renderTextSection(
    "final-section",
    "detail-final",
    product.final_thoughts
  );

  // Affiliate links and click tracking
  setupAffiliateButtons(product);

  if (loading) loading.hidden = true;
  if (errorBox) errorBox.hidden = true;
  if (detail) detail.hidden = false;
}

// =========================================
// LOAD PUBLISHED PRODUCT
// =========================================

async function loadProduct() {

  if (!isConfigured || !supabase) {
    showError(
      "Unable to connect to the product database."
    );
    return;
  }

  if (!slug) {
    showError(
      "Product URL is missing its slug. Please open this page from the product listing."
    );
    return;
  }

  try {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (error) {
      console.error(
        "Supabase product query error:",
        error
      );

      showError(
        "Unable to retrieve product information."
      );

      return;
    }

    if (!data) {
      showError(
        "Product could not be found."
      );

      return;
    }

    renderProduct(data);

  } catch (error) {
    console.error(
      "Product loading failed:",
      error
    );

    showError(
      "Unable to load this product. Please try again later."
    );
  }
}

// Initialize
loadProduct();

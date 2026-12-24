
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

const slug = (
  params.get("slug") ||
  params.get("product") ||
  ""
).trim();

function showError(message) {
  if (loading) loading.hidden = true;
  if (detail) detail.hidden = true;

  if (errorBox) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  console.error("Product page:", message);
}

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
    button.rel = "nofollow sponsored noopener noreferrer";
    button.textContent = product.cta_text || "Check Product Details";

    button.addEventListener("click", () => {
      if (!supabase) return;

      supabase
        .from("click_events")
        .insert({
          product_id: product.id
        })
        .then(({ error }) => {
          if (error) {
            console.error("Click tracking failed:", error);
          }
        });
    });
  });
}

function renderProduct(product) {
  document.title = `${product.name} | DevSelect`;

  setText("detail-name", product.name);
  setText("detail-short-description", product.short_description);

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
      image.alt = product.name;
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

  renderList("detail-features", product.features);
  renderList("detail-pros", product.pros);
  renderList("detail-cons", product.cons);

  renderTextSection(
    "who-section",
    "detail-who",
    product.who_should_use
  );

  renderList("detail-use", product.use_cases);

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

async function loadProduct() {
  if (!isConfigured || !supabase) {
    showError("Unable to connect to the product database.");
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
      console.error("Supabase product query error:", error);
      showError("Unable to retrieve product information.");
      return;
    }

    if (!data) {
      showError("Product could not be found.");
      return;
    }

    renderProduct(data);

  } catch (error) {
    console.error("Product loading failed:", error);

    showError(
      "Unable to load this product. Please try again later."
    );
  }
}

loadProduct();
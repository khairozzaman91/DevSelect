javascript
import { supabase, isConfigured } from "./supabase.js";

import {
  categories,
  setYears
} from "./helpers.js";

const productGrid = document.querySelector("#product-grid");
const searchInput = document.querySelector("#search");
const categoryCards = document.querySelectorAll(".category-card");
const resultCount = document.querySelector("#result-count");

let products = [];
let activeCategory = "all";
let searchTerm = "";

setYears();

// Render products
function renderProducts() {
  if (!productGrid) return;

  const filtered = products.filter(product => {
    const matchesCategory =
      activeCategory === "all" ||
      product.category === activeCategory;

    const searchText = [
      product.name,
      product.brand,
      product.short_description,
      categories[product.category]
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return matchesCategory && searchText.includes(searchTerm);
  });

  productGrid.innerHTML = "";

  if (resultCount) {
    resultCount.textContent =
      `${filtered.length} products found`;
  }

  if (filtered.length === 0) {
    productGrid.innerHTML = `
      <p class="empty-state">
        No products found. Try another search.
      </p>
    `;
    return;
  }

  filtered.forEach(product => {
    const card = document.createElement("article");
    card.className = "product-card";

    // Product image
    const imageContainer = document.createElement("div");
    imageContainer.className = "product-card-image";

    if (product.image_url) {
      const image = document.createElement("img");

      image.src = product.image_url;
      image.alt = product.name
        ? `${product.name} - Developer product`
        : "Developer product image";

      image.loading = "lazy";
      image.decoding = "async";

      imageContainer.appendChild(image);
    } else {
      imageContainer.innerHTML =
        '<div class="image-placeholder">DevSelect</div>';
    }

    // Product content
    const content = document.createElement("div");
    content.className = "product-card-content";

    const category = document.createElement("span");
    category.className = "product-category";
    category.textContent =
      categories[product.category] || "Product";

    const title = document.createElement("h3");
    title.textContent = product.name || "Untitled Product";

    const description = document.createElement("p");
    description.textContent =
      product.short_description || "";

    // Product details link
    const link = document.createElement("a");

    link.className = "btn btn-outline";
    link.textContent = "Explore Details";

    const slug = String(product.slug || "").trim();

    if (slug) {
      const productUrl = new URL(
        "/product",
        window.location.origin
      );

      productUrl.searchParams.set("slug", slug);

      link.href = productUrl.href;

      link.setAttribute(
        "aria-label",
        `Explore details for ${product.name || "this product"}`
      );

    } else {
      link.href = "#";

      link.addEventListener("click", event => {
        event.preventDefault();
      });

      console.error(
        "PRODUCT SLUG IS MISSING:",
        product
      );
    }

    content.append(
      category,
      title,
      description,
      link
    );

    card.append(
      imageContainer,
      content
    );

    productGrid.appendChild(card);
  });
}

// Load published products
async function loadProducts() {
  if (!productGrid) return;

  if (!isConfigured || !supabase) {
    productGrid.textContent =
      "Supabase is not configured. Check js/supabase.js.";
    return;
  }

  productGrid.textContent =
    "Loading recommendations...";

  try {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("status", "published")
      .order("featured", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    products = data || [];

    renderProducts();

  } catch (error) {
    console.error("PRODUCT LOADING ERROR:", error);

    productGrid.innerHTML = `
      <p class="error-state">
        Unable to load products. Please try again later.
      </p>
    `;
  }
}

// Search
if (searchInput) {
  searchInput.addEventListener("input", event => {
    searchTerm = event.target.value.trim().toLowerCase();
    renderProducts();
  });
}

// Category filtering
categoryCards.forEach(card => {
  card.addEventListener("click", () => {
    activeCategory = card.dataset.category || "all";

    categoryCards.forEach(item => {
      item.classList.remove("active");
    });

    card.classList.add("active");

    renderProducts();
  });
});

// Initialize
loadProducts();
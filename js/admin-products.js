
import { supabase, isConfigured } from "./supabase.js";
import { escapeHTML } from "./helpers.js";

const productList = document.querySelector("#admin-products-list");
const searchInput = document.querySelector("#product-search");
const categoryFilter = document.querySelector("#category-filter");
const statusFilter = document.querySelector("#status-filter");

let products = [];
let clickCounts = {};

const BUCKET = "product-images";

// --------------------------------------------------
// URL Filters
// --------------------------------------------------

function applyURLFilters() {
  const params = new URLSearchParams(window.location.search);

  const category = params.get("category");
  const status = params.get("status");

  const allowedCategories = [
    "books",
    "software",
    "gadgets",
    "accessories"
  ];

  const allowedStatuses = [
    "published",
    "draft"
  ];

  if (
    category &&
    allowedCategories.includes(category) &&
    categoryFilter
  ) {
    categoryFilter.value = category;
  }

  if (
    status &&
    allowedStatuses.includes(status) &&
    statusFilter
  ) {
    statusFilter.value = status;
  }
}

// --------------------------------------------------
// Messages
// --------------------------------------------------

function showMessage(message) {
  if (!productList) return;

  productList.innerHTML = `
    <p class="admin-products-message">
      ${escapeHTML(message)}
    </p>
  `;
}

// --------------------------------------------------
// Product Status
// --------------------------------------------------

function getStatus(product) {
  return product.status === "published"
    ? "Published"
    : "Draft";
}

// --------------------------------------------------
// Generate Short Product URL
// --------------------------------------------------

function getProductShareUrl(product) {
  if (!product.slug) return "";

  return new URL(
    `/${encodeURIComponent(product.slug)}`,
    window.location.origin
  ).href;
}

// --------------------------------------------------
// Render Products
// --------------------------------------------------

function renderProducts() {
  if (!productList) return;

  const searchTerm =
    searchInput?.value.trim().toLowerCase() || "";

  const selectedCategory =
    categoryFilter?.value || "all";

  const selectedStatus =
    statusFilter?.value || "all";

  const filteredProducts = products.filter(product => {
    const matchesSearch =
      (product.name || "").toLowerCase().includes(searchTerm) ||
      (product.brand || "").toLowerCase().includes(searchTerm);

    const matchesCategory =
      selectedCategory === "all" ||
      product.category === selectedCategory;

    const matchesStatus =
      selectedStatus === "all" ||
      product.status === selectedStatus;

    return (
      matchesSearch &&
      matchesCategory &&
      matchesStatus
    );
  });

  if (!filteredProducts.length) {
    showMessage("No products found.");
    return;
  }

  productList.innerHTML = filteredProducts.map(product => {
    const image = product.image_url
      ? `
        <img
          src="${escapeHTML(product.image_url)}"
          alt="${escapeHTML(product.name || "Product")}"
          class="admin-product-image"
          loading="lazy"
        >
      `
      : `
        <div class="admin-product-image admin-product-placeholder">
          No Image
        </div>
      `;

    const statusClass =
      product.status === "published"
        ? "published"
        : "draft";

    const clicks = clickCounts[product.id] || 0;

    return `
      <article class="admin-product-row">

        <div class="admin-product-main">

          ${image}

          <div class="admin-product-info">

            <h3>
              ${escapeHTML(product.name || "Untitled")}
            </h3>

            <p>
              ${escapeHTML(product.brand || "")}
            </p>

            <div class="admin-product-meta">

              <span>
                ${escapeHTML(product.category || "Uncategorized")}
              </span>

              <span class="admin-product-status ${statusClass}">
                ${getStatus(product)}
              </span>

            </div>

          </div>

        </div>

        <div class="admin-product-clicks">
          <strong>${clicks}</strong>
          <span>Clicks</span>
        </div>

        <div class="admin-product-actions">

          ${product.status === "published" ? `
            <button
              type="button"
              class="admin-edit-btn"
              data-copy-link="${escapeHTML(String(product.id))}"
            >
              Copy Link
            </button>
          ` : ""}

          <button
            type="button"
            class="admin-edit-btn"
            data-edit="${escapeHTML(String(product.id))}"
          >
            Edit
          </button>

          <button
            type="button"
            class="admin-delete-btn"
            data-delete="${escapeHTML(String(product.id))}"
          >
            Delete
          </button>

        </div>

      </article>
    `;
  }).join("");
}

// --------------------------------------------------
// Admin Verification
// --------------------------------------------------

async function checkAdmin() {
  if (!isConfigured || !supabase) {
    throw new Error("Supabase is not configured.");
  }

  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError || !user) {
    window.location.href = "admin.html";
    return false;
  }

  const { data, error } = await supabase.rpc(
    "is_devselect_admin"
  );

  if (error || data !== true) {
    await supabase.auth.signOut();

    window.location.href = "admin.html";
    return false;
  }

  return true;
}

// --------------------------------------------------
// Load Products
// --------------------------------------------------

async function loadProducts() {
  showMessage("Loading products...");

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Product loading error:", error);

    showMessage(
      "Unable to load products. Please try again."
    );

    return;
  }

  products = data || [];

  await loadClickCounts();

  renderProducts();
}

// --------------------------------------------------
// Load Click Counts
// --------------------------------------------------

async function loadClickCounts() {
  const { data, error } = await supabase
    .from("click_events")
    .select("product_id");

  if (error) {
    console.error("Click count loading error:", error);

    clickCounts = {};

    return;
  }

  clickCounts = {};

  for (const event of data || []) {
    if (!event.product_id) continue;

    clickCounts[event.product_id] =
      (clickCounts[event.product_id] || 0) + 1;
  }
}

// --------------------------------------------------
// Copy Product Link
// --------------------------------------------------

async function copyProductLink(productId, button) {
  const product = products.find(
    item => String(item.id) === String(productId)
  );

  if (!product || product.status !== "published") {
    alert("Published product link is unavailable.");
    return;
  }

  const productUrl = getProductShareUrl(product);

  if (!productUrl) {
    alert("Product URL is unavailable.");
    return;
  }

  try {
    await navigator.clipboard.writeText(productUrl);

    const originalText = button.textContent;

    button.textContent = "Copied!";

    setTimeout(() => {
      button.textContent = originalText;
    }, 1500);

  } catch (error) {
    console.error("Copy link error:", error);

    window.prompt(
      "Copy this product link:",
      productUrl
    );
  }
}

// --------------------------------------------------
// Remove Product Image
// --------------------------------------------------

async function removeProductImage(product) {
  if (!product.image_path && !product.image_url) {
    return;
  }

  try {
    let imagePath = product.image_path || null;

    if (!imagePath && product.image_url) {
      const imageUrl = new URL(product.image_url);

      const marker = "/product-images/";
      const imagePathPart =
        imageUrl.pathname.split(marker)[1];

      if (imagePathPart) {
        imagePath = decodeURIComponent(imagePathPart);
      }
    }

    if (!imagePath) return;

    const { error } = await supabase.storage
      .from(BUCKET)
      .remove([imagePath]);

    if (error) {
      console.error("Image cleanup error:", error);
    }

  } catch (error) {
    console.error("Image removal error:", error);
  }
}

// --------------------------------------------------
// Delete Product
// --------------------------------------------------

async function deleteProduct(productId) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this product?"
  );

  if (!confirmed) return;

  const product = products.find(
    item => String(item.id) === String(productId)
  );

  if (!product) return;

  try {
    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", productId);

    if (error) throw error;

    await removeProductImage(product);

    await loadProducts();

  } catch (error) {
    console.error("Product deletion error:", error);

    alert(
      error.message || "Unable to delete product."
    );
  }
}

// --------------------------------------------------
// Product Actions
// --------------------------------------------------

productList?.addEventListener("click", async event => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");
  const copyButton = event.target.closest("[data-copy-link]");

  if (copyButton) {
    await copyProductLink(
      copyButton.dataset.copyLink,
      copyButton
    );

    return;
  }

  if (editButton) {
    const productId = editButton.dataset.edit;

    window.location.href =
      `admin-add-product.html?id=${encodeURIComponent(productId)}`;

    return;
  }

  if (deleteButton) {
    await deleteProduct(deleteButton.dataset.delete);
  }
});

// --------------------------------------------------
// Search and Filters
// --------------------------------------------------

searchInput?.addEventListener("input", renderProducts);

categoryFilter?.addEventListener("change", renderProducts);

statusFilter?.addEventListener("change", renderProducts);

// --------------------------------------------------
// Initialize
// --------------------------------------------------

async function init() {
  try {
    if (!productList) {
      throw new Error(
        "Product list container was not found."
      );
    }

    applyURLFilters();

    const authorized = await checkAdmin();

    if (!authorized) return;

    await loadProducts();

  } catch (error) {
    console.error(
      "Admin products initialization error:",
      error
    );

    showMessage(
      error.message || "Something went wrong. Please refresh the page."
    );
  }
}

init();

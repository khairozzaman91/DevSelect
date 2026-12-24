
import { supabase, isConfigured } from "./supabase.js";
import { escapeHTML, slugify } from "./helpers.js";

const loginPanel = document.querySelector("#login-panel");
const dashboard = document.querySelector("#dashboard");
const loginForm = document.querySelector("#login-form");
const loginMsg = document.querySelector("#login-message");
const productForm = document.querySelector("#product-form");
const productMsg = document.querySelector("#product-message");

const get = id => document.getElementById(id);
const val = id => get(id)?.value?.trim() || "";

const BUCKET = "product-images";

const fields = [
  "name",
  "category",
  "brand",
  "short-description",
  "overview",
  "why-recommend",
  "features",
  "pros",
  "cons",
  "who-should-use",
  "use-cases",
  "compatibility",
  "final-thoughts",
  "network",
  "cta-text",
  "affiliate-url",
  "seo-title",
  "slug",
  "meta-description"
];

const dbFields = {
  "short-description": "short_description",
  "why-recommend": "why_recommend",
  "who-should-use": "who_should_use",
  "use-cases": "use_cases",
  "final-thoughts": "final_thoughts",
  "affiliate-url": "affiliate_url",
  "cta-text": "cta_text",
  "seo-title": "seo_title",
  "meta-description": "meta_description"
};

let currentImagePath = null;
let currentImageUrl = null;
let productsCache = [];
let isSaving = false;

// --------------------------------------------------
// Messages
// --------------------------------------------------

function message(element, text, success = false) {
  if (!element) return;

  element.textContent = text;
  element.style.color = success ? "#16865B" : "#DC4545";
  element.hidden = false;
}

function clearMessage(element) {
  if (!element) return;

  element.textContent = "";
  element.hidden = true;
}

// --------------------------------------------------
// Image Preview
// --------------------------------------------------

function setPreview(url) {
  const preview = get("image-preview");

  if (!preview) return;

  if (url) {
    preview.src = url;
    preview.hidden = false;
  } else {
    preview.removeAttribute("src");
    preview.hidden = true;
  }
}

// --------------------------------------------------
// Reset Product Form
// --------------------------------------------------

function reset() {
  if (!productForm) return;

  productForm.reset();

  if (get("product-id")) {
    get("product-id").value = "";
  }

  currentImagePath = null;
  currentImageUrl = null;

  const fileInput = get("product-image");

  if (fileInput) {
    fileInput.value = "";
  }

  setPreview(null);

  if (get("form-title")) {
    get("form-title").textContent = "Add a product";
  }

  if (get("cta-text")) {
    get("cta-text").value = "Check Latest Price";
  }

  clearMessage(productMsg);
}

// --------------------------------------------------
// Product Payload
// --------------------------------------------------

function payload() {
  const product = {};

  for (const id of fields) {
    const key = dbFields[id] || id.replaceAll("-", "_");
    product[key] = val(id);
  }

  product.featured = !!get("featured")?.checked;

  product.status = get("published")?.checked
    ? "published"
    : "draft";

  product.slug = product.slug || slugify(product.name);

  product.image_url = currentImageUrl;
  product.image_path = currentImagePath;

  return product;
}

// --------------------------------------------------
// Fill Existing Product
// --------------------------------------------------

function fill(product) {
  for (const id of fields) {
    const key = dbFields[id] || id.replaceAll("-", "_");

    const input = get(id);

    if (input) {
      input.value = product[key] ?? "";
    }
  }

  if (get("product-id")) {
    get("product-id").value = product.id;
  }

  if (get("featured")) {
    get("featured").checked = !!product.featured;
  }

  if (get("published")) {
    get("published").checked = product.status === "published";
  }

  currentImagePath = product.image_path || null;
  currentImageUrl = product.image_url || null;

  const fileInput = get("product-image");

  if (fileInput) {
    fileInput.value = "";
  }

  setPreview(currentImageUrl);

  if (get("form-title")) {
    get("form-title").textContent = "Edit product";
  }

  clearMessage(productMsg);
}

// --------------------------------------------------
// Admin Verification
// --------------------------------------------------

async function checkAdmin() {
  const { data, error } = await supabase.rpc(
    "is_devselect_admin"
  );

  if (error) {
    console.error("Admin verification failed:", error);
    return false;
  }

  return data === true;
}

// --------------------------------------------------
// Upload Product Image
// --------------------------------------------------

async function uploadImage(file) {
  if (!file) return null;

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error(
      "Only JPG, PNG and WebP images are allowed."
    );
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error(
      "Image size must be less than 5 MB."
    );
  }

  const { data: userData, error: userError } =
    await supabase.auth.getUser();

  if (userError || !userData.user) {
    throw new Error(
      "Please login again before uploading."
    );
  }

  const safeName = file.name
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, "-");

  const path =
    `${userData.user.id}/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type
    });

  if (error) throw error;

  const { data: publicData } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(path);

  return {
    path,
    url: publicData.publicUrl
  };
}

// --------------------------------------------------
// Remove Product Image
// --------------------------------------------------

async function removeStorageImage(path) {
  if (!path) return;

  const { error } = await supabase.storage
    .from(BUCKET)
    .remove([path]);

  if (error) {
    console.error("Image cleanup failed:", error);
  }
}

// --------------------------------------------------
// Save Product (Legacy Dashboard Form)
// --------------------------------------------------

async function saveProduct(event) {
  event.preventDefault();

  if (isSaving || !productForm) return;

  isSaving = true;

  const saveButton = productForm.querySelector(
    '[type="submit"]'
  );

  if (saveButton) {
    saveButton.disabled = true;
  }

  let uploadedImagePath = null;

  try {
    message(productMsg, "Saving product...", true);

    const id = val("product-id");
    const oldImagePath = currentImagePath;

    const selectedFile = get("product-image")?.files?.[0];

    if (selectedFile) {
      message(productMsg, "Uploading image...", true);

      const uploaded = await uploadImage(selectedFile);

      currentImagePath = uploaded.path;
      currentImageUrl = uploaded.url;

      uploadedImagePath = uploaded.path;

      setPreview(uploaded.url);
    }

    const product = payload();

    if (!product.name) {
      throw new Error("Product name is required.");
    }

    if (!product.affiliate_url) {
      throw new Error("Affiliate URL is required.");
    }

    let result;

    if (id) {
      result = await supabase
        .from("products")
        .update(product)
        .eq("id", id);
    } else {
      result = await supabase
        .from("products")
        .insert(product);
    }

    if (result.error) {
      throw result.error;
    }

    // Remove previous image only after database save succeeds.
    if (
      oldImagePath &&
      uploadedImagePath &&
      oldImagePath !== uploadedImagePath
    ) {
      await removeStorageImage(oldImagePath);
    }

    message(
      productMsg,
      "Product saved successfully!",
      true
    );

    reset();

    await refresh();

  } catch (error) {
    console.error(error);

    if (uploadedImagePath) {
      await removeStorageImage(uploadedImagePath);
    }

    message(
      productMsg,
      error.message || "Could not save product."
    );

  } finally {
    isSaving = false;

    if (saveButton) {
      saveButton.disabled = false;
    }
  }
}

// --------------------------------------------------
// Dashboard Statistics
// --------------------------------------------------

function renderStatistics(clickRows) {
  const total = productsCache.length;

  const published = productsCache.filter(
    product => product.status === "published"
  ).length;

  const drafts = productsCache.filter(
    product => product.status === "draft"
  ).length;

  const featured = productsCache.filter(
    product => product.featured
  ).length;

  const stats = {
    "stat-total": total,
    "stat-published": published,
    "stat-drafts": drafts,
    "stat-clicks": clickRows.length,
    "stat-featured": featured
  };

  Object.entries(stats).forEach(([id, value]) => {
    const element = get(id);

    if (element) {
      element.textContent = value;
    }
  });
}

// --------------------------------------------------
// Product Click Counts
// --------------------------------------------------

function getClickCounts(clickRows) {
  const counts = {};

  clickRows.forEach(click => {
    if (!click.product_id) return;

    counts[click.product_id] =
      (counts[click.product_id] || 0) + 1;
  });

  return counts;
}

// --------------------------------------------------
// Top Products
// --------------------------------------------------

function renderTopProducts(counts) {
  const container = get("top-products");

  if (!container) return;

  const topProducts = [...productsCache]
    .sort(
      (a, b) =>
        (counts[b.id] || 0) - (counts[a.id] || 0)
    )
    .slice(0, 10);

  container.innerHTML = topProducts.length
    ? topProducts.map((product, index) => `
        <div class="top-item">
          <span>
            ${index + 1}. ${escapeHTML(product.name || "")}
          </span>

          <b>${counts[product.id] || 0} clicks</b>
        </div>
      `).join("")
    : "No products yet.";
}

// --------------------------------------------------
// Recently Published Products
// --------------------------------------------------

function renderRecentlyPublished() {
  const container = get("recently-published");

  if (!container) return;

  const recentProducts = productsCache
    .filter(product => product.status === "published")
    .sort((a, b) => {
      return new Date(b.created_at || 0) -
        new Date(a.created_at || 0);
    })
    .slice(0, 4);

  if (!recentProducts.length) {
    container.innerHTML = `
      <p class="admin-empty-state">
        No published products yet.
        Add your first product to get started.
      </p>
    `;

    return;
  }

  container.innerHTML = `
    <div class="admin-recent-grid">

      ${recentProducts.map(product => `
        <article class="admin-recent-card">

          ${
            product.image_url
              ? `
                <img
                  src="${escapeHTML(product.image_url)}"
                  alt="${escapeHTML(product.name || "Product image")}"
                  loading="lazy"
                >
              `
              : `
                <div class="admin-recent-placeholder">
                  No image
                </div>
              `
          }

          <div class="admin-recent-info">

            <span class="admin-recent-category">
              ${escapeHTML(product.category || "Uncategorized")}
            </span>

            <h3>
              ${escapeHTML(product.name || "")}
            </h3>

            <span class="admin-product-status published">
              Published
            </span>

          </div>

        </article>
      `).join("")}

    </div>
  `;
}

// --------------------------------------------------
// Category Product Counts
// --------------------------------------------------

function renderCategoryCounts() {
  const categories = [
    "books",
    "software",
    "gadgets",
    "accessories"
  ];

  categories.forEach(category => {
    const count = productsCache.filter(
      product => product.category === category
    ).length;

    const countElement = document.querySelector(
      `[data-category-count="${category}"]`
    );

    if (countElement) {
      countElement.textContent = count;
    }
  });
}

// --------------------------------------------------
// All Products
// --------------------------------------------------

function renderProducts(counts) {
  const productContainer = get("admin-products");

  if (!productContainer) return;

  productContainer.innerHTML = productsCache.length
    ? productsCache.map(product => `
        <div class="admin-product-item">

          <div>
            <strong>
              ${escapeHTML(product.name || "")}
            </strong>

            <small>
              ${escapeHTML(product.status || "draft")}
              · ${counts[product.id] || 0} clicks
            </small>
          </div>

          <div class="item-actions">

            <button
              type="button"
              data-edit="${escapeHTML(String(product.id))}"
            >
              Edit
            </button>

            <button
              type="button"
              data-delete="${escapeHTML(String(product.id))}"
            >
              Delete
            </button>

          </div>

        </div>
      `).join("")
    : "No products added yet.";

  // Edit product: open the separate Add/Edit page.
  productContainer
    .querySelectorAll("[data-edit]")
    .forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.edit;

        if (!id) return;

        window.location.href =
          `admin-add-product.html?id=${encodeURIComponent(id)}`;
      });
    });

  // Delete product.
  productContainer
    .querySelectorAll("[data-delete]")
    .forEach(button => {
      button.addEventListener("click", async () => {
        const id = button.dataset.delete;

        const product = productsCache.find(
          item => String(item.id) === String(id)
        );

        if (!product) return;

        const confirmed = confirm(
          "Delete this product? This action cannot be undone."
        );

        if (!confirmed) return;

        try {
          const { error } = await supabase
            .from("products")
            .delete()
            .eq("id", id);

          if (error) throw error;

          if (product.image_path) {
            await removeStorageImage(product.image_path);
          }

          if (val("product-id") === id) {
            reset();
          }

          message(
            productMsg,
            "Product deleted successfully.",
            true
          );

          await refresh();

        } catch (error) {
          console.error(error);

          message(
            productMsg,
            error.message || "Could not delete product."
          );
        }
      });
    });
}

// --------------------------------------------------
// Refresh Dashboard
// --------------------------------------------------

async function refresh() {
  const [
    { data: products, error: productsError },
    { data: clicks, error: clicksError }
  ] = await Promise.all([
    supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false }),

    supabase
      .from("click_events")
      .select("product_id")
  ]);

  if (productsError) throw productsError;
  if (clicksError) throw clicksError;

  productsCache = products || [];

  const clickRows = clicks || [];

  const counts = getClickCounts(clickRows);

  renderStatistics(clickRows);
  renderTopProducts(counts);
  renderRecentlyPublished();
  renderCategoryCounts();
  renderProducts(counts);
}

// --------------------------------------------------
// Load Dashboard
// --------------------------------------------------

async function load() {
  if (!isConfigured || !supabase) return;

  try {
    const { data, error } = await supabase.auth.getUser();

    if (error) throw error;

    const user = data.user;

    if (!user) {
      loginPanel.hidden = false;
      dashboard.hidden = true;
      return;
    }

    const allowed = await checkAdmin();

    if (!allowed) {
      await supabase.auth.signOut();

      loginPanel.hidden = false;
      dashboard.hidden = true;

      message(
        loginMsg,
        "This account is not on the admin allowlist."
      );

      return;
    }

    loginPanel.hidden = true;
    dashboard.hidden = false;

    const emailElement = get("admin-email");

    if (emailElement) {
      emailElement.textContent = user.email || "";
    }

    await refresh();

  } catch (error) {
    console.error(error);

    loginPanel.hidden = false;
    dashboard.hidden = true;

    message(
      loginMsg,
      error.message || "Unable to load admin dashboard."
    );
  }
}

// --------------------------------------------------
// Event Setup
// --------------------------------------------------

function setup() {
  if (!isConfigured || !supabase) {
    if (loginPanel) {
      loginPanel.innerHTML = `
        <h2>Supabase Setup Required</h2>
        <p>Please configure js/supabase.js first.</p>
      `;
    }

    return;
  }

  // Admin Login
  loginForm?.addEventListener("submit", async event => {
    event.preventDefault();

    message(loginMsg, "Signing in...", true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: val("login-email"),
        password: val("login-password")
      });

      if (error) throw error;

      await load();

    } catch (error) {
      message(loginMsg, error.message);
    }
  });

  // Admin Logout
  get("logout")?.addEventListener("click", async () => {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      loginPanel.hidden = false;
      dashboard.hidden = true;

    } catch (error) {
      message(loginMsg, error.message);
    }
  });

  // Legacy product form compatibility
  productForm?.addEventListener("submit", saveProduct);

  get("reset-form")?.addEventListener("click", reset);

  // Refresh Dashboard
  get("refresh")?.addEventListener("click", async () => {
    try {
      await refresh();

      message(
        productMsg,
        "Dashboard refreshed.",
        true
      );

    } catch (error) {
      message(
        productMsg,
        error.message || "Could not refresh dashboard."
      );
    }
  });

  // Image Preview
  const fileInput = get("product-image");

  if (fileInput) {
    fileInput.addEventListener("change", () => {
      const file = fileInput.files?.[0];

      if (!file) return;

      if (file.size > 5 * 1024 * 1024) {
        message(
          productMsg,
          "Image must be less than 5 MB."
        );

        fileInput.value = "";
        return;
      }

      if (
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      ) {
        message(
          productMsg,
          "Only JPG, PNG and WebP images are allowed."
        );

        fileInput.value = "";
        return;
      }

      const previewUrl = URL.createObjectURL(file);

      setPreview(previewUrl);
    });
  }

  load();
}

setup();

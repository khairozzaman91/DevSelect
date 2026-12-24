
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

function message(element, text, success = false) {
  if (!element) return;

  element.textContent = text;
  element.style.color = success ? "#35C98B" : "#FF6969";
  element.hidden = false;
}

function clearMessage(element) {
  if (!element) return;
  element.textContent = "";
  element.hidden = true;
}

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

function reset() {
  productForm.reset();

  get("product-id").value = "";

  currentImagePath = null;
  currentImageUrl = null;

  const fileInput = get("product-image");
  if (fileInput) fileInput.value = "";

  setPreview(null);

  get("form-title").textContent = "Add a product";

  if (get("cta-text")) {
    get("cta-text").value = "Check Latest Price";
  }

  clearMessage(productMsg);
}

function payload() {
  const product = {};

  for (const id of fields) {
    const key = dbFields[id] || id.replaceAll("-", "_");
    product[key] = val(id);
  }

  product.featured = get("featured").checked;
  product.status = get("published").checked
    ? "published"
    : "draft";

  product.slug = product.slug || slugify(product.name);

  product.image_url = currentImageUrl;
  product.image_path = currentImagePath;

  return product;
}

function fill(product) {
  for (const id of fields) {
    const key = dbFields[id] || id.replaceAll("-", "_");

    const input = get(id);
    if (input) input.value = product[key] ?? "";
  }

  get("product-id").value = product.id;

  get("featured").checked = !!product.featured;
  get("published").checked = product.status === "published";

  currentImagePath = product.image_path || null;
  currentImageUrl = product.image_url || null;

  const fileInput = get("product-image");
  if (fileInput) fileInput.value = "";

  setPreview(currentImageUrl);

  get("form-title").textContent = "Edit product";

  clearMessage(productMsg);
}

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

async function uploadImage(file) {
  if (!file) return null;

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Only JPG, PNG and WebP images are allowed.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Image size must be less than 5 MB.");
  }

  const { data: userData, error: userError } =
    await supabase.auth.getUser();

  if (userError || !userData.user) {
    throw new Error("Please login again before uploading.");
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

async function removeStorageImage(path) {
  if (!path) return;

  const { error } = await supabase.storage
    .from(BUCKET)
    .remove([path]);

  if (error) {
    console.error("Image cleanup failed:", error);
  }
}

async function saveProduct(event) {
  event.preventDefault();

  if (isSaving) return;

  isSaving = true;

  const saveButton = productForm.querySelector(
    '[type="submit"]'
  );

  if (saveButton) saveButton.disabled = true;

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

    if (result.error) throw result.error;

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

    // Clean up an uploaded file if saving the product failed.
    if (uploadedImagePath) {
      await removeStorageImage(uploadedImagePath);
    }

    message(
      productMsg,
      error.message || "Could not save product."
    );

  } finally {
    isSaving = false;

    if (saveButton) saveButton.disabled = false;
  }
}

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

  const published = productsCache.filter(
    product => product.status === "published"
  ).length;

  const featured = productsCache.filter(
    product => product.featured
  ).length;

  get("stat-published").textContent = published;
  get("stat-clicks").textContent = clickRows.length;
  get("stat-featured").textContent = featured;

  const counts = {};

  clickRows.forEach(click => {
    counts[click.product_id] =
      (counts[click.product_id] || 0) + 1;
  });

  const topProducts = [...productsCache]
    .sort(
      (a, b) =>
        (counts[b.id] || 0) - (counts[a.id] || 0)
    )
    .slice(0, 10);

  get("top-products").innerHTML = topProducts.length
    ? topProducts.map((product, index) => `
        <div class="top-item">
          <span>
            ${index + 1}. ${escapeHTML(product.name)}
          </span>
          <b>${counts[product.id] || 0} clicks</b>
        </div>
      `).join("")
    : "No products yet.";

  const productContainer = get("admin-products");

  productContainer.innerHTML = productsCache.length
    ? productsCache.map(product => `
        <div class="admin-product-item">

          <div>
            <strong>${escapeHTML(product.name)}</strong>

            <small>
              ${escapeHTML(product.status)}
              · ${counts[product.id] || 0} clicks
            </small>
          </div>

          <div class="item-actions">
            <button type="button" data-edit="${product.id}">
              Edit
            </button>

            <button type="button" data-delete="${product.id}">
              Delete
            </button>
          </div>

        </div>
      `).join("")
    : "No products added yet.";

  productContainer
    .querySelectorAll("[data-edit]")
    .forEach(button => {
      button.addEventListener("click", () => {
        const product = productsCache.find(
          item => item.id === button.dataset.edit
        );

        if (!product) return;

        fill(product);

        window.scrollTo({
          top: 0,
          behavior: "smooth"
        });
      });
    });

  productContainer
    .querySelectorAll("[data-delete]")
    .forEach(button => {
      button.addEventListener("click", async () => {
        const id = button.dataset.delete;

        const product = productsCache.find(
          item => item.id === id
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
          message(productMsg, error.message);
        }
      });
    });
}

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

    get("admin-email").textContent = user.email || "";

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

function setup() {
  if (!isConfigured || !supabase) {
    loginPanel.innerHTML = `
      <h2>Supabase Setup Required</h2>
      <p>Please configure js/supabase.js first.</p>
    `;
    return;
  }

  loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    message(loginMsg, "Signing in...", true);

    const { error } = await supabase.auth.signInWithPassword({
      email: val("login-email"),
      password: val("login-password")
    });

    if (error) {
      message(loginMsg, error.message);
      return;
    }

    await load();
  });

  get("logout").addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      message(loginMsg, error.message);
      return;
    }

    loginPanel.hidden = false;
    dashboard.hidden = true;
  });

  productForm.addEventListener("submit", saveProduct);

  get("reset-form").addEventListener("click", reset);

  get("refresh").addEventListener("click", async () => {
    try {
      await refresh();
      message(productMsg, "Dashboard refreshed.", true);
    } catch (error) {
      message(productMsg, error.message);
    }
  });

  const fileInput = get("product-image");

  if (fileInput) {
    fileInput.addEventListener("change", () => {
      const file = fileInput.files?.[0];

      if (!file) return;

      if (file.size > 5 * 1024 * 1024) {
        message(productMsg, "Image must be less than 5 MB.");
        fileInput.value = "";
        return;
      }

      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        message(productMsg, "Only JPG, PNG and WebP images are allowed.");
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

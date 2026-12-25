
import { supabase, isConfigured } from "./supabase.js";
import { slugify } from "./helpers.js";

const form = document.querySelector("#product-form");
const messageBox = document.querySelector("#product-message");
const imageInput = document.querySelector("#product-image");
const imagePreview = document.querySelector("#image-preview");
const productIdInput = document.querySelector("#product-id");
const saveButton = document.querySelector("#save-product");
const resetButton = document.querySelector("#reset-form");

const BUCKET = "product-images";

const params = new URLSearchParams(window.location.search);
const editingProductId = params.get("id");

let currentUser = null;
let currentProduct = null;
let currentImageUrl = "";
let currentImagePath = "";
let isSaving = false;

let previewObjectUrl = null;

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

// --------------------------------------------------
// Helpers
// --------------------------------------------------

function getField(id) {
  return document.getElementById(id);
}

function getValue(id) {
  return getField(id)?.value?.trim() || "";
}

function setValue(id, value) {
  const input = getField(id);

  if (input) {
    input.value = value ?? "";
  }
}

function showMessage(text, type = "error") {
  if (!messageBox) return;

  messageBox.textContent = text;
  messageBox.dataset.type = type;
  messageBox.hidden = false;
}

function clearMessage() {
  if (!messageBox) return;

  messageBox.textContent = "";
  messageBox.hidden = true;
}

// --------------------------------------------------
// Image Preview
// --------------------------------------------------

function setPreview(url) {
  if (!imagePreview) return;

  if (url) {
    imagePreview.src = url;
    imagePreview.hidden = false;
  } else {
    imagePreview.removeAttribute("src");
    imagePreview.hidden = true;
  }
}

function clearPreviewObjectUrl() {
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }
}

// --------------------------------------------------
// Loading State
// --------------------------------------------------

function setLoading(loading) {
  if (saveButton) {
    saveButton.disabled = loading;
  }

  const publishButton = form?.querySelector(
    '[type="submit"]'
  );

  if (publishButton) {
    publishButton.disabled = loading;
  }

  if (loading) {
    if (saveButton) {
      saveButton.dataset.originalText =
        saveButton.dataset.originalText ||
        saveButton.textContent;

      saveButton.textContent = "Saving...";
    }
  } else {
    if (saveButton) {
      saveButton.textContent =
        saveButton.dataset.originalText || "Save Draft";
    }
  }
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

  currentUser = user;

  return true;
}

// --------------------------------------------------
// Upload Image
// --------------------------------------------------

async function uploadImage(file) {
  if (!file) {
    return {
      url: currentImageUrl,
      path: currentImagePath
    };
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error(
      "Please upload a JPG, PNG or WebP image."
    );
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error(
      "Image size must be less than 5 MB."
    );
  }

  const safeFileName = file.name
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "-");

  const filePath =
    `${currentUser.id}/${Date.now()}-${safeFileName}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type
    });

  if (error) {
    throw new Error(
      `Image upload failed: ${error.message}`
    );
  }

  const { data } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(filePath);

  return {
    url: data.publicUrl,
    path: filePath
  };
}

// --------------------------------------------------
// Remove Storage Image
// --------------------------------------------------

async function removeStorageImage(imagePath) {
  if (!imagePath) return;

  try {
    const { error } = await supabase.storage
      .from(BUCKET)
      .remove([imagePath]);

    if (error) {
      console.error(
        "Image cleanup error:",
        error
      );
    }
  } catch (error) {
    console.error(
      "Image cleanup error:",
      error
    );
  }
}

// --------------------------------------------------
// Featured Field
// Supports checkbox or select
// --------------------------------------------------

function getFeaturedValue() {
  const field = getField("featured");

  if (!field) return false;

  if (field.type === "checkbox") {
    return field.checked;
  }

  return (
    field.value === "true" ||
    field.value === "1"
  );
}

function setFeaturedValue(value) {
  const field = getField("featured");

  if (!field) return;

  if (field.type === "checkbox") {
    field.checked = !!value;
  } else {
    field.value = value ? "true" : "false";
  }
}

// --------------------------------------------------
// Generate Unique Product Slug
// --------------------------------------------------

async function generateUniqueSlug(name, excludeId = null) {
  const baseSlug = slugify(name);

  if (!baseSlug) {
    throw new Error(
      "Please enter a valid product name."
    );
  }

  let candidate = baseSlug;
  let counter = 2;

  while (true) {
    let query = supabase
      .from("products")
      .select("id")
      .eq("slug", candidate);

    if (excludeId) {
      query = query.neq("id", excludeId);
    }

    const { data, error } = await query.maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return candidate;
    }

    candidate = `${baseSlug}-${counter}`;
    counter++;
  }
}

// --------------------------------------------------
// Build Product Payload
// --------------------------------------------------

function buildPayload(status, image) {
  const payload = {};

  for (const field of fields) {
    const databaseField =
      dbFields[field] || field.replaceAll("-", "_");

    payload[databaseField] = getValue(field);
  }

  const name = getValue("name");

  payload.name = name;
  payload.slug = currentProduct?.slug || slugify(name);

  payload.image_url = image.url;
  payload.image_path = image.path;

  payload.featured = getFeaturedValue();
  payload.status = status;

  return payload;
}

// --------------------------------------------------
// Fill Form for Editing
// --------------------------------------------------

function fillForm(product) {
  for (const field of fields) {
    const databaseField =
      dbFields[field] || field.replaceAll("-", "_");

    setValue(field, product[databaseField]);
  }

  if (productIdInput) {
    productIdInput.value = product.id;
  }

  setFeaturedValue(product.featured);

  const publishedCheckbox = getField("published");

  if (publishedCheckbox) {
    publishedCheckbox.checked =
      product.status === "published";
  }

  currentImageUrl = product.image_url || "";
  currentImagePath = product.image_path || "";

  // Fallback for older products without image_path.
  if (!currentImagePath && currentImageUrl) {
    currentImagePath = getStoragePathFromUrl(
      currentImageUrl
    );
  }

  setPreview(currentImageUrl);

  const title = getField("form-title");

  if (title) {
    title.textContent = "Edit Product";
  }

  document.title = "Edit Product — DevSelect";
}

// --------------------------------------------------
// Get Storage Path from Existing URL
// --------------------------------------------------

function getStoragePathFromUrl(imageUrl) {
  if (!imageUrl) return "";

  try {
    const url = new URL(imageUrl);
    const marker = `/${BUCKET}/`;

    const imagePath = url.pathname.split(marker)[1];

    return imagePath
      ? decodeURIComponent(imagePath)
      : "";

  } catch (error) {
    console.error("Image URL parsing error:", error);
    return "";
  }
}

// --------------------------------------------------
// Load Existing Product
// --------------------------------------------------

async function loadProduct() {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", editingProductId)
    .single();

  if (error || !data) {
    throw new Error(
      "Unable to load this product."
    );
  }

  currentProduct = data;

  fillForm(data);
}

// --------------------------------------------------
// Reset Form
// --------------------------------------------------

function resetForm() {
  if (editingProductId) {
    window.location.reload();
    return;
  }

  form.reset();

  if (productIdInput) {
    productIdInput.value = "";
  }

  currentProduct = null;
  currentImageUrl = "";
  currentImagePath = "";

  if (imageInput) {
    imageInput.value = "";
  }

  clearPreviewObjectUrl();
  setPreview("");

  setFeaturedValue(false);

  const publishedCheckbox = getField("published");

  if (publishedCheckbox) {
    publishedCheckbox.checked = false;
  }

  const title = getField("form-title");

  if (title) {
    title.textContent = "Add New Product";
  }

  if (getField("cta-text")) {
    setValue("cta-text", "Check Latest Price");
  }

  clearMessage();
}

// --------------------------------------------------
// Save Product
// --------------------------------------------------

async function saveProduct(status) {
  if (isSaving) return;

  clearMessage();

  if (!form.reportValidity()) {
    return;
  }

  const name = getValue("name");
  const affiliateUrl = getValue("affiliate-url");

  if (!name || !affiliateUrl) {
    showMessage(
      "Product name and affiliate URL are required."
    );

    return;
  }

  let uploadedImagePath = null;

  try {
    isSaving = true;
    setLoading(true);

    const selectedImage = imageInput?.files?.[0];

    // Upload a new image only if one is selected.
    const uploadedImage = await uploadImage(selectedImage);

    if (
      selectedImage &&
      uploadedImage.path !== currentImagePath
    ) {
      uploadedImagePath = uploadedImage.path;
    }

    const payload = buildPayload(
      status,
      uploadedImage
    );

    // Generate a unique slug for every product.
    payload.slug = await generateUniqueSlug(
      name,
      editingProductId
    );

    let result;

    if (editingProductId) {
      result = await supabase
        .from("products")
        .update(payload)
        .eq("id", editingProductId)
        .select()
        .single();
    } else {
      result = await supabase
        .from("products")
        .insert(payload)
        .select()
        .single();
    }

    if (result.error) {
      throw result.error;
    }

    // Remove previous image after successful database update.
    if (
      editingProductId &&
      selectedImage &&
      currentImagePath &&
      currentImagePath !== uploadedImage.path
    ) {
      await removeStorageImage(currentImagePath);
    }

    currentProduct = result.data;

    currentImageUrl = uploadedImage.url;
    currentImagePath = uploadedImage.path;

    clearPreviewObjectUrl();

    if (status === "published") {
      showMessage(
        "Product published successfully!",
        "success"
      );

      window.location.href =
        "admin-products.html?status=published";

      return;
    }

    showMessage(
      "Product saved as draft successfully!",
      "success"
    );

    window.location.href =
      "admin-products.html?status=draft";

  } catch (error) {
    console.error("Product save error:", error);

    // Clean up newly uploaded image if database save failed.
    if (uploadedImagePath) {
      await removeStorageImage(uploadedImagePath);
    }

    showMessage(
      error.message ||
      "Unable to save product. Please try again."
    );

  } finally {
    isSaving = false;
    setLoading(false);
  }
}

// --------------------------------------------------
// Setup Events
// --------------------------------------------------

function setupEvents() {
  // Image preview.
  imageInput?.addEventListener("change", () => {
    const file = imageInput.files?.[0];

    if (!file) {
      setPreview(currentImageUrl);
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      showMessage(
        "Only JPG, PNG and WebP images are allowed."
      );

      imageInput.value = "";
      setPreview(currentImageUrl);

      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showMessage(
        "Image size must be less than 5 MB."
      );

      imageInput.value = "";
      setPreview(currentImageUrl);

      return;
    }

    clearPreviewObjectUrl();

    previewObjectUrl = URL.createObjectURL(file);

    setPreview(previewObjectUrl);

    clearMessage();
  });

  // Save Draft.
  saveButton?.addEventListener("click", () => {
    saveProduct("draft");
  });

  // Publish Product.
  form?.addEventListener("submit", event => {
    event.preventDefault();

    saveProduct("published");
  });

  // Reset Form.
  resetButton?.addEventListener("click", resetForm);
}

// --------------------------------------------------
// Initialize
// --------------------------------------------------

async function init() {
  try {
    if (!form) {
      throw new Error(
        "Product form was not found."
      );
    }

    const authorized = await checkAdmin();

    if (!authorized) return;

    if (editingProductId) {
      await loadProduct();
    }

    setupEvents();

  } catch (error) {
    console.error(
      "Admin form initialization error:",
      error
    );

    showMessage(
      error.message ||
      "Unable to initialize product form."
    );
  }
}

init();

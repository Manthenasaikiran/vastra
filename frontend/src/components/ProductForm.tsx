import React, { useEffect, useState } from "react";
import {
  createProduct,
  updateProduct,
  uploadImage,
} from "../api";

interface Product {
  id?: number;
  name: string;
  description: string;
  price: number;
  brand: string;
  stock: number;
  imageUrl: string;
  audience?: string;
}

interface Props {
  product?: Product | null;
  onSuccess: () => void;
  onCancel: () => void;
}

const emptyProduct: Product = {
  name: "",
  description: "",
  price: 0,
  brand: "",
  stock: 0,
  imageUrl: "",
  audience: "UNISEX",
};

const ProductForm: React.FC<Props> = ({
  product,
  onSuccess,
  onCancel,
}) => {
  // =====================================================
  // STATE
  // =====================================================

  const [form, setForm] =
    useState<Product>(emptyProduct);

  const [uploading, setUploading] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  // =====================================================
  // LOAD PRODUCT FOR EDIT
  // =====================================================

  useEffect(() => {
    if (product) {
      setForm({
        id: product.id,
        name: product.name || "",
        description:
          product.description || "",
        price: Number(product.price) || 0,
        brand: product.brand || "",
        stock: Number(product.stock) || 0,
        imageUrl: product.imageUrl || "",
        audience: product.audience || "UNISEX",
      });
    } else {
      setForm(emptyProduct);
    }

    setError("");
    setSuccess("");
  }, [product]);

  // =====================================================
  // HANDLE INPUT CHANGE
  // =====================================================

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const {
      name,
      value,
      type,
    } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]:
        type === "number"
          ? Number(value)
          : value,
    }));

    setError("");
  };

  // =====================================================
  // IMAGE UPLOAD
  // =====================================================

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) {
      return;
    }

    // -----------------------------------------------
    // Validate file type
    // -----------------------------------------------

    if (!file.type.startsWith("image/")) {
      setError(
        "Please select a valid image file."
      );

      e.target.value = "";
      return;
    }

    // -----------------------------------------------
    // Validate file size
    // -----------------------------------------------

    const maxSize =
      5 * 1024 * 1024;

    if (file.size > maxSize) {
      setError(
        "Image size must be less than 5 MB."
      );

      e.target.value = "";
      return;
    }

    try {
      setUploading(true);
      setError("");
      setSuccess("");

      const formData =
        new FormData();

      formData.append(
        "image",
        file
      );

      console.log(
        "Uploading image:",
        file.name
      );

      const response =
        await uploadImage(
          formData
        );

      console.log(
        "UPLOAD RESPONSE:",
        response.data
      );

      const imageUrl =
        response.data?.imageUrl ||
        response.data?.url ||
        response.data?.data?.imageUrl ||
        response.data?.data?.url;

      if (!imageUrl) {
        throw new Error(
          "Image URL was not returned by the server."
        );
      }

      setForm(
        (previous) => ({
          ...previous,
          imageUrl,
        })
      );

      setSuccess(
        "Image uploaded successfully."
      );
    } catch (err: any) {
      console.error(
        "IMAGE UPLOAD ERROR:",
        err
      );

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Image upload failed."
      );
    } finally {
      setUploading(false);

      // Allow selecting the same file again
      e.target.value = "";
    }
  };

  // =====================================================
  // VALIDATE FORM
  // =====================================================

  const validateForm = (): boolean => {
    if (!form.name.trim()) {
      setError(
        "Product name is required."
      );
      return false;
    }

    if (!form.description.trim()) {
      setError(
        "Product description is required."
      );
      return false;
    }

    if (!form.brand.trim()) {
      setError(
        "Brand is required."
      );
      return false;
    }

    if (
      !Number.isFinite(form.price) ||
      form.price <= 0
    ) {
      setError(
        "Price must be greater than ₹0."
      );
      return false;
    }

    if (
      !Number.isInteger(form.stock) ||
      form.stock < 0
    ) {
      setError(
        "Stock cannot be negative."
      );
      return false;
    }

    if (!form.imageUrl.trim()) {
      setError(
        "Please upload a product image."
      );
      return false;
    }

    return true;
  };

  // =====================================================
  // GET LOGGED-IN USER
  // =====================================================

  const getLoggedInUser = () => {
    try {
      const userString =
        localStorage.getItem(
          "user"
        );

      if (!userString) {
        return null;
      }

      return JSON.parse(
        userString
      );
    } catch (err) {
      console.error(
        "USER PARSE ERROR:",
        err
      );

      return null;
    }
  };

  // =====================================================
  // SAVE PRODUCT
  // =====================================================

  const handleSubmit = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    // -----------------------------------------------
    // Prevent duplicate submission
    // -----------------------------------------------

    if (saving) {
      return;
    }

    // -----------------------------------------------
    // Do not save while image uploading
    // -----------------------------------------------

    if (uploading) {
      setError(
        "Please wait until the image upload is complete."
      );
      return;
    }

    // -----------------------------------------------
    // Validate
    // -----------------------------------------------

    if (!validateForm()) {
      return;
    }

    try {
      setSaving(true);

      const user =
        getLoggedInUser();

      if (!user) {
        setError(
          "Please login before managing products."
        );
        return;
      }

      const userId =
        user.id ||
        user.userId;

      // -----------------------------------------------
      // Payload
      // -----------------------------------------------

      const payload = {
        name: form.name.trim(),

        description:
          form.description.trim(),

        price: Number(
          form.price
        ),

        brand: form.brand.trim(),

        stock: Number(
          form.stock
        ),

        imageUrl:
          form.imageUrl.trim(),

        audience: form.audience || "UNISEX",

        userId:
          userId
            ? Number(userId)
            : undefined,
      };

      console.log(
        "PRODUCT PAYLOAD:",
        payload
      );

      // -----------------------------------------------
      // UPDATE
      // -----------------------------------------------

      if (product?.id) {
        console.log(
          "UPDATING PRODUCT:",
          product.id
        );

        const response =
          await updateProduct(
            product.id,
            payload
          );

        console.log(
          "UPDATE PRODUCT RESPONSE:",
          response.data
        );

        setSuccess(
          "Product updated successfully."
        );

        alert(
          "Product updated successfully"
        );
      }

      // -----------------------------------------------
      // CREATE
      // -----------------------------------------------

      else {
        console.log(
          "CREATING PRODUCT"
        );

        const response =
          await createProduct(
            payload
          );

        console.log(
          "CREATE PRODUCT RESPONSE:",
          response.data
        );

        setSuccess(
          "Product created successfully."
        );

        alert(
          "Product created successfully"
        );
      }

      // -----------------------------------------------
      // Tell parent to refresh products
      // -----------------------------------------------

      onSuccess();
    } catch (err: any) {
      console.error(
        "SAVE PRODUCT ERROR:",
        err
      );

      const backendMessage =
        err?.response?.data?.message;

      if (
        Array.isArray(
          backendMessage
        )
      ) {
        setError(
          backendMessage.join(
            ", "
          )
        );
      } else {
        setError(
          backendMessage ||
            err?.message ||
            "Unable to save product."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <div style={styles.overlay}>
      <div style={styles.card}>

        {/* =================================================
            HEADER
        ================================================= */}

        <div style={styles.header}>
          <div>
            <div style={styles.eyebrow}>
              VASTRA ADMIN
            </div>

            <h2 style={styles.title}>
              {product
                ? "Edit Product"
                : "Add New Product"}
            </h2>

            <p style={styles.subtitle}>
              {product
                ? "Update your product information and inventory."
                : "Add a new fashion product to your Vastra collection."}
            </p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            style={styles.closeButton}
          >
            ×
          </button>
        </div>

        {/* =================================================
            ERROR
        ================================================= */}

        {error && (
          <div style={styles.error}>
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* =================================================
            SUCCESS
        ================================================= */}

        {success && (
          <div style={styles.success}>
            <span>✓</span>
            <span>{success}</span>
          </div>
        )}

        {/* =================================================
            FORM
        ================================================= */}

        <form onSubmit={handleSubmit}>

          {/* PRODUCT NAME */}

          <div style={styles.formGroup}>
            <label style={styles.label}>
              Product Name
            </label>

            <input
              name="name"
              type="text"
              placeholder="Example: Premium Cotton Shirt"
              value={form.name}
              onChange={handleChange}
              required
              disabled={saving}
              style={styles.input}
            />
          </div>

          {/* BRAND */}

          <div style={styles.formGroup}>
            <label style={styles.label}>
              Brand
            </label>

            <input
              name="brand"
              type="text"
              placeholder="Example: Nike"
              value={form.brand}
              onChange={handleChange}
              required
              disabled={saving}
              style={styles.input}
            />
          </div>

          {/* CUSTOMER COLLECTION */}

          <div style={styles.formGroup}>
            <label style={styles.label}>Customer Collection</label>
            <select
              name="audience"
              value={form.audience || "UNISEX"}
              onChange={handleChange}
              disabled={saving}
              style={styles.input}
            >
              <option value="MEN">Men</option>
              <option value="WOMEN">Women</option>
              <option value="KIDS">Kids</option>
              <option value="UNISEX">Unisex</option>
            </select>
          </div>

          {/* DESCRIPTION */}

          <div style={styles.formGroup}>
            <label style={styles.label}>
              Description
            </label>

            <textarea
              name="description"
              placeholder="Describe the product..."
              value={form.description}
              onChange={handleChange}
              required
              disabled={saving}
              rows={5}
              style={{
                ...styles.input,
                resize: "vertical",
                minHeight: 120,
              }}
            />
          </div>

          {/* PRICE + STOCK */}

          <div style={styles.twoColumns}>

            <div style={styles.formGroup}>
              <label style={styles.label}>
                Price (₹)
              </label>

              <input
                type="number"
                name="price"
                placeholder="2000"
                min="1"
                step="0.01"
                value={
                  form.price === 0
                    ? ""
                    : form.price
                }
                onChange={handleChange}
                required
                disabled={saving}
                style={styles.input}
              />
            </div>

            <div style={styles.formGroup}>
              <label style={styles.label}>
                Stock
              </label>

              <input
                type="number"
                name="stock"
                placeholder="100"
                min="0"
                step="1"
                value={
                  form.stock === 0
                    ? ""
                    : form.stock
                }
                onChange={handleChange}
                required
                disabled={saving}
                style={styles.input}
              />
            </div>

          </div>

          {/* IMAGE */}

          <div style={styles.formGroup}>
            <label style={styles.label}>
              Product Image
            </label>

            <div style={styles.uploadBox}>

              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/jpg"
                onChange={
                  handleImageUpload
                }
                disabled={
                  uploading ||
                  saving
                }
                style={styles.fileInput}
              />

              {uploading && (
                <div style={styles.uploading}>
                  <div style={styles.spinner}>
                    ⟳
                  </div>

                  Uploading image...
                </div>
              )}

            </div>

            <p style={styles.helperText}>
              JPG, PNG or WebP · Maximum 5 MB
            </p>
          </div>

          {/* IMAGE PREVIEW */}

          {form.imageUrl && (
            <div style={styles.previewContainer}>

              <div style={styles.previewHeader}>
                <span>
                  Image Preview
                </span>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    setForm(
                      (previous) => ({
                        ...previous,
                        imageUrl: "",
                      })
                    )
                  }
                  style={styles.removeImage}
                >
                  Remove
                </button>
              </div>

              <img
                src={form.imageUrl}
                alt={
                  form.name ||
                  "Product preview"
                }
                style={styles.previewImage}
                onError={() => {
                  setError(
                    "The uploaded image could not be displayed."
                  );
                }}
              />

            </div>
          )}

          {/* =================================================
              ACTIONS
          ================================================= */}

          <div style={styles.actions}>

            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              style={styles.cancelButton}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={
                saving ||
                uploading
              }
              style={{
                ...styles.saveButton,
                opacity:
                  saving ||
                  uploading
                    ? 0.65
                    : 1,
                cursor:
                  saving ||
                  uploading
                    ? "not-allowed"
                    : "pointer",
              }}
            >
              {saving
                ? product
                  ? "Updating..."
                  : "Creating..."
                : product
                ? "✓ Update Product"
                : "+ Add Product"}
            </button>

          </div>

        </form>
      </div>
    </div>
  );
};

// =====================================================
// STYLES
// =====================================================

const styles: {
  [key: string]: React.CSSProperties;
} = {
  overlay: {
    position: "fixed",
    inset: 0,
    zIndex: 1000,
    background:
      "rgba(15, 23, 42, 0.45)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "20px",
    overflowY: "auto",
  },

  card: {
    width: "100%",
    maxWidth: "700px",
    maxHeight: "95vh",
    overflowY: "auto",
    background: "#ffffff",
    borderRadius: "20px",
    padding: "32px",
    boxSizing: "border-box",
    boxShadow:
      "0 25px 70px rgba(0,0,0,0.20)",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "20px",
    marginBottom: "25px",
  },

  eyebrow: {
    fontSize: "12px",
    fontWeight: 800,
    letterSpacing: "2px",
    color: "#159765",
    marginBottom: "8px",
  },

  title: {
    margin: 0,
    fontSize: "28px",
    fontWeight: 800,
    color: "#1f2937",
  },

  subtitle: {
    margin:
      "8px 0 0",
    color: "#6b7280",
    fontSize: "14px",
    lineHeight: 1.5,
  },

  closeButton: {
    width: "38px",
    height: "38px",
    border: "none",
    borderRadius: "50%",
    background: "#f3f4f6",
    color: "#374151",
    fontSize: "25px",
    lineHeight: 1,
    cursor: "pointer",
  },

  error: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "13px 15px",
    borderRadius: "10px",
    background: "#fff1f2",
    color: "#be123c",
    border:
      "1px solid #fecdd3",
    marginBottom: "18px",
    fontSize: "14px",
    fontWeight: 600,
  },

  success: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "13px 15px",
    borderRadius: "10px",
    background: "#ecfdf5",
    color: "#047857",
    border:
      "1px solid #a7f3d0",
    marginBottom: "18px",
    fontSize: "14px",
    fontWeight: 600,
  },

  formGroup: {
    marginBottom: "20px",
  },

  label: {
    display: "block",
    marginBottom: "8px",
    fontSize: "14px",
    fontWeight: 700,
    color: "#374151",
  },

  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "13px 14px",
    border:
      "1px solid #d1d5db",
    borderRadius: "10px",
    outline: "none",
    fontSize: "15px",
    color: "#111827",
    background: "#ffffff",
    fontFamily:
      "inherit",
  },

  twoColumns: {
    display: "grid",
    gridTemplateColumns:
      "1fr 1fr",
    gap: "16px",
  },

  uploadBox: {
    border:
      "2px dashed #d1d5db",
    borderRadius: "12px",
    padding: "18px",
    background: "#fafafa",
  },

  fileInput: {
    width: "100%",
    fontSize: "14px",
    cursor: "pointer",
  },

  uploading: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    marginTop: "12px",
    color: "#159765",
    fontSize: "14px",
    fontWeight: 600,
  },

  spinner: {
    fontSize: "20px",
  },

  helperText: {
    margin:
      "7px 0 0",
    color: "#9ca3af",
    fontSize: "12px",
  },

  previewContainer: {
    marginBottom: "22px",
    padding: "15px",
    border:
      "1px solid #e5e7eb",
    borderRadius: "12px",
    background: "#fafafa",
  },

  previewHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "12px",
    fontSize: "14px",
    fontWeight: 700,
    color: "#374151",
  },

  removeImage: {
    border: "none",
    background: "transparent",
    color: "#dc2626",
    fontWeight: 600,
    cursor: "pointer",
  },

  previewImage: {
    display: "block",
    width: "100%",
    maxHeight: "280px",
    objectFit: "contain",
    borderRadius: "10px",
    background: "#ffffff",
  },

  actions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "12px",
    paddingTop: "10px",
    borderTop:
      "1px solid #eeeeee",
  },

  cancelButton: {
    border:
      "1px solid #d1d5db",
    borderRadius: "10px",
    padding:
      "13px 22px",
    background: "#ffffff",
    color: "#374151",
    fontSize: "15px",
    fontWeight: 600,
    cursor: "pointer",
  },

  saveButton: {
    border: "none",
    borderRadius: "10px",
    padding:
      "13px 24px",
    background:
      "#159765",
    color: "#ffffff",
    fontSize: "15px",
    fontWeight: 700,
    cursor: "pointer",
  },
};

export default ProductForm;
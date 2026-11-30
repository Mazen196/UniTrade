import { useState } from "react";
import Field from "./Field";
import ImageUpload from "./ImageUpload";
import { validateTitle, validateDescription, validatePrice } from "../utils/validators";

const CATEGORIES = ["Textbooks", "Electronics", "Supplies", "Furniture", "Clothing", "Other"];
const CONDITIONS = ["New", "Like New", "Good", "Fair"];

const selectStyle = {
  width: "100%",
  padding: "11px 13px",
  border: "1.5px solid var(--line)",
  borderRadius: "8px",
  fontSize: "15px",
  fontFamily: "inherit",
  background: "#fff",
};

export default function ItemForm({
  initialValues = {},
  onSubmit,
  submitLabel = "Save item",
  requireImage = true,
  submitting = false,
  serverError = "",
}) {
  const [form, setForm] = useState({
    title: initialValues.title || "",
    description: initialValues.description || "",
    price: initialValues.price ?? "",
    category: initialValues.category || "",
    condition: initialValues.condition || "",
  });
  const [imageFile, setImageFile] = useState(null);
  const [touched, setTouched] = useState({});

  const existingImage = initialValues.imageUrl || initialValues.image || "";

  const errors = {
    title: validateTitle(form.title),
    description: validateDescription(form.description),
    price: validatePrice(form.price),
    category: !form.category ? "Category is required" : "",
    condition: !form.condition ? "Condition is required" : "",
    image: requireImage && !imageFile && !existingImage ? "Item image is required" : "",
  };

  const hasErrors = Object.values(errors).some(Boolean);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleBlur = (e) => {
    setTouched({ ...touched, [e.target.name]: true });
  };

  const handleFileSelect = (file) => {
    setImageFile(file);
    setTouched((prev) => ({ ...prev, image: true }));
  };

  const show = (field) => (touched[field] ? errors[field] : "");

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched({
      title: true,
      description: true,
      price: true,
      category: true,
      condition: true,
      image: true,
    });
    if (hasErrors) return;

    onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      category: form.category,
      condition: form.condition,
      imageFile,
      existingImage,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {serverError && <div className="alert">{serverError}</div>}

      <Field
        label="Title"
        name="title"
        value={form.title}
        onChange={handleChange}
        onBlur={handleBlur}
        error={show("title")}
        placeholder="e.g. Calculus Early Transcendentals 8th Ed."
        disabled={submitting}
      />

      <Field
        label="Description"
        name="description"
        as="textarea"
        value={form.description}
        onChange={handleChange}
        onBlur={handleBlur}
        error={show("description")}
        placeholder="Describe the item condition, details, and meetup preference..."
        disabled={submitting}
      />

      <div className="row">
        <Field
          label="Price (EGP)"
          name="price"
          type="number"
          value={form.price}
          onChange={handleChange}
          onBlur={handleBlur}
          error={show("price")}
          placeholder="0"
          disabled={submitting}
        />

        <div className="field">
          <label htmlFor="category">Category</label>
          <select
            id="category"
            name="category"
            value={form.category}
            onChange={handleChange}
            onBlur={handleBlur}
            disabled={submitting}
            style={selectStyle}
            className={show("category") ? "input-error" : ""}
          >
            <option value="">Select category</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          {show("category") && <span className="error-text">{show("category")}</span>}
        </div>
      </div>

      <div className="field">
        <label htmlFor="condition">Condition</label>
        <select
          id="condition"
          name="condition"
          value={form.condition}
          onChange={handleChange}
          onBlur={handleBlur}
          disabled={submitting}
          style={selectStyle}
          className={show("condition") ? "input-error" : ""}
        >
          <option value="">Select condition</option>
          {CONDITIONS.map((cond) => (
            <option key={cond} value={cond}>{cond}</option>
          ))}
        </select>
        {show("condition") && <span className="error-text">{show("condition")}</span>}
      </div>

      <ImageUpload
        currentImageUrl={existingImage}
        onFileSelect={handleFileSelect}
        error={show("image")}
        disabled={submitting}
      />

      <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
        {submitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import ItemForm from "../components/ItemForm";
import { api, uploadImage } from "../utils/api";

export default function AddItem() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  const handleCreate = async ({ title, description, price, category, condition, imageFile }) => {
    setServerError("");
    setSubmitting(true);

    try {
      let imageUrl = "";
      if (imageFile) {
        const uploaded = await uploadImage(imageFile);
        imageUrl = uploaded.imageUrl || uploaded.url || uploaded.path || "";
      }

      const data = await api("/items", {
        method: "POST",
        body: { title, description, price, category, condition, imageUrl },
      });

      const created = data.item || data;
      const itemId = created._id || created.id;
      navigate(itemId ? `/items/${itemId}` : "/my-items");
    } catch (err) {
      setServerError(err.message || "Failed to create item");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="profile-main" style={{ maxWidth: "680px", margin: "0 auto" }}>
      <h2>Add new item</h2>
      <p className="subtitle">Post a textbook, device, or supply for students on campus</p>
      <ItemForm
        onSubmit={handleCreate}
        submitLabel="Publish item"
        requireImage={true}
        submitting={submitting}
        serverError={serverError}
      />
    </div>
  );
}
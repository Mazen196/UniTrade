import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ItemForm from "../components/ItemForm";
import { useAuth } from "../context/AuthContext";
import { api, uploadImage } from "../utils/api";

function getOwnerId(item) {
  const owner = item.seller || item.owner || item.user || item.sellerId || item.userId;
  if (!owner) return null;
  return typeof owner === "object" ? owner._id || owner.id : owner;
}

export default function EditItem() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notAllowed, setNotAllowed] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    setNotAllowed(false);

    api(`/items/${id}`)
      .then((data) => {
        if (!active) return;
        const found = data.item || data;
        const ownerId = getOwnerId(found);
        const currentUserId = user?._id || user?.id;

        if (ownerId && currentUserId && String(ownerId) !== String(currentUserId)) {
          setNotAllowed(true);
          return;
        }
        setItem(found);
      })
      .catch((err) => {
        if (!active) return;
        const msg = (err.message || "").toLowerCase();
        if (msg.includes("not allowed") || msg.includes("forbidden") || msg.includes("authorized")) {
          setNotAllowed(true);
        } else {
          setLoadError(err.message || "Failed to load item");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, user]);

  const handleUpdate = async ({ title, description, price, category, condition, imageFile, existingImage }) => {
    setServerError("");
    setSubmitting(true);

    try {
      let imageUrl = existingImage;
      if (imageFile) {
        const uploaded = await uploadImage(imageFile);
        imageUrl = uploaded.imageUrl || uploaded.url || uploaded.path || existingImage;
      }

      await api(`/items/${id}`, {
        method: "PUT",
        body: { title, description, price, category, condition, imageUrl },
      });

      navigate(`/items/${id}`);
    } catch (err) {
      const msg = (err.message || "").toLowerCase();
      if (msg.includes("not allowed") || msg.includes("forbidden") || msg.includes("authorized")) {
        setNotAllowed(true);
      } else {
        setServerError(err.message || "Failed to update item");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p className="subtitle">Loading item...</p>;

  if (notAllowed) {
    return (
      <div className="auth-card" style={{ textAlign: "center" }}>
        <h2>Not allowed</h2>
        <p className="subtitle">You do not have permission to edit this item.</p>
        <Link to="/my-items" className="btn btn-primary">Back to My Items</Link>
      </div>
    );
  }

  if (loadError || !item) {
    return (
      <div className="auth-card" style={{ textAlign: "center" }}>
        <div className="alert">{loadError || "Item not found"}</div>
        <Link to="/my-items" className="btn btn-outline">Back to My Items</Link>
      </div>
    );
  }

  return (
    <div className="profile-main" style={{ maxWidth: "680px", margin: "0 auto" }}>
      <h2>Edit item</h2>
      <p className="subtitle">Update your listing details</p>
      <ItemForm
        initialValues={item}
        onSubmit={handleUpdate}
        submitLabel="Save changes"
        requireImage={false}
        submitting={submitting}
        serverError={serverError}
      />
    </div>
  );
}
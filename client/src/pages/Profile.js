import { Link } from "react-router-dom";
import { useRef, useState } from "react";
import Field from "../components/Field";
import { useAuth } from "../context/AuthContext";
import { uploadImage } from "../utils/api";
import { resolveImageUrl } from "../utils/image";
import { validateName, validatePhone } from "../utils/validators";

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    name: user.name,
    phone: user.phone || "",
    faculty: user.faculty || "",
    bio: user.bio || "",
  });
  const [touched, setTouched] = useState({});
  const [saved, setSaved] = useState(false);
  const [serverError, setServerError] = useState("");
  const [uploading, setUploading] = useState(false);

  const errors = { name: validateName(form.name), phone: validatePhone(form.phone) };
  const hasErrors = Object.values(errors).some(Boolean);

  const handleChange = (e) => {
    setSaved(false);
    setForm({ ...form, [e.target.name]: e.target.value });
  };
  const handleBlur = (e) => setTouched({ ...touched, [e.target.name]: true });
  const show = (field) => (touched[field] ? errors[field] : "");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, phone: true });
    if (hasErrors) return;
    const result = await updateProfile(form);
    if (result.ok) {
      setServerError("");
      setSaved(true);
    } else {
      setServerError(result.error);
    }
  };

  // Upload the picture, then save its link on the user in the database
  const handleAvatar = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setSaved(false);
    setServerError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return setServerError("Profile picture must be JPG, PNG or WEBP");
    }
    if (file.size > 5 * 1024 * 1024) return setServerError("Profile picture must be under 5MB");
    try {
      setUploading(true);
      const { imageUrl } = await uploadImage(file);
      const result = await updateProfile({ avatar: imageUrl });
      if (result.ok) setSaved(true);
      else setServerError(result.error);
    } catch (err) {
      setServerError(err.message || "Could not upload picture");
    } finally {
      setUploading(false);
    }
  };

  const removeAvatar = async () => {
    const result = await updateProfile({ avatar: "" });
    if (!result.ok) setServerError(result.error);
  };

  const initials = user.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="profile-wrap">
      <aside className="profile-side">
        <div className="avatar avatar-big">
          {user.avatar ? <img src={resolveImageUrl(user.avatar)} alt={user.name} /> : initials}
        </div>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={handleAvatar} />
        <button type="button" className="btn btn-primary btn-sm avatar-btn" disabled={uploading} onClick={() => fileRef.current.click()}>
          {uploading ? "Uploading..." : user.avatar ? "Change photo" : "Upload photo"}
        </button>
        {user.avatar && !uploading && (
          <button type="button" className="avatar-remove" onClick={removeAvatar}>Remove photo</button>
        )}
        <h3>{user.name}</h3>
        <p>{user.email}</p>
        <span className="badge">Student</span>
        <Link to={`/users/${user.id}`} className="avatar-remove">View my public profile</Link>
      </aside>
      <section className="profile-main">
        <h2>My profile</h2>
        <p className="subtitle">Update your personal information</p>
        {saved && <div className="alert alert-success">Profile saved successfully</div>}
        {serverError && <div className="alert">{serverError}</div>}
        <form onSubmit={handleSubmit} noValidate>
          <Field label="Full name" name="name" value={form.name} onChange={handleChange} onBlur={handleBlur} error={show("name")} />
          <Field label="Email (cannot be changed)" name="email" value={user.email} disabled onChange={() => {}} />
          <div className="row">
            <Field label="Phone" name="phone" value={form.phone} onChange={handleChange} onBlur={handleBlur} error={show("phone")} placeholder="01012345678" />
            <Field label="Faculty" name="faculty" value={form.faculty} onChange={handleChange} onBlur={handleBlur} placeholder="e.g. Computer Science" />
          </div>
          <Field label="Bio" name="bio" as="textarea" value={form.bio} onChange={handleChange} onBlur={handleBlur} placeholder="Tell buyers a little about yourself" />
          <button type="submit" className="btn btn-primary">Save changes</button>
        </form>
      </section>
    </div>
  );
}
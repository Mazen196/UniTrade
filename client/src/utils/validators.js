// Reusable validation functions. Each returns an error message, or "" if valid.

export const validateName = (v) => {
  if (!v.trim()) return "Full name is required";
  if (v.trim().length < 3) return "Name must be at least 3 characters";
  return "";
};

export const validateEmail = (v) => {
  if (!v.trim()) return "Email is required";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Enter a valid email address";
  return "";
};

export const validatePassword = (v) => {
  if (!v) return "Password is required";
  if (v.length < 6) return "Password must be at least 6 characters";
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return "Password must contain letters and numbers";
  return "";
};

export const validateConfirm = (password, confirm) => {
  if (!confirm) return "Please confirm your password";
  if (password !== confirm) return "Passwords do not match";
  return "";
};

export const validatePhone = (v) => {
  if (!v) return ""; // optional
  if (!/^\+?\d{10,13}$/.test(v)) return "Enter a valid phone number (10-13 digits)";
  return "";
};
export const validateTitle = (v) => {
  const s = String(v ?? "").trim();
  if (!s) return "Title is required";
  if (s.length < 3) return "Title must be at least 3 characters";
  if (s.length > 100) return "Title must be at most 100 characters";
  return "";
};

export const validateDescription = (v) => {
  const s = String(v ?? "").trim();
  if (!s) return "Description is required";
  if (s.length < 10) return "Description must be at least 10 characters";
  return "";
};

export const validatePrice = (v) => {
  if (v === "" || v === null || v === undefined) return "Price is required";
  const num = Number(v);
  if (Number.isNaN(num) || num < 0) return "Enter a valid price (0 or more)";
  return "";
};
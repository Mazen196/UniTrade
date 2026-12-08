import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { ScrollProgress } from "./components/MotionEffects";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import AddItem from "./pages/AddItem";
import EditItem from "./pages/EditItem";
import MyItems from "./pages/MyItems";
import Cart from "./pages/Cart";
import Items from "./pages/Items";
import Search from "./pages/Search";
import ItemDetails from "./pages/ItemDetails";
import SellerProfile from "./pages/SellerProfile";
import Requests from "./pages/Requests";
import AdminDashboard from "./pages/AdminDashboard";
import "./polish.css";

export default function App() {
  return (
    <>
      <ScrollProgress />
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/users/:id" element={<SellerProfile />} />
          <Route path="/requests" element={<ProtectedRoute><Requests /></ProtectedRoute>} />
          <Route path="/items" element={<Items />} />
          <Route path="/search" element={<Search />} />
          {/* Keep /items/new before /items/:id */}
          <Route path="/items/new" element={<ProtectedRoute><AddItem /></ProtectedRoute>} />
          <Route path="/items/:id/edit" element={<ProtectedRoute><EditItem /></ProtectedRoute>} />
          <Route path="/items/:id" element={<ItemDetails />} />
          <Route path="/my-items" element={<ProtectedRoute><MyItems /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
          <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
          <Route path="/sell" element={<Navigate to="/items/new" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
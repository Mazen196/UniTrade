# 🎓 UniTrade — University Campus Marketplace

**UniTrade** is a full-stack campus marketplace web application built for university students to buy, sell, and trade academic books, electronics, supplies, furniture, and other student essentials within their university community.

---

## 📋 Table of Contents
- [Problem Statement & Goals](#-problem-statement--goals)
- [Key Features](#-key-features)
- [Technology Stack](#-technology-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Installation & Setup Guide](#-installation--setup-guide)
- [Environment Variables](#-environment-variables)
- [API Endpoints Overview](#-api-endpoints-overview)
- [Team & Contributions](#-team--contributions)

---

## 🎯 Problem Statement & Goals

### Problem Statement
University students often spend significant amounts of money on textbooks, calculators, lab tools, and dorm supplies that they only need for a single semester, while other students struggle to find affordable second-hand items within a trusted campus environment.

### Goals
- Provide a dedicated, student-focused marketplace to list and discover used or new academic items easily.
- Enable fast search, multi-criteria filtering, and sorting by category, condition, and price.
- Build trust between buyers and sellers through user profiles, item ratings, and verified student reviews.
- Offer a complete full-stack workflow from account registration and item creation to cart management.

---

## ✨ Key Features

- **User Authentication & Profile Management:**
  - Student registration (`Sign up`), secure login (`Sign in`), and protected routes.
  - Personal profile page to view and update contact info, faculty, bio, and profile photo.
- **Item Browsing, Search & Filtering:**
  - Dedicated **Browse** page with URL-synced filters (`category`, `condition`, `minPrice`, `maxPrice`), sorting (`newest`, `price_asc`, `price_desc`), and pagination.
  - Live **Search** functionality across listed items.
- **Item Details & CRUD Operations:**
  - Detailed single-item view displaying images, description, category, condition, price (EGP), seller details, and ratings.
  - Create, edit, and delete item listings with image upload support via Cloudinary.
- **Reviews & Star Ratings:**
  - Interactive 5-star rating system (`StarRating` component) and automatic average rating calculation.
  - Logged-in users can submit comments/ratings and delete their own reviews.
- **Shopping Cart:**
  - Add items to cart directly from item cards or item details pages with live cart item count in the navigation bar.

---

## 🛠 Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js (Create React App), React Router DOM, CSS3 |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB, Mongoose ODM |
| **Authentication** | JSON Web Tokens (JWT), bcrypt |
| **Image Storage** | Cloudinary, Multer |
| **Version Control** | Git & GitHub |

---

## 📁 Project Structure

```text
UniTrade/
├── client/                     # React Frontend Application
│   ├── public/                 # Static assets
│   └── src/
│       ├── components/         # Reusable UI components (ItemCard, StarRating, Reviews, ProtectedRoute, etc.)
│       ├── context/            # React Context for Authentication state (AuthContext)
│       ├── pages/              # Main pages (Home, Items, Search, ItemDetails, Login, Register, Profile, etc.)
│       ├── utils/              # API helper utility (api.js)
│       ├── App.js              # Main application routing
│       └── index.js            # Entry point
│
├── server/                     # Node.js & Express Backend Application
│   ├── config/                 # Database (db.js) & Cloudinary configuration
│   ├── controllers/            # Route handlers (authController, itemController, uploadController, etc.)
│   ├── middleware/             # Auth & error-handling middlewares
│   ├── models/                 # Mongoose schemas (User, Item, Review, etc.)
│   ├── routes/                 # Express API routes (authRoutes, itemRoutes, uploadRoutes, etc.)
│   ├── uploads/                # Temporary local upload folder
│   ├── .env.example            # Example environment variables template
│   └── server.js               # Backend server entry point
│
└── README.md                   # Project documentation
```

---

## ✅ Prerequisites

Before running the project locally, make sure you have the following installed:
- **Node.js** (v18 or higher recommended) & **npm**
- **MongoDB** (Local MongoDB Compass/Server running on port `27017` or a MongoDB Atlas URI)
- **Git**

---

## 🚀 Installation & Setup Guide

Follow these steps to run both the backend server and frontend client locally:

### 1. Clone the Repository
```bash
git clone <your-repository-url>
cd UniTrade
```

### 2. Setup & Run the Backend (`server`)
Open a terminal and navigate to the `server` folder:
```bash
cd server
npm install
```

Create a `.env` file inside the `server/` directory (you can copy `server/.env.example` as a reference) and fill in the required values (see [Environment Variables](#-environment-variables)).

Start the backend server in development mode:
```bash
npm run dev
```
> The server will start on `http://localhost:5000` and connect to MongoDB (`MongoDB connected: unitrade`).

### 3. Setup & Run the Frontend (`client`)
Open a **second terminal**, navigate to the `client` folder, and install dependencies:
```bash
cd client
npm install
npm start
```
> The React app will open automatically at `http://localhost:3000`.

---

## 🔐 Environment Variables

Create a `.env` file inside `server/.env` with the following configuration:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/unitrade
JWT_SECRET=your_super_secret_jwt_key

# Cloudinary Configuration (Required for image uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

*(Note: Never commit your actual `.env` file to GitHub. Only `.env.example` should be tracked in version control.)*

---

## 🔌 API Endpoints Overview

### Authentication & Users
- `POST /api/auth/register` — Register a new student account
- `POST /api/auth/login` — Authenticate user and return token
- `GET /api/auth/me` — Get currently logged-in user profile

### Items
- `GET /api/items` — Get all items (supports `?search=`, `?category=`, `?condition=`, `?minPrice=`, `?maxPrice=`, `?sort=`, `?page=`)
- `GET /api/items/:id` — Get single item details
- `POST /api/items` — Create a new item listing (Authenticated)
- `PUT /api/items/:id` — Update an existing item (Owner only)
- `DELETE /api/items/:id` — Delete an item (Owner only)

### Reviews & Cart & Uploads
- `GET /api/items/:id/reviews` — Get all reviews for a specific item
- `POST /api/items/:id/reviews` — Submit a rating and comment (Authenticated)
- `DELETE /api/reviews/:id` — Delete user's own review (Owner only)
- `POST /api/cart` — Add an item to the shopping cart
- `POST /api/upload` — Upload item or profile images to Cloudinary

---

## 👥 Team & Contributions

| Team Member | Role / Contributions |
| :--- | :--- |
| **Mohamed Saber** | Browse & Filtering (`Items`), Search (`Search`), Single Item View (`ItemDetails`), Item Card (`ItemCard`), Star Rating (`StarRating`), Reviews System (`Reviews`), Project Documentation (`README.md`) |
| **Mazen** | Express Server Setup, MongoDB Connection, Authentication Backend & Frontend Integration |
| **Alaa Nasser** | Item Model, Item Controller & Routes, API Response Standardization |
| **Ahmed Raafat** | Home Page UI & Shopping Cart Feature |
| **Abdelrahman Elsayed** | Item Management Pages & Item Form (`ItemForm`) |
| **Mohamed ELsayed** | Image Upload Integration (Cloudinary) & Cart/Review APIs |

---

## 📄 License
This project was developed as part of the **University Full-Stack Web Development Course**.
# UniTrade UI improvements

This update is intentionally limited to the frontend presentation and navigation.
Existing API endpoints, server controllers/models, authentication, cart operations, and page routes were left unchanged.

## Included
- Responsive mobile menu with an accessible open/close control.
- Search suggestions for the entered phrase and matching product categories.
- Cart badge pop animation when the cart item count increases.
- Additional product-card hover treatment and category-card lift effects.
- Reduced-motion support for the added animations.

The existing hero, categories, latest-products section, loading skeletons, scroll reveals, theme switch, notifications, and modal styling were retained.

## Validation
- `client` production build completed successfully with Create React App.

## Run locally
1. Copy `server/.env.example` to `server/.env` and fill in your own values.
2. Install dependencies in `server` and `client` if needed.
3. Start the backend from `server`, then start the frontend from `client` with `npm start`.

## Login page refresh
- Replaced the plain login card with a responsive split-screen welcome layout.
- Added a campus-marketplace visual panel, clear Welcome Back heading, secure sign-in note, and create-account prompt.
- Added show/hide password control, submit loading state, and a styled server-error message while keeping the existing validation and `AuthContext.login` API flow.
- Added light/dark theme styling, mobile layout, subtle entrance/float animations, and reduced-motion support.
- No authentication endpoints, context logic, backend files, or route definitions were changed for this login refresh.

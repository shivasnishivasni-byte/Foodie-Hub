# Foodie Hub — Online Food Ordering System

Foodie Hub is a responsive, full-stack Online Food Ordering System built with beginner-friendly web technologies: **HTML5, CSS3, Vanilla JavaScript, Node.js, and Express.js**.

## Key Features

- **Modern Responsive Storefront**: Hero showcase, popular cuisine categories, featured best-sellers, customer reviews, About Us, and Contact section.
- **18 Curated Dishes Across 6 Categories**: Pizza, Burger, Biryani, South Indian, Chinese, and Desserts, with prices in Indian Rupees (`₹`), ratings, preparation time, and availability status.
- **Live Search & Category Filtering**: Search dishes by keyword and filter by cuisine category without reloading the page.
- **Persistent Shopping Cart (`localStorage`)**: Add items, remove items, increment/decrement quantities, and view instant subtotal, delivery fee (`FREE` on orders `₹499+`), and grand total updates.
- **Validated Checkout & Cash on Delivery (COD)**: Form validation for full name, 10-digit Indian mobile number, and delivery address, plus empty-cart protection.
- **Authoritative Express.js Backend**:
  - `GET /api/foods` — Fetch menu items (supports `?category=` and `?search=`).
  - `GET /api/foods/:id` — Fetch a single dish by ID.
  - `POST /api/orders` — Validates customer details, food IDs, availability, and quantities; calculates subtotal, delivery fee, and grand total strictly on the server; generates a unique Order ID; and saves the order to `data/orders.json`.
  - `GET /api/orders` — Retrieves stored orders for demonstration and order history.
  - Automatically creates `data/orders.json` if missing.

---

## Project Structure

```text
foodie-hub/
├── public/
│   ├── index.html          # Main storefront, menu, cart drawer, checkout modal
│   ├── css/
│   │   └── style.css       # Responsive CSS3 stylesheet
│   ├── js/
│   │   └── script.js       # Client-side state, cart (localStorage), & API calls
│   └── images/             # Local food photography & vector dish illustrations
├── data/
│   └── orders.json         # JSON file storage for placed orders (auto-created)
├── server.js               # Node.js + Express.js server & REST API
├── package.json            # Project metadata, dependencies, and scripts
├── render.yaml             # Render Free Web Service configuration
├── .gitignore
└── README.md
```

---

## Running Locally

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Start the server**:
   ```bash
   npm start
   ```
3. **Open in browser**:
   Visit `http://localhost:3000`

---

## Deploying for Free on Render

1. Push this repository to your **GitHub** account.
2. Sign in to [Render](https://render.com/) (free account, no paid hosting required).
3. Click **New +** -> **Web Service** and connect your GitHub repository.
4. Configure the service (or let Render detect `render.yaml` automatically):
   - **Runtime**: `Node`
   - **Instance Type**: `Free`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
5. Click **Create Web Service**. Render automatically injects `PORT` and runs `node server.js` listening on `0.0.0.0`.

### Important Note on `data/orders.json` on Render Free Hosting

On Render's **Free Web Service** tier, the local filesystem is **ephemeral**:
- Orders placed during a live session are saved to `data/orders.json` and remain visible while the service instance is active.
- However, whenever Render redeploys your app or spins the free instance down after ~15 minutes of inactivity and restarts it, `data/orders.json` resets to the version committed in Git (`[]`).
- This makes JSON file storage ideal for **college project demonstrations, learning, and prototyping**. For permanent production persistence across restarts, you can swap `readOrders` / `writeOrders` in `server.js` for a free-tier database later.

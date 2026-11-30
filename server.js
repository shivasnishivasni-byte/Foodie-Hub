import 'dotenv/config';
import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const PUBLIC_DIR = path.resolve(__dirname, 'public');
const DATA_DIR = path.resolve(__dirname, 'data');
const ORDERS_FILE = path.resolve(DATA_DIR, 'orders.json');

const DELIVERY_FEE = 40;
const FREE_DELIVERY_THRESHOLD = 499;

// Authoritative food menu catalog (prices in INR)
const FOODS = [
  {
    id: 1,
    name: 'Wood-Fired Margherita Pizza',
    category: 'Pizza',
    description: 'San Marzano tomato sauce, fresh buffalo mozzarella, and sweet basil on blistered artisan crust.',
    price: 299,
    rating: 4.8,
    prepTime: '22 mins',
    veg: true,
    available: true,
    featured: true,
    bestseller: true,
    image: '/images/pizza-margherita.jpg',
  },
  {
    id: 2,
    name: 'Tandoori Paneer Tikka Pizza',
    category: 'Pizza',
    description: 'Char-grilled smoky paneer cubes, red paprika, crisp onions, and spiced makhani glaze.',
    price: 379,
    rating: 4.7,
    prepTime: '25 mins',
    veg: true,
    available: true,
    featured: false,
    bestseller: true,
    image: '/images/pizza-paneer-tikka.svg',
  },
  {
    id: 3,
    name: 'Farmhouse Garden Pizza',
    category: 'Pizza',
    description: 'Roasted mushrooms, crunchy bell peppers, golden sweet corn, and black olives over melted cheddar.',
    price: 349,
    rating: 4.6,
    prepTime: '24 mins',
    veg: true,
    available: true,
    featured: false,
    bestseller: false,
    image: '/images/pizza-farmhouse.svg',
  },
  {
    id: 4,
    name: 'Crispy Double Smash Burger',
    category: 'Burger',
    description: 'Double-seared patty with crispy spiced chicken fillet, aged cheddar, caramelized onions, and herb mayo.',
    price: 249,
    rating: 4.9,
    prepTime: '18 mins',
    veg: false,
    available: true,
    featured: true,
    bestseller: true,
    image: '/images/burger-smash.jpg',
  },
  {
    id: 5,
    name: 'Classic Aloo Tikki Crunch Burger',
    category: 'Burger',
    description: 'Golden herb-spiced potato patty, crisp iceberg lettuce, tangy mint chutney, and creamy slaw.',
    price: 149,
    rating: 4.5,
    prepTime: '15 mins',
    veg: true,
    available: true,
    featured: false,
    bestseller: false,
    image: '/images/burger-aloo-tikki.svg',
  },
  {
    id: 6,
    name: 'Peri-Peri Crispy Chicken Burger',
    category: 'Burger',
    description: 'Fiery peri-peri glazed buttermilk chicken, pickled jalapenos, and roasted garlic aioli in a brioche bun.',
    price: 229,
    rating: 4.7,
    prepTime: '18 mins',
    veg: false,
    available: true,
    featured: false,
    bestseller: false,
    image: '/images/burger-peri-peri.svg',
  },
  {
    id: 7,
    name: 'Hyderabadi Chicken Dum Biryani',
    category: 'Biryani',
    description: 'Long-grain saffron basmati rice slow-cooked on dum with marinated chicken, crispy birista, and mint raita.',
    price: 349,
    rating: 4.9,
    prepTime: '30 mins',
    veg: false,
    available: true,
    featured: true,
    bestseller: true,
    image: '/images/biryani-hyderabadi.jpg',
  },
  {
    id: 8,
    name: 'Subz Paneer Dum Biryani',
    category: 'Biryani',
    description: 'Fragrant basmati rice layered with grilled paneer, seasonal vegetables, roasted cashews, and whole spices.',
    price: 299,
    rating: 4.6,
    prepTime: '26 mins',
    veg: true,
    available: true,
    featured: false,
    bestseller: false,
    image: '/images/biryani-paneer.svg',
  },
  {
    id: 9,
    name: 'Lucknowi Mutton Galouti Biryani',
    category: 'Biryani',
    description: 'Tender slow-braised mutton infused with kewra and rosewater aromatics, served with smoky burani raita.',
    price: 449,
    rating: 4.8,
    prepTime: '35 mins',
    veg: false,
    available: true,
    featured: false,
    bestseller: true,
    image: '/images/biryani-mutton.svg',
  },
  {
    id: 10,
    name: 'Ghee Roast Masala Dosa',
    category: 'South Indian',
    description: 'Paper-crisp golden crepe roasted in pure cow ghee with spiced potato masala, sambar, and dual chutneys.',
    price: 169,
    rating: 4.8,
    prepTime: '16 mins',
    veg: true,
    available: true,
    featured: true,
    bestseller: true,
    image: '/images/south-masala-dosa.jpg',
  },
  {
    id: 11,
    name: 'Steamed Idli & Medu Vada Platter',
    category: 'South Indian',
    description: 'Three pillowy steamed rice cakes paired with two crunchy lentil vadas, hot sambar, and coconut chutney.',
    price: 139,
    rating: 4.6,
    prepTime: '14 mins',
    veg: true,
    available: true,
    featured: false,
    bestseller: false,
    image: '/images/south-idli-vada.svg',
  },
  {
    id: 12,
    name: 'Mysore Podi Onion Uttapam',
    category: 'South Indian',
    description: 'Thick savory rice-lentil pancake topped with sweet onions, curry leaves, and roasted gunpowder podi.',
    price: 179,
    rating: 4.5,
    prepTime: '18 mins',
    veg: true,
    available: false,
    featured: false,
    bestseller: false,
    image: '/images/south-uttapam.svg',
  },
  {
    id: 13,
    name: 'Veg Hakka Noodles & Manchurian',
    category: 'Chinese',
    description: 'Wok-tossed noodles with crisp bell peppers, spring onions, and glazed veg Manchurian balls.',
    price: 229,
    rating: 4.7,
    prepTime: '20 mins',
    veg: true,
    available: true,
    featured: true,
    bestseller: true,
    image: '/images/chinese-hakka-noodles.jpg',
  },
  {
    id: 14,
    name: 'Crispy Chilli Paneer Dry',
    category: 'Chinese',
    description: 'Golden fried cottage cheese cubes tossed with diced capsicum, green chillies, and toasted sesame.',
    price: 249,
    rating: 4.8,
    prepTime: '20 mins',
    veg: true,
    available: true,
    featured: false,
    bestseller: false,
    image: '/images/chinese-chilli-paneer.svg',
  },
  {
    id: 15,
    name: 'Burnt Garlic Schezwan Fried Rice',
    category: 'Chinese',
    description: 'Smoky wok-fried rice infused with crispy golden garlic, crisp veggies, and house Schezwan chilli oil.',
    price: 219,
    rating: 4.5,
    prepTime: '18 mins',
    veg: true,
    available: true,
    featured: false,
    bestseller: false,
    image: '/images/chinese-fried-rice.svg',
  },
  {
    id: 16,
    name: 'Saffron Pistachio Gulab Jamun',
    category: 'Desserts',
    description: 'Warm melt-in-mouth khoya dumplings soaked in saffron cardamom syrup with slivered pistachios.',
    price: 129,
    rating: 4.9,
    prepTime: '12 mins',
    veg: true,
    available: true,
    featured: true,
    bestseller: true,
    image: '/images/dessert-gulab-jamun.jpg',
  },
  {
    id: 17,
    name: 'Belgian Chocolate Lava Cake',
    category: 'Desserts',
    description: 'Warm dark cocoa cake with a rich molten Belgian chocolate center, dusted with powdered sugar.',
    price: 159,
    rating: 4.8,
    prepTime: '15 mins',
    veg: true,
    available: true,
    featured: false,
    bestseller: false,
    image: '/images/dessert-lava-cake.svg',
  },
  {
    id: 18,
    name: 'Royal Kesar Rasmalai',
    category: 'Desserts',
    description: 'Chilled soft cottage cheese patties steeped in saffron-infused thickened milk and crushed almonds.',
    price: 149,
    rating: 4.7,
    prepTime: '10 mins',
    veg: true,
    available: true,
    featured: false,
    bestseller: false,
    image: '/images/dessert-rasmalai.svg',
  },
];

// Middleware
app.use(express.json({ limit: '100kb' }));
app.use(express.static(PUBLIC_DIR));

// Mutex queue to safely serialize JSON file reads/writes
let fileQueue = Promise.resolve();
function withOrderLock(task) {
  const run = fileQueue.then(task, task);
  fileQueue = run.catch(() => {});
  return run;
}

// Automatically create data directory and orders.json if missing
async function ensureOrdersFile() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(ORDERS_FILE);
  } catch {
    await fs.writeFile(ORDERS_FILE, '[]\n', 'utf8');
  }
}

async function readOrders() {
  await ensureOrdersFile();
  const raw = await fs.readFile(ORDERS_FILE, 'utf8');
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeOrders(orders) {
  await ensureOrdersFile();
  await fs.writeFile(ORDERS_FILE, JSON.stringify(orders, null, 2) + '\n', 'utf8');
}

function generateOrderId() {
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `FH-${datePart}-${randomPart}`;
}

function normalizePhone(phone) {
  if (typeof phone !== 'string') return '';
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits;
}

// Health check endpoint (useful for Render)
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'foodie-hub' });
});

// GET /api/foods - Retrieve all foods with optional category & search query filters
app.get('/api/foods', (req, res) => {
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';

  let filtered = FOODS;

  if (category && category.toLowerCase() !== 'all') {
    filtered = filtered.filter(
      (item) => item.category.toLowerCase() === category.toLowerCase()
    );
  }

  if (search) {
    filtered = filtered.filter(
      (item) =>
        item.name.toLowerCase().includes(search) ||
        item.description.toLowerCase().includes(search) ||
        item.category.toLowerCase().includes(search)
    );
  }

  res.json({
    success: true,
    count: filtered.length,
    foods: filtered,
  });
});

// GET /api/foods/:id - Retrieve a single food item by ID
app.get('/api/foods/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid food ID provided.',
    });
  }

  const food = FOODS.find((item) => item.id === id);
  if (!food) {
    return res.status(404).json({
      success: false,
      error: 'Food item not found.',
    });
  }

  return res.json({
    success: true,
    food,
  });
});

// GET /api/orders - Retrieve all stored orders (newest first)
app.get('/api/orders', async (_req, res, next) => {
  try {
    const orders = await withOrderLock(() => readOrders());
    const sorted = [...orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.json({
      success: true,
      count: sorted.length,
      orders: sorted,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/orders - Validate input, verify food IDs, compute totals on server, and save order
app.post('/api/orders', async (req, res, next) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object') {
      return res.status(400).json({
        success: false,
        error: 'Invalid request payload.',
      });
    }

    const customer = body.customer && typeof body.customer === 'object' ? body.customer : {};
    const fullName = typeof customer.fullName === 'string' ? customer.fullName.trim() : '';
    const rawPhone = typeof customer.phone === 'string' ? customer.phone.trim() : '';
    const address = typeof customer.address === 'string' ? customer.address.trim() : '';
    const paymentMethod = typeof body.paymentMethod === 'string' ? body.paymentMethod.trim() : 'COD';
    const rawItems = Array.isArray(body.items) ? body.items : [];

    // Customer validation
    if (fullName.length < 2 || fullName.length > 80) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid full name (at least 2 characters).',
      });
    }

    const cleanPhone = normalizePhone(rawPhone);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid 10-digit Indian mobile number (starting with 6–9).',
      });
    }

    if (address.length < 10 || address.length > 300) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a complete delivery address (at least 10 characters).',
      });
    }

    if (paymentMethod !== 'COD') {
      return res.status(400).json({
        success: false,
        error: 'Only Cash on Delivery (COD) is currently supported.',
      });
    }

    if (rawItems.length === 0 || rawItems.length > 50) {
      return res.status(400).json({
        success: false,
        error: 'Your cart is empty. Please add at least one food item to place an order.',
      });
    }

    // Aggregate quantities by food ID and validate against authoritative catalog
    const quantityById = new Map();
    for (const entry of rawItems) {
      if (!entry || typeof entry !== 'object') {
        return res.status(400).json({
          success: false,
          error: 'Invalid cart item format.',
        });
      }
      const foodId = Number(entry.id);
      const quantity = Number(entry.quantity);

      if (!Number.isInteger(foodId) || foodId <= 0) {
        return res.status(400).json({
          success: false,
          error: 'Invalid food item ID in cart.',
        });
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        return res.status(400).json({
          success: false,
          error: 'Item quantity must be a whole number between 1 and 50.',
        });
      }

      quantityById.set(foodId, (quantityById.get(foodId) || 0) + quantity);
    }

    // Build authoritative order line items using server prices ONLY
    const orderItems = [];
    let subtotal = 0;

    for (const [foodId, quantity] of quantityById.entries()) {
      if (quantity > 50) {
        return res.status(400).json({
          success: false,
          error: 'Maximum quantity per dish is 50.',
        });
      }

      const food = FOODS.find((f) => f.id === foodId);
      if (!food) {
        return res.status(400).json({
          success: false,
          error: `Food item #${foodId} does not exist in our menu.`,
        });
      }
      if (!food.available) {
        return res.status(400).json({
          success: false,
          error: `"${food.name}" is currently unavailable. Please remove it from your cart.`,
        });
      }

      const lineTotal = food.price * quantity;
      subtotal += lineTotal;
      orderItems.push({
        id: food.id,
        name: food.name,
        category: food.category,
        unitPrice: food.price,
        quantity,
        lineTotal,
      });
    }

    const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
    const total = subtotal + deliveryFee;

    const newOrder = {
      orderId: generateOrderId(),
      customer: {
        fullName,
        phone: cleanPhone,
        address,
      },
      items: orderItems,
      subtotal,
      deliveryFee,
      total,
      paymentMethod: 'Cash on Delivery',
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
    };

    await withOrderLock(async () => {
      const orders = await readOrders();
      orders.push(newOrder);
      await writeOrders(orders);
    });

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully!',
      order: newOrder,
    });
  } catch (err) {
    next(err);
  }
});

// Unknown API routes return JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({
    success: false,
    error: 'API endpoint not found.',
  });
});

// Return 404 for missing static assets instead of serving index.html
app.use(['/images', '/css', '/js', '/favicon.ico'], (_req, res) => {
  res.status(404).send('Asset not found');
});

// Serve index.html for root and fallback routes
app.get('*', (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// Global error handler
app.use((err, _req, res, _next) => {
  if (err && (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400))) {
    return res.status(400).json({
      success: false,
      error: 'Invalid JSON request body.',
    });
  }
  console.error('Server Error:', err.message);
  return res.status(500).json({
    success: false,
    error: 'An unexpected server error occurred. Please try again.',
  });
});

ensureOrdersFile()
  .then(() => {
    app.listen(PORT, HOST, () => {
      console.log(`Foodie Hub server running at http://${HOST}:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize data storage:', err);
    process.exit(1);
  });

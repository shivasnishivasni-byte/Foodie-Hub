/* =========================================================
   FOODIE HUB - Frontend JavaScript (HTML5 + CSS3 + Vanilla JS)
   ========================================================= */

(() => {
  'use strict';

  const CART_STORAGE_KEY = 'foodie_hub_cart_v1';
  const DELIVERY_FEE = 40;
  const FREE_DELIVERY_THRESHOLD = 499;
  const FALLBACK_IMAGE = '/images/fallback-dish.svg';

  const state = {
    foods: [],
    activeCategory: 'All',
    searchQuery: '',
    cart: [],
    toastTimer: null,
  };

  // DOM References
  const el = {
    headerCartCount: document.getElementById('headerCartCount'),
    openCartBtn: document.getElementById('openCartBtn'),
    closeCartBtn: document.getElementById('closeCartBtn'),
    cartDrawer: document.getElementById('cartDrawer'),
    cartItemsContainer: document.getElementById('cartItemsContainer'),
    cartDrawerFooter: document.getElementById('cartDrawerFooter'),
    drawerItemCountText: document.getElementById('drawerItemCountText'),
    cartSubtotal: document.getElementById('cartSubtotal'),
    cartDeliveryFee: document.getElementById('cartDeliveryFee'),
    deliveryHintText: document.getElementById('deliveryHintText'),
    cartTotal: document.getElementById('cartTotal'),
    proceedToCheckoutBtn: document.getElementById('proceedToCheckoutBtn'),
    clearCartBtn: document.getElementById('clearCartBtn'),

    mobileMenuBtn: document.getElementById('mobileMenuBtn'),
    mobileNav: document.getElementById('mobileNav'),

    featuredGrid: document.getElementById('featuredGrid'),
    menuGrid: document.getElementById('menuGrid'),
    menuStatusLine: document.getElementById('menuStatusLine'),
    menuEmptyState: document.getElementById('menuEmptyState'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    categoryFilterBar: document.getElementById('categoryFilterBar'),
    categoriesGrid: document.getElementById('categoriesGrid'),

    overlayBackdrop: document.getElementById('overlayBackdrop'),
    checkoutModal: document.getElementById('checkoutModal'),
    closeCheckoutBtn: document.getElementById('closeCheckoutBtn'),
    checkoutFormView: document.getElementById('checkoutFormView'),
    orderConfirmationView: document.getElementById('orderConfirmationView'),
    checkoutForm: document.getElementById('checkoutForm'),
    checkoutErrorBanner: document.getElementById('checkoutErrorBanner'),
    customerName: document.getElementById('customerName'),
    customerPhone: document.getElementById('customerPhone'),
    customerAddress: document.getElementById('customerAddress'),
    nameError: document.getElementById('nameError'),
    phoneError: document.getElementById('phoneError'),
    addressError: document.getElementById('addressError'),
    placeOrderBtn: document.getElementById('placeOrderBtn'),

    checkoutItemsList: document.getElementById('checkoutItemsList'),
    checkoutSubtotal: document.getElementById('checkoutSubtotal'),
    checkoutDeliveryFee: document.getElementById('checkoutDeliveryFee'),
    checkoutTotal: document.getElementById('checkoutTotal'),

    confirmedOrderId: document.getElementById('confirmedOrderId'),
    confirmedCustomerName: document.getElementById('confirmedCustomerName'),
    confirmedPhone: document.getElementById('confirmedPhone'),
    confirmedAddress: document.getElementById('confirmedAddress'),
    confirmedPayment: document.getElementById('confirmedPayment'),
    confirmedItemsList: document.getElementById('confirmedItemsList'),
    confirmedTotal: document.getElementById('confirmedTotal'),
    continueOrderingBtn: document.getElementById('continueOrderingBtn'),
    viewOrdersAfterCheckoutBtn: document.getElementById('viewOrdersAfterCheckoutBtn'),

    recentOrdersList: document.getElementById('recentOrdersList'),
    refreshOrdersBtn: document.getElementById('refreshOrdersBtn'),

    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toastMessage'),
    toastViewCartBtn: document.getElementById('toastViewCartBtn'),
  };

  /* ---------------------------------------------------------
     Currency & Formatting Helpers
     --------------------------------------------------------- */
  function formatINR(amount) {
    return `₹${Number(amount).toLocaleString('en-IN')}`;
  }

  function formatDateTime(isoString) {
    try {
      return new Date(isoString).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    } catch {
      return isoString;
    }
  }

  function normalizePhoneInput(raw) {
    let digits = String(raw || '').replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91')) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    return digits;
  }

  /* ---------------------------------------------------------
     LocalStorage Cart Management
     --------------------------------------------------------- */
  function loadCart() {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (item) =>
            item &&
            Number.isInteger(Number(item.id)) &&
            Number(item.id) > 0 &&
            Number.isInteger(Number(item.quantity)) &&
            Number(item.quantity) > 0
        )
        .map((item) => ({
          id: Number(item.id),
          name: typeof item.name === 'string' ? item.name : 'Dish',
          price: Number(item.price) || 0,
          image: typeof item.image === 'string' ? item.image : FALLBACK_IMAGE,
          quantity: Math.min(Math.max(1, Number(item.quantity)), 50),
        }));
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }

  function getCartTotals() {
    let itemCount = 0;
    let subtotal = 0;

    state.cart.forEach((cartItem) => {
      const food = state.foods.find((f) => f.id === cartItem.id);
      const unitPrice = food ? food.price : Number(cartItem.price) || 0;
      itemCount += cartItem.quantity;
      subtotal += unitPrice * cartItem.quantity;
    });

    const deliveryFee =
      subtotal === 0 ? 0 : subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
    const total = subtotal + deliveryFee;

    return { itemCount, subtotal, deliveryFee, total };
  }

  function addToCart(foodId) {
    const food = state.foods.find((item) => item.id === foodId);
    if (!food || !food.available) return;

    const existing = state.cart.find((item) => item.id === foodId);
    if (existing) {
      if (existing.quantity < 50) {
        existing.quantity += 1;
      }
    } else {
      state.cart.push({
        id: food.id,
        name: food.name,
        price: food.price,
        image: food.image,
        quantity: 1,
      });
    }

    saveCart();
    renderCart();
    renderMenuViews();
    showToast(`Added "${food.name}" to cart`);
  }

  function updateCartQuantity(foodId, delta) {
    const index = state.cart.findIndex((item) => item.id === foodId);
    if (index === -1) return;

    const nextQty = state.cart[index].quantity + delta;
    if (nextQty <= 0) {
      state.cart.splice(index, 1);
    } else if (nextQty <= 50) {
      state.cart[index].quantity = nextQty;
    }

    saveCart();
    renderCart();
    renderMenuViews();
  }

  function removeFromCart(foodId) {
    state.cart = state.cart.filter((item) => item.id !== foodId);
    saveCart();
    renderCart();
    renderMenuViews();
  }

  function clearCart() {
    state.cart = [];
    saveCart();
    renderCart();
    renderMenuViews();
  }

  /* ---------------------------------------------------------
     API Data Fetching
     --------------------------------------------------------- */
  async function fetchFoods() {
    try {
      const response = await fetch('/api/foods');
      if (!response.ok) {
        throw new Error('Could not load menu items.');
      }
      const data = await response.json();
      state.foods = Array.isArray(data.foods) ? data.foods : [];
      syncCartWithCatalog();
      renderMenuViews();
      renderCart();
    } catch (err) {
      el.menuStatusLine.textContent = 'Unable to load menu right now. Please refresh the page.';
      console.error(err);
    }
  }

  function syncCartWithCatalog() {
    if (state.foods.length === 0) return;
    state.cart = state.cart
      .map((cartItem) => {
        const food = state.foods.find((f) => f.id === cartItem.id);
        if (!food || !food.available) return null;
        return {
          id: food.id,
          name: food.name,
          price: food.price,
          image: food.image,
          quantity: Math.min(Math.max(1, Number(cartItem.quantity)), 50),
        };
      })
      .filter(Boolean);
    saveCart();
  }

  async function fetchRecentOrders() {
    if (!el.recentOrdersList) return;
    try {
      const response = await fetch('/api/orders');
      if (!response.ok) {
        throw new Error('Could not fetch orders.');
      }
      const data = await response.json();
      renderRecentOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch {
      el.recentOrdersList.textContent = '';
      const msg = document.createElement('p');
      msg.className = 'muted-note';
      msg.textContent = 'Could not load recent orders.';
      el.recentOrdersList.appendChild(msg);
    }
  }

  /* ---------------------------------------------------------
     Safe DOM Rendering
     --------------------------------------------------------- */
  function createFoodCard(food) {
    const card = document.createElement('article');
    card.className = 'food-card';

    // Media wrapper
    const media = document.createElement('div');
    media.className = 'food-card-media';

    const img = document.createElement('img');
    img.src = food.image || FALLBACK_IMAGE;
    img.alt = food.name;
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => {
      if (!img.src.endsWith(FALLBACK_IMAGE)) {
        img.src = FALLBACK_IMAGE;
      }
    });

    media.appendChild(img);
    card.appendChild(media);

    // Card body
    const body = document.createElement('div');
    body.className = 'food-card-body';

    const metaLine = document.createElement('div');
    metaLine.className = 'food-meta-line';

    const catText = document.createElement('span');
    catText.className = 'food-category-text';
    catText.textContent = `${food.category} · ${food.veg ? 'Veg' : 'Non-Veg'} · ${food.prepTime}`;

    const rating = document.createElement('span');
    rating.className = 'food-rating tabular-nums';
    rating.textContent = `★ ${food.rating.toFixed(1)}`;

    metaLine.append(catText, rating);

    const title = document.createElement('h3');
    title.className = 'food-title';
    title.textContent = food.name;

    const desc = document.createElement('p');
    desc.className = 'food-description';
    desc.textContent = food.description;

    const availability = document.createElement('div');
    availability.className = `food-availability ${
      food.available ? 'status-available' : 'status-unavailable'
    }`;
    availability.textContent = food.available ? 'Available for delivery' : 'Currently Unavailable';

    const footer = document.createElement('div');
    footer.className = 'food-card-footer';

    const price = document.createElement('span');
    price.className = 'food-price tabular-nums';
    price.textContent = formatINR(food.price);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-primary add-to-cart-btn';
    const cartEntry = state.cart.find((item) => item.id === food.id);

    if (!food.available) {
      btn.disabled = true;
      btn.textContent = 'Unavailable';
    } else if (cartEntry) {
      btn.textContent = `Add More (${cartEntry.quantity})`;
      btn.addEventListener('click', () => addToCart(food.id));
    } else {
      btn.textContent = 'Add to Cart';
      btn.addEventListener('click', () => addToCart(food.id));
    }

    footer.append(price, btn);
    body.append(metaLine, title, desc, availability, footer);
    card.appendChild(body);

    return card;
  }

  function renderMenuViews() {
    // 1. Featured & Best-Selling Grid (top 6 featured/bestsellers)
    el.featuredGrid.textContent = '';
    const featuredItems = state.foods.filter((item) => item.featured).slice(0, 6);
    featuredItems.forEach((item) => {
      el.featuredGrid.appendChild(createFoodCard(item));
    });

    // 2. Filtered Full Menu Grid
    const query = state.searchQuery.trim().toLowerCase();
    const filtered = state.foods.filter((item) => {
      const matchesCategory =
        state.activeCategory === 'All' ||
        item.category.toLowerCase() === state.activeCategory.toLowerCase();
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });

    el.menuGrid.textContent = '';
    filtered.forEach((item) => {
      el.menuGrid.appendChild(createFoodCard(item));
    });

    const dishWord = filtered.length === 1 ? 'dish' : 'dishes';
    const catSuffix = state.activeCategory === 'All' ? 'across all categories' : `in ${state.activeCategory}`;
    const searchSuffix = query ? ` matching "${state.searchQuery.trim()}"` : '';
    el.menuStatusLine.textContent = `Showing ${filtered.length} ${dishWord} ${catSuffix}${searchSuffix}`;

    el.menuEmptyState.hidden = filtered.length > 0;
    el.menuGrid.hidden = filtered.length === 0;
  }

  function renderCart() {
    const { itemCount, subtotal, deliveryFee, total } = getCartTotals();

    el.headerCartCount.textContent = String(itemCount);
    el.drawerItemCountText.textContent = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;

    el.cartItemsContainer.textContent = '';

    if (state.cart.length === 0) {
      el.cartDrawerFooter.hidden = true;

      const emptyBox = document.createElement('div');
      emptyBox.className = 'cart-empty';

      const heading = document.createElement('h3');
      heading.textContent = 'Your cart is empty';

      const copy = document.createElement('p');
      copy.textContent = 'Add delicious pizzas, biryani, or desserts from our menu to get started.';

      const browseBtn = document.createElement('a');
      browseBtn.href = '#menu';
      browseBtn.className = 'btn btn-primary';
      browseBtn.textContent = 'Browse Menu';
      browseBtn.addEventListener('click', closeCartDrawer);

      emptyBox.append(heading, copy, browseBtn);
      el.cartItemsContainer.appendChild(emptyBox);
      return;
    }

    el.cartDrawerFooter.hidden = false;

    state.cart.forEach((cartItem) => {
      const food = state.foods.find((f) => f.id === cartItem.id);
      const unitPrice = food ? food.price : cartItem.price;
      const lineTotal = unitPrice * cartItem.quantity;

      const row = document.createElement('div');
      row.className = 'cart-item';

      const img = document.createElement('img');
      img.className = 'cart-item-img';
      img.src = (food && food.image) || cartItem.image || FALLBACK_IMAGE;
      img.alt = cartItem.name;
      img.referrerPolicy = 'no-referrer';
      img.addEventListener('error', () => {
        if (!img.src.endsWith(FALLBACK_IMAGE)) img.src = FALLBACK_IMAGE;
      });

      const details = document.createElement('div');

      const top = document.createElement('div');
      top.className = 'cart-item-top';

      const name = document.createElement('span');
      name.className = 'cart-item-name';
      name.textContent = (food && food.name) || cartItem.name;

      const lineTotalEl = document.createElement('strong');
      lineTotalEl.className = 'tabular-nums';
      lineTotalEl.textContent = formatINR(lineTotal);

      top.append(name, lineTotalEl);

      const unitPriceEl = document.createElement('div');
      unitPriceEl.className = 'cart-item-price tabular-nums';
      unitPriceEl.textContent = `${formatINR(unitPrice)} each`;

      const controls = document.createElement('div');
      controls.className = 'cart-item-controls';

      const stepper = document.createElement('div');
      stepper.className = 'qty-stepper';

      const decBtn = document.createElement('button');
      decBtn.type = 'button';
      decBtn.className = 'qty-btn';
      decBtn.setAttribute('aria-label', `Decrease quantity of ${cartItem.name}`);
      decBtn.textContent = '−';
      decBtn.addEventListener('click', () => updateCartQuantity(cartItem.id, -1));

      const qtyVal = document.createElement('span');
      qtyVal.className = 'qty-value tabular-nums';
      qtyVal.textContent = String(cartItem.quantity);

      const incBtn = document.createElement('button');
      incBtn.type = 'button';
      incBtn.className = 'qty-btn';
      incBtn.setAttribute('aria-label', `Increase quantity of ${cartItem.name}`);
      incBtn.textContent = '+';
      incBtn.addEventListener('click', () => updateCartQuantity(cartItem.id, 1));

      stepper.append(decBtn, qtyVal, incBtn);

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'remove-item-btn';
      removeBtn.textContent = 'Remove';
      removeBtn.addEventListener('click', () => removeFromCart(cartItem.id));

      controls.append(stepper, removeBtn);
      details.append(top, unitPriceEl, controls);
      row.append(img, details);
      el.cartItemsContainer.appendChild(row);
    });

    el.cartSubtotal.textContent = formatINR(subtotal);
    el.cartDeliveryFee.textContent = deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee);
    el.cartTotal.textContent = formatINR(total);

    if (subtotal >= FREE_DELIVERY_THRESHOLD) {
      el.deliveryHintText.textContent = 'Free delivery unlocked on your order.';
    } else {
      const remaining = FREE_DELIVERY_THRESHOLD - subtotal;
      el.deliveryHintText.textContent = `Add ${formatINR(remaining)} more for free delivery.`;
    }
  }

  function renderRecentOrders(orders) {
    el.recentOrdersList.textContent = '';

    if (orders.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'muted-note';
      empty.textContent = 'No orders placed yet. Add dishes to your cart and place your first order!';
      el.recentOrdersList.appendChild(empty);
      return;
    }

    orders.slice(0, 6).forEach((order) => {
      const card = document.createElement('div');
      card.className = 'recent-order-item';

      const top = document.createElement('div');
      top.className = 'recent-order-top';

      const idSpan = document.createElement('span');
      idSpan.className = 'tabular-nums';
      idSpan.textContent = `${order.orderId} · ${order.customer?.fullName || 'Guest'}`;

      const totalSpan = document.createElement('span');
      totalSpan.className = 'tabular-nums';
      totalSpan.textContent = formatINR(order.total);

      top.append(idSpan, totalSpan);

      const meta = document.createElement('div');
      meta.className = 'recent-order-meta';
      const itemSummary = Array.isArray(order.items)
        ? order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')
        : '';
      meta.textContent = `${order.status} · ${order.paymentMethod} · ${formatDateTime(
        order.createdAt
      )} — ${itemSummary}`;

      card.append(top, meta);
      el.recentOrdersList.appendChild(card);
    });
  }

  /* ---------------------------------------------------------
     Drawer, Modal & Toast Controls
     --------------------------------------------------------- */
  function openCartDrawer() {
    el.cartDrawer.hidden = false;
    el.overlayBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeCartDrawer() {
    el.cartDrawer.hidden = true;
    if (el.checkoutModal.hidden) {
      el.overlayBackdrop.hidden = true;
      document.body.style.overflow = '';
    }
  }

  function openCheckoutModal() {
    if (state.cart.length === 0) {
      showToast('Your cart is empty. Add items before checking out.');
      return;
    }

    closeCartDrawer();
    clearFormErrors();
    el.checkoutFormView.hidden = false;
    el.orderConfirmationView.hidden = true;
    populateCheckoutSummary();

    el.checkoutModal.hidden = false;
    el.overlayBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    el.customerName.focus();
  }

  function closeCheckoutModal() {
    el.checkoutModal.hidden = true;
    if (el.cartDrawer.hidden) {
      el.overlayBackdrop.hidden = true;
      document.body.style.overflow = '';
    }
  }

  function populateCheckoutSummary() {
    const { subtotal, deliveryFee, total } = getCartTotals();
    el.checkoutItemsList.textContent = '';

    state.cart.forEach((item) => {
      const food = state.foods.find((f) => f.id === item.id);
      const unitPrice = food ? food.price : item.price;
      const li = document.createElement('li');
      li.className = 'checkout-summary-item';

      const left = document.createElement('span');
      left.textContent = `${item.quantity} × ${item.name} (${formatINR(unitPrice)})`;

      const right = document.createElement('strong');
      right.className = 'tabular-nums';
      right.textContent = formatINR(unitPrice * item.quantity);

      li.append(left, right);
      el.checkoutItemsList.appendChild(li);
    });

    el.checkoutSubtotal.textContent = formatINR(subtotal);
    el.checkoutDeliveryFee.textContent = deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee);
    el.checkoutTotal.textContent = formatINR(total);
  }

  function showToast(message) {
    el.toastMessage.textContent = message;
    el.toast.hidden = false;
    if (state.toastTimer) {
      clearTimeout(state.toastTimer);
    }
    state.toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 3200);
  }

  /* ---------------------------------------------------------
     Checkout Validation & Order Submission
     --------------------------------------------------------- */
  function clearFormErrors() {
    el.checkoutErrorBanner.hidden = true;
    el.checkoutErrorBanner.textContent = '';
    el.nameError.textContent = '';
    el.phoneError.textContent = '';
    el.addressError.textContent = '';
  }

  function validateCheckoutForm() {
    clearFormErrors();
    let firstInvalidField = null;

    const fullName = el.customerName.value.trim();
    const phoneDigits = normalizePhoneInput(el.customerPhone.value);
    const address = el.customerAddress.value.trim();

    if (state.cart.length === 0) {
      el.checkoutErrorBanner.textContent = 'Your cart is empty. Please add food items first.';
      el.checkoutErrorBanner.hidden = false;
      return false;
    }

    if (fullName.length < 2) {
      el.nameError.textContent = 'Please enter your full name (at least 2 characters).';
      firstInvalidField = firstInvalidField || el.customerName;
    }

    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      el.phoneError.textContent = 'Enter a valid 10-digit Indian mobile number (starts with 6–9).';
      firstInvalidField = firstInvalidField || el.customerPhone;
    }

    if (address.length < 10) {
      el.addressError.textContent = 'Please enter a complete delivery address (at least 10 characters).';
      firstInvalidField = firstInvalidField || el.customerAddress;
    }

    if (firstInvalidField) {
      firstInvalidField.focus();
      return false;
    }

    return true;
  }

  async function handleCheckoutSubmit(event) {
    event.preventDefault();
    if (!validateCheckoutForm()) return;

    const payload = {
      customer: {
        fullName: el.customerName.value.trim(),
        phone: normalizePhoneInput(el.customerPhone.value),
        address: el.customerAddress.value.trim(),
      },
      items: state.cart.map((item) => ({
        id: item.id,
        quantity: item.quantity,
      })),
      paymentMethod: 'COD',
    };

    el.placeOrderBtn.disabled = true;
    el.placeOrderBtn.textContent = 'Placing Order...';

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      let data = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Could not place your order. Please try again.');
      }

      const order = data.order;
      renderOrderConfirmation(order);
      clearCart();
      el.checkoutForm.reset();
      fetchRecentOrders();
    } catch (err) {
      el.checkoutErrorBanner.textContent = err.message;
      el.checkoutErrorBanner.hidden = false;
    } finally {
      el.placeOrderBtn.disabled = false;
      el.placeOrderBtn.textContent = 'Place Order';
    }
  }

  function renderOrderConfirmation(order) {
    el.checkoutFormView.hidden = true;
    el.orderConfirmationView.hidden = false;

    el.confirmedOrderId.textContent = order.orderId;
    el.confirmedCustomerName.textContent = order.customer.fullName;
    el.confirmedPhone.textContent = order.customer.phone;
    el.confirmedAddress.textContent = order.customer.address;
    el.confirmedPayment.textContent = order.paymentMethod;
    el.confirmedTotal.textContent = formatINR(order.total);

    el.confirmedItemsList.textContent = '';
    order.items.forEach((item) => {
      const li = document.createElement('li');
      const left = document.createElement('span');
      left.textContent = `${item.quantity} × ${item.name}`;
      const right = document.createElement('strong');
      right.className = 'tabular-nums';
      right.textContent = formatINR(item.lineTotal);
      li.append(left, right);
      el.confirmedItemsList.appendChild(li);
    });

    if (order.deliveryFee > 0) {
      const feeLi = document.createElement('li');
      const feeLeft = document.createElement('span');
      feeLeft.textContent = 'Delivery Fee';
      const feeRight = document.createElement('span');
      feeRight.className = 'tabular-nums';
      feeRight.textContent = formatINR(order.deliveryFee);
      feeLi.append(feeLeft, feeRight);
      el.confirmedItemsList.appendChild(feeLi);
    }
  }

  /* ---------------------------------------------------------
     Filter & Search Handlers
     --------------------------------------------------------- */
  function setActiveCategory(categoryName) {
    state.activeCategory = categoryName;

    const tabs = el.categoryFilterBar.querySelectorAll('.filter-tab');
    tabs.forEach((tab) => {
      const isMatch = tab.dataset.filter === categoryName;
      tab.classList.toggle('active', isMatch);
      tab.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });

    renderMenuViews();
  }

  function handleSearchInput() {
    state.searchQuery = el.searchInput.value;
    el.clearSearchBtn.hidden = state.searchQuery.trim().length === 0;
    renderMenuViews();
  }

  /* ---------------------------------------------------------
     Event Listeners Initialization
     --------------------------------------------------------- */
  function bindEvents() {
    // Cart drawer
    el.openCartBtn.addEventListener('click', openCartDrawer);
    el.closeCartBtn.addEventListener('click', closeCartDrawer);
    el.clearCartBtn.addEventListener('click', clearCart);
    el.proceedToCheckoutBtn.addEventListener('click', openCheckoutModal);

    // Toast action
    el.toastViewCartBtn.addEventListener('click', () => {
      el.toast.hidden = true;
      openCartDrawer();
    });

    // Checkout modal
    el.closeCheckoutBtn.addEventListener('click', closeCheckoutModal);
    el.checkoutForm.addEventListener('submit', handleCheckoutSubmit);
    el.continueOrderingBtn.addEventListener('click', closeCheckoutModal);
    el.viewOrdersAfterCheckoutBtn.addEventListener('click', closeCheckoutModal);

    // Backdrop & Escape key
    el.overlayBackdrop.addEventListener('click', () => {
      closeCartDrawer();
      closeCheckoutModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeCartDrawer();
        closeCheckoutModal();
      }
    });

    // Mobile nav toggle
    el.mobileMenuBtn.addEventListener('click', () => {
      const nextHidden = !el.mobileNav.hidden;
      el.mobileNav.hidden = nextHidden;
      el.mobileMenuBtn.setAttribute('aria-expanded', nextHidden ? 'false' : 'true');
    });

    el.mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        el.mobileNav.hidden = true;
        el.mobileMenuBtn.setAttribute('aria-expanded', 'false');
      });
    });

    // Category filter tabs
    el.categoryFilterBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-tab');
      if (!btn) return;
      setActiveCategory(btn.dataset.filter || 'All');
    });

    // Clear inline errors as user types
    el.customerName.addEventListener('input', () => {
      el.nameError.textContent = '';
    });
    el.customerPhone.addEventListener('input', () => {
      el.phoneError.textContent = '';
    });
    el.customerAddress.addEventListener('input', () => {
      el.addressError.textContent = '';
    });

    // Popular category cards scroll & filter
    el.categoriesGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.category-card');
      if (!card) return;
      const category = card.dataset.category || 'All';
      el.searchInput.value = '';
      state.searchQuery = '';
      el.clearSearchBtn.hidden = true;
      setActiveCategory(category);
      document.getElementById('menu').scrollIntoView({ behavior: 'smooth' });
    });

    // Search & Reset
    el.searchInput.addEventListener('input', handleSearchInput);
    el.clearSearchBtn.addEventListener('click', () => {
      el.searchInput.value = '';
      handleSearchInput();
      el.searchInput.focus();
    });

    el.resetFiltersBtn.addEventListener('click', () => {
      el.searchInput.value = '';
      state.searchQuery = '';
      el.clearSearchBtn.hidden = true;
      setActiveCategory('All');
    });

    // Refresh recent orders
    el.refreshOrdersBtn.addEventListener('click', fetchRecentOrders);
  }

  function attachStaticImageFallbacks() {
    document.querySelectorAll('img').forEach((img) => {
      img.addEventListener('error', () => {
        if (!img.dataset.fallbackApplied) {
          img.dataset.fallbackApplied = 'true';
          img.src = FALLBACK_IMAGE;
        }
      });
    });
  }

  /* ---------------------------------------------------------
     Boot Application
     --------------------------------------------------------- */
  function init() {
    state.cart = loadCart();
    attachStaticImageFallbacks();
    bindEvents();
    renderCart();
    fetchFoods();
    fetchRecentOrders();
  }

  document.addEventListener('DOMContentLoaded', init);
})();

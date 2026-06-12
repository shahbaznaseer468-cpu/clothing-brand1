// Threadline demo store — catalog rendering, filtering, search, and cart.
(function () {
  "use strict";

  const STORAGE_KEY = "threadline-cart";

  const grid = document.getElementById("product-grid");
  const filtersEl = document.getElementById("category-filters");
  const searchInput = document.getElementById("search-input");
  const emptyState = document.getElementById("empty-state");

  const cartDrawer = document.getElementById("cart-drawer");
  const cartOverlay = document.getElementById("cart-overlay");
  const cartItemsEl = document.getElementById("cart-items");
  const cartTotalEl = document.getElementById("cart-total");
  const cartCountEl = document.getElementById("cart-count");

  let activeCategory = "All";
  let searchTerm = "";
  let cart = loadCart();

  // ---------- Cart persistence ----------
  function loadCart() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch (e) {
      return {};
    }
  }

  function saveCart() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  }

  // ---------- Helpers ----------
  function formatPrice(value) {
    return "$" + value.toFixed(2);
  }

  function cartEntries() {
    return Object.entries(cart).map(([id, qty]) => ({
      product: PRODUCTS.find((p) => p.id === Number(id)),
      qty,
    })).filter((e) => e.product);
  }

  // ---------- Catalog ----------
  function renderFilters() {
    const categories = ["All", ...new Set(PRODUCTS.map((p) => p.category))];
    filtersEl.innerHTML = "";
    categories.forEach((cat) => {
      const btn = document.createElement("button");
      btn.textContent = cat;
      btn.className = "filter-btn" + (cat === activeCategory ? " active" : "");
      btn.addEventListener("click", () => {
        activeCategory = cat;
        renderFilters();
        renderProducts();
      });
      filtersEl.appendChild(btn);
    });
  }

  function visibleProducts() {
    const term = searchTerm.trim().toLowerCase();
    return PRODUCTS.filter((p) => {
      const inCategory = activeCategory === "All" || p.category === activeCategory;
      const matches = !term ||
        p.name.toLowerCase().includes(term) ||
        p.description.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term);
      return inCategory && matches;
    });
  }

  function renderProducts() {
    const products = visibleProducts();
    grid.innerHTML = "";
    emptyState.hidden = products.length > 0;

    products.forEach((p) => {
      const card = document.createElement("article");
      card.className = "product-card";
      card.innerHTML =
        '<div class="product-image" style="background:' + p.color + '">' +
          '<span class="product-emoji" aria-hidden="true">' + p.emoji + "</span>" +
        "</div>" +
        '<div class="product-body">' +
          '<span class="product-category">' + p.category + "</span>" +
          '<h3 class="product-name">' + p.name + "</h3>" +
          '<p class="product-desc">' + p.description + "</p>" +
          '<div class="product-footer">' +
            '<span class="product-price">' + formatPrice(p.price) + "</span>" +
            '<button class="btn-primary add-btn" data-id="' + p.id + '">Add to Cart</button>' +
          "</div>" +
        "</div>";
      grid.appendChild(card);
    });
  }

  // ---------- Cart ----------
  function addToCart(id) {
    cart[id] = (cart[id] || 0) + 1;
    saveCart();
    renderCart();
  }

  function setQty(id, qty) {
    if (qty <= 0) {
      delete cart[id];
    } else {
      cart[id] = qty;
    }
    saveCart();
    renderCart();
  }

  function renderCart() {
    const entries = cartEntries();
    const count = entries.reduce((sum, e) => sum + e.qty, 0);
    const total = entries.reduce((sum, e) => sum + e.qty * e.product.price, 0);

    cartCountEl.textContent = String(count);
    cartTotalEl.textContent = formatPrice(total);
    cartItemsEl.innerHTML = "";

    if (entries.length === 0) {
      cartItemsEl.innerHTML = '<p class="cart-empty">Your cart is empty.</p>';
      return;
    }

    entries.forEach(({ product, qty }) => {
      const row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML =
        '<div class="cart-item-thumb" style="background:' + product.color + '">' + product.emoji + "</div>" +
        '<div class="cart-item-info">' +
          '<span class="cart-item-name">' + product.name + "</span>" +
          '<span class="cart-item-price">' + formatPrice(product.price) + "</span>" +
        "</div>" +
        '<div class="cart-item-controls">' +
          '<button class="qty-btn" data-id="' + product.id + '" data-action="dec" aria-label="Decrease quantity">−</button>' +
          '<span class="qty">' + qty + "</span>" +
          '<button class="qty-btn" data-id="' + product.id + '" data-action="inc" aria-label="Increase quantity">+</button>' +
          '<button class="remove-btn" data-id="' + product.id + '" data-action="remove" aria-label="Remove item">🗑</button>' +
        "</div>";
      cartItemsEl.appendChild(row);
    });
  }

  function openCart() {
    cartDrawer.hidden = false;
    cartOverlay.hidden = false;
    document.body.classList.add("cart-open");
  }

  function closeCart() {
    cartDrawer.hidden = true;
    cartOverlay.hidden = true;
    document.body.classList.remove("cart-open");
  }

  // ---------- Events ----------
  grid.addEventListener("click", (e) => {
    const btn = e.target.closest(".add-btn");
    if (!btn) return;
    addToCart(Number(btn.dataset.id));
    btn.textContent = "Added ✓";
    setTimeout(() => { btn.textContent = "Add to Cart"; }, 800);
  });

  cartItemsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-id]");
    if (!btn) return;
    const id = Number(btn.dataset.id);
    const current = cart[id] || 0;
    if (btn.dataset.action === "inc") setQty(id, current + 1);
    if (btn.dataset.action === "dec") setQty(id, current - 1);
    if (btn.dataset.action === "remove") setQty(id, 0);
  });

  searchInput.addEventListener("input", (e) => {
    searchTerm = e.target.value;
    renderProducts();
  });

  document.getElementById("cart-toggle").addEventListener("click", openCart);
  document.getElementById("cart-close").addEventListener("click", closeCart);
  cartOverlay.addEventListener("click", closeCart);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeCart();
  });

  document.getElementById("checkout-btn").addEventListener("click", () => {
    if (cartEntries().length === 0) {
      alert("Your cart is empty — add something first!");
      return;
    }
    alert("Thanks for shopping at Threadline! (This is a demo — no order was placed.)");
    cart = {};
    saveCart();
    renderCart();
    closeCart();
  });

  // ---------- Init ----------
  renderFilters();
  renderProducts();
  renderCart();
})();

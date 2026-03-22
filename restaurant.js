/**
 * ================================================================
 * BITEQ — Multi-Restaurant QR Ordering System
 * restaurant.js — Menu Page Logic
 * ================================================================
 */

"use strict";

/* ================================================================
   ESCAPE UTILITY — defined here so it is available to all functions
   ================================================================ */

function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/* ================================================================
   CONSTANTS
   ================================================================ */

const TAX_RATE = 0.05; // 5%

const FOOD_EMOJIS = [
  "🍕","🍔","🌮","🍜","🍱","🥗","🥩","🌯","🍣","🍛",
  "🧆","🥘","🍝","🥪","🍗","🍖","🥚","🧀","🥑","🍅",
  "🍟","🌭","🥓","🫔","🫕","🥞","🧇","🥐","🍰","🍪",
];

const CAT_EMOJIS = [
  "🍽️","🥗","🍕","🌮","🍜","🍱","🥩","🍔","☕","🥤",
  "🍰","🍪","🥞","🌯","🍣","🍛","🧆","🥘","🍝","🥪",
];

/* ================================================================
   STATE
   ================================================================ */

let cart       = [];   // Array<{ name, price, qty, emoji }>
let restaurant = null; // Current restaurant object
let table      = "1";  // Current table number

/* ================================================================
   1. INIT — runs on DOMContentLoaded
   ================================================================ */

document.addEventListener("DOMContentLoaded", () => {

  // ── Step 1: Read URL params ─────────────────────────────────────
  const { id, table: tableParam } = getParams();
  table = tableParam || "1";

  // ── Step 2: Load restaurant ─────────────────────────────────────
  restaurant = getRestaurantById(id);

  // ── Step 3: Handle not found ────────────────────────────────────
  if (!restaurant) {
    showNotFound(id);
    return;
  }

  // ── Step 4: Set restaurant name in header ───────────────────────
  document.getElementById("restName").innerText = restaurant.name;
  document.getElementById("restTable").innerHTML =
    `<span class="live-dot"></span>Table ${table}`;
  document.getElementById("cartTableLabel").innerText =
    `${restaurant.name} · Table ${table}`;
  document.title = `${restaurant.name} — Menu`;

  // ── Step 5: Render menu ─────────────────────────────────────────
  renderMenu(restaurant.menu || []);
  renderCategoryTabs(restaurant.menu || []);
  initScrollSpy();
});

/* ================================================================
   2. SHOW NOT FOUND
   ================================================================ */

function showNotFound(id) {
  // Hide all normal page chrome
  ["catNav", "cartBar"].forEach(elId => {
    const el = document.getElementById(elId);
    if (el) el.style.display = "none";
  });

  document.getElementById("restName").innerText = "Restaurant not found";

  const container = document.getElementById("menuContainer");
  container.innerHTML = `
    <div style="
      min-height:60vh;
      display:flex;flex-direction:column;
      align-items:center;justify-content:center;
      text-align:center;padding:var(--space-8);gap:var(--space-4);
    ">
      <div style="font-size:4rem;opacity:.3;">😕</div>
      <div style="font-size:var(--text-xl);font-weight:800;color:var(--text);">
        Restaurant not found
      </div>
      <div style="font-size:var(--text-sm);color:var(--text-muted);max-width:280px;">
        No restaurant with ID <strong>${escHtml(id || "unknown")}</strong> exists.
        Check the QR code or ask the staff.
      </div>
      <a href="index.html" class="btn btn--primary" style="margin-top:var(--space-2);">
        ← Go Home
      </a>
    </div>
  `;
}

/* ================================================================
   3. RENDER MENU
   ================================================================ */

/**
 * Renders all category sections and food cards.
 * @param {Array} menu
 */
function renderMenu(menu) {
  const container = document.getElementById("menuContainer");
  const emptyState = document.getElementById("emptyState");

  if (!menu || menu.length === 0) {
    container.innerHTML = "";
    if (emptyState) emptyState.style.display = "block";
    return;
  }

  container.innerHTML = "";

  menu.forEach((cat, catIdx) => {
    const catEmoji  = CAT_EMOJIS[catIdx % CAT_EMOJIS.length];
    const catName   = cat.category || cat.name || `Category ${catIdx + 1}`;
    const items     = cat.items || [];

    // ── Section wrapper ─────────────────────────────────────────
    const section = document.createElement("div");
    section.className    = "menu-section";
    section.id           = `cat-${catIdx}`;
    section.dataset.catIndex = catIdx;

    // Section heading
    section.innerHTML = `
      <div class="menu-section__heading">
        <span style="font-size:1.3rem;">${catEmoji}</span>
        <h2 class="menu-section__title">${escHtml(catName)}</h2>
        <span class="menu-section__count">${items.length} item${items.length !== 1 ? "s" : ""}</span>
      </div>
    `;

    // ── Item grid ────────────────────────────────────────────────
    if (items.length === 0) {
      const empty = document.createElement("p");
      empty.style.cssText = "color:var(--text-muted);font-size:var(--text-sm);padding:var(--space-2) 0;";
      empty.textContent   = "No items in this category yet.";
      section.appendChild(empty);
    } else {
      const grid = document.createElement("div");
      grid.className = "menu-grid";

      items.forEach((item, itemIdx) => {
        const emoji = FOOD_EMOJIS[(catIdx * 7 + itemIdx) % FOOD_EMOJIS.length];
        grid.appendChild(buildCard(item, emoji));
      });

      section.appendChild(grid);
    }

    container.appendChild(section);
  });
}

/**
 * Builds and returns a single food card element.
 * @param {{ name: string, price: number }} item
 * @param {string} emoji
 * @returns {HTMLElement}
 */
function buildCard(item, emoji) {
  const card = document.createElement("div");
  card.className = "menu-card";

  const inCart = cart.find(i => i.name === item.name);
  const qty    = inCart ? inCart.qty : 0;

  card.innerHTML = `
    <div class="menu-card__thumb">${emoji}</div>
    <div class="menu-card__body">
      <div class="menu-card__name">${escHtml(item.name)}</div>
      <div class="menu-card__footer">
        <span class="menu-card__price">₹${item.price}</span>
        ${qty === 0
          ? `<button class="btn-add-card" onclick="addToCart('${escHtml(item.name)}', ${item.price}, '${emoji}')">＋ Add</button>`
          : `<div class="qty-stepper">
               <button class="qty-stepper__btn" onclick="removeFromCart('${escHtml(item.name)}')">−</button>
               <span class="qty-stepper__val">${qty}</span>
               <button class="qty-stepper__btn" onclick="addToCart('${escHtml(item.name)}', ${item.price}, '${emoji}')">＋</button>
             </div>`
        }
      </div>
    </div>
  `;

  return card;
}

/* ================================================================
   4. CATEGORY TABS
   ================================================================ */

function renderCategoryTabs(menu) {
  const track = document.getElementById("catTrack");
  if (!track) return;

  menu.forEach((cat, idx) => {
    const emoji   = CAT_EMOJIS[idx % CAT_EMOJIS.length];
    const catName = cat.category || cat.name || `Category ${idx + 1}`;

    const tab = document.createElement("button");
    tab.className       = `cat-tab${idx === 0 ? " is-active" : ""}`;
    tab.dataset.catIndex = idx;
    tab.textContent     = `${emoji} ${catName}`;
    tab.addEventListener("click", () => {
      document.getElementById(`cat-${idx}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveTab(idx);
    });

    track.appendChild(tab);
  });
}

function setActiveTab(idx) {
  document.querySelectorAll(".cat-tab").forEach((tab, i) => {
    tab.classList.toggle("is-active", i === idx);
    if (i === idx) tab.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  });
}

function initScrollSpy() {
  const sections = document.querySelectorAll(".menu-section");
  if (!sections.length) return;

  const observer = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          setActiveTab(Number(entry.target.dataset.catIndex ?? 0));
        }
      });
    },
    { rootMargin: "-30% 0px -60% 0px", threshold: 0 }
  );

  sections.forEach(s => observer.observe(s));
}

/* ================================================================
   5. CART — addToCart / removeFromCart / updateCart
   ================================================================ */

/**
 * Adds one unit of an item to the cart (or increments existing).
 * @param {string} name
 * @param {number} price
 * @param {string} [emoji]
 */
function addToCart(name, price, emoji = "🍽️") {
  const existing = cart.find(i => i.name === name);

  if (existing) {
    existing.qty++;
  } else {
    cart.push({ name, price: Number(price), qty: 1, emoji });
  }

  updateCart();
  rerenderMenu();
  showToast(`${name} added to cart`, "success", 1800);
}

/**
 * Decrements an item's qty; removes it from cart if qty reaches 0.
 * @param {string} name
 */
function removeFromCart(name) {
  const existing = cart.find(i => i.name === name);
  if (!existing) return;

  existing.qty--;
  if (existing.qty <= 0) {
    cart = cart.filter(i => i.name !== name);
  }

  updateCart();
  rerenderMenu();
}

/**
 * Syncs cart state to all UI elements:
 *   - Cart bar badge + total
 *   - Cart bar visibility
 *   - Cart modal (if open)
 */
function updateCart() {
  const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const tax      = subtotal * TAX_RATE;
  const total    = subtotal + tax;

  // Cart bar
  document.getElementById("cartCount").innerText = totalQty;
  document.getElementById("cartTotal").innerText = `₹${Math.round(total)}`;

  const cartBar = document.getElementById("cartBar");
  if (totalQty > 0) {
    cartBar.classList.add("is-visible");
  } else {
    cartBar.classList.remove("is-visible");
  }

  // Refresh modal totals if it's open
  if (document.getElementById("cartBackdrop").classList.contains("is-open")) {
    renderCartItems();
    renderCartTotals();
  }
}

/** Re-renders all menu cards to reflect current cart quantities. */
function rerenderMenu() {
  if (restaurant) renderMenu(restaurant.menu || []);
}

/* ================================================================
   6. CART MODAL — open / close / render
   ================================================================ */

function openCart() {
  renderCartItems();
  renderCartTotals();
  document.getElementById("cartBackdrop").classList.add("is-open");
  document.body.style.overflow = "hidden";
}

window.openCart = openCart;

function closeCart() {
  document.getElementById("cartBackdrop").classList.remove("is-open");
  document.body.style.overflow = "";
}

window.closeCart = closeCart;

function renderCartItems() {
  const container = document.getElementById("cartItems");
  const totalsEl  = document.getElementById("cartTotals");
  const orderBtn  = document.getElementById("btnOrder");

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty__icon">🛒</div>
        <div class="cart-empty__title">Your cart is empty</div>
        <div class="cart-empty__sub">Tap any item to add it here.</div>
      </div>
    `;
    if (totalsEl)  totalsEl.style.display = "none";
    if (orderBtn)  orderBtn.disabled = true;
    return;
  }

  if (totalsEl)  totalsEl.style.display = "";
  if (orderBtn)  orderBtn.disabled = false;

  container.innerHTML = cart.map(item => `
    <div class="cart-row">
      <div class="cart-row__emoji">${item.emoji}</div>
      <div class="cart-row__info">
        <div class="cart-row__name">${escHtml(item.name)}</div>
        <div class="cart-row__unit">₹${item.price} each</div>
      </div>
      <div class="cart-row__stepper">
        <button
          class="step-btn step-btn--del"
          onclick="removeFromCart('${escHtml(item.name)}')"
        >${item.qty === 1 ? "🗑️" : "−"}</button>
        <span class="step-count">${item.qty}</span>
        <button
          class="step-btn"
          onclick="addToCart('${escHtml(item.name)}', ${item.price}, '${item.emoji}')"
        >＋</button>
      </div>
      <div class="cart-row__total">₹${item.price * item.qty}</div>
    </div>
  `).join("");
}

function renderCartTotals() {
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const tax      = Math.round(subtotal * TAX_RATE);
  const total    = subtotal + tax;

  document.getElementById("totalSubtotal").innerText = `₹${subtotal}`;
  document.getElementById("totalTax").innerText       = `₹${tax}`;
  document.getElementById("totalFinal").innerText     = `₹${total}`;
}

/* ================================================================
   7. PLACE ORDER
   ================================================================ */

/**
 * Returns true when the visitor is on an Android or iOS device.
 * @returns {boolean}
 */
function isMobileDevice() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

/**
 * Validates cart, builds the order object, constructs the WhatsApp
 * deep-link and redirects the user. Desktop visitors are shown an
 * instructional alert instead of being sent to WhatsApp Web.
 */
window.placeOrder = function () {

  // ── Step 1: Guard — empty cart ─────────────────────────────────
  if (cart.length === 0) {
    showToast("Your cart is empty!", "error");
    return;
  }

  // ── Step 2: Desktop guard ──────────────────────────────────────
  if (!isMobileDevice()) {
    alert(
      "📱 Please scan the QR code from your phone to place an order.\n\n" +
      "WhatsApp ordering is only available on mobile devices."
    );
    return;
  }

  // ── Step 3: Loading feedback ───────────────────────────────────
  const btn = document.getElementById("btnOrder");
  const originalBtnText = btn ? btn.innerHTML : null;
  if (btn) {
    btn.disabled  = true;
    btn.innerHTML = "⏳ Redirecting…";
  }

  // ── Step 4: Build order ────────────────────────────────────────
  const orderId  = generateOrderId();
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const total    = Math.round(subtotal + subtotal * TAX_RATE);

  const order = {
    id:    orderId,
    table,
    items: cart.map(i => ({ name: i.name, price: i.price, qty: i.qty })),
    total,
  };

  // ── Step 5: Optional sheet logging ────────────────────────────
  // sendToSheet is defined in app.js — call only if available.
  if (typeof sendToSheet === "function") {
    sendToSheet(order);
  }

  // ── Step 6: Build WhatsApp message ────────────────────────────
  const msg   = buildMessage(order);         // defined in app.js
  const phone = (restaurant.phone || "").replace(/\D/g, "");
  const waUrl = `https://wa.me/${phone}?text=${msg}`;

  // ── Step 7: Clear cart ────────────────────────────────────────
  cart = [];
  updateCart();
  rerenderMenu();

  // ── Step 8: Redirect to WhatsApp ─────────────────────────────
  // Small delay so "Redirecting…" text is visible to the user.
  setTimeout(() => {
    window.location.href = waUrl;

    // Restore button in case the browser stays on the page
    // (e.g. WhatsApp opens in a separate app).
    setTimeout(() => {
      if (btn && originalBtnText !== null) {
        btn.innerHTML = originalBtnText;
        btn.disabled  = cart.length === 0;   // keep disabled if cart still empty
      }
    }, 3000);
  }, 300);
};

/* ================================================================
   8. TOAST
   ================================================================ */

function showToast(msg, type = "success", duration = 3000) {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const icons = { success: "✅", error: "❌", info: "ℹ️" };
  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.innerHTML = `<div class="toast__icon">${icons[type] ?? "💬"}</div><span>${msg}</span>`;
  container.appendChild(toast);

  const timer = setTimeout(() => dismissToast(toast), duration);
  toast.addEventListener("click", () => { clearTimeout(timer); dismissToast(toast); });
}

function dismissToast(toast) {
  toast.classList.add("is-leaving");
  toast.addEventListener("animationend", () => toast.remove(), { once: true });
}

/* ================================================================
   9. UTILITY — escHtml is defined at the top of this file
   ================================================================ */

/**
 * ================================================================
 * BITEQ — Admin Panel
 * admin.js
 * ================================================================
 */

"use strict";

/* ================================================================
   STATE — in-memory menu while building
   ================================================================ */

/**
 * menu = [
 *   { category: "Main", items: [ { name: "Paneer", price: 250 } ] }
 * ]
 */
let menu = [];

/* ================================================================
   INIT
   ================================================================ */

document.addEventListener("DOMContentLoaded", () => {
  injectModalHTML();                           // inject modal into DOM
  loadQRScript();                              // load QRCode CDN script
  addCategory("Starters");                     // seed one default category
  document.getElementById("btnAddCat")
    ?.addEventListener("click", () => addCategory());
  renderRestaurantList();
});

/* ================================================================
   QR SCRIPT LOADER
   ================================================================ */

function loadQRScript() {
  if (document.getElementById("qrcode-cdn")) return;
  const script   = document.createElement("script");
  script.id      = "qrcode-cdn";
  script.src     = "https://cdn.jsdelivr.net/npm/qrcode/build/qrcode.min.js";
  script.async   = true;
  document.head.appendChild(script);
}

/* ================================================================
   MODAL — inject once into the page
   ================================================================ */

function injectModalHTML() {
  if (document.getElementById("biteq-modal")) return;

  const modal = document.createElement("div");
  modal.id    = "biteq-modal";
  modal.innerHTML = `
    <div id="biteq-modal-backdrop"
         style="display:none;position:fixed;inset:0;z-index:9998;
                background:rgba(0,0,0,.55);backdrop-filter:blur(2px);"
         onclick="closeModal()">
    </div>

    <div id="biteq-modal-box"
         style="display:none;position:fixed;top:50%;left:50%;
                transform:translate(-50%,-50%);z-index:9999;
                background:var(--surface,#fff);border-radius:16px;
                box-shadow:0 24px 60px rgba(0,0,0,.25);
                padding:32px 28px;width:min(480px,92vw);
                font-family:inherit;text-align:center;">

      <h2 id="modal-title"
          style="margin:0 0 6px;font-size:1.25rem;color:var(--text,#111);">
        ✅ Restaurant Saved Successfully
      </h2>
      <p  id="modal-subtitle"
          style="margin:0 0 20px;font-size:.85rem;color:var(--text-muted,#666);">
        Share the link below with your customers.
      </p>

      <!-- Link row -->
      <div style="display:flex;gap:8px;align-items:center;
                  background:var(--bg,#f5f5f5);border-radius:8px;
                  padding:10px 12px;margin-bottom:16px;">
        <a id="modal-link" href="#" target="_blank"
           style="flex:1;font-size:.82rem;word-break:break-all;
                  color:var(--primary,#e85d04);text-decoration:none;
                  text-align:left;font-weight:500;">
        </a>
        <button onclick="copyLink(document.getElementById('modal-link').href)"
                style="flex-shrink:0;padding:6px 14px;border:none;border-radius:6px;
                       background:var(--primary,#e85d04);color:#fff;
                       font-size:.8rem;font-weight:600;cursor:pointer;">
          📋 Copy
        </button>
      </div>

      <!-- QR Code canvas -->
      <div style="display:flex;justify-content:center;margin-bottom:16px;">
        <canvas id="qrCanvas"
                style="border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.12);">
        </canvas>
      </div>

      <!-- Action buttons row -->
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:16px;">
        <a id="modal-open-btn" href="#" target="_blank"
           style="padding:9px 18px;border:none;border-radius:8px;
                  background:var(--primary,#e85d04);color:#fff;
                  font-size:.85rem;font-weight:600;cursor:pointer;
                  text-decoration:none;display:inline-flex;align-items:center;gap:6px;">
          🍽️ Open Menu
        </a>
        <button onclick="downloadQR()"
                style="padding:9px 18px;border:none;border-radius:8px;
                       background:var(--primary,#e85d04);color:#fff;
                       font-size:.85rem;font-weight:600;cursor:pointer;">
          ⬇️ Download QR
        </button>
      </div>

      <!-- Close button -->
      <button onclick="closeModal()"
              style="padding:9px 28px;border:none;border-radius:8px;
                     background:var(--surface-alt,#e8e8e8);
                     color:var(--text,#111);font-size:.9rem;
                     font-weight:600;cursor:pointer;">
        Close
      </button>
    </div>
  `;
  document.body.appendChild(modal);
}

/* ================================================================
   MODAL — open / close helpers
   ================================================================ */

function openModal(url, title = "✅ Restaurant Saved Successfully",
                          subtitle = "Share the link below with your customers.") {
  document.getElementById("modal-title").textContent     = title;
  document.getElementById("modal-subtitle").textContent  = subtitle;

  const linkEl      = document.getElementById("modal-link");
  linkEl.href       = url;
  linkEl.textContent = url;

  const openBtn = document.getElementById("modal-open-btn");
  if (openBtn) openBtn.href = url;

  document.getElementById("biteq-modal-backdrop").style.display = "block";
  document.getElementById("biteq-modal-box").style.display      = "block";

  // Generate QR after modal is visible so canvas dimensions are resolved
  setTimeout(() => generateQRCode(url), 50);
}

function closeModal() {
  document.getElementById("biteq-modal-backdrop").style.display = "none";
  document.getElementById("biteq-modal-box").style.display      = "none";
}

/* ================================================================
   QR CODE GENERATION
   ================================================================ */

function generateQRCode(url) {
  const canvas = document.getElementById("qrCanvas");
  if (!canvas) return;

  // Clear previous QR before rendering
  const ctx = canvas.getContext("2d");
  ctx && ctx.clearRect(0, 0, canvas.width, canvas.height);

  let attempts = 0;

  function tryRender() {
    if (window.QRCode && window.QRCode.toCanvas) {
      window.QRCode.toCanvas(canvas, url, { width: 220, margin: 2 }, function (error) {
        if (error) console.error(error);
      });
    } else if (attempts < 20) {
      attempts++;
      setTimeout(tryRender, 100);
    } else {
      console.error("QR library failed to load");
    }
  }

  tryRender();
}

/* ================================================================
   DOWNLOAD QR
   ================================================================ */

function downloadQR() {
  const canvas = document.getElementById("qrCanvas");
  if (!canvas) return;
  const link    = document.createElement("a");
  link.download = "restaurant-qr.png";
  link.href     = canvas.toDataURL();
  link.click();
}

/* ================================================================
   COPY LINK
   ================================================================ */

function copyLink(url) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url)
      .then(() => alert("✅ Link copied!"))
      .catch(() => fallbackCopy(url));
  } else {
    fallbackCopy(url);
  }
}

function fallbackCopy(url) {
  const ta        = document.createElement("textarea");
  ta.value        = url;
  ta.style.position = "fixed";
  ta.style.opacity  = "0";
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
  alert("✅ Link copied!");
}

/* ================================================================
   GENERATE MENU URL
   ================================================================ */

function getMenuUrl(id) {
  return "restaurant.html?id=" + encodeURIComponent(id) + "&table=1";
}

/* ================================================================
   1. MENU BUILDER
   ================================================================ */

/** Adds a new category block to the menu. */
function addCategory(name = "") {
  menu.push({ category: name, items: [] });
  renderBuilder();
}

/** Removes a category by index. */
function removeCategory(idx) {
  menu.splice(idx, 1);
  renderBuilder();
}

/** Adds a blank item to a category. */
function addItem(catIdx) {
  menu[catIdx].items.push({ name: "", price: 0 });
  renderBuilder();
  // Focus the new name input
  setTimeout(() => {
    const rows = document.querySelectorAll(`[data-cat="${catIdx}"] .item-input--name`);
    rows[rows.length - 1]?.focus();
  }, 40);
}

/** Removes an item from a category. */
function removeItem(catIdx, itemIdx) {
  menu[catIdx].items.splice(itemIdx, 1);
  renderBuilder();
}

/**
 * Reads all inputs back into the menu array.
 * Called on every input event so state stays in sync.
 */
function syncMenu() {
  document.querySelectorAll(".cat-block").forEach((block, ci) => {
    if (!menu[ci]) return;
    const nameInput = block.querySelector(".cat-name-input");
    if (nameInput) menu[ci].category = nameInput.value;

    block.querySelectorAll(".item-row").forEach((row, ii) => {
      if (!menu[ci].items[ii]) return;
      const n = row.querySelector(".item-input--name");
      const p = row.querySelector(".item-input--price");
      if (n) menu[ci].items[ii].name  = n.value.trim();
      if (p) menu[ci].items[ii].price = Number(p.value) || 0;
    });
  });
  updateItemBadge();
}

/** Re-renders the full menu builder UI. */
function renderBuilder() {
  const container = document.getElementById("catList");
  if (!container) return;

  if (menu.length === 0) {
    container.innerHTML = `
      <p style="text-align:center;padding:var(--space-6);
                color:var(--text-muted);font-size:var(--text-sm);">
        No categories yet. Click <strong>Add Category</strong>.
      </p>`;
    updateItemBadge();
    return;
  }

  container.innerHTML = menu.map((cat, ci) => `
    <div class="cat-block" data-cat="${ci}">

      <div class="cat-block__head">
        <input
          class="cat-name-input"
          type="text"
          placeholder="Category name (e.g. Main Course)"
          value="${esc(cat.category)}"
          oninput="syncMenu()"
        />
        <span style="font-size:11px;color:var(--text-muted);font-weight:600;white-space:nowrap;">
          ${cat.items.length} item${cat.items.length !== 1 ? "s" : ""}
        </span>
        <div class="cat-block__actions">
          <button class="icon-btn icon-btn--add"    onclick="addItem(${ci})"       title="Add item">➕</button>
          <button class="icon-btn icon-btn--danger" onclick="removeCategory(${ci})" title="Delete">🗑️</button>
        </div>
      </div>

      <div class="item-list">
        ${cat.items.length === 0
          ? `<div style="padding:var(--space-3) var(--space-4);
                         font-size:var(--text-xs);color:var(--text-muted);">
               No items — click ➕ to add one.
             </div>`
          : cat.items.map((item, ii) => `
              <div class="item-row">
                <span class="item-num">${ii + 1}</span>
                <div class="item-row__name">
                  <input class="item-input item-input--name"
                    type="text" placeholder="Item name"
                    value="${esc(item.name)}"
                    oninput="syncMenu()" />
                </div>
                <div class="item-row__price price-wrap">
                  <input class="item-input item-input--price"
                    type="number" placeholder="0" min="0"
                    value="${item.price || ""}"
                    oninput="syncMenu()" />
                </div>
                <button class="icon-btn icon-btn--danger"
                  onclick="removeItem(${ci},${ii})" title="Remove">✕</button>
              </div>
            `).join("")
        }
      </div>

      <div class="add-item-row">
        <button class="btn-add-item" onclick="addItem(${ci})" type="button">
          ＋ Add Item
        </button>
      </div>
    </div>
  `).join("");

  updateItemBadge();
}

function updateItemBadge() {
  const total = menu.reduce((s, c) => s + c.items.length, 0);
  const el    = document.getElementById("itemCountBadge");
  if (el) el.textContent = `${total} item${total !== 1 ? "s" : ""}`;
}

/* ================================================================
   2. COLLECT FORM DATA
   ================================================================ */

function getFormData() {
  return {
    name:  document.getElementById("inputName")?.value.trim()  || "",
    id:    document.getElementById("inputId")?.value.trim()    || "",
    phone: "91" + (document.getElementById("inputPhone")?.value.replace(/\D/g, "") || ""),
  };
}

/* ================================================================
   3. SAVE RESTAURANT
   ================================================================ */

function saveRestaurant() {
  // Sync any unsaved typing into menu[]
  syncMenu();

  // ── Collect form data ──────────────────────────────
  const { name, id, phone } = getFormData();

  // ── Basic validation ───────────────────────────────
  if (!name)  { alert("Restaurant name is required.");  return; }
  if (!id)    { alert("Restaurant ID is required.");    return; }
  if (!/^[a-z0-9-]+$/.test(id)) {
    alert("ID must be lowercase letters, numbers and hyphens only.");
    return;
  }
  if (phone.length < 12) {          // "91" + 10 digits
    alert("Enter a valid 10-digit WhatsApp number.");
    return;
  }

  // ── Build menu (as specified) ──────────────────────
  const cleanMenu = menu
    .filter(cat => cat.category.trim() || cat.items.length)
    .map(cat => ({
      category: cat.category.trim() || "Uncategorised",
      items: cat.items
        .filter(i => i.name.trim())
        .map(i => ({ name: i.name.trim(), price: Number(i.price) || 0 })),
    }));

  // ── Save ───────────────────────────────────────────
  const data        = getRestaurants();
  const existingIdx = data.findIndex(r => r.id === id);
  const restaurant  = { id, name, phone, tables: 5, menu: cleanMenu };

  if (existingIdx > -1) {
    data[existingIdx] = restaurant;
  } else {
    data.push(restaurant);
  }

  saveRestaurants(data);

  // ── Reset and refresh list ─────────────────────────
  resetForm();
  renderRestaurantList();

  // ── Show success modal with QR + link ─────────────
  const url = getMenuUrl(id);
  openModal(url,
    `✅ "${name}" Saved Successfully`,
    "Share this link with your customers to view the menu.");
}

/* ================================================================
   4. RESET FORM
   ================================================================ */

function resetForm() {
  ["inputName", "inputId", "inputPhone"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  menu = [];
  addCategory("Starters");
}

/* ================================================================
   5. RENDER RESTAURANT LIST
   ================================================================ */

function renderRestaurantList() {
  const container = document.getElementById("restList");
  if (!container) return;

  const data = getRestaurants();

  const badge = document.getElementById("restCountBadge");
  if (badge) badge.textContent = `${data.length} total`;

  if (data.length === 0) {
    container.innerHTML = `
      <div style="text-align:center;padding:var(--space-10) var(--space-6);">
        <div style="font-size:2.5rem;opacity:.3;">🏪</div>
        <div style="font-size:var(--text-md);font-weight:700;
                    color:var(--text);margin-top:var(--space-3);">
          No restaurants yet
        </div>
        <div style="font-size:var(--text-sm);color:var(--text-muted);margin-top:var(--space-1);">
          Fill the form above and click Save.
        </div>
      </div>`;
    return;
  }

  container.innerHTML = data.map(r => {
    const initials  = r.name.split(" ").map(w => w[0]).join("").substring(0, 2).toUpperCase();
    const itemCount = (r.menu || []).reduce((s, c) => s + (c.items || []).length, 0);
    const catCount  = (r.menu || []).length;
    const menuUrl   = getMenuUrl(r.id);

    return `
      <div class="rest-item" id="row-${r.id}">

        <div class="rest-item__avatar">${initials}</div>

        <div class="rest-item__info">
          <div class="rest-item__name">${esc(r.name)}</div>
          <div class="rest-item__meta">
            <span>🆔 ${esc(r.id)}</span>
            <span>🍕 ${itemCount} items · ${catCount} categories</span>
          </div>
        </div>

        <div class="rest-item__actions">
          <a
            href="${menuUrl}"
            target="_blank"
            class="btn btn--secondary btn--sm"
          >🍽️ Open Menu</a>

          <button class="btn btn--secondary btn--sm"
            onclick="copyLink('${menuUrl.replace(/'/g, "\\'")}')">
            📋 Copy Link
          </button>

          <button class="btn btn--secondary btn--sm"
            onclick="openModal('${menuUrl.replace(/'/g, "\\'")}',
                               '📱 QR Code — ${esc(r.name).replace(/'/g, "\\'")}',
                               'Scan or share the link below.')">
            📲 Show QR
          </button>

          <button class="btn btn--danger btn--sm"
            onclick="deleteRestaurant('${r.id}', '${esc(r.name)}')">
            🗑️ Delete
          </button>
        </div>

      </div>
    `;
  }).join("");
}

/* ================================================================
   6. DELETE RESTAURANT
   ================================================================ */

function deleteRestaurant(id, name) {
  if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;

  const updated = getRestaurants().filter(r => r.id !== id);
  saveRestaurants(updated);

  const row = document.getElementById(`row-${id}`);
  if (row) {
    row.style.transition = "opacity 0.25s, transform 0.25s";
    row.style.opacity    = "0";
    row.style.transform  = "translateX(12px)";
    setTimeout(renderRestaurantList, 260);
  } else {
    renderRestaurantList();
  }

  alert(`"${name}" deleted.`);
}

/* ================================================================
   UTILITY
   ================================================================ */

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

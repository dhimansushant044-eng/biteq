/**
 * ================================================================
 * BITEQ — Multi-Restaurant QR Ordering System
 * app.js — Core Utility Library
 * ================================================================
 */

"use strict";

/* ================================================================
   1. LOCAL STORAGE HELPERS
   ================================================================ */

/**
 * Returns all saved restaurants from localStorage.
 * @returns {Array<Object>}
 */
function getRestaurants() {
  return JSON.parse(localStorage.getItem("restaurants")) || [];
}

/**
 * Saves the full restaurants array to localStorage.
 * @param {Array<Object>} data
 */
function saveRestaurants(data) {
  localStorage.setItem("restaurants", JSON.stringify(data));
}

/**
 * Finds and returns a single restaurant by its ID.
 * @param {string} id
 * @returns {Object|undefined}
 */
function getRestaurantById(id) {
  const list = getRestaurants();
  return list.find(r => r.id === id);
}

/* ================================================================
   2. URL PARAMS
   ================================================================ */

/**
 * Reads and returns the three standard URL query parameters.
 * Usage: const { id, table, order } = getParams();
 *
 * @returns {{ id: string|null, table: string|null, order: string|null }}
 *
 * @example
 * // URL: /menu.html?id=spice-garden&table=4
 * getParams(); // → { id: "spice-garden", table: "4", order: null }
 */
function getParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    id:    params.get("id"),
    table: params.get("table"),
    order: params.get("order"),
  };
}

/* ================================================================
   3. ORDER ID GENERATOR
   ================================================================ */

/**
 * Generates a short, time-based order ID.
 * Format: ORD-XXXXXX  (last 6 digits of current timestamp)
 *
 * @returns {string}
 *
 * @example
 * generateOrderId(); // → "ORD-947382"
 */
function generateOrderId() {
  return "ORD-" + Date.now().toString().slice(-6);
}

/* ================================================================
   4. WHATSAPP MESSAGE BUILDER
   ================================================================ */

/**
 * Builds a URL-encoded WhatsApp message string for a given order.
 * Includes Order ID, Table, itemised list, total, and a completion link.
 *
 * @param {Object}        order
 * @param {string}        order.id     - Order ID (e.g. "ORD-947382")
 * @param {string|number} order.table  - Table number
 * @param {Array<Object>} order.items  - Cart items
 * @param {string}        order.items[].name  - Item name
 * @param {number}        order.items[].qty   - Quantity
 * @param {number}        order.items[].price - Unit price
 * @param {number}        order.total  - Total payable amount
 * @returns {string} URI-encoded message string (ready for wa.me/?text=...)
 *
 * @example
 * const encoded = buildMessage(order);
 * window.open(`https://wa.me/919876543210?text=${encoded}`);
 */
function buildMessage(order) {
  let msg = `Order ID: ${order.id}\nTable: ${order.table}\n\nItems:\n`;

  order.items.forEach(i => {
    msg += `${i.name} x ${i.qty} = ₹${i.price * i.qty}\n`;
  });

  msg += `\nTotal: ₹${order.total}\n\n`;
  msg += `Complete Order:\n${window.location.origin}/complete.html?order=${order.id}`;

  return encodeURIComponent(msg);
}

/* ================================================================
   5. GOOGLE SHEETS / FORM INTEGRATION
   ================================================================ */

/**
 * Sends order data to a connected Google Sheet or Form.
 * Replace the console.log with a real fetch() POST to your
 * Google Form action URL once it is configured.
 *
 * @param {Object} data - The order object to submit.
 *
 * @example — wiring up a real Google Form:
 *
 *   const form = new FormData();
 *   form.append("entry.1000000001", data.id);
 *   form.append("entry.1000000002", data.table);
 *   form.append("entry.1000000003", String(data.total));
 *   await fetch("https://docs.google.com/forms/d/e/YOUR_ID/formResponse", {
 *     method: "POST", mode: "no-cors", body: form,
 *   });
 */
function sendToSheet(data) {
  console.log("Send to sheet:", data);
}

/* ================================================================
   6. CURRENCY FORMATTER
   ================================================================ */

/**
 * Formats a number as Indian Rupees.
 * @param {number} amount
 * @returns {string}  e.g. "₹249.00"
 */
function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR",
    minimumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

/* ================================================================
   EXPORTS — works in browser (window.*) and Node/CommonJS
   ================================================================ */

const BiteQ = {
  getRestaurants,
  saveRestaurants,
  getRestaurantById,
  getParams,
  generateOrderId,
  buildMessage,
  sendToSheet,
  formatCurrency,
};

if (typeof exports !== "undefined") Object.assign(exports, BiteQ);
if (typeof window  !== "undefined") window.BiteQ = BiteQ;

const STORAGE_KEYS = {
  CART: "bead_cart",
  ORDERS: "bead_orders",
  ADDRESSES: "bead_addresses",
  FAVORITES: "bead_favorites",
  DRAFT: "bead_latest_draft",
  SELECTED_ADDRESS: "bead_selected_address"
};

function safeGet(key, fallback) {
  try {
    const value = wx.getStorageSync(key);
    return value === "" || value === undefined || value === null ? fallback : value;
  } catch (error) {
    return fallback;
  }
}

function safeSet(key, value) {
  try {
    wx.setStorageSync(key, value);
  } catch (error) {
    console.error(error);
  }
}

function getCart() {
  return safeGet(STORAGE_KEYS.CART, []);
}

function saveCart(items) {
  safeSet(STORAGE_KEYS.CART, items || []);
}

function addCartItem(item) {
  const cart = getCart();
  const existsIndex = cart.findIndex(
    (entry) => entry.productId === item.productId && entry.spec === item.spec
  );

  if (existsIndex > -1) {
    cart[existsIndex].count += item.count || 1;
  } else {
    cart.push({
      ...item,
      count: item.count || 1
    });
  }

  saveCart(cart);
  return cart;
}

function removeCartItem(productId, spec) {
  const cart = getCart().filter(
    (item) => !(item.productId === productId && item.spec === spec)
  );
  saveCart(cart);
  return cart;
}

function updateCartCount(productId, spec, count) {
  const targetCount = Math.max(1, Number(count) || 1);
  const cart = getCart().map((item) => {
    if (item.productId === productId && item.spec === spec) {
      return {
        ...item,
        count: targetCount
      };
    }
    return item;
  });
  saveCart(cart);
  return cart;
}

function clearCart() {
  saveCart([]);
}

function getOrders() {
  return safeGet(STORAGE_KEYS.ORDERS, []);
}

function saveOrders(orders) {
  safeSet(STORAGE_KEYS.ORDERS, orders || []);
}

function makeOrderId() {
  const now = new Date();
  const pad = (n) => `${n}`.padStart(2, "0");
  const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const timePart = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const random = Math.floor(Math.random() * 900 + 100);
  return `PD${datePart}${timePart}${random}`;
}

function appendOrder(order) {
  const orders = getOrders();
  const next = [order, ...orders];
  saveOrders(next);
  return next;
}

function createOrder(payload) {
  const order = {
    id: makeOrderId(),
    status: payload.status || "待确认",
    createdAt: new Date().toLocaleString(),
    ...payload
  };
  appendOrder(order);
  return order;
}

function updateOrderStatus(orderId, status) {
  const orders = getOrders().map((order) =>
    order.id === orderId
      ? {
          ...order,
          status
        }
      : order
  );
  saveOrders(orders);
  return orders;
}

function updateOrder(orderId, patch) {
  const orders = getOrders().map((order) =>
    order.id === orderId
      ? {
          ...order,
          ...patch
        }
      : order
  );
  saveOrders(orders);
  return orders;
}

function getAddresses() {
  return safeGet(STORAGE_KEYS.ADDRESSES, []);
}

function saveAddresses(addresses) {
  safeSet(STORAGE_KEYS.ADDRESSES, addresses || []);
}

function addAddress(payload) {
  const addresses = getAddresses();
  const item = {
    id: `A${Date.now()}`,
    ...payload
  };
  const next = payload.isDefault
    ? [{ ...item, isDefault: true }, ...addresses.map((a) => ({ ...a, isDefault: false }))]
    : [item, ...addresses];
  saveAddresses(next);
  return next;
}

function setDefaultAddress(addressId) {
  const addresses = getAddresses().map((item) => ({
    ...item,
    isDefault: item.id === addressId
  }));
  saveAddresses(addresses);
  return addresses;
}

function removeAddress(addressId) {
  const addresses = getAddresses().filter((item) => item.id !== addressId);
  if (addresses.length > 0 && !addresses.some((item) => item.isDefault)) {
    addresses[0].isDefault = true;
  }
  saveAddresses(addresses);
  return addresses;
}

function getDefaultAddress() {
  const addresses = getAddresses();
  return addresses.find((item) => item.isDefault) || addresses[0] || null;
}

function getFavorites() {
  return safeGet(STORAGE_KEYS.FAVORITES, []);
}

function toggleFavorite(workId) {
  const favorites = getFavorites();
  const next = favorites.includes(workId)
    ? favorites.filter((id) => id !== workId)
    : [...favorites, workId];
  safeSet(STORAGE_KEYS.FAVORITES, next);
  return next;
}

function saveDraft(draft) {
  safeSet(STORAGE_KEYS.DRAFT, draft);
}

function getDraft() {
  return safeGet(STORAGE_KEYS.DRAFT, null);
}

function saveSelectedAddress(addressId) {
  safeSet(STORAGE_KEYS.SELECTED_ADDRESS, addressId || "");
}

function getSelectedAddress() {
  const id = safeGet(STORAGE_KEYS.SELECTED_ADDRESS, "");
  if (!id) return null;
  const addresses = getAddresses();
  return addresses.find((item) => item.id === id) || null;
}

function clearSelectedAddress() {
  safeSet(STORAGE_KEYS.SELECTED_ADDRESS, "");
}

module.exports = {
  STORAGE_KEYS,
  getCart,
  saveCart,
  addCartItem,
  removeCartItem,
  updateCartCount,
  clearCart,
  getOrders,
  createOrder,
  updateOrderStatus,
  updateOrder,
  getAddresses,
  addAddress,
  setDefaultAddress,
  removeAddress,
  getDefaultAddress,
  getFavorites,
  toggleFavorite,
  saveDraft,
  getDraft,
  saveSelectedAddress,
  getSelectedAddress,
  clearSelectedAddress
};

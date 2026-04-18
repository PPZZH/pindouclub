const {
  getOrders,
  getCart,
  getFavorites,
  getAddresses
} = require("../../utils/store");

Page({
  data: {
    stats: {
      orderCount: 0,
      cartCount: 0,
      favoriteCount: 0,
      addressCount: 0
    }
  },

  onShow() {
    const orders = getOrders();
    const cart = getCart();
    const favorites = getFavorites();
    const addresses = getAddresses();
    this.setData({
      stats: {
        orderCount: orders.length,
        cartCount: cart.reduce((sum, item) => sum + item.count, 0),
        favoriteCount: favorites.length,
        addressCount: addresses.length
      }
    });
  },

  handleGoOrders() {
    wx.switchTab({
      url: "/pages/orders/index"
    });
  },

  handleGoCart() {
    wx.navigateTo({
      url: "/pages/shop-cart/index"
    });
  },

  handleGoAddress() {
    wx.navigateTo({
      url: "/pages/address/index"
    });
  },

  handleGoCustomize() {
    wx.navigateTo({
      url: "/pages/customize/index"
    });
  },

  handleGoHelp() {
    wx.navigateTo({
      url: "/pages/help/index"
    });
  },

  handleContact() {
    wx.setClipboardData({
      data: "bead_studio_001",
      success: () => {
        wx.showToast({
          title: "客服微信已复制",
          icon: "none"
        });
      }
    });
  }
});

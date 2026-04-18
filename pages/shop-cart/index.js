const {
  getCart,
  updateCartCount,
  removeCartItem,
  clearCart,
  createOrder,
  getDefaultAddress,
  getSelectedAddress,
  clearSelectedAddress
} = require("../../utils/store");

Page({
  data: {
    cart: [],
    totalAmount: 0,
    totalCount: 0,
    address: null,
    remark: ""
  },

  onShow() {
    this.refreshView();
  },

  refreshView() {
    const raw = getCart();
    const cart = raw.map((item) => ({
      ...item,
      _key: `${item.productId}_${item.spec}`
    }));
    const totalAmount = cart.reduce((sum, item) => sum + item.price * item.count, 0);
    const totalCount = cart.reduce((sum, item) => sum + item.count, 0);

    const selected = getSelectedAddress();
    let address;
    if (selected) {
      clearSelectedAddress();
      address = selected;
    } else {
      address = this.data.address || getDefaultAddress();
    }

    this.setData({
      cart,
      totalAmount,
      totalCount,
      address
    });
  },

  handleMinus(event) {
    const { productId, spec, count } = event.currentTarget.dataset;
    if (Number(count) <= 1) return;
    updateCartCount(productId, spec, Number(count) - 1);
    this.refreshView();
  },

  handlePlus(event) {
    const { productId, spec, count } = event.currentTarget.dataset;
    updateCartCount(productId, spec, Number(count) + 1);
    this.refreshView();
  },

  handleDelete(event) {
    const { productId, spec } = event.currentTarget.dataset;
    removeCartItem(productId, spec);
    this.refreshView();
  },

  handleInputRemark(event) {
    this.setData({
      remark: event.detail.value || ""
    });
  },

  handleGoAddress() {
    wx.navigateTo({
      url: "/pages/address/index?select=1"
    });
  },

  handleCheckout() {
    const { cart, totalAmount, address, remark } = this.data;
    if (!cart.length) {
      wx.showToast({ title: "购物车是空的", icon: "none" });
      return;
    }
    if (!address) {
      wx.showToast({ title: "请先选择地址", icon: "none" });
      return;
    }

    const order = createOrder({
      type: "product",
      status: "待付款",
      amount: totalAmount,
      items: cart,
      address,
      note: remark
    });

    clearCart();
    wx.showModal({
      title: "订单已创建",
      content: `订单号 ${order.id}，可在订单页继续支付。`,
      showCancel: false,
      success: () => {
        wx.switchTab({
          url: "/pages/orders/index"
        });
      }
    });
  },

  handleGoGallery() {
    wx.switchTab({
      url: "/pages/gallery/index"
    });
  }
});

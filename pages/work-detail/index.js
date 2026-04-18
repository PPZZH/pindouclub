const { PRODUCTS, WORKS } = require("../../utils/mock");
const { addCartItem, getFavorites, toggleFavorite } = require("../../utils/store");

Page({
  data: {
    type: "work",
    item: null,
    favorite: false
  },

  onLoad(query) {
    const type = query.type || "work";
    const id = query.id;
    const item =
      type === "product"
        ? PRODUCTS.find((product) => product.id === id)
        : WORKS.find((work) => work.id === id);

    if (!item) {
      wx.showToast({
        title: "内容不存在",
        icon: "none"
      });
      return;
    }

    this.setData({
      type,
      item
    });
  },

  onShow() {
    if (this.data.type !== "work" || !this.data.item) return;
    const favorites = getFavorites();
    this.setData({
      favorite: favorites.includes(this.data.item.id)
    });
  },

  handleToggleFavorite() {
    const favorites = toggleFavorite(this.data.item.id);
    this.setData({
      favorite: favorites.includes(this.data.item.id)
    });
  },

  handleAddToCart() {
    const { item } = this.data;
    if (!item) return;

    const specs = item.specs || [];

    const doAdd = (spec) => {
      addCartItem({
        productId: item.id,
        title: item.title,
        image: item.cover,
        price: item.price,
        spec,
        count: 1
      });
      wx.showToast({ title: "已加入购物车", icon: "success" });
    };

    if (specs.length <= 1) {
      doAdd(specs[0] || "");
      return;
    }

    wx.showActionSheet({
      itemList: specs,
      success: (res) => doAdd(specs[res.tapIndex])
    });
  },

  handleGoCustomize() {
    const styleTitle = encodeURIComponent(this.data.item.title);
    wx.navigateTo({
      url: `/pages/customize/index?style=${styleTitle}`
    });
  },

  handleGoCart() {
    wx.navigateTo({
      url: "/pages/shop-cart/index"
    });
  }
});

const { PRODUCTS, WORKS } = require("../../utils/mock");
const { addCartItem, getFavorites, toggleFavorite } = require("../../utils/store");

Page({
  data: {
    keyword: "",
    category: "全部",
    categories: ["全部", "宠物", "情侣", "节日", "IP"],
    works: [],
    products: PRODUCTS,
    favorites: []
  },

  onShow() {
    const favorites = getFavorites();
    this.setData(
      {
        favorites
      },
      () => {
        this.applyFilter();
      }
    );
  },

  handleInputKeyword(event) {
    this.setData({
      keyword: event.detail.value || ""
    });
    this.applyFilter();
  },

  handlePickCategory(event) {
    const { item } = event.currentTarget.dataset;
    this.setData({
      category: item
    });
    this.applyFilter();
  },

  applyFilter() {
    const keyword = this.data.keyword.trim().toLowerCase();
    const category = this.data.category;
    const favorites = this.data.favorites;

    const works = WORKS.filter((item) => {
      const passCategory = category === "全部" || item.category === category;
      const passKeyword =
        !keyword ||
        item.title.toLowerCase().includes(keyword) ||
        item.tags.join(" ").toLowerCase().includes(keyword);
      return passCategory && passKeyword;
    }).map((item) => ({
      ...item,
      isFavorite: favorites.includes(item.id)
    }));

    this.setData({ works });
  },

  handleToggleFavorite(event) {
    const { id } = event.currentTarget.dataset;
    const favorites = toggleFavorite(id);
    this.setData({ favorites }, () => {
      this.applyFilter();
    });
  },

  handleOpenWork(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/work-detail/index?id=${id}&type=work`
    });
  },

  handleOpenProduct(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/work-detail/index?id=${id}&type=product`
    });
  },

  handleAddProduct(event) {
    const { id } = event.currentTarget.dataset;
    const product = PRODUCTS.find((item) => item.id === id);
    if (!product) return;

    const specs = product.specs || [];

    const doAdd = (spec) => {
      addCartItem({
        productId: product.id,
        title: product.title,
        image: product.cover,
        price: product.price,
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
    wx.navigateTo({
      url: "/pages/customize/index"
    });
  }
});

const { ORDER_STATUS } = require("../../utils/mock");
const { getOrders, updateOrderStatus } = require("../../utils/store");

Page({
  data: {
    tabs: ["全部", ...ORDER_STATUS],
    tab: "全部",
    orders: [],
    viewOrders: []
  },

  onShow() {
    const orders = getOrders();
    this.setData({ orders });
    this.applyFilter();
  },

  handleSwitchTab(event) {
    const { item } = event.currentTarget.dataset;
    this.setData({ tab: item });
    this.applyFilter();
  },

  applyFilter() {
    const { tab, orders } = this.data;
    const viewOrders = tab === "全部" ? orders : orders.filter((item) => item.status === tab);
    this.setData({ viewOrders });
  },

  handleOpenDetail(event) {
    const { id } = event.currentTarget.dataset;
    wx.navigateTo({
      url: `/pages/order-detail/index?id=${id}`
    });
  },

  handleQuickAction(event) {
    const { id, status } = event.currentTarget.dataset;
    let nextStatus = status;
    let text = "";

    if (status === "待确认") {
      nextStatus = "待付款";
      text = "方案已确认，等待付款";
    } else if (status === "待付款") {
      nextStatus = "制作中";
      text = "模拟支付成功，已进入制作";
    } else if (status === "已发货") {
      nextStatus = "已完成";
      text = "确认收货成功";
    } else {
      wx.navigateTo({
        url: `/pages/order-detail/index?id=${id}`
      });
      return;
    }

    updateOrderStatus(id, nextStatus);
    const orders = getOrders();
    this.setData({ orders });
    this.applyFilter();
    wx.showToast({
      title: text,
      icon: "none"
    });
  }
});

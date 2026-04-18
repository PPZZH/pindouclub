const { getOrders, updateOrderStatus, updateOrder } = require("../../utils/store");

Page({
  data: {
    order: null,
    ratingOptions: [1, 2, 3, 4, 5],
    reviewScore: 5,
    reviewText: ""
  },

  onLoad(query) {
    this.orderId = query.id;
  },

  onShow() {
    const orders = getOrders();
    const order = orders.find((item) => item.id === this.orderId) || null;
    this.setData({
      order,
      reviewScore: order && order.review ? order.review.score : 5,
      reviewText: order && order.review ? order.review.text : ""
    });
  },

  handleNextStep() {
    const order = this.data.order;
    if (!order) return;

    let nextStatus = "";
    if (order.status === "待确认") nextStatus = "待付款";
    if (order.status === "待付款") nextStatus = "制作中";
    if (order.status === "制作中") nextStatus = "已发货";
    if (order.status === "已发货") nextStatus = "已完成";
    if (!nextStatus) {
      wx.showToast({
        title: "当前已完成",
        icon: "none"
      });
      return;
    }

    updateOrderStatus(order.id, nextStatus);
    const orders = getOrders();
    this.setData({
      order: orders.find((item) => item.id === this.orderId) || null
    });
    wx.showToast({
      title: `状态已更新为${nextStatus}`,
      icon: "none"
    });
  },

  handlePickScore(event) {
    const { score } = event.currentTarget.dataset;
    this.setData({
      reviewScore: Number(score)
    });
  },

  handleInputReview(event) {
    this.setData({
      reviewText: event.detail.value || ""
    });
  },

  handleSubmitReview() {
    const order = this.data.order;
    if (!order || order.status !== "已完成") {
      wx.showToast({
        title: "订单完成后可评价",
        icon: "none"
      });
      return;
    }

    updateOrder(order.id, {
      review: {
        score: this.data.reviewScore,
        text: this.data.reviewText.trim(),
        createdAt: new Date().toLocaleString()
      }
    });

    const orders = getOrders();
    this.setData({
      order: orders.find((item) => item.id === this.orderId) || null
    });
    wx.showToast({
      title: "评价已提交",
      icon: "success"
    });
  }
});

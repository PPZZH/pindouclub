const { SIZES } = require("../../utils/bead");
const { getDraft, getDefaultAddress, createOrder, getSelectedAddress, clearSelectedAddress } = require("../../utils/store");

Page({
  data: {
    draft: null,
    referenceImage: "",
    style: "",
    sizeOptions: SIZES,
    sizeValue: 48,
    budget: "100",
    contactName: "",
    phone: "",
    remark: "",
    deliveryMethod: "express",
    address: null,
    estimatePrice: 88
  },

  onLoad(query) {
    const style = query.style ? decodeURIComponent(query.style) : "";
    const draft = query.from === "draft" ? getDraft() : null;
    const address = getDefaultAddress();
    const estimatePrice = this.computeEstimatePrice(draft, this.data.budget);

    this.setData({
      style,
      draft,
      address,
      estimatePrice
    });
  },

  onShow() {
    const selected = getSelectedAddress();
    if (selected) {
      clearSelectedAddress();
      this.setData({ address: selected });
    } else {
      const address = getDefaultAddress();
      this.setData({ address });
    }
  },

  computeEstimatePrice(draft, budget) {
    const byBudget = Number(budget) || 88;
    if (!draft || !draft.totalBeads) return byBudget;
    const byBead = Math.max(39, Math.round(draft.totalBeads * 0.11 + 18));
    return Math.max(byBudget, byBead);
  },

  handleInput(event) {
    const { field } = event.currentTarget.dataset;
    const value = event.detail.value;
    this.setData({
      [field]: value
    });
    if (field === "budget") {
      this.setData({
        estimatePrice: this.computeEstimatePrice(this.data.draft, value)
      });
    }
  },

  handleChooseSize(event) {
    const { value } = event.currentTarget.dataset;
    this.setData({
      sizeValue: Number(value)
    });
  },

  handleChooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ["image"],
      sourceType: ["album", "camera"],
      success: (res) => {
        const [file] = res.tempFiles || [];
        if (!file) return;
        this.setData({
          referenceImage: file.tempFilePath
        });
      }
    });
  },

  handleDeliveryChange(event) {
    this.setData({
      deliveryMethod: event.detail.value
    });
  },

  handleGoAddress() {
    wx.navigateTo({
      url: "/pages/address/index?select=1"
    });
  },

  handleSubmit() {
    const {
      contactName,
      phone,
      style,
      sizeValue,
      remark,
      draft,
      referenceImage,
      estimatePrice,
      address,
      deliveryMethod
    } = this.data;

    if (!contactName.trim()) {
      wx.showToast({ title: "请填写联系人", icon: "none" });
      return;
    }
    if (!/^1\d{10}$/.test(phone)) {
      wx.showToast({ title: "手机号格式不对", icon: "none" });
      return;
    }
    if (deliveryMethod === "express" && !address) {
      wx.showToast({ title: "请先选择收货地址", icon: "none" });
      return;
    }
    if (!draft && !referenceImage) {
      wx.showToast({ title: "请上传参考图", icon: "none" });
      return;
    }

    const order = createOrder({
      type: "custom",
      status: "待确认",
      amount: estimatePrice,
      items: [
        {
          productId: "custom_service",
          title: "拼豆图定制服务",
          spec: draft ? `${draft.gridWidth} x ${draft.gridHeight}` : `${sizeValue} x ${sizeValue}`,
          count: 1,
          price: estimatePrice
        }
      ],
      receiver: {
        name: contactName,
        phone
      },
      address: deliveryMethod === "express" ? address : null,
      deliveryMethod,
      note: remark || "",
      customData: {
        style,
        draft,
        referenceImage
      }
    });

    wx.showModal({
      title: "提交成功",
      content: `订单号 ${order.id}，我们会先确认图稿后再收款。`,
      showCancel: false,
      success: () => {
        wx.switchTab({
          url: "/pages/orders/index"
        });
      }
    });
  }
});

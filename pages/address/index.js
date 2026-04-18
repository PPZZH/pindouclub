const {
  getAddresses,
  addAddress,
  setDefaultAddress,
  removeAddress,
  saveSelectedAddress
} = require("../../utils/store");

Page({
  data: {
    selectMode: false,
    addresses: [],
    form: {
      receiver: "",
      phone: "",
      region: "",
      detail: "",
      isDefault: true
    }
  },

  onLoad(query) {
    this.setData({
      selectMode: query.select === "1"
    });
  },

  onShow() {
    this.setData({
      addresses: getAddresses()
    });
  },

  handleInput(event) {
    const { field } = event.currentTarget.dataset;
    const value = event.detail.value || "";
    this.setData({
      [`form.${field}`]: value
    });
  },

  handleSwitchDefault(event) {
    this.setData({
      "form.isDefault": !!event.detail.value
    });
  },

  handleAddAddress() {
    const { receiver, phone, region, detail, isDefault } = this.data.form;
    if (!receiver.trim()) {
      wx.showToast({ title: "请填写收件人", icon: "none" });
      return;
    }
    if (!/^1\d{10}$/.test(phone)) {
      wx.showToast({ title: "手机号格式不对", icon: "none" });
      return;
    }
    if (!region.trim() || !detail.trim()) {
      wx.showToast({ title: "请填写完整地址", icon: "none" });
      return;
    }

    const addresses = addAddress({
      receiver,
      phone,
      region,
      detail,
      isDefault
    });

    this.setData({
      addresses,
      form: {
        receiver: "",
        phone: "",
        region: "",
        detail: "",
        isDefault: false
      }
    });

    wx.showToast({
      title: "地址已添加",
      icon: "success"
    });
  },

  handleSetDefault(event) {
    const { id } = event.currentTarget.dataset;
    if (this.data.selectMode) {
      // 仅选择本次使用的地址，不修改全局默认
      saveSelectedAddress(id);
      wx.navigateBack();
    } else {
      const addresses = setDefaultAddress(id);
      this.setData({ addresses });
    }
  },

  handleDelete(event) {
    const { id } = event.currentTarget.dataset;
    const addresses = removeAddress(id);
    this.setData({ addresses });
  }
});

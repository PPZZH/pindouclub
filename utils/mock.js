const PRODUCTS = [
  {
    id: "p001",
    title: "星星钥匙扣",
    category: "keychain",
    cover: "https://images.unsplash.com/photo-1512568400610-62da28bc8a13?auto=format&fit=crop&w=600&q=80",
    price: 29,
    cycle: "2-3天",
    specs: ["单面", "双面"],
    desc: "经典新手款，适合做礼物。"
  },
  {
    id: "p002",
    title: "头像拼豆立牌",
    category: "stand",
    cover: "https://images.unsplash.com/photo-1514924013411-cbf25faa35bb?auto=format&fit=crop&w=600&q=80",
    price: 88,
    cycle: "4-6天",
    specs: ["8cm", "12cm"],
    desc: "按照片定制，支持底座。"
  },
  {
    id: "p003",
    title: "宠物像拼豆挂件",
    category: "pet",
    cover: "https://images.unsplash.com/photo-1517423440428-a5a00ad493e8?auto=format&fit=crop&w=600&q=80",
    price: 66,
    cycle: "3-5天",
    specs: ["圆角款", "边框款"],
    desc: "保留宠物表情细节，推荐 64x64。"
  },
  {
    id: "p004",
    title: "情侣像素摆件",
    category: "gift",
    cover: "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=600&q=80",
    price: 128,
    cycle: "5-7天",
    specs: ["单层", "叠层"],
    desc: "纪念日热门定制款。"
  },
  {
    id: "p005",
    title: "节日主题冰箱贴",
    category: "magnet",
    cover: "https://images.unsplash.com/photo-1519996529931-28324d5a630e?auto=format&fit=crop&w=600&q=80",
    price: 39,
    cycle: "2-3天",
    specs: ["圣诞", "生日", "新年"],
    desc: "可做系列主题，适合批量。"
  }
];

const WORKS = [
  {
    id: "w001",
    title: "猫咪像素头像",
    category: "宠物",
    cover: "https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=700&q=80",
    tags: ["宠物", "头像", "64x64"],
    priceRange: "¥59-¥99",
    desc: "通过色板约束，保留脸部高光和胡须层次。"
  },
  {
    id: "w002",
    title: "动漫风双人像",
    category: "情侣",
    cover: "https://images.unsplash.com/photo-1511300636408-a63a89df3482?auto=format&fit=crop&w=700&q=80",
    tags: ["情侣", "礼物", "96x96"],
    priceRange: "¥129-¥199",
    desc: "高分辨率适合做桌面摆件，支持双层拼接。"
  },
  {
    id: "w003",
    title: "节日祝福图",
    category: "节日",
    cover: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=700&q=80",
    tags: ["节日", "贺卡", "48x48"],
    priceRange: "¥39-¥69",
    desc: "适合小尺寸快速出货，颜色饱和度高。"
  },
  {
    id: "w004",
    title: "像素风游戏角色",
    category: "IP",
    cover: "https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?auto=format&fit=crop&w=700&q=80",
    tags: ["IP", "游戏", "96x96"],
    priceRange: "¥99-¥169",
    desc: "线条清晰，推荐中高对比素材。"
  }
];

const ORDER_STATUS = [
  "待确认",
  "待付款",
  "制作中",
  "已发货",
  "已完成"
];

module.exports = {
  PRODUCTS,
  WORKS,
  ORDER_STATUS
};

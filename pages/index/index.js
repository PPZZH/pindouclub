const {
  BEAD_PALETTE,
  SIZES,
  mapToPaletteIndex,
  buildColorStats,
  cleanColorGrid,
  stripBackground
} = require("../../utils/bead");
const { saveDraft, getCart } = require("../../utils/store");

Page({
  sourceCanvasNode: null,
  resultCanvasNode: null,
  rawBeadGrid: [],
  beadGrid: [],
  beadGridWidth: 0,
  beadGridHeight: 0,

  data: {
    imagePath: "",
    generatedImage: "",
    selectedSize: 48,
    sizes: SIZES,
    generating: false,
    colorStats: [],
    totalBeads: 0,
    gridText: "--",
    sizeEstimate: "--",
    showGridLine: true,
    smartClean: true,
    autoCrop: true,
    preCutout: false,
    stripBg: false,
    activePaletteIndex: -1,
    palette: BEAD_PALETTE,
    cartCount: 0,
    hasPreviewed: false,
    foldColorCount: 10,
    displayColorStats: [],
    canExpandColors: false,
    showAllColors: false
  },

  onReady() {
    this.prepareCanvasNodes();
  },

  onShow() {
    const cart = getCart();
    const cartCount = cart.reduce((sum, item) => sum + item.count, 0);
    this.setData({ cartCount });
  },

  handleChooseImage() {
    wx.chooseMedia({
      count: 1,
      mediaType: ["image"],
      sizeType: ["compressed"],
      sourceType: ["album", "camera"],
      success: (res) => {
        const [file] = res.tempFiles || [];
        if (!file) return;

        this.setData({
          imagePath: file.tempFilePath,
          generatedImage: "",
          colorStats: [],
          displayColorStats: [],
          canExpandColors: false,
          showAllColors: false,
          totalBeads: 0,
          gridText: "--",
          sizeEstimate: "--",
          activePaletteIndex: -1,
          hasPreviewed: false
        });
        this.beadGrid = [];
        this.rawBeadGrid = [];
        this.beadGridWidth = 0;
        this.beadGridHeight = 0;
      }
    });
  },

  handleSelectSize(event) {
    const { value } = event.currentTarget.dataset;
    this.setData({ selectedSize: Number(value) });
  },

  async handleGenerate() {
    if (!this.data.imagePath) {
      wx.showToast({
        title: "先选择图片",
        icon: "none"
      });
      return;
    }

    this.setData({ generating: true });

    try {
      const imageInfo = await this.getImageInfo(this.data.imagePath);
      const imageData = await this.readImagePixels(imageInfo);
      const rawGridData = this.buildRawBeadGrid(imageData);
      const cleanedGridData = this.applySmartClean(rawGridData, this.data.smartClean);
      const beadGridData = this.applyStripBg(cleanedGridData);
      const result = await this.renderBeadImage(beadGridData);

      this.rawBeadGrid = rawGridData.colorIndexGrid;
      this.beadGrid = beadGridData.colorIndexGrid;
      this.beadGridWidth = beadGridData.gridWidth;
      this.beadGridHeight = beadGridData.gridHeight;
      this.setResultData(result, {
        collapseColors: true,
        resetActivePalette: true
      });

      wx.showToast({
        title: "生成完成",
        icon: "success"
      });
    } catch (error) {
      console.error(error);
      wx.showToast({
        title: "生成失败，请重试",
        icon: "none"
      });
    } finally {
      this.setData({ generating: false });
    }
  },

  async handleSaveImage() {
    if (!this.data.generatedImage) {
      return;
    }
    if (!this.data.hasPreviewed) {
      wx.showToast({
        title: "先点图片预览确认",
        icon: "none"
      });
      return;
    }

    try {
      await this.saveImageToAlbum(this.data.generatedImage);
      wx.showToast({
        title: "已保存到相册",
        icon: "success"
      });
    } catch (error) {
      console.error(error);
      wx.showToast({
        title: "保存失败，请检查权限",
        icon: "none"
      });
    }
  },

  handleToggleGridLine(event) {
    const showGridLine = !!event.detail.value;
    this.setData({ showGridLine });
    if (!this.beadGrid.length) return;
    this.renderBeadImage({
      colorIndexGrid: this.beadGrid,
      gridWidth: this.beadGridWidth,
      gridHeight: this.beadGridHeight
    }).then((result) => {
      this.setResultData(result);
    });
  },

  async handleToggleSmartClean(event) {
    const smartClean = !!event.detail.value;
    this.setData({ smartClean });
    if (!this.rawBeadGrid.length) return;

    const cleanedGridData = this.applySmartClean(
      {
        colorIndexGrid: this.rawBeadGrid,
        gridWidth: this.beadGridWidth,
        gridHeight: this.beadGridHeight
      },
      smartClean
    );
    const beadGridData = this.applyStripBg(cleanedGridData);
    this.beadGrid = beadGridData.colorIndexGrid;

    const result = await this.renderBeadImage(beadGridData);
    this.setResultData(result);
  },

  async handleToggleStripBg(event) {
    const stripBg = !!event.detail.value;
    this.setData({ stripBg });
    if (!this.rawBeadGrid.length) return;

    const cleanedGridData = this.applySmartClean(
      {
        colorIndexGrid: this.rawBeadGrid,
        gridWidth: this.beadGridWidth,
        gridHeight: this.beadGridHeight
      },
      this.data.smartClean
    );
    const beadGridData = this.applyStripBg(cleanedGridData, stripBg);
    this.beadGrid = beadGridData.colorIndexGrid;

    const result = await this.renderBeadImage(beadGridData);
    this.setResultData(result, {
      resetActivePalette: true
    });
  },

  handleTogglePreCutout(event) {
    this.setData(
      {
        preCutout: !!event.detail.value
      },
      () => {
        if (this.data.imagePath) {
          this.handleGenerate();
        }
      }
    );
  },

  applyStripBg(gridData, override) {
    const should = typeof override === "boolean" ? override : this.data.stripBg;
    if (!should) return { ...gridData, colorIndexGrid: gridData.colorIndexGrid.slice() };
    return {
      ...gridData,
      colorIndexGrid: stripBackground(gridData.colorIndexGrid, gridData.gridWidth, gridData.gridHeight)
    };
  },

  handleToggleAutoCrop(event) {
    this.setData(
      {
        autoCrop: !!event.detail.value
      },
      () => {
        if (this.data.imagePath) {
          this.handleGenerate();
        }
      }
    );
  },

  handlePickSourceColor(event) {
    const { index } = event.currentTarget.dataset;
    this.setData({ activePaletteIndex: Number(index) });
  },

  handlePreviewGenerated() {
    if (!this.data.generatedImage) return;
    this.setData({ hasPreviewed: true });
    wx.previewImage({
      current: this.data.generatedImage,
      urls: [this.data.generatedImage]
    });
  },

  handleToggleColorList() {
    if (!this.data.canExpandColors) return;
    const showAllColors = !this.data.showAllColors;
    this.setData({
      showAllColors,
      displayColorStats: showAllColors
        ? this.data.colorStats
        : this.data.colorStats.slice(0, this.data.foldColorCount)
    });
  },

  async handleReplaceColor(event) {
    const { index } = event.currentTarget.dataset;
    const replaceTo = Number(index);
    const replaceFrom = this.data.activePaletteIndex;

    if (replaceFrom < 0) {
      wx.showToast({
        title: "先点一个要替换的颜色",
        icon: "none"
      });
      return;
    }

    if (!this.beadGrid.length) {
      return;
    }

    this.beadGrid = this.beadGrid.map((colorIndex) =>
      colorIndex === replaceFrom ? replaceTo : colorIndex
    );

    const result = await this.renderBeadImage({
      colorIndexGrid: this.beadGrid,
      gridWidth: this.beadGridWidth,
      gridHeight: this.beadGridHeight
    });

    this.setResultData(result, {
      resetActivePalette: true
    });
  },

  handleGoCustomize() {
    if (!this.data.generatedImage) {
      wx.showToast({
        title: "先生成拼豆图",
        icon: "none"
      });
      return;
    }
    wx.navigateTo({
      url: "/pages/customize/index?from=draft"
    });
  },

  handleGoGallery() {
    wx.switchTab({
      url: "/pages/gallery/index"
    });
  },

  handleGoCart() {
    wx.navigateTo({
      url: "/pages/shop-cart/index"
    });
  },

  getImageInfo(src) {
    return new Promise((resolve, reject) => {
      wx.getImageInfo({
        src,
        success: resolve,
        fail: reject
      });
    });
  },

  saveImageToAlbum(filePath) {
    return new Promise((resolve, reject) => {
      wx.saveImageToPhotosAlbum({
        filePath,
        success: resolve,
        fail: reject
      });
    });
  },

  async readImagePixels(imageInfo) {
    const canvasNode = await this.getCanvasNode("sourceCanvas");
    const ctx = canvasNode.getContext("2d");
    const tempCanvasNode = await this.getCanvasNode("resultCanvas");
    const tempCtx = tempCanvasNode.getContext("2d");

    const image = canvasNode.createImage();

    return new Promise((resolve, reject) => {
      image.onload = () => {
        const probeWidth = Math.max(48, Math.min(220, imageInfo.width));
        const probeHeight = Math.max(
          48,
          Math.round((probeWidth * imageInfo.height) / imageInfo.width)
        );

        canvasNode.width = probeWidth;
        canvasNode.height = probeHeight;
        ctx.clearRect(0, 0, probeWidth, probeHeight);
        ctx.drawImage(image, 0, 0, probeWidth, probeHeight);

        const gridWidth = this.data.selectedSize;
        const gridHeight = this.data.selectedSize;
        const probeData = ctx.getImageData(0, 0, probeWidth, probeHeight).data;
        const cropRect = this.data.autoCrop
          ? this.detectSubjectRect(probeData, probeWidth, probeHeight)
          : { x: 0, y: 0, width: probeWidth, height: probeHeight };

        const mappedRect = {
          x: Math.max(0, Math.floor((cropRect.x / probeWidth) * imageInfo.width)),
          y: Math.max(0, Math.floor((cropRect.y / probeHeight) * imageInfo.height)),
          width: Math.max(1, Math.ceil((cropRect.width / probeWidth) * imageInfo.width)),
          height: Math.max(1, Math.ceil((cropRect.height / probeHeight) * imageInfo.height))
        };
        const sourceRect = this.expandRectWithinBounds(
          mappedRect,
          imageInfo.width,
          imageInfo.height,
          this.getSafeCropPaddingRatio(gridWidth)
        );

        const sourceX = sourceRect.x;
        const sourceY = sourceRect.y;
        const sourceWidth = sourceRect.width;
        const sourceHeight = sourceRect.height;

        const enablePreCutout = this.data.preCutout && gridWidth >= 96;
        const needSafeInset = enablePreCutout || this.data.stripBg;
        const outputInset = needSafeInset ? this.getOutputInset(gridWidth) : 0;
        const drawRect = this.getContainDrawRect(
          sourceWidth,
          sourceHeight,
          gridWidth,
          outputInset
        );
        const drawX = drawRect.x;
        const drawY = drawRect.y;
        const drawWidth = drawRect.width;
        const drawHeight = drawRect.height;

        canvasNode.width = gridWidth;
        canvasNode.height = gridHeight;
        ctx.clearRect(0, 0, gridWidth, gridHeight);

        if (enablePreCutout) {
          // Run cutout in a larger working size to avoid low-res leakage,
          // then downscale to target grid.
          const upscale = gridWidth <= 64 ? 3 : gridWidth <= 96 ? 2 : 1;
          const workLong = Math.min(
            560,
            Math.max(240, gridWidth, gridWidth * upscale * 2)
          );
          const sourceRatio = sourceWidth / sourceHeight;
          const workWidth = sourceRatio >= 1
            ? workLong
            : Math.max(1, Math.round(workLong * sourceRatio));
          const workHeight = sourceRatio >= 1
            ? Math.max(1, Math.round(workLong / sourceRatio))
            : workLong;

          tempCanvasNode.width = workWidth;
          tempCanvasNode.height = workHeight;
          tempCtx.clearRect(0, 0, workWidth, workHeight);
          tempCtx.drawImage(
            image,
            sourceX,
            sourceY,
            sourceWidth,
            sourceHeight,
            0,
            0,
            workWidth,
            workHeight
          );

          const workImageData = tempCtx.getImageData(0, 0, workWidth, workHeight);
          const cutoutData = this.applyPreCutout(workImageData.data, workWidth, workHeight);
          if (cutoutData !== workImageData.data) {
            workImageData.data.set(cutoutData);
            tempCtx.putImageData(workImageData, 0, 0);
          }

          const prevSmooth = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            tempCanvasNode,
            0,
            0,
            workWidth,
            workHeight,
            drawX,
            drawY,
            drawWidth,
            drawHeight
          );
          ctx.imageSmoothingEnabled = prevSmooth;

          const maybeCut = ctx.getImageData(0, 0, gridWidth, gridHeight);
          if (this.isCutoutMaskSuspicious(maybeCut.data, gridWidth, gridHeight)) {
            // Fallback: if mask looks broken, render without cutout.
            const smooth = ctx.imageSmoothingEnabled;
            ctx.clearRect(0, 0, gridWidth, gridHeight);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(
              image,
              sourceX,
              sourceY,
              sourceWidth,
              sourceHeight,
              drawX,
              drawY,
              drawWidth,
              drawHeight
            );
            ctx.imageSmoothingEnabled = smooth;
          }
        } else {
          const prevSmooth = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            image,
            sourceX,
            sourceY,
            sourceWidth,
            sourceHeight,
            drawX,
            drawY,
            drawWidth,
            drawHeight
          );
          ctx.imageSmoothingEnabled = prevSmooth;
        }

        const imageData = ctx.getImageData(0, 0, gridWidth, gridHeight);
        const data = imageData.data;
        resolve({
          data,
          gridWidth,
          gridHeight
        });
      };
      image.onerror = reject;
      image.src = imageInfo.path;
    });
  },

  getSafeCropPaddingRatio(gridWidth) {
    if (gridWidth <= 32) return 0.12;
    if (gridWidth <= 48) return 0.1;
    if (gridWidth <= 64) return 0.09;
    if (gridWidth <= 96) return 0.08;
    return 0.07;
  },

  expandRectWithinBounds(rect, maxWidth, maxHeight, padRatio) {
    const padX = Math.max(1, Math.round(rect.width * padRatio));
    const padY = Math.max(1, Math.round(rect.height * padRatio));

    let x = Math.max(0, rect.x - padX);
    let y = Math.max(0, rect.y - padY);
    let right = Math.min(maxWidth, rect.x + rect.width + padX);
    let bottom = Math.min(maxHeight, rect.y + rect.height + padY);

    if (right <= x) right = Math.min(maxWidth, x + 1);
    if (bottom <= y) bottom = Math.min(maxHeight, y + 1);

    return {
      x,
      y,
      width: Math.max(1, right - x),
      height: Math.max(1, bottom - y)
    };
  },

  getContainDrawRect(sourceWidth, sourceHeight, gridSize, inset = 0) {
    const box = Math.max(1, gridSize - inset * 2);
    const ratio = sourceWidth / sourceHeight;
    let width = box;
    let height = box;
    if (ratio > 1) {
      height = Math.max(1, Math.round(box / ratio));
    } else if (ratio < 1) {
      width = Math.max(1, Math.round(box * ratio));
    }
    return {
      x: Math.floor((gridSize - width) / 2),
      y: Math.floor((gridSize - height) / 2),
      width,
      height
    };
  },

  getOutputInset(gridWidth) {
    if (gridWidth <= 48) return 1;
    if (gridWidth <= 96) return 1;
    return 1;
  },

  getBorderColorModel(rgba, width, height) {
    const pixels = [];
    const pushRgb = (x, y) => {
      const idx = (y * width + x) * 4;
      const alpha = rgba[idx + 3];
      if (alpha < 20) return;
      pixels.push([rgba[idx], rgba[idx + 1], rgba[idx + 2]]);
    };

    for (let x = 0; x < width; x += 1) {
      pushRgb(x, 0);
      pushRgb(x, height - 1);
    }
    for (let y = 1; y < height - 1; y += 1) {
      pushRgb(0, y);
      pushRgb(width - 1, y);
    }
    if (!pixels.length) return null;

    const sum = pixels.reduce(
      (acc, rgb) => [acc[0] + rgb[0], acc[1] + rgb[1], acc[2] + rgb[2]],
      [0, 0, 0]
    );
    const mean = [sum[0] / pixels.length, sum[1] / pixels.length, sum[2] / pixels.length];
    const max = Math.max(mean[0], mean[1], mean[2]);
    const min = Math.min(mean[0], mean[1], mean[2]);
    const sat = max <= 0 ? 0 : (max - min) / max;

    // Near-white/gray background is hard to separate from white subject;
    // skip auto cutout to avoid body loss.
    if (max > 220 && sat < 0.12) return null;

    const distances = pixels.map((rgb) => {
      const dr = rgb[0] - mean[0];
      const dg = rgb[1] - mean[1];
      const db = rgb[2] - mean[2];
      return dr * dr + dg * dg + db * db;
    });
    distances.sort((a, b) => a - b);
    const p80 = distances[Math.min(distances.length - 1, Math.floor(distances.length * 0.8))];

    // Border color is too complex, skip auto cutout.
    if (p80 > 9000) return null;

    const threshold = Math.max(1000, Math.min(5500, p80 * 1.25 + 450));
    return {
      mean,
      threshold
    };
  },

  applyPreCutout(rgba, width, height) {
    const model = this.getBorderColorModel(rgba, width, height);
    if (!model) return rgba;

    const out = new Uint8ClampedArray(rgba);
    const visited = new Uint8Array(width * height);
    const queue = [];
    const isBg = (pixelIndex) => {
      if (out[pixelIndex + 3] < 20) return true;
      const dr = out[pixelIndex] - model.mean[0];
      const dg = out[pixelIndex + 1] - model.mean[1];
      const db = out[pixelIndex + 2] - model.mean[2];
      return dr * dr + dg * dg + db * db <= model.threshold;
    };

    for (let x = 0; x < width; x += 1) {
      const top = x;
      const bottom = (height - 1) * width + x;
      if (isBg(top * 4)) queue.push(top);
      if (isBg(bottom * 4)) queue.push(bottom);
    }
    for (let y = 1; y < height - 1; y += 1) {
      const left = y * width;
      const right = y * width + (width - 1);
      if (isBg(left * 4)) queue.push(left);
      if (isBg(right * 4)) queue.push(right);
    }

    let head = 0;
    let removed = 0;
    while (head < queue.length) {
      const idx = queue[head++];
      if (visited[idx]) continue;
      visited[idx] = 1;
      const p = idx * 4;
      if (!isBg(p)) continue;

      out[p + 3] = 0;
      removed += 1;

      const x = idx % width;
      const y = (idx - x) / width;
      if (x > 0) queue.push(idx - 1);
      if (x < width - 1) queue.push(idx + 1);
      if (y > 0) queue.push(idx - width);
      if (y < height - 1) queue.push(idx + width);
    }

    const total = width * height;
    if (removed < total * 0.05 || removed > total * 0.9) {
      return rgba;
    }

    // Protect the centered subject area: if too much center is removed,
    // this cutout likely leaked into the object body.
    const cx1 = Math.floor(width * 0.2);
    const cx2 = Math.ceil(width * 0.8);
    const cy1 = Math.floor(height * 0.2);
    const cy2 = Math.ceil(height * 0.8);
    let removedInCenter = 0;
    let centerArea = 0;
    for (let y = cy1; y < cy2; y += 1) {
      for (let x = cx1; x < cx2; x += 1) {
        centerArea += 1;
        const idx = (y * width + x) * 4;
        if (out[idx + 3] <= 0) removedInCenter += 1;
      }
    }
    if (centerArea > 0 && removedInCenter / centerArea > 0.14) {
      return rgba;
    }

    const repaired = this.repairForegroundMask(out, rgba, width, height);

    let remainCount = 0;
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const idx = (y * width + x) * 4;
        if (repaired[idx + 3] <= 0) continue;
        remainCount += 1;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }

    if (remainCount < total * 0.08) {
      return rgba;
    }
    const bboxArea = (maxX - minX + 1) * (maxY - minY + 1);
    if (bboxArea < total * 0.12) {
      return rgba;
    }

    return repaired;
  },

  repairForegroundMask(out, original, width, height) {
    const repaired = new Uint8ClampedArray(out);
    const isOpaque = (arr, x, y) => arr[(y * width + x) * 4 + 3] > 0;

    // Pass 1: close tiny cracks in outline to prevent flood leaking into subject.
    for (let pass = 0; pass < 2; pass += 1) {
      const next = new Uint8ClampedArray(repaired);
      for (let y = 1; y < height - 1; y += 1) {
        for (let x = 1; x < width - 1; x += 1) {
          const idx = (y * width + x) * 4;
          if (repaired[idx + 3] > 0) continue;
          let opaqueNeighbors = 0;
          for (let ny = y - 1; ny <= y + 1; ny += 1) {
            for (let nx = x - 1; nx <= x + 1; nx += 1) {
              if (nx === x && ny === y) continue;
              if (isOpaque(repaired, nx, ny)) opaqueNeighbors += 1;
            }
          }
          if (opaqueNeighbors >= 6) {
            next[idx] = original[idx];
            next[idx + 1] = original[idx + 1];
            next[idx + 2] = original[idx + 2];
            next[idx + 3] = Math.max(180, original[idx + 3]);
          }
        }
      }
      repaired.set(next);
    }

    // Pass 2: fill transparent holes that are not connected to edges.
    const visited = new Uint8Array(width * height);
    const queue = [];
    const pushIfEdgeTransparent = (x, y) => {
      const idx = y * width + x;
      if (visited[idx]) return;
      if (repaired[idx * 4 + 3] > 0) return;
      visited[idx] = 1;
      queue.push(idx);
    };

    for (let x = 0; x < width; x += 1) {
      pushIfEdgeTransparent(x, 0);
      pushIfEdgeTransparent(x, height - 1);
    }
    for (let y = 1; y < height - 1; y += 1) {
      pushIfEdgeTransparent(0, y);
      pushIfEdgeTransparent(width - 1, y);
    }

    let head = 0;
    while (head < queue.length) {
      const idx = queue[head++];
      const x = idx % width;
      const y = (idx - x) / width;
      const neighbors = [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1]
      ];
      neighbors.forEach(([nx, ny]) => {
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) return;
        const ni = ny * width + nx;
        if (visited[ni]) return;
        if (repaired[ni * 4 + 3] > 0) return;
        visited[ni] = 1;
        queue.push(ni);
      });
    }

    const maxHoleArea = Math.max(4, Math.floor(width * height * 0.08));
    for (let y = 1; y < height - 1; y += 1) {
      for (let x = 1; x < width - 1; x += 1) {
        const seed = y * width + x;
        if (visited[seed]) continue;
        if (repaired[seed * 4 + 3] > 0) continue;

        const component = [];
        const q = [seed];
        visited[seed] = 1;
        let h = 0;
        while (h < q.length) {
          const idx = q[h++];
          component.push(idx);
          const cx = idx % width;
          const cy = (idx - cx) / width;
          const neighbors = [
            [cx - 1, cy],
            [cx + 1, cy],
            [cx, cy - 1],
            [cx, cy + 1]
          ];
          neighbors.forEach(([nx, ny]) => {
            if (nx < 0 || ny < 0 || nx >= width || ny >= height) return;
            const ni = ny * width + nx;
            if (visited[ni]) return;
            if (repaired[ni * 4 + 3] > 0) return;
            visited[ni] = 1;
            q.push(ni);
          });
        }

        if (component.length <= maxHoleArea) {
          component.forEach((idx) => {
            const p = idx * 4;
            repaired[p] = original[p];
            repaired[p + 1] = original[p + 1];
            repaired[p + 2] = original[p + 2];
            repaired[p + 3] = Math.max(180, original[p + 3]);
          });
        }
      }
    }

    return repaired;
  },

  isCutoutMaskSuspicious(rgba, width, height) {
    const cx1 = Math.floor(width * 0.2);
    const cx2 = Math.ceil(width * 0.8);
    const cy1 = Math.floor(height * 0.2);
    const cy2 = Math.ceil(height * 0.8);
    let centerTransparent = 0;
    let centerArea = 0;
    let borderOpaque = 0;
    let borderArea = 0;

    let opaqueCount = 0;
    const opaqueMask = new Uint8Array(width * height);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const idx = (y * width + x) * 4;
        const opaque = rgba[idx + 3] > 20 ? 1 : 0;
        const i = y * width + x;
        opaqueMask[i] = opaque;
        if (opaque) opaqueCount += 1;
        if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
          borderArea += 1;
          if (opaque) borderOpaque += 1;
        }

        if (x >= cx1 && x < cx2 && y >= cy1 && y < cy2) {
          centerArea += 1;
          if (!opaque) centerTransparent += 1;
        }
      }
    }

    if (!opaqueCount) return true;
    if (centerArea > 0 && centerTransparent / centerArea > 0.24) return true;
    const borderOpaqueLimit = width <= 64 ? 0.5 : 0.38;
    if (borderArea > 0 && borderOpaque / borderArea > borderOpaqueLimit) return true;

    const visited = new Uint8Array(width * height);
    let componentCount = 0;
    let largestComponent = 0;
    for (let i = 0; i < opaqueMask.length; i += 1) {
      if (!opaqueMask[i] || visited[i]) continue;
      componentCount += 1;
      const queue = [i];
      visited[i] = 1;
      let size = 0;
      let head = 0;
      while (head < queue.length) {
        const idx = queue[head++];
        size += 1;
        const x = idx % width;
        const y = (idx - x) / width;
        const neighbors = [
          [x - 1, y],
          [x + 1, y],
          [x, y - 1],
          [x, y + 1]
        ];
        neighbors.forEach(([nx, ny]) => {
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) return;
          const ni = ny * width + nx;
          if (!opaqueMask[ni] || visited[ni]) return;
          visited[ni] = 1;
          queue.push(ni);
        });
      }
      if (size > largestComponent) largestComponent = size;
    }

    const fragmentedLimit = width <= 64 ? 4 : 6;
    const largestRatioLimit = width <= 64 ? 0.93 : 0.9;
    if (componentCount >= fragmentedLimit && largestComponent / opaqueCount < largestRatioLimit) {
      return true;
    }
    return false;
  },

  detectSubjectRect(data, width, height) {
    const borderPixels = [];
    const pushPixel = (x, y) => {
      const idx = (y * width + x) * 4;
      borderPixels.push([data[idx], data[idx + 1], data[idx + 2]]);
    };

    for (let x = 0; x < width; x += 1) {
      pushPixel(x, 0);
      pushPixel(x, height - 1);
    }
    for (let y = 1; y < height - 1; y += 1) {
      pushPixel(0, y);
      pushPixel(width - 1, y);
    }

    const avg = borderPixels.reduce(
      (sum, pixel) => [sum[0] + pixel[0], sum[1] + pixel[1], sum[2] + pixel[2]],
      [0, 0, 0]
    );
    const baseRgb = [
      Math.round(avg[0] / borderPixels.length),
      Math.round(avg[1] / borderPixels.length),
      Math.round(avg[2] / borderPixels.length)
    ];

    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    let found = 0;

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const idx = (y * width + x) * 4;
        const dr = data[idx] - baseRgb[0];
        const dg = data[idx + 1] - baseRgb[1];
        const db = data[idx + 2] - baseRgb[2];
        const distance = dr * dr + dg * dg + db * db;
        if (distance > 3200) {
          found += 1;
          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x);
          maxY = Math.max(maxY, y);
        }
      }
    }

    if (!found) {
      return { x: 0, y: 0, width, height };
    }

    const areaRatio = found / (width * height);
    if (areaRatio > 0.92) {
      return { x: 0, y: 0, width, height };
    }

    const padX = Math.max(2, Math.round((maxX - minX + 1) * 0.1));
    const padY = Math.max(2, Math.round((maxY - minY + 1) * 0.1));

    const x = Math.max(0, minX - padX);
    const y = Math.max(0, minY - padY);
    const right = Math.min(width - 1, maxX + padX);
    const bottom = Math.min(height - 1, maxY + padY);

    return {
      x,
      y,
      width: right - x + 1,
      height: bottom - y + 1
    };
  },

  buildRawBeadGrid(imageData) {
    const { data, gridWidth, gridHeight } = imageData;
    const colorIndexGrid = [];

    for (let y = 0; y < gridHeight; y += 1) {
      for (let x = 0; x < gridWidth; x += 1) {
        const pixelIndex = (y * gridWidth + x) * 4;
        const alpha = data[pixelIndex + 3];
        if (alpha < 30) {
          colorIndexGrid.push(-1);
          continue;
        }

        const mappedIndex = mapToPaletteIndex([
          data[pixelIndex],
          data[pixelIndex + 1],
          data[pixelIndex + 2]
        ]);
        colorIndexGrid.push(mappedIndex);
      }
    }

    return {
      colorIndexGrid,
      gridWidth,
      gridHeight
    };
  },

  applySmartClean(gridData, smartClean) {
    const shouldClean = typeof smartClean === "boolean" ? smartClean : this.data.smartClean;
    if (!shouldClean) {
      return {
        ...gridData,
        colorIndexGrid: gridData.colorIndexGrid.slice()
      };
    }

    return {
      ...gridData,
      colorIndexGrid: cleanColorGrid(
        gridData.colorIndexGrid,
        gridData.gridWidth,
        gridData.gridHeight
      )
    };
  },

  setResultData(result, options = {}) {
    const {
      collapseColors = false,
      resetActivePalette = false
    } = options;
    const colorStats = result.colorStats || [];
    const canExpandColors = colorStats.length > this.data.foldColorCount;
    const showAllColors = canExpandColors
      ? (collapseColors ? false : this.data.showAllColors)
      : false;
    const displayColorStats = showAllColors
      ? colorStats
      : colorStats.slice(0, this.data.foldColorCount);

    this.setData({
      generatedImage: result.tempFilePath,
      colorStats,
      displayColorStats,
      canExpandColors,
      showAllColors,
      totalBeads: result.totalBeads,
      gridText: `${result.gridWidth} x ${result.gridHeight}`,
      sizeEstimate: `${(result.gridWidth * 0.5).toFixed(1)} x ${(result.gridHeight * 0.5).toFixed(1)} cm`,
      hasPreviewed: false,
      ...(resetActivePalette ? { activePaletteIndex: -1 } : {})
    });

    this.syncDraft(result);
  },

  async renderBeadImage(gridData) {
    const canvasNode = await this.getCanvasNode("resultCanvas");
    const ctx = canvasNode.getContext("2d");
    const { colorIndexGrid, gridWidth, gridHeight } = gridData;
    // 根据网格宽度自适应单元格大小，避免超大画布
    const cellSize = gridWidth <= 48 ? 14 : gridWidth <= 64 ? 12 : gridWidth <= 96 ? 10 : 8;

    canvasNode.width = gridWidth * cellSize;
    canvasNode.height = gridHeight * cellSize;

    ctx.clearRect(0, 0, canvasNode.width, canvasNode.height);
    if (!this.data.stripBg) {
      ctx.fillStyle = "#f9f3e8";
      ctx.fillRect(0, 0, canvasNode.width, canvasNode.height);
    }

    for (let y = 0; y < gridHeight; y += 1) {
      for (let x = 0; x < gridWidth; x += 1) {
        const gridIndex = y * gridWidth + x;
        const paletteIndex = colorIndexGrid[gridIndex];
        if (paletteIndex < 0) {
          continue;
        }

        const mapped = BEAD_PALETTE[paletteIndex];

        const left = x * cellSize;
        const top = y * cellSize;

        ctx.fillStyle = mapped.hex;
        ctx.fillRect(left, top, cellSize, cellSize);
        if (this.data.showGridLine) {
          ctx.strokeStyle = "rgba(46, 36, 27, 0.14)";
          ctx.strokeRect(left, top, cellSize, cellSize);
        }

        ctx.beginPath();
        ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
        ctx.arc(
          left + cellSize / 2,
          top + cellSize / 2,
          cellSize * 0.22,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }

    const colorStats = buildColorStats(colorIndexGrid);
    const tempFilePath = await this.exportCanvas(canvasNode, canvasNode.width, canvasNode.height);

    return {
      tempFilePath,
      colorStats,
      totalBeads: colorStats.reduce((sum, item) => sum + item.count, 0),
      gridWidth,
      gridHeight
    };
  },

  syncDraft(result) {
    saveDraft({
      preview: result.tempFilePath,
      sourceImage: this.data.imagePath,
      gridWidth: result.gridWidth,
      gridHeight: result.gridHeight,
      totalBeads: result.totalBeads,
      colorStats: result.colorStats
    });
  },

  prepareCanvasNodes() {
    const query = wx.createSelectorQuery().in(this);
    query.select("#sourceCanvas").fields({ node: true, size: true });
    query.select("#resultCanvas").fields({ node: true, size: true });
    query.exec((res) => {
      this.sourceCanvasNode = res && res[0] ? res[0].node : null;
      this.resultCanvasNode = res && res[1] ? res[1].node : null;
    });
  },

  getCanvasNode(type) {
    return new Promise((resolve, reject) => {
      const cachedNode = type === "sourceCanvas" ? this.sourceCanvasNode : this.resultCanvasNode;
      if (cachedNode) {
        resolve(cachedNode);
        return;
      }

      const query = wx.createSelectorQuery().in(this);
      query
        .select(`#${type}`)
        .fields({ node: true, size: true })
        .exec((res) => {
          const target = res && res[0];
          if (!target || !target.node) {
            reject(new Error(`Canvas not found: ${type}`));
            return;
          }

          if (type === "sourceCanvas") {
            this.sourceCanvasNode = target.node;
          } else {
            this.resultCanvasNode = target.node;
          }

          resolve(target.node);
        });
    });
  },

  exportCanvas(canvas, width, height) {
    return new Promise((resolve, reject) => {
      wx.canvasToTempFilePath({
        canvas,
        width,
        height,
        destWidth: width,
        destHeight: height,
        fileType: "png",
        success: (res) => resolve(res.tempFilePath),
        fail: reject
      });
    });
  }
});

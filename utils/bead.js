const BEAD_PALETTE = [
  // 白色 / 灰色
  { name: "纯白",   hex: "#FFFFFF", rgb: [255, 255, 255] },
  { name: "奶油白", hex: "#F7F1E5", rgb: [247, 241, 229] },
  { name: "浅灰",   hex: "#C8C8C8", rgb: [200, 200, 200] },
  { name: "薄荷灰", hex: "#A8BCB0", rgb: [168, 188, 176] },
  { name: "墨灰",   hex: "#54565A", rgb: [84, 86, 90]   },
  { name: "深棕黑", hex: "#261610", rgb: [38, 22, 16]   },
  { name: "黑色",   hex: "#222222", rgb: [34, 34, 34]   },
  // 肤色 / 棕色
  { name: "浅粉肤", hex: "#FFC8C3", rgb: [255, 200, 195] },
  { name: "蜜桃肤", hex: "#F79677", rgb: [247, 150, 119] },
  { name: "米杏",   hex: "#E7CBA9", rgb: [231, 203, 169] },
  { name: "焦糖",   hex: "#B87642", rgb: [184, 118, 66]  },
  { name: "可可棕", hex: "#6D4C41", rgb: [109, 76, 65]   },
  // 粉色 / 红色
  { name: "樱花粉", hex: "#F6B8C7", rgb: [246, 184, 199] },
  { name: "珊瑚橙", hex: "#E8583C", rgb: [232, 88, 60]   },
  { name: "正红",   hex: "#D8483E", rgb: [216, 72, 62]   },
  // 橙色 / 黄色
  { name: "橙子",   hex: "#F39C34", rgb: [243, 156, 52]  },
  { name: "亮金",   hex: "#E6B928", rgb: [230, 185, 40]  },
  { name: "柠檬黄", hex: "#F6D64A", rgb: [246, 214, 74]  },
  // 绿色
  { name: "亮草绿", hex: "#9CD629", rgb: [156, 214, 41]  },
  { name: "豆苗绿", hex: "#9DCB6C", rgb: [157, 203, 108] },
  { name: "森林绿", hex: "#4A8D5E", rgb: [74, 141, 94]   },
  // 蓝色
  { name: "天空蓝", hex: "#29ABE2", rgb: [41, 171, 226]  },
  { name: "湖水蓝", hex: "#62B7D9", rgb: [98, 183, 217]  },
  { name: "宝石蓝", hex: "#3867C8", rgb: [56, 103, 200]  },
  { name: "深海蓝", hex: "#1A3A8F", rgb: [26, 58, 143]   },
  // 紫色
  { name: "薰衣草", hex: "#A592D4", rgb: [165, 146, 212] }
];

const SIZES = [
  { label: "32 x 32",   value: 32  },
  { label: "48 x 48",   value: 48  },
  { label: "64 x 64",   value: 64  },
  { label: "96 x 96",   value: 96  },
  { label: "128 x 128", value: 128 }
];
const BLACK_INDEX = BEAD_PALETTE.findIndex((color) => color.name === "黑色");

function colorDistance(rgbA, rgbB) {
  return (
    Math.pow(rgbA[0] - rgbB[0], 2) +
    Math.pow(rgbA[1] - rgbB[1], 2) +
    Math.pow(rgbA[2] - rgbB[2], 2)
  );
}

function rgbSaturation(rgb) {
  const max = Math.max(rgb[0], rgb[1], rgb[2]);
  const min = Math.min(rgb[0], rgb[1], rgb[2]);
  return max === 0 ? 0 : (max - min) / max;
}

function rgbToHsv(rgb) {
  const r = rgb[0] / 255;
  const g = rgb[1] / 255;
  const b = rgb[2] / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0;
  if (delta > 0) {
    if (max === r) {
      h = ((g - b) / delta) % 6;
    } else if (max === g) {
      h = (b - r) / delta + 2;
    } else {
      h = (r - g) / delta + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
  }

  const s = max === 0 ? 0 : delta / max;
  const v = max;
  return { h, s, v };
}

function hueDistance(h1, h2) {
  const diff = Math.abs(h1 - h2);
  return Math.min(diff, 360 - diff);
}

const PALETTE_HSV = BEAD_PALETTE.map((item) => rgbToHsv(item.rgb));

function mapToPaletteIndex(targetRgb) {
  const max = Math.max(targetRgb[0], targetRgb[1], targetRgb[2]);
  const min = Math.min(targetRgb[0], targetRgb[1], targetRgb[2]);
  const value = max / 255;
  const saturation = max === 0 ? 0 : (max - min) / max;
  const targetHsv = rgbToHsv(targetRgb);

  // Keep near-white and near-black areas stable to reduce noisy color fragments.
  if (saturation < 0.03 && value > 0.93) return 0;
  if (value < 0.07) return BLACK_INDEX > -1 ? BLACK_INDEX : BEAD_PALETTE.length - 1;

  let winnerIndex = 0;
  let minScore = Number.MAX_SAFE_INTEGER;

  BEAD_PALETTE.forEach((color, index) => {
    const rgbDist = colorDistance(targetRgb, color.rgb);
    let score = rgbDist;
    const paletteHsv = PALETTE_HSV[index];

    if (targetHsv.s > 0.1 && paletteHsv.s > 0.08) {
      const hueDelta = hueDistance(targetHsv.h, paletteHsv.h);
      const satDelta = targetHsv.s - paletteHsv.s;
      const valDelta = targetHsv.v - paletteHsv.v;
      score = (
        rgbDist * 0.72 +
        hueDelta * hueDelta * 18 +
        satDelta * satDelta * 5200 +
        valDelta * valDelta * 1800
      );
    }

    if (score < minScore) {
      minScore = score;
      winnerIndex = index;
    }
  });

  return winnerIndex;
}

function mapToPalette(targetRgb) {
  return BEAD_PALETTE[mapToPaletteIndex(targetRgb)];
}

function buildColorStats(colorIndexGrid) {
  const counter = {};

  colorIndexGrid.forEach((index) => {
    if (index === -1) return;
    const color = BEAD_PALETTE[index];
    if (!color) return;
    counter[color.name] = counter[color.name]
      ? {
          ...counter[color.name],
          count: counter[color.name].count + 1
        }
      : {
          name: color.name,
          hex: color.hex,
          count: 1,
          paletteIndex: index
        };
  });

  return Object.values(counter).sort((a, b) => b.count - a.count);
}

function getDominantBorderColor(colorIndexGrid, gridWidth, gridHeight) {
  const counter = {};
  let total = 0;
  const add = (index) => {
    if (index < 0) return;
    counter[index] = (counter[index] || 0) + 1;
    total += 1;
  };

  for (let x = 0; x < gridWidth; x += 1) {
    add(colorIndexGrid[x]);
    add(colorIndexGrid[(gridHeight - 1) * gridWidth + x]);
  }

  for (let y = 1; y < gridHeight - 1; y += 1) {
    add(colorIndexGrid[y * gridWidth]);
    add(colorIndexGrid[y * gridWidth + (gridWidth - 1)]);
  }

  let dominantIndex = -1;
  let maxCount = 0;
  Object.keys(counter).forEach((key) => {
    const index = Number(key);
    const count = counter[key];
    if (count > maxCount) {
      maxCount = count;
      dominantIndex = index;
    }
  });

  return {
    dominantIndex,
    dominantCount: maxCount,
    totalCount: total
  };
}

function unifyNearBackgroundVariants(colorIndexGrid, gridWidth, gridHeight) {
  const { dominantIndex: dominant, dominantCount, totalCount } = getDominantBorderColor(
    colorIndexGrid,
    gridWidth,
    gridHeight
  );
  if (dominant < 0) return colorIndexGrid.slice();
  if (!totalCount || dominantCount / totalCount < 0.52) {
    return colorIndexGrid.slice();
  }

  let interiorDominant = 0;
  let interiorCount = 0;
  for (let y = 1; y < gridHeight - 1; y += 1) {
    for (let x = 1; x < gridWidth - 1; x += 1) {
      const idx = y * gridWidth + x;
      const value = colorIndexGrid[idx];
      if (value < 0) continue;
      interiorCount += 1;
      if (value === dominant) interiorDominant += 1;
    }
  }
  if (interiorCount > 0 && interiorDominant / interiorCount > 0.16) {
    return colorIndexGrid.slice();
  }

  const dominantRgb = BEAD_PALETTE[dominant].rgb;
  const distanceThreshold = gridWidth <= 64 ? 1000 : gridWidth <= 96 ? 1400 : 2000;
  return colorIndexGrid.map((index) => {
    if (index < 0) return index;
    if (index === dominant) return index;
    const distance = colorDistance(BEAD_PALETTE[index].rgb, dominantRgb);
    return distance <= distanceThreshold ? dominant : index;
  });
}

function removeIsolatedNoise(colorIndexGrid, gridWidth, gridHeight, passes = 1) {
  let current = colorIndexGrid.slice();

  for (let pass = 0; pass < passes; pass += 1) {
    const next = current.slice();

    for (let y = 0; y < gridHeight; y += 1) {
      for (let x = 0; x < gridWidth; x += 1) {
        const index = y * gridWidth + x;
        const currentColor = current[index];
        if (currentColor < 0) continue;

        const counter = {};
        let sameCount = 0;
        for (let ny = y - 1; ny <= y + 1; ny += 1) {
          for (let nx = x - 1; nx <= x + 1; nx += 1) {
            if (nx === x && ny === y) continue;
            if (nx < 0 || ny < 0 || nx >= gridWidth || ny >= gridHeight) continue;
            const neighbor = current[ny * gridWidth + nx];
            if (neighbor < 0) continue;
            counter[neighbor] = (counter[neighbor] || 0) + 1;
            if (neighbor === currentColor) sameCount += 1;
          }
        }

        let winner = currentColor;
        let winnerCount = 0;
        Object.keys(counter).forEach((key) => {
          const color = Number(key);
          const count = counter[key];
          if (count > winnerCount) {
            winnerCount = count;
            winner = color;
          }
        });

        // Only replace near-singleton pixels to keep detail from being over-smoothed.
        const currentSaturation = rgbSaturation(BEAD_PALETTE[currentColor].rgb);
        const minWinnerCount = currentSaturation > 0.5 ? 6 : 5;
        if (sameCount <= 0 && winner !== currentColor && winnerCount >= minWinnerCount) {
          next[index] = winner;
        }
      }
    }

    current = next;
  }

  return current;
}

function cleanColorGrid(colorIndexGrid, gridWidth, gridHeight) {
  const normalized = gridWidth >= 96
    ? unifyNearBackgroundVariants(colorIndexGrid, gridWidth, gridHeight)
    : colorIndexGrid.slice();
  const passes = gridWidth <= 64 ? 0 : gridWidth <= 96 ? 1 : 2;
  return removeIsolatedNoise(normalized, gridWidth, gridHeight, passes);
}

/**
 * 从边缘做洪水填充，将与背景色相连的像素全部设为 -1（透明），
 * 只保留主体。适合纯色/简单背景的图片。
 */
function stripBackground(colorIndexGrid, gridWidth, gridHeight) {
  const { dominantIndex: dominant, dominantCount, totalCount } = getDominantBorderColor(
    colorIndexGrid,
    gridWidth,
    gridHeight
  );
  if (dominant < 0) return colorIndexGrid.slice();
  if (!totalCount || dominantCount / totalCount < 0.42) {
    return colorIndexGrid.slice();
  }

  const result = colorIndexGrid.slice();
  const total = gridWidth * gridHeight;
  const visited = new Uint8Array(total);
  const queue = [];

  // If dominant border color also occupies a large interior area,
  // it is probably part of the subject (e.g. white body on white background).
  let interiorDominant = 0;
  let interiorCount = 0;
  for (let y = 1; y < gridHeight - 1; y += 1) {
    for (let x = 1; x < gridWidth - 1; x += 1) {
      const idx = y * gridWidth + x;
      const value = result[idx];
      if (value < 0) continue;
      interiorCount += 1;
      if (value === dominant) interiorDominant += 1;
    }
  }
  if (interiorCount > 0 && interiorDominant / interiorCount > 0.28) {
    return colorIndexGrid.slice();
  }

  // 把四条边上属于背景色的像素全部入队
  for (let x = 0; x < gridWidth; x++) {
    if (result[x] === dominant) queue.push(x);
    if (result[(gridHeight - 1) * gridWidth + x] === dominant)
      queue.push((gridHeight - 1) * gridWidth + x);
  }
  for (let y = 1; y < gridHeight - 1; y++) {
    if (result[y * gridWidth] === dominant) queue.push(y * gridWidth);
    if (result[y * gridWidth + (gridWidth - 1)] === dominant)
      queue.push(y * gridWidth + (gridWidth - 1));
  }

  // BFS 洪水填充
  let head = 0;
  let removedCount = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    if (visited[idx]) continue;
    visited[idx] = 1;
    result[idx] = -1;
    removedCount += 1;

    const x = idx % gridWidth;
    const y = (idx - x) / gridWidth;
    if (x > 0 && !visited[idx - 1] && result[idx - 1] === dominant) queue.push(idx - 1);
    if (x < gridWidth - 1 && !visited[idx + 1] && result[idx + 1] === dominant) queue.push(idx + 1);
    if (y > 0 && !visited[idx - gridWidth] && result[idx - gridWidth] === dominant) {
      queue.push(idx - gridWidth);
    }
    if (
      y < gridHeight - 1 &&
      !visited[idx + gridWidth] &&
      result[idx + gridWidth] === dominant
    ) {
      queue.push(idx + gridWidth);
    }
  }

  // If almost nothing got removed, keep original to avoid tiny artifacts.
  if (removedCount < total * 0.04) {
    return colorIndexGrid.slice();
  }

  let remainCount = 0;
  let minX = gridWidth;
  let minY = gridHeight;
  let maxX = -1;
  let maxY = -1;
  for (let i = 0; i < total; i += 1) {
    if (result[i] < 0) continue;
    remainCount += 1;
    const x = i % gridWidth;
    const y = (i - x) / gridWidth;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }

  if (remainCount < total * 0.08 || remainCount > total * 0.95) {
    return colorIndexGrid.slice();
  }

  const bboxArea = (maxX - minX + 1) * (maxY - minY + 1);
  if (bboxArea < total * 0.1) {
    return colorIndexGrid.slice();
  }

  return result;
}

module.exports = {
  BEAD_PALETTE,
  SIZES,
  mapToPaletteIndex,
  mapToPalette,
  buildColorStats,
  stripBackground,
  cleanColorGrid
};

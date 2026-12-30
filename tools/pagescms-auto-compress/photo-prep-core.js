(() => {
  'use strict';

  const TARGET_BYTES = Math.floor(1.8 * 1024 * 1024);
  const MINIMUM_QUALITY = 0.68;
  const SUPPORTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const supportedExtension = /\.(?:jpe?g|png|webp)$/i;

  function isImage(file) {
    return file.type.startsWith('image/') || supportedExtension.test(file.name);
  }

  async function compressImage(file, {
    targetBytes = TARGET_BYTES,
    minimumQuality = MINIMUM_QUALITY
  } = {}) {
    if (!SUPPORTED_TYPES.has(file.type) && !(file.type === '' && supportedExtension.test(file.name))) {
      throw new Error(`${file.name} 的格式暂不支持自动压缩，请先转换为 JPG、PNG 或 WebP。`);
    }

    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const originalWidth = bitmap.width;
    const originalHeight = bitmap.height;
    let width = originalWidth;
    let height = originalHeight;
    const canvas = document.createElement('canvas');

    try {
      if (file.type === 'image/jpeg' && file.size <= targetBytes) {
        return { blob: file, quality: 1, width, height, originalWidth, originalHeight };
      }

      let scale = 1;
      for (let attempt = 0; attempt < 10; attempt += 1) {
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d', { alpha: false });
        if (!context) throw new Error('浏览器无法创建图片处理画布。');
        context.fillStyle = '#fff';
        context.fillRect(0, 0, width, height);
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = 'high';
        context.drawImage(bitmap, 0, 0, width, height);

        const best = await findBestQuality(canvas, targetBytes, minimumQuality);
        if (best.blob.size <= targetBytes) {
          return { ...best, width, height, originalWidth, originalHeight };
        }

        // Scale from the original dimensions so rounding does not accumulate.
        scale *= Math.min(0.92, Math.sqrt(targetBytes / best.blob.size) * 0.96);
        width = Math.max(1, Math.round(originalWidth * scale));
        height = Math.max(1, Math.round(originalHeight * scale));
      }
      throw new Error(`${file.name} 无法压缩到 ${formatBytes(targetBytes)} 以内。`);
    } finally {
      bitmap.close();
      canvas.width = canvas.height = 0;
    }
  }

  async function findBestQuality(canvas, targetBytes, minimumQuality) {
    let low = minimumQuality;
    let high = Math.max(low, 0.94);
    let best = { blob: await encodeJpeg(canvas, low), quality: low };
    if (best.blob.size > targetBytes || low === high) return best;

    for (let step = 0; step < 8; step += 1) {
      const quality = (low + high) / 2;
      const blob = await encodeJpeg(canvas, quality);
      if (blob.size <= targetBytes) {
        best = { blob, quality };
        low = quality;
      } else {
        high = quality;
      }
    }
    return best;
  }

  function encodeJpeg(canvas, quality) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => blob?.type === 'image/jpeg' ? resolve(blob) : reject(new Error('JPEG 编码失败。')),
        'image/jpeg',
        quality
      );
    });
  }

  function outputName(name) {
    return `${name.replace(/\.[^.]+$/, '')}-web.jpg`;
  }

  function formatBytes(bytes) {
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  }

  globalThis.PagesCmsPhotoPrep = Object.freeze({
    TARGET_BYTES, MINIMUM_QUALITY, isImage, compressImage, outputName, formatBytes
  });
})();

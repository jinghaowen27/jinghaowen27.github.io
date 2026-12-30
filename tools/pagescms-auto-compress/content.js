(() => {
  'use strict';

  const { TARGET_BYTES, isImage, compressImage, outputName, formatBytes } = globalThis.PagesCmsPhotoPrep;
  const repoPath = '/github/jinghaowen27/jinghaowen27.github.io/';
  const processing = new WeakSet();
  let toastTimer;

  document.addEventListener('change', interceptImageSelection, true);

  async function interceptImageSelection(event) {
    if (!location.pathname.startsWith(repoPath)) return;
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'file') return;

    if (processing.has(input)) {
      event.stopImmediatePropagation();
      return;
    }

    const files = [...(input.files || [])];
    const oversizedImages = files.filter(
      (file) => isImage(file) && file.size > TARGET_BYTES
    );
    if (!oversizedImages.length) return;

    // Stop Pages CMS from seeing the original oversized selection. Once all
    // files are ready, a replacement change event continues its normal flow.
    event.preventDefault();
    event.stopImmediatePropagation();
    const url = location.href;
    const wasDisabled = input.disabled;
    const wasBusy = input.getAttribute('aria-busy');
    const restoreInput = () => {
      processing.delete(input);
      input.disabled = wasDisabled;
      if (wasBusy === null) input.removeAttribute('aria-busy');
      else input.setAttribute('aria-busy', wasBusy);
    };
    processing.add(input);
    input.disabled = true;
    input.setAttribute('aria-busy', 'true');
    showToast(`正在自动压缩 ${oversizedImages.length} 张大图…`, 'working', 0);

    try {
      const processedFiles = [];
      for (const file of files) {
        if (!isImage(file) || file.size <= TARGET_BYTES) {
          processedFiles.push(file);
          continue;
        }

        const { blob } = await compressImage(file);
        processedFiles.push(new File([blob], outputName(file.name), {
          type: blob.type,
          lastModified: file.lastModified
        }));
      }

      if (!input.isConnected || location.href !== url) {
        showToast('已离开上传界面，本次照片未上传。', 'working', 5000);
        return;
      }
      const transfer = new DataTransfer();
      processedFiles.forEach((file) => transfer.items.add(file));
      input.files = transfer.files;

      // The replacement contains no oversized images, so it passes through.
      restoreInput();
      input.dispatchEvent(new Event('change', { bubbles: true }));
      const totalSize = processedFiles.reduce((sum, file) => sum + file.size, 0);
      showToast(
        `已交给 Pages CMS 上传（共 ${formatBytes(totalSize)}），请查看上传提示。`,
        'success',
        5000
      );
    } catch (error) {
      input.value = '';
      showToast(`自动压缩失败：${error.message || error}`, 'error', 8000);
    } finally {
      if (processing.has(input)) restoreInput();
    }
  }

  function showToast(message, type, duration) {
    let toast = document.querySelector('#pagescms-auto-compress-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'pagescms-auto-compress-toast';
      toast.setAttribute('role', 'status');
      Object.assign(toast.style, {
        position: 'fixed',
        right: '20px',
        bottom: '20px',
        zIndex: '2147483647',
        maxWidth: '420px',
        padding: '13px 16px',
        borderRadius: '10px',
        color: '#fff',
        font: '600 14px/1.45 system-ui, sans-serif',
        boxShadow: '0 12px 32px rgba(0,0,0,.24)'
      });
      (document.body || document.documentElement).appendChild(toast);
    }

    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.style.display = 'block';
    toast.style.background = type === 'error'
      ? '#b42318'
      : type === 'success'
        ? '#087443'
        : '#172033';

    if (duration > 0) {
      toastTimer = setTimeout(() => { toast.style.display = 'none'; }, duration);
    }
  }
})();

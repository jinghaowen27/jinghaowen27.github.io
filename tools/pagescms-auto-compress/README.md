# Pages CMS 摄影上传自动压缩

此本地 Chrome / Edge 扩展使用与 `tools/photo-prep.html` 相同的处理逻辑。
脚本只在 Pages CMS 的 `jinghaowen27/jinghaowen27.github.io` 仓库中处理选图。

## 安装或更新

1. 在管理网站的 Chrome 或 Edge 中打开 `chrome://extensions/` 或 `edge://extensions/`。
2. 开启「开发者模式」，点击「加载已解压的扩展程序」，选择整个 `tools/pagescms-auto-compress` 文件夹。若已从同一目录安装旧版，点现有扩展卡片上的「重新加载」。
3. 刷新 Pages CMS 标签页。进入 Photography 的新增或编辑表单，点击照片字段的「Upload」，从文件选择器选图。

## 上传行为

- 不超过 1.8 MB（按 1.8 × 1024² 字节计）的图片按原文件上传。
- 超过上限的 JPG、PNG 和 WebP 会先调整 JPEG 画质，必要时等比例缩小尺寸，保留完整画面。输出为 `-web.jpg`，透明区域以白色填充。
- 压缩在浏览器内完成，结果自动交给 Pages CMS。是否上传成功以 Pages CMS 自己的提示为准，照片条目仍须保存。
- 扩展处理「Upload」按钮打开的文件选择器。拖放、粘贴和从媒体库选择已有图片不经过此流程。压缩失败时会显示原因并阻止本次选图上传。
- 扩展需在管理网站的浏览器配置文件中启用。`tools/photo-prep.html` 仍可单独打开，用于手动处理。

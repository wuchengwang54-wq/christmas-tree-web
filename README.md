# 星光圣诞树 · Merry Christmas

用手指转动一棵由粉色粒子组成的圣诞树，轻触星空洒下金色星尘，再写一张专属的祝福卡片。

![树顶是一颗粉色爱心，螺旋光带环绕树身，右侧是逐行浮现的圣诞祝福](screenshots/desktop.png)

## 立即体验

下载并解压仓库，双击 `docs/index.html` 即可离线打开。网页内嵌字体和音乐生成代码，无需安装 Python 或运行服务器。

| 操作 | 手机 | 电脑 |
| --- | --- | --- |
| 旋转 | 左右滑动 | 鼠标拖动 |
| 放大或缩小 | 双指捏合 | 鼠标滚轮 |
| 洒下星尘 | 轻触 | 单击 |
| 粒子散开或聚合 | 双击树身 | 双击树身 |
| 重播并恢复视角 | 点圆形箭头 | 点圆形箭头 |

音乐默认关闭，点音符可播放本地合成的《平安夜》。动画优先使用 WebGL，图形上下文不可用时切换至 Canvas 2D。网页不申请相机或麦克风权限。

<details>
<summary>查看手机竖屏效果</summary>

<img src="screenshots/mobile.png" width="320" alt="竖屏中的圣诞树与下方的中文祝福">

</details>

## 分享给朋友

在发布后的网页点「写祝福」，填写收件人和一至四行祝福，再点「复制专属链接」。请将完整网址连同井号后的部分一起发送。任何拿到链接的人都能读到这些文字，请避免填写敏感信息。

## 发布到 GitHub Pages

1. 在仓库的 **Settings → Pages** 中选择 **Deploy from a branch**。
2. 选择含项目文件的分支（通常为 `main`）和 **/docs**，点击 **Save**。
3. 部署完成后，在 Pages 设置页点击 **Visit site**。可以把网址填入仓库 **About** 的 **Website** 栏，方便访客体验。

已提交构建好的静态网页，可以直接发布。参阅 [GitHub Pages 发布源配置](https://docs.github.com/zh/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

## 开发与修改

- `src/app.js` 控制祝福、布局、手势和音乐。修改 `defaults` 可设置默认祝福。
- `src/particles.js` 绘制树冠、螺旋光带、爱心和星尘。
- `src/scenery.js` 绘制雪景、吊饰和礼盒。
- `src/page.html` 包含页面结构与样式。
- `fonts/` 保存字体子集和授权文件。未收录的字符由系统字体显示。

编辑源码后，在仓库根目录使用 Node.js 运行以下命令，无需安装 npm 依赖。

```sh
node build.cjs
```

将更新后的 `docs/index.html` 与源码一起提交。需要指定分享封面绝对地址时，可将正式站点的 HTTPS 目录网址作为参数传入，记得保留末尾斜杠，例如 `node build.cjs https://example.com/christmas-tree-web/`。微信分享卡片的实际展示取决于客户端和公众号配置。

## 来源和许可

网页基于 [2806322014/christmas-tree-python](https://github.com/2806322014/christmas-tree-python) 改编，以 JavaScript 实现实时粒子渲染和触屏交互。保留原项目的 [MIT 许可及版权声明](LICENSE)。

字体子集分别遵循 [Pinyon Script OFL](fonts/PinyonScript-OFL.txt) 和 [马善政 OFL](fonts/MaShanZheng-OFL.txt)。


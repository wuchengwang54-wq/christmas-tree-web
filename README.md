# 粉色星河 · 静心版 · 星环玫瑰 · 动态环绕版

纯黑的夜空下，雪花从远近不同的位置飘落。两条星臂在树下旋转，淡粉色星尘从底座升起，形成九层松枝。双击树身，树上的粒子会自然移向各自的位置，聚成一颗静止的大爱心。心形保持静止。四颗亮星带着粉金色的星尘沿三条倾斜轨道绕行，掠过前方时变亮，绕到心后时逐渐隐去。左右拖动可以改变观察角度。再次双击，粒子会变回圣诞树。

![粉色星河 · 静心版 · 星环玫瑰](screenshots/heart-desktop.png)

## 打开贺卡

双击 [docs/index.html](docs/index.html) 即可离线体验。动画、字体和音乐生成代码均已嵌入网页。页面不申请相机、定位或麦克风权限。

| 想做什么 | 手机 | 电脑 |
| --- | --- | --- |
| 跳过开场 | 轻触画面 | 点击画面或按 Esc |
| 旋转圣诞树或爱心 | 左右滑动 | 拖动或按左右方向键 |
| 放大或缩小 | 双指捏合 | 滚轮或加减键 |
| 洒下星尘 | 轻触空白处 | 单击空白处 |
| 圣诞树与爱心互换 | 双击主体 | 双击主体或按空格 |
| 绽放粉色爱心 | 点树顶或大爱心中心 | 点击树顶或大爱心中心 |

点圆形箭头可重播并恢复视角，点音符可开启《平安夜》。放大时部分文字会隐去，缩回后恢复。控件闲置后自动淡出，轻触画面或移动鼠标即可唤回。

<details>
<summary>手机竖屏效果</summary>

<img src="screenshots/mobile.png" width="330" alt="纯黑夜空下的粉色圣诞树和四行祝福">

<img src="screenshots/heart-mobile.png" width="330" alt="大爱心形态">

</details>

## 开发

- `src/scenery.js` 生成爱心、立体树枝、花环、星河与四层雪花。
- `src/orbit.js` 生成星环、亮星与渐细的尾迹，控制三层星尘的速度和前后遮挡。可在 `speeds` 中调整角速度。
- `src/particles.js` 包含 WebGL 着色器、Canvas 2D 备用渲染和粒子密度控制。
- `src/app.js` 管理手势、祝福、音乐、开场和自适应画质。
- `src/page.html` 定义小屏与大屏排版，`fonts/` 存放内嵌字体的子集和许可证。

在 `src/app.js` 的 `card` 中修改默认收件人及正文。在项目目录运行 `node build.cjs` 即可更新 `docs/index.html`，无需安装 npm 包。可将正式站点的 HTTPS 目录网址作为参数传入，末尾保留斜杠，以生成分享封面的绝对地址。在页面地址末尾加 `?view=heart` 可以直接预览心形。加 `?view=heart&render=2d` 可以调试 Canvas 2D。

最高画质下，树身和装饰的 141,450 颗粒子组成心形，24,000 颗星尘组成动态星环。另有 4 万颗底座粒子、飘雪与点击特效。设备性能、屏幕尺寸和实际帧耗时会影响渲染数量与分辨率。WebGL 不可用或运行中丢失上下文时自动切换到 Canvas 2D。

## 微信分享

直接发送视频即可观看动画。要让异地好友操作圣诞树，需把 docs 内的文件部署到对方能访问的 HTTPS 站点，再用微信发送网页链接。使用 GitHub Pages 时，在仓库 Settings → Pages 选择 Deploy from a branch，分支为 main，目录为 /docs，保存后等部署成功再复制页面显示的网址。公开仓库会显示默认姓名和截图，上传前请确认。

网页含标题、描述和方形封面。微信可能只显示链接，不能靠网页元数据保证显示指定卡片。若需要自定义分享卡片，通常还需具备相应权限的公众号、配置 JS 接口安全域名，并由服务端为微信 JS-SDK 提供签名。不要将公众号密钥放入静态页面。

## 来源与许可

在 [christmas-tree-web](https://github.com/wuchengwang54-wq/christmas-tree-web) 基础上开发，原始粒子树创意来自 [2806322014/christmas-tree-python](https://github.com/2806322014/christmas-tree-python)。保留 [MIT 许可](LICENSE)。字体使用 [Pinyon Script](fonts/PinyonScript-OFL.txt) 与 [马善政](fonts/MaShanZheng-OFL.txt) 的子集，遵循各自的 SIL OFL 许可。

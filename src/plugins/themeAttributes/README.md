# ThemeAttributes

此插件为 Discord 的多种元素添加数据属性和 CSS 变量。

这些属性可以让主题更容易为相应元素设置样式，并实现原本做不到的效果。

## 可用属性

### 所有选项卡栏（用户设置、服务器设置等）

`data-tab-id` 包含该选项卡的 ID。

![选项卡栏示例](https://github.com/Vendicated/Vencord/assets/45497981/1263b782-f673-4f09-820c-4cc366d062ad)

### 聊天消息

- `data-author-id` 包含发件人的 ID。
- `data-author-username` 包含发件人的用户名。
- `data-is-self` 是布尔值，表示消息是否由当前用户发送。

![消息属性示例](https://github.com/Vendicated/Vencord/assets/45497981/34bd5053-3381-402f-82b2-9c812cc7e122)

## CSS 变量

### 头像

`--avatar-url-<resolution>` 包含用户头像链接，可使用的尺寸为 `128, 256, 512, 1024, 2048, 4096`。

![头像 CSS 变量示例](https://github.com/Vendicated/Vencord/assets/26598490/192ddac0-c827-472f-9933-fa99ff36f723)

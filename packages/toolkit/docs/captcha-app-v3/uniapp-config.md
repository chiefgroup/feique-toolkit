# uni-app / uni-app x 微信插件配置（V3）

适用于使用 Vue 3 Hook 的微信小程序目标。以下是合并到宿主配置的片段，不要覆盖现有插件、路由或其他配置。先确认微信端已授权该插件，核对宿主实际插件版本与 [微信小程序插件接入 V3 架构](https://help.aliyun.com/zh/captcha/captcha2-0/user-guide/native-plug-in-access-v2-architecture) 的回调要求。

> 这些配置**无法由 npm 包自动注入**，需各项目自行添加。

## 1. manifest.json

在 `mp-weixin.plugins` 声明阿里云验证码插件：

```json
{
  "mp-weixin": {
    "plugins": {
      "AliyunCaptcha": {
        "version": "这里填写插件版本号",
        "provider": "这里填写插件 provider AppID"
      }
    }
  }
}
```

| 字段       | 说明                                                           |
| ---------- | -------------------------------------------------------------- |
| `version`  | 填写宿主已授权、支持 V3 回调并经验证的插件版本，不照抄示例版本 |
| `provider` | 插件提供方 AppID，从阿里云验证码控制台获取对应 id              |

## 2. pages.json

在 `globalStyle.mp-weixin.usingComponents` 声明插件组件，供页面模板使用 `<aliyun-captcha>` 节点：

```json
{
  "globalStyle": {
    "mp-weixin": {
      "usingComponents": {
        "aliyun-captcha": "plugin://AliyunCaptcha/captcha"
      }
    }
  }
}
```

| 项                                  | 说明                              |
| ----------------------------------- | --------------------------------- |
| 键名 `aliyun-captcha`               | 对应模板标签名 `<aliyun-captcha>` |
| 值 `plugin://AliyunCaptcha/captcha` | 插件导出组件路径，固定写法        |

## 3. 注意事项

- 仅在微信小程序端生效（`mp-weixin` 命名空间），App / H5 等其他端不支持微信插件。
- `plugins` 声明与 `usingComponents` 声明**必须同时配置**，否则 `requirePlugin` 或 `<aliyun-captcha>` 节点不可用。
- `captcha.sceneId` 必填；`captcha.prefix` 可选，已有宿主需要时继续传入，不要将 Web 的 `window.AliyunCaptchaConfig` 搬进小程序。
- 页面模板按[接入示例](./README.md)挂载 `id="captcha-element"` 的插件节点。`region`、`language`、`timeout`、`disableMaskClick` 等在 Hook 顶层配置，不写入插件声明。
- 在微信开发者工具核对实际插件版本、节点与回调，并在真机验证连续两轮、二次挑战和取消。详见 [特殊说明](./NOTES.md)。

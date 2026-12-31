# uni-app x 微信插件配置（阿里云无痕验证）

本文件说明在 uni-app x 项目中接入阿里云无痕验证（微信小程序插件，V2 协议）时，需要在 `manifest.json` 与 `pages.json` 中完成的配置。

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

| 字段       | 说明                                                    |
| ---------- | ------------------------------------------------------- |
| `version`  | 插件版本号，以阿里云验证码控制台 / 官方文档当前版本为准 |
| `provider` | 插件提供方 AppID，从阿里云验证码控制台获取对应 id       |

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
- 场景 ID（`sceneId`）与身份标（`prefix`）由调用方通过代码传入，不在本配置内。

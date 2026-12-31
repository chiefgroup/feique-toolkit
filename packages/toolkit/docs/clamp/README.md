# clamp · 数值限幅

安装 `npm i @feique/toolkit`。适用于进度、滑块或分页边界；不依赖 DOM 或 Vue。

```ts
import { clamp } from '@feique/toolkit'

const progress = clamp(115, 0, 100) // 100
const offset = clamp(-3, 0, 20) // 0
const scale = clamp(1.25, 0.5, 2) // 1.25
```

`clamp(value: number, min: number, max: number): number`：三个参数均必填。返回闭区间内的值，低于下限取 `min`，高于上限取 `max`，区间内保留原值。不修改输入，不取整。

将表单字符串转换为有效数字后再调用。动态上下界先确认顺序，详见 [特殊说明](./NOTES.md)。

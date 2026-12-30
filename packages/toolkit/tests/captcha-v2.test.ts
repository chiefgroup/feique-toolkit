import { effectScope, nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { useAliyunCaptcha } from '../src/captcha-v2/useAliyunCaptcha.js'
import type { CaptchaConfig, CaptchaPlugin } from '../src/captcha-v2/types.js'

const config: CaptchaConfig = { sceneId: 'scene-1', prefix: 'prefix-1' }

function createPlugin(): CaptchaPlugin {
  return { show: vi.fn() }
}

function setup(plugin: CaptchaPlugin = createPlugin()) {
  const scope = effectScope()
  let controller!: ReturnType<typeof useAliyunCaptcha>
  scope.run(() => {
    controller = useAliyunCaptcha({ captcha: config, plugin })
  })
  return { scope, controller, plugin }
}

async function flushMount() {
  await nextTick()
  await nextTick()
  await nextTick()
}

describe('useAliyunCaptcha（V2 小程序）', () => {
  it('verify 后挂载插件节点并调用 show', async () => {
    const { controller, plugin } = setup()

    void controller.verify()
    await flushMount()

    expect(controller.loadCaptcha.value).toBe(true)
    expect(controller.pluginProps.value?.SceneId).toBe('scene-1')
    expect(controller.pluginProps.value?.prefix).toBe('prefix-1')
    expect(plugin.show).toHaveBeenCalledOnce()
  })

  it('success 交付验证参数并 resolve', async () => {
    const { controller } = setup()

    const promise = controller.verify()
    await flushMount()
    controller.pluginProps.value?.success('verify-param')

    await expect(promise).resolves.toBe('verify-param')
    expect(controller.loadCaptcha.value).toBe(false)
    expect(controller.pluginProps.value).toBeNull()
  })

  it('fail 不结算 Promise，记录 verificationFailure', async () => {
    const { controller } = setup()

    const promise = controller.verify()
    await flushMount()
    controller.pluginProps.value?.fail({ code: 'fail' })

    expect(controller.verificationFailure.value).toEqual({ code: 'fail' })
    // promise 仍 pending：用状态检查代替 settle 断言。
    let settled = false
    void promise.finally(() => {
      settled = true
    })
    await nextTick()
    expect(settled).toBe(false)
  })

  it('onClose(false) 主动关闭时 reject', async () => {
    const { controller } = setup()

    const promise = controller.verify()
    await flushMount()
    controller.pluginProps.value?.onClose(false)

    await expect(promise).rejects.toThrow('验证已取消')
  })

  it('验证进行中重复 verify 抛错', async () => {
    const { controller } = setup()

    void controller.verify()
    await flushMount()

    await expect(controller.verify()).rejects.toThrow('验证正在进行')
  })

  it('cancel 取消当前验证', async () => {
    const { controller } = setup()

    const promise = controller.verify()
    await flushMount()
    controller.cancel()

    await expect(promise).rejects.toThrow('验证已取消')
  })

  it('下一轮开始时清空上一次失败结果', async () => {
    const { controller } = setup()

    const first = controller.verify()
    await flushMount()
    controller.pluginProps.value?.fail({ code: 'fail' })
    expect(controller.verificationFailure.value).toEqual({ code: 'fail' })

    controller.pluginProps.value?.onClose(false)
    await expect(first).rejects.toThrow()

    const second = controller.verify()
    await flushMount()
    expect(controller.verificationFailure.value).toBeNull()
    controller.pluginProps.value?.success('second')
    await expect(second).resolves.toBe('second')
  })
})

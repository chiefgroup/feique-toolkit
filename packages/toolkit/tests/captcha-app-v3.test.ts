import { effectScope, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAliyunCaptcha, type AppCaptchaV3Options } from '../src/captcha-app-v3/index.js'

function setup(options: Partial<AppCaptchaV3Options> = {}) {
  const scope = effectScope()
  const plugin = options.plugin ?? { show: vi.fn() }
  const controller = scope.run(() =>
    useAliyunCaptcha({
      captcha: { sceneId: 'scene-1', prefix: 'prefix-1' },
      ...options,
      plugin,
    }),
  )!
  return { scope, controller, plugin }
}

async function flushMount() {
  await nextTick()
  await nextTick()
}

describe('useAliyunCaptcha（微信小程序 V3）', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    const remaining = vi.getTimerCount()
    vi.useRealTimers()
    expect(remaining).toBe(0)
  })

  it.each([0, -1, 0.5, NaN, Infinity, 2_147_483_648])('拒绝无效超时值 %s，避免计时器溢出', (ms) => {
    expect(() => setup({ timeout: ms })).toThrow(/timeout/)
    expect(() => setup({ verifyTimeout: ms })).toThrow(/verifyTimeout/)
  })

  it('挂载插件，保留宿主 prefix 并设置默认参数', async () => {
    const { controller, plugin } = setup()
    const promise = controller.verify()
    await flushMount()
    expect(controller.loadCaptcha.value).toBe(true)
    expect(controller.pluginProps.value).toMatchObject({
      SceneId: 'scene-1',
      prefix: 'prefix-1',
      mode: 'popup',
      region: 'cn',
      language: 'cn',
      slideStyle: { width: 540, height: 60 },
      timeout: 10_000,
      disableMaskClick: false,
    })
    expect(plugin.show).toHaveBeenCalledOnce()
    controller.pluginProps.value!.success('ok')
    await expect(promise).resolves.toBe('ok')
  })

  it('未配置 prefix 时不传字段；SDK 配置与本轮等待时间独立', async () => {
    const { controller } = setup({
      captcha: { sceneId: 'scene-2' },
      region: 'sgp',
      language: 'en',
      slideStyle: { width: 600, height: 80 },
      timeout: 1500,
      disableMaskClick: true,
      verifyTimeout: 5000,
    })
    const promise = controller.verify()
    await flushMount()
    const props = controller.pluginProps.value!
    expect(props).not.toHaveProperty('prefix')
    expect(props).not.toHaveProperty('verifyTimeout')
    expect(props).toMatchObject({
      SceneId: 'scene-2',
      region: 'sgp',
      language: 'en',
      slideStyle: { width: 600, height: 80 },
      timeout: 1500,
      disableMaskClick: true,
    })
    vi.advanceTimersByTime(4999)
    expect(controller.loadCaptcha.value).toBe(true)
    vi.advanceTimersByTime(1)
    await expect(promise).rejects.toThrow('验证超时')
  })

  it('success 只交付一次参数，清空节点与计时器', async () => {
    const { controller } = setup()
    const promise = controller.verify()
    await flushMount()
    const props = controller.pluginProps.value!
    props.success('verify-param')
    props.success('duplicate')
    props.fail('late')
    props.onClose(false)
    await expect(promise).resolves.toBe('verify-param')
    expect(controller.verificationFailure.value).toBeNull()
    expect(controller.loadCaptcha.value).toBe(false)
    expect(controller.pluginProps.value).toBeNull()
  })

  it('连续 fail 保留同一节点，每次重新获得完整 60 秒，允许二次挑战成功', async () => {
    const { controller, plugin } = setup()
    const promise = controller.verify()
    await flushMount()
    const props = controller.pluginProps.value!
    for (const code of ['first', 'second']) {
      vi.advanceTimersByTime(50_000)
      props.fail({ code })
      expect(controller.verificationFailure.value).toEqual({ code })
      expect(vi.getTimerCount()).toBe(1)
    }
    vi.advanceTimersByTime(59_999)
    expect(controller.loadCaptcha.value).toBe(true)
    expect(controller.pluginProps.value).toBe(props)
    expect(plugin.show).toHaveBeenCalledOnce()
    props.success('retry')
    await expect(promise).resolves.toBe('retry')
  })

  it('fail 后无下文，在续期最后一毫秒才超时，下一轮清空失败记录', async () => {
    const { controller } = setup()
    const first = controller.verify()
    await flushMount()
    vi.advanceTimersByTime(50_000)
    controller.pluginProps.value!.fail('failed')
    vi.advanceTimersByTime(59_999)
    expect(controller.loadCaptcha.value).toBe(true)
    vi.advanceTimersByTime(1)
    expect(controller.pluginProps.value).toBeNull()
    await expect(first).rejects.toThrow('验证超时')
    const second = controller.verify()
    await flushMount()
    expect(controller.verificationFailure.value).toBeNull()
    controller.pluginProps.value!.success('second')
    await expect(second).resolves.toBe('second')
  })

  it.each(['静默', '仅成功关闭'])(
    '%s：到原期限释放锁，迟到回调不能影响下一轮或续时',
    async (event) => {
      const { controller, plugin } = setup()
      const first = controller.verify()
      await flushMount()
      const old = controller.pluginProps.value!
      vi.advanceTimersByTime(59_999)
      if (event === '仅成功关闭') old.onClose(true)
      expect(controller.loadCaptcha.value).toBe(true)
      vi.advanceTimersByTime(1)
      expect(controller.loadCaptcha.value).toBe(false)
      expect(controller.pluginProps.value).toBeNull()
      await expect(first).rejects.toThrow('验证超时')
      const second = controller.verify()
      await flushMount()
      const current = controller.pluginProps.value!
      expect(current).not.toBe(old)
      expect(plugin.show).toHaveBeenCalledTimes(2)
      vi.advanceTimersByTime(30_000)
      old.fail('late')
      old.success('late')
      old.onClose(false)
      expect(controller.verificationFailure.value).toBeNull()
      expect(controller.pluginProps.value).toBe(current)
      vi.advanceTimersByTime(30_000)
      expect(controller.loadCaptcha.value).toBe(false)
      await expect(second).rejects.toThrow('验证超时')
    },
  )

  it('onClose(true) 早于 success 时继续等待；成功后重新挂载', async () => {
    const { controller, plugin } = setup()
    const first = controller.verify()
    await flushMount()
    const old = controller.pluginProps.value!
    old.onClose(true)
    vi.advanceTimersByTime(200)
    expect(controller.pluginProps.value).toBe(old)
    old.success('first')
    await expect(first).resolves.toBe('first')
    const second = controller.verify()
    expect(controller.loadCaptcha.value).toBe(false)
    await flushMount()
    expect(plugin.show).toHaveBeenCalledTimes(2)
    expect(controller.pluginProps.value).not.toBe(old)
    old.onClose(false)
    controller.pluginProps.value!.success('second')
    await expect(second).resolves.toBe('second')
  })

  it('主动关闭拒绝当前任务，清理续期计时器', async () => {
    const { controller } = setup()
    const promise = controller.verify()
    await flushMount()
    controller.pluginProps.value!.fail('retry')
    controller.pluginProps.value!.onClose(false)
    await expect(promise).rejects.toThrow('验证已取消')
    expect(controller.loadCaptcha.value).toBe(false)
  })

  it('并发 verify 不影响原任务，cancel 可重复调用', async () => {
    const { controller, plugin } = setup()
    const first = controller.verify()
    await expect(controller.verify()).rejects.toThrow('验证正在进行')
    await flushMount()
    expect(plugin.show).toHaveBeenCalledOnce()
    controller.cancel()
    controller.cancel()
    await expect(first).rejects.toThrow('验证已取消')
  })

  it('挂载中取消并立即重试，只展示新任务', async () => {
    const { controller, plugin } = setup()
    const first = controller.verify()
    controller.cancel()
    const second = controller.verify()
    await expect(first).rejects.toThrow('验证已取消')
    await flushMount()
    expect(plugin.show).toHaveBeenCalledOnce()
    controller.pluginProps.value!.success('new')
    await expect(second).resolves.toBe('new')
  })

  it('销毁作用域后忽略迟到回调并拒绝复用', async () => {
    const { scope, controller } = setup()
    const promise = controller.verify()
    await flushMount()
    const old = controller.pluginProps.value!
    scope.stop()
    old.fail('late')
    old.success('late')
    await expect(promise).rejects.toThrow('验证已取消')
    await expect(controller.verify()).rejects.toThrow('验证流程已销毁')
    expect(controller.pluginProps.value).toBeNull()
  })

  it('自定义期限覆盖挂起的 show，旧 show 异步报错不能取消新挑战', async () => {
    let rejectShow!: (error: Error) => void
    const stalled = new Promise<void>((_, reject) => {
      rejectShow = reject
    })
    const show = vi.fn().mockReturnValueOnce(stalled)
    const { controller } = setup({ plugin: { show }, verifyTimeout: 500 })
    const first = controller.verify()
    await flushMount()
    vi.advanceTimersByTime(500)
    await expect(first).rejects.toThrow('验证超时')
    const second = controller.verify()
    await flushMount()
    vi.advanceTimersByTime(400)
    controller.pluginProps.value!.fail('retry')
    rejectShow(new Error('late'))
    await flushMount()
    vi.advanceTimersByTime(499)
    expect(controller.loadCaptcha.value).toBe(true)
    vi.advanceTimersByTime(1)
    expect(controller.loadCaptcha.value).toBe(false)
    await expect(second).rejects.toThrow('验证超时')
  })

  it('show 抛错或返回拒绝的 Promise 时释放节点，允许重试', async () => {
    const show = vi
      .fn()
      .mockImplementationOnce(() => {
        throw new Error('sync')
      })
      .mockRejectedValueOnce(new Error('async'))
    const { controller } = setup({ plugin: { show } })
    await expect(controller.verify()).rejects.toThrow('sync')
    await expect(controller.verify()).rejects.toThrow('async')
    expect(controller.loadCaptcha.value).toBe(false)
    expect(controller.pluginProps.value).toBeNull()
  })
})

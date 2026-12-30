import type { PluginFunction } from 'vue'

export interface HelloWorldProps {
  name?: string
}

export declare const HelloWorld: Record<string, unknown>

declare const _default: {
  install: PluginFunction<Record<string, never>>
  HelloWorld: typeof HelloWorld
}

export default _default

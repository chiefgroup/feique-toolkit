import HelloWorld from './components/hello-world.vue'

const components = [HelloWorld]

// 支持 Vue.use(FeiqueVue2) 全局注册
const install = function install(Vue) {
  if (install.installed) return
  install.installed = true
  components.forEach((component) => {
    Vue.component(component.name, component)
  })
}

export { HelloWorld }

export default {
  install,
  HelloWorld,
}

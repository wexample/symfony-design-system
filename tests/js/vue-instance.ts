// A vue component's options run on a bare instance: props at their defaults
// then the ones given, data, computed as getters, methods bound. `bases` are
// the components it extends, first the farthest, since the hooks leave an
// `extends` empty. No template, no reactivity: what a test reads is computed
// again on each read. Each comes with its own mixins.
export function vueInstance(component: any, props: Record<string, unknown> = {}, bases: any[] = []) {
  const emitted: Array<[string, ...unknown[]]> = [];
  const vm: any = {};
  const chain = [...bases, component].flatMap((options) => [...(options.mixins ?? []), options]);

  chain.forEach((options) => {
    Object.entries(options.props ?? {}).forEach(([name, definition]: [string, any]) => {
      vm[name] = typeof definition.default === 'function' && definition.type !== Function
        ? definition.default()
        : definition.default;
    });
  });
  Object.assign(vm, props);
  // As vue does: the methods are there for data() to call.
  chain.forEach((options) => {
    Object.entries(options.methods ?? {}).forEach(([name, method]: [string, any]) => {
      vm[name] = method.bind(vm);
    });
  });
  chain.forEach((options) => Object.assign(vm, options.data?.call(vm) ?? {}));
  chain.forEach((options) => {
    Object.entries(options.computed ?? {}).forEach(([name, getter]: [string, any]) => {
      Object.defineProperty(vm, name, { get: () => getter.call(vm), configurable: true });
    });
  });
  // As vue does once the instance is set: what a component keeps aside,
  // outside what is watched (`created`).
  chain.forEach((options) => options.created?.call(vm));
  // An event and what it carries: one payload as ever, several in their order.
  vm.$emit = (event: string, payload?: unknown, ...more: unknown[]) => emitted.push([event, payload, ...more]);
  // What every vue is given by the loader (VueService): what it tells an
  // agent of the user's doings, kept for a test to read.
  vm.agentEvents = [];
  vm.logAgentEvent = (summary: string, options: Record<string, unknown> = {}) => vm.agentEvents.push({ summary, ...options });
  vm.trans = (key: string, args: Record<string, unknown> = {}) => `${key.split('.').pop()}${Object.keys(args).length ? ' ' + JSON.stringify(args) : ''}`;

  return { vm, emitted };
}

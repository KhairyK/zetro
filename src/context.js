export const runtime = {
  currentInstance: null,
  hookIndex: 0,
  instanceStack: [],
  frameStack: [],
};

export function pushCurrentInstance(instance) {
  runtime.frameStack.push({
    instance: runtime.currentInstance,
    hookIndex: runtime.hookIndex,
  });
  runtime.currentInstance = instance;
  runtime.hookIndex = 0;
}

export function popCurrentInstance() {
  const frame = runtime.frameStack.pop() || null;
  runtime.currentInstance = frame?.instance ?? null;
  runtime.hookIndex = frame?.hookIndex ?? 0;
}

export function resetRuntime() {
  runtime.currentInstance = null;
  runtime.hookIndex = 0;
  runtime.instanceStack.length = 0;
  runtime.frameStack.length = 0;
}

const updateQueue = new Set();
const passiveQueue = new Set();
let updateScheduled = false;
let passiveScheduled = false;

const raf =
  typeof globalThis.requestAnimationFrame === "function"
    ? globalThis.requestAnimationFrame.bind(globalThis)
    : (cb) => setTimeout(() => cb(Date.now()), 0);

const microtask =
  typeof globalThis.queueMicrotask === "function"
    ? globalThis.queueMicrotask.bind(globalThis)
    : (cb) => Promise.resolve().then(cb);

function flushSet(set, runner) {
  const jobs = Array.from(set);
  set.clear();
  for (const job of jobs) {
    runner(job);
  }
}

function scheduleUpdateFlush() {
  if (updateScheduled) return;
  updateScheduled = true;
  raf(() => {
    updateScheduled = false;
    flushSet(updateQueue, (job) => job());
    schedulePassiveFlush();
  });
}

function schedulePassiveFlush() {
  if (passiveScheduled) return;
  passiveScheduled = true;
  microtask(() => {
    passiveScheduled = false;
    flushSet(passiveQueue, (job) => job());
  });
}

export function scheduleUpdate(job) {
  updateQueue.add(job);
  scheduleUpdateFlush();
}

export function schedulePassive(job) {
  passiveQueue.add(job);
  schedulePassiveFlush();
}

export function flushAllNow() {
  updateScheduled = false;
  passiveScheduled = false;
  flushSet(updateQueue, (job) => job());
  flushSet(passiveQueue, (job) => job());
}

export function hasPendingWork() {
  return updateQueue.size > 0 || passiveQueue.size > 0 || updateScheduled || passiveScheduled;
}

// js-helpers' Promise, as the components use it: promises waited for, a time
// at most — true when they all were done in time.
export function promiseIsLike(value) {
  return value !== null && (typeof value === 'object' || typeof value === 'function') && typeof value.then === 'function';
}

export async function promiseAllSettledWithin(promises, timeoutMs) {
  if (!promises.length) {
    return true;
  }

  let timer = null;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(false), timeoutMs);
  });
  const done = await Promise.race([Promise.allSettled(promises).then(() => true), timeout]);
  clearTimeout(timer);

  return done;
}

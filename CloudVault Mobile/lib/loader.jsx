let count = 0;
const listeners = new Set();

const emit = () => listeners.forEach((fn) => fn(count > 0));

export const loader = {
  start() {
    count += 1;
    emit();
  },
  done() {
    count = Math.max(0, count - 1);
    emit();
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
const START = 4096;

function grown(list, Type) {
  const out = new Type(list.length * 2);
  out.set(list);
  return out;
}

/** A smallest-first queue of number pairs held in typed arrays. */
export class Heap {
  constructor() { this.keys = new Float64Array(START); this.values = new Int32Array(START); this.size = 0; }

  get min() { return this.keys[0]; }

  get top() { return this.values[0]; }

  clear() { this.size = 0; }

  push(key, value) {
    if (this.size === this.keys.length) { this.keys = grown(this.keys, Float64Array); this.values = grown(this.values, Int32Array); }
    const { keys, values } = this;
    let i = this.size++;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (keys[parent] <= key) break;
      keys[i] = keys[parent]; values[i] = values[parent]; i = parent;
    }
    keys[i] = key; values[i] = value;
  }

  drop() {
    const { keys, values } = this, n = --this.size, key = keys[n], value = values[n];
    let i = 0, child = 1;
    while (child < n) {
      if (child + 1 < n && keys[child + 1] < keys[child]) child++;
      keys[i] = keys[child]; values[i] = values[child]; i = child; child = 2 * i + 1;
    }
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (keys[parent] < key) break;
      keys[i] = keys[parent]; values[i] = values[parent]; i = parent;
    }
    keys[i] = key; values[i] = value;
  }
}

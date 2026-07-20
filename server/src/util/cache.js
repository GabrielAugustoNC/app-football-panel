// Cache em memória com TTL. Suficiente para um portal single-instance;
// numa implantação com múltiplas instâncias, troque por Redis mantendo a mesma
// interface (get/set).
class MemoryCache {
  constructor() {
    this.store = new Map();
  }

  get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  set(key, value, ttlMs) {
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  async wrap(key, ttlMs, fetcher) {
    const cached = this.get(key);
    if (cached !== null) return cached;
    const fresh = await fetcher();
    this.set(key, fresh, ttlMs);
    return fresh;
  }
}

module.exports = new MemoryCache();

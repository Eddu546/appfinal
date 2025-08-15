interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
}

class CacheService {
  private cache: Map<string, CacheEntry<any>> = new Map();
  private defaultTTL: number = 5 * 60 * 1000; // 5 minutes default TTL
  private maxSize: number = 1000; // Maximum number of cache entries

  constructor() {
    // Clean up expired cache entries every minute
    setInterval(() => this.cleanup(), 60 * 1000);
  }

  private generateKey(url: string, params?: any): string {
    const paramString = params ? JSON.stringify(params) : '';
    return `${url}${paramString}`;
  }

  set<T>(key: string, data: T, ttl: number = this.defaultTTL): void {
    // Remove oldest entry if cache is full
    if (this.cache.size >= this.maxSize) {
      const oldestKey = this.cache.keys().next().value;
      this.cache.delete(oldestKey);
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
    });
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }

    // Check if entry has expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  has(key: string): boolean {
    return this.get(key) !== null;
  }

  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  // Clean up expired entries
  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key);
      }
    }
  }

  // Get cache statistics
  getStats(): {
    size: number;
    keys: string[];
    hitRate: number;
  } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
      hitRate: 0, // Could be implemented with hit/miss tracking
    };
  }
}

// Export singleton instance
export const cacheService = new CacheService();

// Decorator for caching function results
export function cache<T>(ttl: number = 5 * 60 * 1000) {
  return function (
    target: any,
    propertyName: string,
    descriptor: TypedPropertyDescriptor<(...args: any[]) => Promise<T>>
  ) {
    const method = descriptor.value!;

    descriptor.value = async function (...args: any[]): Promise<T> {
      const key = `${target.constructor.name}.${propertyName}.${JSON.stringify(args)}`;
      
      // Try to get from cache
      const cachedResult = cacheService.get<T>(key);
      if (cachedResult) {
        return cachedResult;
      }

      // If not in cache, call the original method
      const result = await method.apply(this, args);
      
      // Store in cache
      cacheService.set(key, result, ttl);
      
      return result;
    };
  };
}

// Cached fetch wrapper
export async function cachedFetch<T>(
  url: string,
  options?: RequestInit,
  ttl: number = 5 * 60 * 1000
): Promise<T> {
  const key = `fetch:${url}:${JSON.stringify(options)}`;
  
  // Try to get from cache
  const cachedResult = cacheService.get<T>(key);
  if (cachedResult) {
    return cachedResult;
  }

  // If not in cache, make the request
  const response = await fetch(url, options);
  const data = await response.json();
  
  // Store in cache
  cacheService.set(key, data, ttl);
  
  return data;
}

// Cache for API responses with different TTLs
export class ApiCache {
  private cache: CacheService;

  constructor() {
    this.cache = new CacheService();
  }

  // Cache for deputy data (TTL: 1 hour)
  @cache(60 * 60 * 1000)
  async getDeputados(params?: any): Promise<any> {
    const url = 'https://dadosabertos.camara.leg.br/api/v2/deputados';
    const response = await fetch(`${url}${params ? '?' + new URLSearchParams(params) : ''}`);
    return response.json();
  }

  // Cache for senator data (TTL: 1 hour)
  @cache(60 * 60 * 1000)
  async getSenadores(params?: any): Promise<any> {
    const url = 'https://legis.senado.leg.br/dadosabertos/senadores/lista/congresso';
    const response = await fetch(url);
    return response.json();
  }

  // Cache for deputy expenses (TTL: 30 minutes)
  @cache(30 * 60 * 1000)
  async getDeputadoExpenses(deputadoId: number, params?: any): Promise<any> {
    const url = `https://dadosabertos.camara.leg.br/api/v2/deputados/${deputadoId}/despesas`;
    const response = await fetch(`${url}${params ? '?' + new URLSearchParams(params) : ''}`);
    return response.json();
  }

  // Cache for senator expenses (TTL: 30 minutes)
  @cache(30 * 60 * 1000)
  async getSenadorExpenses(senadorId: number, params?: any): Promise<any> {
    const url = `https://legis.senado.leg.br/dadosabertos/senadores/${senadorId}/gastos`;
    const response = await fetch(url);
    return response.json();
  }

  // Cache for deputy propositions (TTL: 1 hour)
  @cache(60 * 60 * 1000)
  async getDeputadoPropositions(deputadoId: number, params?: any): Promise<any> {
    const url = `https://dadosabertos.camara.leg.br/api/v2/deputados/${deputadoId}/proposicoes`;
    const response = await fetch(`${url}${params ? '?' + new URLSearchParams(params) : ''}`);
    return response.json();
  }

  // Cache for senator propositions (TTL: 1 hour)
  @cache(60 * 60 * 1000)
  async getSenadorPropositions(senadorId: number, params?: any): Promise<any> {
    const url = `https://legis.senado.leg.br/dadosabertos/senadores/${senadorId}/proposicoes`;
    const response = await fetch(url);
    return response.json();
  }

  // Cache for deputy votes (TTL: 30 minutes)
  @cache(30 * 60 * 1000)
  async getDeputadoVotes(deputadoId: number, params?: any): Promise<any> {
    const url = `https://dadosabertos.camara.leg.br/api/v2/deputados/${deputadoId}/votacoes`;
    const response = await fetch(`${url}${params ? '?' + new URLSearchParams(params) : ''}`);
    return response.json();
  }

  // Cache for senator votes (TTL: 30 minutes)
  @cache(30 * 60 * 1000)
  async getSenadorVotes(senadorId: number, params?: any): Promise<any> {
    const url = `https://legis.senado.leg.br/dadosabertos/senadores/${senadorId}/votacoes`;
    const response = await fetch(url);
    return response.json();
  }

  // Cache for deputy presences (TTL: 30 minutes)
  @cache(30 * 60 * 1000)
  async getDeputadoPresences(deputadoId: number, params?: any): Promise<any> {
    const url = `https://dadosabertos.camara.leg.br/api/v2/deputados/${deputadoId}/eventos`;
    const response = await fetch(`${url}${params ? '?' + new URLSearchParams(params) : ''}`);
    return response.json();
  }

  // Cache for senator presences (TTL: 30 minutes)
  @cache(30 * 60 * 1000)
  async getSenadorPresences(senadorId: number, params?: any): Promise<any> {
    const url = `https://legis.senado.leg.br/dadosabertos/senadores/${senadorId}/presencas`;
    const response = await fetch(url);
    return response.json();
  }

  // Clear all cache
  clear(): void {
    this.cache.clear();
  }

  // Get cache statistics
  getStats() {
    return this.cache.getStats();
  }
}

// Export singleton instance
export const apiCache = new ApiCache();
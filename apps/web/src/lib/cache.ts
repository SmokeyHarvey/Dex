/**
 * Production caching utilities
 * Keeps fetched tokenlist in localStorage for faster loads
 */

const CACHE_KEYS = {
  TOKEN_LIST: 'katanaswap_token_list',
  TOKEN_METADATA: 'katanaswap_token_metadata',
  GAS_PRICE: 'katanaswap_gas_price',
} as const

const CACHE_DURATION = {
  TOKEN_LIST: 24 * 60 * 60 * 1000, // 24 hours
  TOKEN_METADATA: 60 * 60 * 1000, // 1 hour
  GAS_PRICE: 30 * 1000, // 30 seconds
} as const

export class CacheService {
  static set(key: string, data: any, duration?: number) {
    try {
      const item = {
        data,
        timestamp: Date.now(),
        duration: duration || CACHE_DURATION.TOKEN_METADATA,
      }
      localStorage.setItem(key, JSON.stringify(item))
    } catch (error) {
      console.warn('Cache set failed:', error)
    }
  }

  static get(key: string): any | null {
    try {
      const item = localStorage.getItem(key)
      if (!item) return null

      const parsed = JSON.parse(item)
      const now = Date.now()

      if (now - parsed.timestamp > parsed.duration) {
        localStorage.removeItem(key)
        return null
      }

      return parsed.data
    } catch (error) {
      console.warn('Cache get failed:', error)
      return null
    }
  }

  static clear(key?: string) {
    try {
      if (key) {
        localStorage.removeItem(key)
      } else {
        Object.values(CACHE_KEYS).forEach(k => localStorage.removeItem(k))
      }
    } catch (error) {
      console.warn('Cache clear failed:', error)
    }
  }
}

export { CACHE_KEYS, CACHE_DURATION }

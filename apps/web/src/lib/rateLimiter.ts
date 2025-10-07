/**
 * Rate limiting utilities
 * Throttle Sushi API to 1 req/10s per wallet
 */

class RateLimiter {
  private requests = new Map<string, number[]>()
  private readonly maxRequests: number
  private readonly windowMs: number

  constructor(maxRequests: number = 1, windowMs: number = 10000) {
    this.maxRequests = maxRequests
    this.windowMs = windowMs
  }

  canMakeRequest(key: string): boolean {
    const now = Date.now()
    const requests = this.requests.get(key) || []
    
    // Remove old requests outside the window
    const validRequests = requests.filter(time => now - time < this.windowMs)
    
    if (validRequests.length >= this.maxRequests) {
      return false
    }
    
    // Add current request
    validRequests.push(now)
    this.requests.set(key, validRequests)
    
    return true
  }

  getTimeUntilNextRequest(key: string): number {
    const requests = this.requests.get(key) || []
    if (requests.length === 0) return 0
    
    const oldestRequest = Math.min(...requests)
    const timeUntilReset = this.windowMs - (Date.now() - oldestRequest)
    
    return Math.max(0, timeUntilReset)
  }
}

export const apiRateLimiter = new RateLimiter(1, 10000) // 1 request per 10 seconds

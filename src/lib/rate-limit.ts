/**
Simple in-memory rate limiter for order spam protection
  this uses im memory sotrage, which resets on server restart, for produciton with multiple server
  instances, we should consider using Vercel KV, Upstash Redis, or similar distributed storage.
  but those will be paid and will increase the cost of development, for a small restaurant this 
 provides good basic protection against order spam attacks from single IP addresses.
 */

interface RateLimitEntry {
  count: number
  firstRequest: number
}

// store: IP address -> request tracking
const rateLimitStore = new Map<string, RateLimitEntry>()

// configuration
const RATE_LIMIT_CONFIG = {
  // maximum orders per IP; raised from 5 for the public demo so reviewers can try
  // every item type (the in-memory store is per server instance, so the daily reset can't clear it)
  maxRequests: 20,
  windowMs: 60 * 60 * 1000, // time window: 1 hour (in milliseconds)
  cleanupIntervalMs: 5 * 60 * 1000, //cleanup old entries every 5 minutes
}

// cleanup old entries periodically to prevent memory leaks
let lastCleanup = Date.now()

function cleanupOldEntries() {
  const now = Date.now()
  
  //only cleanup every 5 minutes
  if (now - lastCleanup < RATE_LIMIT_CONFIG.cleanupIntervalMs) {
    return
  }
  
  lastCleanup = now
  const windowStart = now - RATE_LIMIT_CONFIG.windowMs
  
  for (const [ip, entry] of rateLimitStore.entries()) {
    if (entry.firstRequest < windowStart) {
      rateLimitStore.delete(ip)
    }
  }
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetIn: number //seconds until reset
}

/**
check if a request from the given IP is allowed
  @param ip, the IP address to check
 @returns object with allowed status, remaining requests, and reset time
 */
export function checkRateLimit(ip: string): RateLimitResult {
  cleanupOldEntries()
  
  const now = Date.now()
  const windowStart = now - RATE_LIMIT_CONFIG.windowMs
  
  const entry = rateLimitStore.get(ip)
  
  //no previous requests from this IP (or entry expired)
  if (!entry || entry.firstRequest < windowStart) {
    rateLimitStore.set(ip, { count: 1, firstRequest: now })
    return {
      allowed: true,
      remaining: RATE_LIMIT_CONFIG.maxRequests - 1,
      resetIn: Math.ceil(RATE_LIMIT_CONFIG.windowMs / 1000),
    }
  }
  
  //check if limit exceeded
  if (entry.count >= RATE_LIMIT_CONFIG.maxRequests) {
    const resetIn = Math.ceil((entry.firstRequest + RATE_LIMIT_CONFIG.windowMs - now) / 1000)
    return {
      allowed: false,
      remaining: 0,
      resetIn,
    }
  }
  
  //increment counter
  entry.count++
  rateLimitStore.set(ip, entry)
  
  const resetIn = Math.ceil((entry.firstRequest + RATE_LIMIT_CONFIG.windowMs - now) / 1000)
  
  return {
    allowed: true,
    remaining: RATE_LIMIT_CONFIG.maxRequests - entry.count,
    resetIn,
  }
}

/**
 get the client IP from a Next.js request
 handles various proxy headers (Vercel, Cloudflare, etc.)
 */
export function getClientIP(request: Request): string {
  // Vercel/standard proxy headers
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) {
    // x-forwarded-for can contain multiple IPs, first one is the client
    return forwardedFor.split(',')[0].trim()
  }
  
  //cloudflare
  const cfConnectingIP = request.headers.get('cf-connecting-ip')
  if (cfConnectingIP) {
    return cfConnectingIP
  }
  
  //vercel specific
  const vercelForwardedFor = request.headers.get('x-vercel-forwarded-for')
  if (vercelForwardedFor) {
    return vercelForwardedFor.split(',')[0].trim()
  }
  
  // real IP header (nginx)
  const realIP = request.headers.get('x-real-ip')
  if (realIP) {
    return realIP
  }
  
  // fallback, shouldn't happen in production
  return 'unknown'
}

/**
 * Rate limit error messages
 */
export const rateLimitMessages = {
  fi: 'Liian monta tilausta. Yritä uudelleen tunnin kuluttua.',
  en: 'Too many orders. Please try again in an hour.',
}

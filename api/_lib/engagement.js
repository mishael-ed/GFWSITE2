import { readJson as readData } from './store.js'

// The three blogs written into the site's code. They can't be edited in the admin,
// but readers can still comment on them and the admin can still see their views.
export const BUILT_IN_BLOGS = [
  { slug: 'sea-turtle-festival', title: 'Sea Turtle Festival' },
  { slug: 'uk-deputy-high-commissioner-visit', title: 'UK Visits Greenfingers' },
  { slug: 'sea-turtle-stories', title: 'Sea Turtle Stories' },
]

export async function blogExists(slug) {
  if (typeof slug !== 'string' || !slug || slug.length > 80) return false
  if (BUILT_IN_BLOGS.some((blog) => blog.slug === slug)) return true
  const blogs = await readData('blogs', [])
  return blogs.some((blog) => blog.slug === slug)
}

// Best-effort spam guard (per server instance).
const hits = new Map()

export function tooMany(req, bucket, max, windowMs) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim()
  const key = `${bucket}:${ip}`
  const now = Date.now()
  const recent = (hits.get(key) || []).filter((time) => now - time < windowMs)
  if (recent.length >= max) {
    hits.set(key, recent)
    return true
  }
  hits.set(key, [...recent, now])
  return false
}

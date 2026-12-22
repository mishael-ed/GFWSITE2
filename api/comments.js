import { randomUUID } from 'node:crypto'
import { fail, isAdmin, query, readJson, route, send } from './_lib/http.js'
import { blogExists, tooMany } from './_lib/engagement.js'
import { readJson as readData, writeJson } from './_lib/store.js'

function clean(value, max, label) {
  const text = typeof value === 'string' ? value.trim() : ''
  if (text.length > max) throw fail(400, `${label} is too long.`)
  return text
}

export default route(
  {
    // Public with ?slug= (one blog's comments). Without it, admin only (every comment).
    async GET(req, res) {
      const slug = query(req).get('slug')
      const comments = await readData('comments', [])

      if (!slug) {
        if (!isAdmin(req)) throw fail(401, 'Please log in again.')
        return send(res, 200, { comments })
      }

      const list = comments.filter((item) => item.slug === slug).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      send(res, 200, { comments: list })
    },

    async POST(req, res) {
      const body = await readJson(req, 20_000)
      if (body.website) return send(res, 200, { ok: true }) // hidden field only bots fill in

      if (tooMany(req, 'comment', 5, 10 * 60 * 1000)) throw fail(429, 'You are commenting very quickly. Please wait a few minutes.')

      const name = clean(body.name, 60, 'Your name')
      const text = clean(body.text, 1500, 'Your comment')
      if (!name) throw fail(400, 'Please add your name.')
      if (!text) throw fail(400, 'Please write a comment.')
      if (!(await blogExists(body.slug))) throw fail(404, 'That blog no longer exists.')

      const comment = { id: randomUUID(), slug: body.slug, name, text, createdAt: new Date().toISOString(), reply: null }
      const comments = await readData('comments', [])
      comments.push(comment)
      await writeJson('comments', comments)
      send(res, 200, { comment })
    },

    // Admin: write, change or remove (empty text) the reply under a comment.
    async PATCH(req, res) {
      const body = await readJson(req, 20_000)
      const reply = clean(body.reply, 1500, 'The reply')
      const comments = await readData('comments', [])
      const comment = comments.find((item) => item.id === body.id)
      if (!comment) throw fail(404, 'That comment no longer exists.')

      comment.reply = reply ? { text: reply, createdAt: new Date().toISOString() } : null
      await writeJson('comments', comments)
      send(res, 200, { comment })
    },

    async DELETE(req, res) {
      const id = query(req).get('id')
      const comments = await readData('comments', [])
      if (!comments.some((item) => item.id === id)) throw fail(404, 'That comment no longer exists.')
      await writeJson('comments', comments.filter((item) => item.id !== id))
      send(res, 200, { ok: true })
    },
  },
  { adminMethods: ['PATCH', 'DELETE'] },
)

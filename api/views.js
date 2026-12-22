import { fail, readJson, route, send } from './_lib/http.js'
import { BUILT_IN_BLOGS, blogExists, tooMany } from './_lib/engagement.js'
import { readJson as readData, writeJson } from './_lib/store.js'

export default route(
  {
    // Admin only: readers can never see view counts.
    async GET(req, res) {
      send(res, 200, { views: await readData('views', {}), builtIn: BUILT_IN_BLOGS })
    },

    // Public: the blog page reports that someone opened it (once per browser, decided in the browser).
    async POST(req, res) {
      const { slug } = await readJson(req, 2000)
      if (tooMany(req, 'view', 60, 10 * 60 * 1000)) return send(res, 200, { ok: true })
      if (!(await blogExists(slug))) throw fail(404, 'That blog no longer exists.')

      const views = await readData('views', {})
      views[slug] = (views[slug] || 0) + 1
      await writeJson('views', views)
      send(res, 200, { ok: true })
    },
  },
  { adminMethods: ['GET'] },
)

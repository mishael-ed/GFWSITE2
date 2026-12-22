import { useEffect, useState } from 'react'

const font = { fontFamily: 'Modern Sans', fontWeight: 'bold', color: '#000000' }
const field = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '11px 12px',
  fontFamily: 'Modern Sans',
  fontWeight: 'bold',
  fontSize: '16px',
  color: '#000000',
  backgroundColor: '#ffffff',
  border: '2px solid #1C1C1C',
  borderRadius: '4px 8px 3px 7px',
}

// Counts one view per browser per blog. Skipped when the admin is logged in so their own visits don't count.
function recordView(slug) {
  try {
    if (sessionStorage.getItem('gfw-admin-token')) return
    const key = `gfw-viewed:${slug}`
    if (localStorage.getItem(key)) return
    localStorage.setItem(key, '1')
  } catch {
    return
  }
  fetch('/api/views', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug }), keepalive: true }).catch(() => {})
}

const formatDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

// The comments section at the bottom of a blog. It also reports the view; the count itself is only shown in /admin.
function BlogEngagement({ slug }) {
  const [comments, setComments] = useState(null)
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [website, setWebsite] = useState('') // hidden field: only bots fill it in
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [posted, setPosted] = useState(false)

  useEffect(() => { recordView(slug) }, [slug])

  useEffect(() => {
    let cancelled = false
    setComments(null)
    fetch(`/api/comments?slug=${encodeURIComponent(slug)}`)
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((data) => { if (!cancelled) setComments(data.comments) })
      .catch(() => { if (!cancelled) setComments([]) })
    return () => { cancelled = true }
  }, [slug])

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setPosted(false)
    setBusy(true)
    try {
      const response = await fetch('/api/comments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, name, text, website }) })
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.error || 'We could not post your comment. Please try again.')
      if (data.comment) setComments((list) => [...(list || []), data.comment])
      setText('')
      setPosted(true)
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'Could not reach the server. Check your connection and try again.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="comments-heading" style={{ maxWidth: '800px', margin: '0 auto', padding: '0 80px 150px' }} className="content-page">
      <h2 id="comments-heading" style={{ fontFamily: 'Skreeble, "Rainbow Theory", sans-serif', color: '#F69524', fontWeight: 'normal', fontSize: 'clamp(34px, 5vw, 46px)', lineHeight: 1, margin: '0 0 24px' }}>
        COMMENTS
      </h2>

      {comments === null && <p style={font}>Loading comments…</p>}
      {comments?.length === 0 && <p style={{ ...font, color: '#444444' }}>No comments yet. Be the first to share your thoughts.</p>}

      <div style={{ display: 'grid', gap: '16px', marginBottom: '34px' }}>
        {comments?.map((comment) => (
          <div key={comment.id} style={{ background: '#ffffff', border: '3px solid #1C1C1C', borderRadius: '4px 8px 3px 7px', padding: '14px 16px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', alignItems: 'baseline' }}>
              <strong style={{ ...font, fontSize: '16px' }}>{comment.name}</strong>
              <span style={{ ...font, fontSize: '12px', color: '#666666' }}>{formatDate(comment.createdAt)}</span>
            </div>
            <p style={{ ...font, fontSize: '16px', lineHeight: 1.6, margin: '8px 0 0', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{comment.text}</p>

            {comment.reply && (
              <div style={{ marginTop: '12px', padding: '10px 14px', background: '#eef7d4', borderLeft: '5px solid #009a2e', borderRadius: '2px' }}>
                <strong style={{ ...font, fontSize: '14px', color: '#009a2e' }}>Greenfingers replied</strong>
                <p style={{ ...font, fontSize: '15px', lineHeight: 1.6, margin: '4px 0 0', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{comment.reply.text}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      <form onSubmit={submit} style={{ display: 'grid', gap: '14px', background: '#ffffff', border: '3px solid #1C1C1C', borderRadius: '4px 8px 3px 7px', boxShadow: '5px 5px 0 #B2D235', padding: '20px' }}>
        <strong style={{ ...font, fontSize: '18px' }}>Leave a comment</strong>
        <div>
          <label htmlFor="comment-name" style={{ ...font, display: 'block', fontSize: '14px', marginBottom: '6px' }}>Your name</label>
          <input id="comment-name" style={field} type="text" maxLength={60} required value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div>
          <label htmlFor="comment-text" style={{ ...font, display: 'block', fontSize: '14px', marginBottom: '6px' }}>Your comment</label>
          <textarea id="comment-text" style={{ ...field, minHeight: '110px', resize: 'vertical', fontWeight: 'normal', lineHeight: 1.5 }} maxLength={1500} required value={text} onChange={(event) => setText(event.target.value)} />
        </div>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(event) => setWebsite(event.target.value)} style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }} />

        {error && <p role="alert" style={{ ...font, margin: 0, padding: '10px 14px', background: '#fdecee', border: '2px solid #b00020', borderRadius: '4px 8px 3px 7px', color: '#7a0016', fontSize: '15px' }}>{error}</p>}
        {posted && <p role="status" style={{ ...font, margin: 0, padding: '10px 14px', background: '#eef7d4', border: '2px solid #6f8a12', borderRadius: '4px 8px 3px 7px', color: '#2f3d00', fontSize: '15px' }}>Thank you! Your comment has been posted.</p>}

        <div>
          <button type="submit" disabled={busy} style={{ ...font, padding: '12px 22px', fontSize: '16px', background: '#B2D235', border: '2px solid #1C1C1C', borderRadius: '4px 8px 3px 7px', boxShadow: '3px 3px 0 #1C1C1C', cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.55 : 1 }}>
            {busy ? 'Posting…' : 'Post comment'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default BlogEngagement

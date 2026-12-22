import { useState } from 'react'
import { adminApi } from './adminApi'
import { AdminButton, Message, ui } from './adminUi'

function CommentRow({ comment, onChange, onRemoved, onLogout }) {
  const [replying, setReplying] = useState(false)
  const [draft, setDraft] = useState(comment.reply?.text ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async (action) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (err) {
      if (err.status === 401) return onLogout()
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const saveReply = (text) =>
    run(async () => {
      const { comment: updated } = await adminApi.replyToComment(comment.id, text)
      onChange(updated)
      setReplying(false)
      setDraft(updated.reply?.text ?? '')
    })

  const remove = () => {
    if (!window.confirm(`Delete ${comment.name}'s comment? This cannot be undone.`)) return
    run(async () => {
      await adminApi.deleteComment(comment.id)
      onRemoved(comment.id)
    })
  }

  return (
    <div style={{ border: '2px solid #1C1C1C', borderRadius: '4px 8px 3px 7px', padding: '12px', background: '#ffffff' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', alignItems: 'baseline' }}>
        <strong style={{ fontFamily: 'Modern Sans', fontSize: '15px' }}>{comment.name}</strong>
        <span style={ui.hint}>{new Date(comment.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      <p style={{ fontFamily: 'Modern Sans', fontSize: '15px', lineHeight: 1.5, margin: '6px 0 0', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{comment.text}</p>

      {comment.reply && !replying && (
        <div style={{ margin: '10px 0 0', padding: '8px 12px', background: '#eef7d4', borderLeft: '5px solid #009a2e' }}>
          <strong style={{ fontFamily: 'Modern Sans', fontSize: '13px', color: '#009a2e' }}>Your reply</strong>
          <p style={{ fontFamily: 'Modern Sans', fontSize: '14px', lineHeight: 1.5, margin: '4px 0 0', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{comment.reply.text}</p>
        </div>
      )}

      {replying && (
        <div style={{ marginTop: '10px', display: 'grid', gap: '8px' }}>
          <textarea style={{ ...ui.input, minHeight: '80px', resize: 'vertical', fontWeight: 'normal', lineHeight: 1.5 }} maxLength={1500} placeholder="Write your reply" aria-label={`Reply to ${comment.name}`} value={draft} onChange={(event) => setDraft(event.target.value)} />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <AdminButton small variant="primary" disabled={busy || !draft.trim()} onClick={() => saveReply(draft)}>{busy ? 'Saving…' : 'Post reply'}</AdminButton>
            <AdminButton small disabled={busy} onClick={() => { setReplying(false); setDraft(comment.reply?.text ?? '') }}>Cancel</AdminButton>
          </div>
        </div>
      )}

      <Message>{error}</Message>

      {!replying && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
          <AdminButton small disabled={busy} onClick={() => setReplying(true)}>{comment.reply ? 'Edit reply' : 'Reply'}</AdminButton>
          {comment.reply && <AdminButton small disabled={busy} onClick={() => saveReply('')}>Remove reply</AdminButton>}
          <AdminButton small variant="danger" disabled={busy} onClick={remove}>Delete comment</AdminButton>
        </div>
      )}
    </div>
  )
}

// The comments under one blog, with reply and delete.
function AdminComments({ comments, onChange, onRemoved, onLogout }) {
  if (!comments.length) return <p style={ui.hint}>No comments on this blog yet.</p>

  return (
    <div style={{ display: 'grid', gap: '10px' }}>
      {comments.map((comment) => (
        <CommentRow key={comment.id} comment={comment} onChange={onChange} onRemoved={onRemoved} onLogout={onLogout} />
      ))}
    </div>
  )
}

export default AdminComments

import { useState } from 'react'

function InviteMemberForm({ groupId, onInvite }) {
  const [identifier, setIdentifier] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    try {
      await onInvite({ groupId, identifier: identifier.trim() })
      setIdentifier('')
    } catch (nextError) {
      setError(nextError.message || 'Invite failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="invite-form" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="inviteIdentifier">Invite by email or user ID</label>
        <input
          id="inviteIdentifier"
          onChange={(event) => setIdentifier(event.target.value)}
          placeholder="friend@example.com"
          required
          value={identifier}
        />
      </div>
      {error ? <div className="error-banner">{error}</div> : null}
      <button className="secondary-button" disabled={submitting} type="submit">
        {submitting ? 'Inviting...' : 'Invite member'}
      </button>
    </form>
  )
}

export default InviteMemberForm

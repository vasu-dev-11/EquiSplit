import { useState } from 'react'
import Modal from './ui/Modal'

function CreateGroupModal({ onClose, onCreate }) {
  const [name, setName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    try {
      await onCreate({ name })
      onClose()
    } catch (nextError) {
      setError(nextError.message || 'Unable to create group.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      description="Start a space for a trip, flat, event, or any shared budget."
      onClose={onClose}
      title="Create group"
    >
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="groupName">Group name</label>
          <input
            id="groupName"
            onChange={(event) => setName(event.target.value)}
            placeholder="Goa Trip"
            required
            value={name}
          />
        </div>

        {error ? <div className="error-banner">{error}</div> : null}

        <div className="submit-row">
          <button className="primary-button" disabled={submitting} type="submit">
            {submitting ? 'Creating...' : 'Create group'}
          </button>
          <button className="ghost-button" onClick={onClose} type="button">
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default CreateGroupModal

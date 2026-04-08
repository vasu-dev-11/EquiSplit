import { useState } from 'react'
import Modal from './ui/Modal'

function DeleteGroupModal({ groupName, onClose, onDelete }) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleDelete() {
    setSubmitting(true)
    setError('')

    try {
      await onDelete()
      onClose()
    } catch (nextError) {
      setError(nextError.message || 'Unable to delete this group right now.')
      setSubmitting(false)
    }
  }

  return (
    <Modal
      description={`Delete ${groupName} and all related expenses, splits, settlements, and memberships.`}
      onClose={submitting ? () => {} : onClose}
      title="Delete group"
    >
      <div className="stack">
        <p>
          Are you sure you want to delete this group? This action cannot be
          undone.
        </p>

        {error ? <div className="error-banner">{error}</div> : null}

        <div className="submit-row">
          <button
            className="danger-button"
            disabled={submitting}
            onClick={handleDelete}
            type="button"
          >
            {submitting ? 'Deleting...' : 'Delete group'}
          </button>
          <button
            className="ghost-button"
            disabled={submitting}
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default DeleteGroupModal

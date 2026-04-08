import { useMemo, useState } from 'react'
import Modal from './ui/Modal'
import { buildEqualSplits, sumAmounts } from '../utils/billMath'
import { formatCurrency } from '../utils/format'

function AddExpenseModal({ group, onClose, onAddExpense }) {
  const defaultParticipantIds = useMemo(
    () => group.members.map((member) => member.user_id),
    [group.members],
  )

  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [paidBy, setPaidBy] = useState(group.members[0]?.user_id ?? '')
  const [splitType, setSplitType] = useState('equal')
  const [participantIds, setParticipantIds] = useState(defaultParticipantIds)
  const [customSplits, setCustomSplits] = useState(
    group.members.map((member) => ({
      user_id: member.user_id,
      amount: 0,
    })),
  )
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const previewTotal = useMemo(() => {
    if (!amount || splitType !== 'unequal') {
      return 0
    }

    return sumAmounts(customSplits)
  }, [amount, customSplits, splitType])

  const equalPreview = useMemo(() => {
    if (!amount || splitType !== 'equal') {
      return []
    }

    return buildEqualSplits(amount, participantIds)
  }, [amount, participantIds, splitType])

  function toggleParticipant(userId) {
    setParticipantIds((currentIds) =>
      currentIds.includes(userId)
        ? currentIds.filter((id) => id !== userId)
        : [...currentIds, userId],
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    try {
      await onAddExpense({
        groupId: group.id,
        title,
        amount,
        paidBy,
        splitType,
        participantIds,
        customSplits,
      })
      onClose()
    } catch (nextError) {
      setError(nextError.message || 'Unable to add expense.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      description={`Create a shared expense inside ${group.name}.`}
      onClose={onClose}
      title="Add expense"
    >
      <form className="form-grid" onSubmit={handleSubmit}>
        <div className="field-row">
          <div className="field">
            <label htmlFor="expenseTitle">Title</label>
            <input
              id="expenseTitle"
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Dinner"
              required
              value={title}
            />
          </div>

          <div className="field">
            <label htmlFor="expenseAmount">Amount</label>
            <input
              id="expenseAmount"
              min="0.01"
              onChange={(event) => setAmount(event.target.value)}
              placeholder="2500"
              required
              step="0.01"
              type="number"
              value={amount}
            />
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="paidBy">Paid by</label>
            <select
              id="paidBy"
              onChange={(event) => setPaidBy(event.target.value)}
              value={paidBy}
            >
              {group.members.map((member) => (
                <option key={member.user_id} value={member.user_id}>
                  {member.profile?.full_name || member.profile?.email}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="splitType">Split type</label>
            <select
              id="splitType"
              onChange={(event) => setSplitType(event.target.value)}
              value={splitType}
            >
              <option value="equal">Equal</option>
              <option value="unequal">Unequal</option>
            </select>
          </div>
        </div>

        <div className="field">
          <span className="fieldset-label">Participants</span>
          <div className="member-checklist">
            {group.members.map((member) => {
              const checked = participantIds.includes(member.user_id)
              return (
                <label className="member-option" key={member.user_id}>
                  <span>
                    {member.profile?.full_name || member.profile?.email}
                    <span className="tiny-text"> {member.profile?.email}</span>
                  </span>
                  <input
                    checked={checked}
                    onChange={() => toggleParticipant(member.user_id)}
                    type="checkbox"
                  />
                </label>
              )
            })}
          </div>
        </div>

        {splitType === 'equal' ? (
          <div className="split-summary">
            {equalPreview.length ? (
              <p>
                Each selected participant pays approximately{' '}
                {formatCurrency(equalPreview[0]?.amount ?? 0)}. Final cents are
                distributed automatically.
              </p>
            ) : (
              <p>Select at least one participant.</p>
            )}
          </div>
        ) : (
          <div className="split-grid">
            {group.members
              .filter((member) => participantIds.includes(member.user_id))
              .map((member) => (
                <div className="field" key={member.user_id}>
                  <label htmlFor={`split-${member.user_id}`}>
                    {member.profile?.full_name || member.profile?.email}
                  </label>
                  <input
                    id={`split-${member.user_id}`}
                    min="0"
                    onChange={(event) =>
                      setCustomSplits((currentSplits) =>
                        currentSplits.map((split) =>
                          split.user_id === member.user_id
                            ? {
                                ...split,
                                amount: Number(event.target.value),
                              }
                            : split,
                        ),
                      )
                    }
                    step="0.01"
                    type="number"
                    value={
                      customSplits.find((split) => split.user_id === member.user_id)
                        ?.amount || ''
                    }
                  />
                </div>
              ))}

            <div className="split-summary">
              <p>
                Custom split total: {formatCurrency(previewTotal)} of{' '}
                {formatCurrency(amount || 0)}
              </p>
            </div>
          </div>
        )}

        {error ? <div className="error-banner">{error}</div> : null}

        <div className="submit-row">
          <button className="primary-button" disabled={submitting} type="submit">
            {submitting ? 'Saving...' : 'Save expense'}
          </button>
          <button className="ghost-button" onClick={onClose} type="button">
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default AddExpenseModal

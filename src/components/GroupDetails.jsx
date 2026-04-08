import { useState } from 'react'
import { formatCurrency } from '../utils/format'
import AddExpenseModal from './AddExpenseModal'
import DeleteGroupModal from './DeleteGroupModal'
import ExpenseList from './ExpenseList'
import InviteMemberForm from './InviteMemberForm'
import SettlementView from './SettlementView'

function GroupDetails({
  group,
  currentUserId,
  onInviteToGroup,
  onAddExpense,
  onCreateSettlement,
  onCompleteSettlement,
  onDeleteGroup,
}) {
  const [showExpenseModal, setShowExpenseModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const yourBalance = group.summary.netBalances[currentUserId] ?? 0
  const isGroupAdmin = group.created_by === currentUserId

  return (
    <div className="group-details-layout">
      <section className="content-panel">
        <div className="group-header">
          <div>
            <p className="eyebrow">Group workspace</p>
            <h2>{group.name}</h2>
            <p className="muted">
              Track shared expenses, simplify debts, and settle up in real time.
            </p>
          </div>
          <div className="group-actions">
            <button
              className="primary-button"
              onClick={() => setShowExpenseModal(true)}
              type="button"
            >
              Add expense
            </button>
            {isGroupAdmin ? (
              <button
                className="danger-button"
                onClick={() => setShowDeleteModal(true)}
                type="button"
              >
                Delete group
              </button>
            ) : null}
          </div>
        </div>

        <div className="member-list">
          {group.members.map((member) => (
            <span className="member-pill" key={member.user_id}>
              {member.profile?.full_name || member.profile?.email}
            </span>
          ))}
        </div>

        <div className="metric-grid">
          <div className="metric-card">
            <p className="summary-label">Your balance</p>
            <strong
              className={`metric-amount ${
                yourBalance > 0
                  ? 'summary-accent-positive'
                  : yourBalance < 0
                    ? 'summary-accent-negative'
                    : 'summary-accent-neutral'
              }`}
            >
              {formatCurrency(yourBalance)}
            </strong>
          </div>
          <div className="metric-card">
            <p className="summary-label">Total spent</p>
            <strong className="metric-amount">
              {formatCurrency(group.summary.totalExpenses)}
            </strong>
          </div>
          <div className="metric-card">
            <p className="summary-label">Members</p>
            <strong className="metric-amount">{group.members.length}</strong>
          </div>
        </div>

        <div className="details-grid">
          <section className="panel">
            <div className="section-header">
              <div>
                <p className="eyebrow">Invite members</p>
                <h2>Grow the group</h2>
              </div>
            </div>
            <InviteMemberForm groupId={group.id} onInvite={onInviteToGroup} />
          </section>

          <section className="panel">
            <div className="section-header">
              <div>
                <p className="eyebrow">Balances</p>
                <h2>Per-member net status</h2>
              </div>
            </div>
            <div className="balance-list">
              {group.members.map((member) => {
                const balance = group.summary.netBalances[member.user_id] ?? 0
                return (
                  <div className="balance-row" key={member.user_id}>
                    <span>{member.profile?.full_name || member.profile?.email}</span>
                    <strong
                      className={
                        balance > 0
                          ? 'summary-accent-positive'
                          : balance < 0
                            ? 'summary-accent-negative'
                            : 'summary-accent-neutral'
                      }
                    >
                      {formatCurrency(balance)}
                    </strong>
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      </section>

      <div className="details-grid details-grid-bills">
        <section className="panel">
          <div className="section-header">
            <div>
              <p className="eyebrow">Expenses</p>
              <h2>Recent bills</h2>
            </div>
          </div>
          <ExpenseList expenses={group.expenses} />
        </section>

        <SettlementView
          currentUserId={currentUserId}
          onCompleteSettlement={onCompleteSettlement}
          onCreateSettlement={(payload) =>
            onCreateSettlement({
              ...payload,
              groupId: group.id,
            })
          }
          recommendations={group.summary.recommendations}
          settlements={group.settlements}
        />
      </div>

      {showExpenseModal ? (
        <AddExpenseModal
          group={group}
          onAddExpense={onAddExpense}
          onClose={() => setShowExpenseModal(false)}
        />
      ) : null}

      {showDeleteModal ? (
        <DeleteGroupModal
          groupName={group.name}
          onClose={() => setShowDeleteModal(false)}
          onDelete={() => onDeleteGroup(group.id)}
        />
      ) : null}
    </div>
  )
}

export default GroupDetails

import { formatCompactCurrency, formatCurrency } from '../utils/format'

function GroupList({ groups, selectedGroupId, onSelectGroup, onOpenCreateGroup }) {
  return (
    <aside className="sidebar-panel">
      <div className="section-header section-header-sidebar">
        <div>
          <p className="eyebrow">Groups</p>
          <h2>Your shared spaces</h2>
        </div>
        <button
          className="primary-button sidebar-action-button"
          onClick={onOpenCreateGroup}
          type="button"
        >
          New group
        </button>
      </div>

      {groups.length ? (
        <div className="group-list">
          {groups.map((group) => {
            const currentBalance = group.summary.netBalances[group.currentUserId] ?? 0
            return (
              <button
                className={`group-card ${selectedGroupId === group.id ? 'active' : ''}`}
                key={group.id}
                onClick={() => onSelectGroup(group.id)}
                type="button"
              >
                <div className="row-between">
                  <h3>{group.name}</h3>
                  <span className="pill">{group.members.length} members</span>
                </div>
                <p className="group-meta">
                  Total spent {formatCompactCurrency(group.summary.totalExpenses)}
                </p>
                <p
                  className={`group-meta ${
                    currentBalance > 0
                      ? 'summary-accent-positive'
                      : currentBalance < 0
                        ? 'summary-accent-negative'
                        : 'summary-accent-neutral'
                  }`}
                >
                  {currentBalance > 0
                    ? `You are owed ${formatCurrency(currentBalance)}`
                    : currentBalance < 0
                      ? `You owe ${formatCurrency(Math.abs(currentBalance))}`
                      : 'You are settled up'}
                </p>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="empty-state">
          <h3>No groups yet</h3>
          <p className="muted">Create your first group and invite other members to start splitting.</p>
        </div>
      )}
    </aside>
  )
}

export default GroupList

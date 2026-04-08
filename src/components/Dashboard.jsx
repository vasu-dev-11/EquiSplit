import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useBillSplitterData } from '../hooks/useBillSplitterData'
import { formatCurrency } from '../utils/format'
import CreateGroupModal from './CreateGroupModal'
import GroupDetails from './GroupDetails'
import GroupList from './GroupList'

function Dashboard({ theme, onToggleTheme }) {
  const { user, signOut } = useAuth()
  const { groups, dashboard, loading, refreshing, error, notice, actions } =
    useBillSplitterData(user)
  const [selectedGroupId, setSelectedGroupId] = useState(null)
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false)
  const [signOutError, setSignOutError] = useState('')

  const decoratedGroups = groups.map((group) => ({
    ...group,
    currentUserId: user.id,
  }))
  const activeGroupId = decoratedGroups.some((group) => group.id === selectedGroupId)
    ? selectedGroupId
    : decoratedGroups[0]?.id ?? null
  const selectedGroup =
    decoratedGroups.find((group) => group.id === activeGroupId) ?? null

  async function handleSignOut() {
    setSignOutError('')

    try {
      await signOut()
    } catch (nextError) {
      setSignOutError(nextError.message || 'Unable to sign out right now.')
    }
  }

  return (
    <main className="dashboard-shell">
      <header className="dashboard-topbar">
        <div>
          <div className="brand">
            <span className="brand-badge">E</span>
            <span>EquiSplit</span>
          </div>
          <p className="muted">
            Live expense sharing for trips, homes, and every awkward group dinner.
          </p>
        </div>

        <div className="topbar-actions">
          <div className="user-pill">
            <strong>{user.user_metadata?.full_name || user.email}</strong>
          </div>
          <button className="ghost-button" onClick={onToggleTheme} type="button">
            {theme === 'dark' ? 'Light' : 'Dark'} mode
          </button>
          <button className="ghost-button" onClick={() => actions.refresh()} type="button">
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          <button className="danger-button" onClick={handleSignOut} type="button">
            Logout
          </button>
        </div>
      </header>

      {error ? <div className="error-banner">{error}</div> : null}
      {notice ? <div className="info-banner">{notice}</div> : null}
      {signOutError ? <div className="error-banner">{signOutError}</div> : null}

      <section className="summary-grid">
        <article className="summary-card">
          <p className="summary-label">Total balance</p>
          <strong
            className={`summary-amount ${
              dashboard.totalBalance > 0
                ? 'summary-accent-positive'
                : dashboard.totalBalance < 0
                  ? 'summary-accent-negative'
                  : 'summary-accent-neutral'
            }`}
          >
            {formatCurrency(dashboard.totalBalance)}
          </strong>
        </article>
        <article className="summary-card">
          <p className="summary-label">You owe</p>
          <strong className="summary-amount summary-accent-negative">
            {formatCurrency(dashboard.youOwe)}
          </strong>
        </article>
        <article className="summary-card">
          <p className="summary-label">You are owed</p>
          <strong className="summary-amount summary-accent-positive">
            {formatCurrency(dashboard.youAreOwed)}
          </strong>
        </article>
        <article className="summary-card">
          <p className="summary-label">Tracked group spend</p>
          <strong className="summary-amount summary-accent-neutral">
            {formatCurrency(dashboard.totalSpent)}
          </strong>
        </article>
      </section>

      <section className="panel">
        <div className="section-header">
          <div>
            <p className="eyebrow">Group-wise breakdown</p>
            <h2>How each group affects your balance</h2>
          </div>
        </div>
        <div className="balance-list">
          {dashboard.groupBreakdown.length ? (
            dashboard.groupBreakdown.map((group) => (
              <div className="balance-row" key={group.id}>
                <div>
                  <strong>{group.name}</strong>
                  <p className="group-meta">
                    {group.members} members • Total spend {formatCurrency(group.totalExpenses)}
                  </p>
                </div>
                <strong
                  className={
                    group.balance > 0
                      ? 'summary-accent-positive'
                      : group.balance < 0
                        ? 'summary-accent-negative'
                        : 'summary-accent-neutral'
                  }
                >
                  {formatCurrency(group.balance)}
                </strong>
              </div>
            ))
          ) : (
            <div className="empty-state">
              <h3>No balances yet</h3>
              <p className="muted">Create a group to start building your dashboard.</p>
            </div>
          )}
        </div>
      </section>

      {loading ? (
        <div className="screen-center">
          <div className="loading-panel">
            <div className="spinner" />
            <p>Loading groups, expenses, and settlements...</p>
          </div>
        </div>
      ) : (
        <section className="dashboard-layout">
          <GroupList
            groups={decoratedGroups}
            onOpenCreateGroup={() => setShowCreateGroupModal(true)}
            onSelectGroup={setSelectedGroupId}
            selectedGroupId={activeGroupId}
          />

          {selectedGroup ? (
            <GroupDetails
              currentUserId={user.id}
              group={selectedGroup}
              onAddExpense={actions.addExpense}
              onCompleteSettlement={actions.completeSettlement}
              onCreateSettlement={actions.createSettlement}
              onDeleteGroup={actions.deleteGroup}
              onInviteToGroup={actions.inviteToGroup}
            />
          ) : (
            <section className="content-panel empty-state large">
              <div>
                <h3>Pick a group to begin</h3>
                <p className="muted">
                  Create your first group to start adding expenses and settlements.
                </p>
                <button
                  className="primary-button"
                  onClick={() => setShowCreateGroupModal(true)}
                  type="button"
                >
                  Create your first group
                </button>
              </div>
            </section>
          )}
        </section>
      )}

      {showCreateGroupModal ? (
        <CreateGroupModal
          onClose={() => setShowCreateGroupModal(false)}
          onCreate={actions.createGroup}
        />
      ) : null}
    </main>
  )
}

export default Dashboard

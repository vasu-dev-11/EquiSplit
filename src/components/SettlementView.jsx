import { formatCurrency, formatDate } from '../utils/format'

function SettlementView({
  currentUserId,
  recommendations,
  settlements,
  onCreateSettlement,
  onCompleteSettlement,
}) {
  return (
    <>
      <section className="panel">
        <div className="section-header">
          <div>
            <p className="eyebrow">Simplified debts</p>
            <h2>Recommended transactions</h2>
          </div>
        </div>

        {recommendations.length ? (
          <div className="settlement-list">
            {recommendations.map((transaction, index) => (
              <article
                className="settlement-card"
                key={`${transaction.from_user}-${transaction.to_user}-${index}`}
              >
                <div className="settlement-top">
                  <div>
                    <h3>
                      {transaction.fromProfile?.full_name || transaction.fromProfile?.email}{' '}
                      pays {transaction.toProfile?.full_name || transaction.toProfile?.email}
                    </h3>
                    <p className="settlement-meta">
                      Algorithm output after comparing total paid vs total owed.
                    </p>
                  </div>
                  <strong>{formatCurrency(transaction.amount)}</strong>
                </div>

                <div className="settlement-actions">
                  <button
                    className="secondary-button"
                    onClick={() =>
                      onCreateSettlement({
                        fromUser: transaction.from_user,
                        toUser: transaction.to_user,
                        amount: transaction.amount,
                      })
                    }
                    type="button"
                  >
                    Create pending settlement
                  </button>
                  {(transaction.from_user === currentUserId ||
                    transaction.to_user === currentUserId) && (
                    <button
                      className="primary-button"
                      onClick={() =>
                        onCreateSettlement({
                          fromUser: transaction.from_user,
                          toUser: transaction.to_user,
                          amount: transaction.amount,
                          status: 'completed',
                        })
                      }
                      type="button"
                    >
                      Record as completed
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>Everyone is settled up</h3>
            <p className="muted">No additional payments are required for this group.</p>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="section-header">
          <div>
            <p className="eyebrow">Settlement log</p>
            <h2>Pending and completed payments</h2>
          </div>
        </div>

        {settlements.length ? (
          <div className="settlement-list">
            {settlements.map((settlement) => (
              <article className="settlement-card" key={settlement.id}>
                <div className="settlement-top">
                  <div>
                    <h3>
                      {settlement.fromProfile?.full_name || settlement.fromProfile?.email}{' '}
                      to {settlement.toProfile?.full_name || settlement.toProfile?.email}
                    </h3>
                    <p className="settlement-meta">
                      Created {formatDate(settlement.created_at)}
                      {settlement.completed_at
                        ? ` • Completed ${formatDate(settlement.completed_at)}`
                        : ''}
                    </p>
                  </div>
                  <div className="stack-inline">
                    <span className={`status-pill ${settlement.status}`}>
                      {settlement.status}
                    </span>
                    <strong>{formatCurrency(settlement.amount)}</strong>
                  </div>
                </div>

                {settlement.status !== 'completed' ? (
                  <div className="settlement-actions">
                    <button
                      className="primary-button"
                      onClick={() => onCompleteSettlement(settlement.id)}
                      type="button"
                    >
                      Mark completed
                    </button>
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>No settlements yet</h3>
            <p className="muted">Settlement history will appear here as members pay each other back.</p>
          </div>
        )}
      </section>
    </>
  )
}

export default SettlementView

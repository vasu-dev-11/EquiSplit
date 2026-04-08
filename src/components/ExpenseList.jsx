import { formatCurrency, formatDate } from '../utils/format'

function ExpenseList({ expenses }) {
  if (!expenses.length) {
    return (
      <div className="empty-state">
        <h3>No expenses yet</h3>
        <p className="muted">Add the first bill to start tracking balances.</p>
      </div>
    )
  }

  return (
    <div className="expense-list">
      {expenses.map((expense) => (
        <article className="expense-card" key={expense.id}>
          <div className="expense-top">
            <div>
              <h3>{expense.title}</h3>
              <p className="expense-meta">
                Paid by {expense.payer?.full_name || expense.payer?.email} on{' '}
                {formatDate(expense.created_at)}
              </p>
            </div>
            <div className="stack-inline">
              <span className="pill">{expense.split_type}</span>
              <strong>{formatCurrency(expense.amount)}</strong>
            </div>
          </div>

          <div className="balance-list">
            {expense.splits.map((split) => (
              <div className="balance-row" key={split.id}>
                <span>{split.profile?.full_name || split.profile?.email}</span>
                <span>{formatCurrency(split.amount)}</span>
              </div>
            ))}
          </div>
        </article>
      ))}
    </div>
  )
}

export default ExpenseList

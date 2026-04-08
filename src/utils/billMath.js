const EPSILON = 0.01

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100
}

export function buildEqualSplits(totalAmount, memberIds) {
  const ids = memberIds.filter(Boolean)
  if (!ids.length) {
    return []
  }

  const totalInCents = Math.round(Number(totalAmount) * 100)
  const baseShare = Math.floor(totalInCents / ids.length)
  const remainder = totalInCents - baseShare * ids.length

  return ids.map((userId, index) => ({
    user_id: userId,
    amount: (baseShare + (index < remainder ? 1 : 0)) / 100,
  }))
}

export function normalizeUnequalSplits(splitDrafts) {
  return splitDrafts
    .map((split) => ({
      user_id: split.user_id,
      amount: roundMoney(split.amount),
    }))
    .filter((split) => split.user_id && split.amount > 0)
}

export function sumAmounts(items, key = 'amount') {
  return roundMoney(
    items.reduce((total, item) => total + Number(item[key] || 0), 0),
  )
}

export function simplifyDebts(netBalances, profileLookup) {
  const creditors = []
  const debtors = []

  Object.entries(netBalances).forEach(([userId, rawBalance]) => {
    const balance = roundMoney(rawBalance)
    if (balance > EPSILON) {
      creditors.push({ userId, amount: balance })
    } else if (balance < -EPSILON) {
      debtors.push({ userId, amount: Math.abs(balance) })
    }
  })

  creditors.sort((left, right) => right.amount - left.amount)
  debtors.sort((left, right) => right.amount - left.amount)

  const transactions = []
  let creditorIndex = 0
  let debtorIndex = 0

  while (creditorIndex < creditors.length && debtorIndex < debtors.length) {
    const creditor = creditors[creditorIndex]
    const debtor = debtors[debtorIndex]
    const amount = roundMoney(Math.min(creditor.amount, debtor.amount))

    transactions.push({
      from_user: debtor.userId,
      to_user: creditor.userId,
      amount,
      fromProfile: profileLookup[debtor.userId],
      toProfile: profileLookup[creditor.userId],
    })

    creditor.amount = roundMoney(creditor.amount - amount)
    debtor.amount = roundMoney(debtor.amount - amount)

    if (creditor.amount <= EPSILON) {
      creditorIndex += 1
    }

    if (debtor.amount <= EPSILON) {
      debtorIndex += 1
    }
  }

  return transactions
}

export function computeGroupSummary(group) {
  const paidMap = {}
  const owedMap = {}

  group.members.forEach((member) => {
    paidMap[member.user_id] = 0
    owedMap[member.user_id] = 0
  })

  group.expenses.forEach((expense) => {
    paidMap[expense.paid_by] = roundMoney(
      (paidMap[expense.paid_by] ?? 0) + Number(expense.amount || 0),
    )

    expense.splits.forEach((split) => {
      owedMap[split.user_id] = roundMoney(
        (owedMap[split.user_id] ?? 0) + Number(split.amount || 0),
      )
    })
  })

  const completedSettlements = group.settlements.filter(
    (settlement) => settlement.status === 'completed',
  )

  completedSettlements.forEach((settlement) => {
    paidMap[settlement.from_user] = roundMoney(
      (paidMap[settlement.from_user] ?? 0) + Number(settlement.amount || 0),
    )
    paidMap[settlement.to_user] = roundMoney(
      (paidMap[settlement.to_user] ?? 0) - Number(settlement.amount || 0),
    )
  })

  const netBalances = {}

  group.members.forEach((member) => {
    netBalances[member.user_id] = roundMoney(
      (paidMap[member.user_id] ?? 0) - (owedMap[member.user_id] ?? 0),
    )
  })

  return {
    paidMap,
    owedMap,
    netBalances,
    recommendations: simplifyDebts(netBalances, group.profileLookup),
    totalExpenses: sumAmounts(group.expenses),
  }
}

import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  buildEqualSplits,
  computeGroupSummary,
  normalizeUnequalSplits,
  sumAmounts,
} from '../utils/billMath'

function attachProfiles(items, profileLookup, key = 'user_id') {
  return items.map((item) => ({
    ...item,
    profile: profileLookup[item[key]] ?? null,
  }))
}

function isDuplicateGroupMemberError(error) {
  return (
    error?.code === '23505' ||
    error?.message?.includes('group_members_group_id_user_id_key')
  )
}

export function useBillSplitterData(user) {
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const refreshData = useCallback(
    async ({ silent = false, reason = '' } = {}) => {
      if (!user?.id) {
        setGroups([])
        setLoading(false)
        return
      }

      if (silent) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }

      setError('')

      try {
        const { data: memberships, error: membershipError } = await supabase
          .from('group_members')
          .select('group_id')
          .eq('user_id', user.id)

        if (membershipError) {
          throw membershipError
        }

        const groupIds = [...new Set((memberships ?? []).map((item) => item.group_id))]

        if (!groupIds.length) {
          setGroups([])
          if (reason) {
            setNotice(reason)
          }
          return
        }

        const [groupsResponse, membersResponse, expensesResponse, settlementsResponse] =
          await Promise.all([
            supabase.from('groups').select('*').in('id', groupIds).order('name'),
            supabase
              .from('group_members')
              .select('*')
              .in('group_id', groupIds)
              .order('created_at'),
            supabase
              .from('expenses')
              .select('*')
              .in('group_id', groupIds)
              .order('created_at', { ascending: false }),
            supabase
              .from('settlements')
              .select('*')
              .in('group_id', groupIds)
              .order('created_at', { ascending: false }),
          ])

        if (groupsResponse.error) {
          throw groupsResponse.error
        }
        if (membersResponse.error) {
          throw membersResponse.error
        }
        if (expensesResponse.error) {
          throw expensesResponse.error
        }
        if (settlementsResponse.error) {
          throw settlementsResponse.error
        }

        const expenses = expensesResponse.data ?? []
        const expenseIds = expenses.map((expense) => expense.id)
        let splits = []

        if (expenseIds.length) {
          const { data, error: splitsError } = await supabase
            .from('expense_splits')
            .select('*')
            .in('expense_id', expenseIds)

          if (splitsError) {
            throw splitsError
          }

          splits = data ?? []
        }

        const members = membersResponse.data ?? []
        const settlements = settlementsResponse.data ?? []
        const groupsData = groupsResponse.data ?? []

        const profileIds = [
          ...new Set([
            user.id,
            ...members.map((member) => member.user_id),
            ...expenses.map((expense) => expense.paid_by),
            ...settlements.flatMap((settlement) => [
              settlement.from_user,
              settlement.to_user,
            ]),
          ]),
        ]

        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('*')
          .in('id', profileIds)

        if (profilesError) {
          throw profilesError
        }

        const profileLookup = Object.fromEntries(
          (profilesData ?? []).map((profile) => [profile.id, profile]),
        )

        const groupsWithData = groupsData.map((group) => {
          const membersWithProfiles = members
            .filter((member) => member.group_id === group.id)
            .map((member) => ({
              ...member,
              profile: profileLookup[member.user_id] ?? null,
            }))

          const groupExpenses = expenses
            .filter((expense) => expense.group_id === group.id)
            .map((expense) => ({
              ...expense,
              payer: profileLookup[expense.paid_by] ?? null,
              splits: attachProfiles(
                splits.filter((split) => split.expense_id === expense.id),
                profileLookup,
              ),
            }))

          const groupSettlements = settlements
            .filter((settlement) => settlement.group_id === group.id)
            .map((settlement) => ({
              ...settlement,
              fromProfile: profileLookup[settlement.from_user] ?? null,
              toProfile: profileLookup[settlement.to_user] ?? null,
            }))

          const enrichedGroup = {
            ...group,
            members: membersWithProfiles,
            expenses: groupExpenses,
            settlements: groupSettlements,
            profileLookup,
          }

          return {
            ...enrichedGroup,
            summary: computeGroupSummary(enrichedGroup),
          }
        })

        setGroups(groupsWithData)
        if (reason) {
          setNotice(reason)
        }
      } catch (nextError) {
        console.error(nextError)
        setError(nextError.message || 'Unable to load your groups right now.')
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [user?.id],
  )

  useEffect(() => {
    refreshData()
  }, [refreshData])

  useEffect(() => {
    if (!user?.id) {
      return undefined
    }

    const channel = supabase
      .channel(`bill-splitter-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'group_members' },
        () => {
          refreshData({ silent: true, reason: 'Memberships updated in real time.' })
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'groups' },
        () => {
          refreshData({ silent: true, reason: 'Groups refreshed in real time.' })
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'expenses' },
        () => {
          refreshData({ silent: true, reason: 'A new expense just landed.' })
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'expense_splits' },
        () => {
          refreshData({ silent: true, reason: 'Expense shares updated in real time.' })
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'settlements' },
        () => {
          refreshData({ silent: true, reason: 'Settlement status changed.' })
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [refreshData, user?.id])

  const dashboard = useMemo(() => {
    const totals = groups.reduce(
      (accumulator, group) => {
        const balance = group.summary.netBalances[user?.id] ?? 0
        accumulator.totalBalance += balance
        if (balance > 0) {
          accumulator.youAreOwed += balance
        } else {
          accumulator.youOwe += Math.abs(balance)
        }
        accumulator.totalSpent += group.summary.totalExpenses
        return accumulator
      },
      { totalBalance: 0, youOwe: 0, youAreOwed: 0, totalSpent: 0 },
    )

    return {
      ...totals,
      groupBreakdown: groups.map((group) => ({
        id: group.id,
        name: group.name,
        members: group.members.length,
        balance: group.summary.netBalances[user?.id] ?? 0,
        totalExpenses: group.summary.totalExpenses,
      })),
    }
  }, [groups, user?.id])

  const createGroup = useCallback(
    async ({ name }) => {
      const { data: group, error: groupError } = await supabase
        .from('groups')
        .insert({
          name,
          created_by: user.id,
        })
        .select()
        .single()

      if (groupError) {
        throw groupError
      }

      const { error: memberError } = await supabase.from('group_members').insert({
        group_id: group.id,
        user_id: user.id,
        invited_by: user.id,
      })

      if (memberError) {
        throw memberError
      }

      await refreshData({ silent: true, reason: `Group "${name}" created.` })
      return group
    },
    [refreshData, user.id],
  )

  const inviteToGroup = useCallback(
    async ({ groupId, identifier }) => {
      const isEmail = identifier.includes('@')
      const query = supabase.from('profiles').select('*')
      const { data: profile, error: profileError } = await (isEmail
        ? query.eq('email', identifier).maybeSingle()
        : query.eq('id', identifier).maybeSingle())

      if (profileError) {
        throw profileError
      }

      if (!profile) {
        throw new Error(
          'That user was not found. Ask them to sign up first so a profile exists.',
        )
      }

      const { data: existingMember, error: existingMemberError } = await supabase
        .from('group_members')
        .select('user_id')
        .eq('group_id', groupId)
        .eq('user_id', profile.id)
        .maybeSingle()

      if (existingMemberError) {
        throw new Error('Unable to invite user right now.')
      }

      if (existingMember) {
        throw new Error('User already in group')
      }

      const { error } = await supabase.from('group_members').insert({
        group_id: groupId,
        user_id: profile.id,
        invited_by: user.id,
      })

      if (error) {
        if (isDuplicateGroupMemberError(error)) {
          throw new Error('User already in group')
        }

        throw new Error('Unable to invite user right now.')
      }

      await refreshData({ silent: true, reason: `Invited ${profile.email}.` })
    },
    [refreshData, user.id],
  )

  const addExpense = useCallback(
    async ({ groupId, title, amount, paidBy, splitType, participantIds, customSplits }) => {
      const normalizedAmount = Number(amount)
      let splits = []

      if (splitType === 'equal') {
        splits = buildEqualSplits(normalizedAmount, participantIds)
      } else {
        splits = normalizeUnequalSplits(customSplits)
      }

      const splitTotal = sumAmounts(splits)
      if (Math.abs(splitTotal - normalizedAmount) > 0.01) {
        throw new Error('Split amounts must add up exactly to the expense total.')
      }

      const { data: expense, error: expenseError } = await supabase
        .from('expenses')
        .insert({
          group_id: groupId,
          title,
          amount: normalizedAmount,
          paid_by: paidBy,
          split_type: splitType,
          created_by: user.id,
        })
        .select()
        .single()

      if (expenseError) {
        throw expenseError
      }

      const splitRows = splits.map((split) => ({
        expense_id: expense.id,
        user_id: split.user_id,
        amount: split.amount,
      }))

      const { error: splitsError } = await supabase
        .from('expense_splits')
        .insert(splitRows)

      if (splitsError) {
        throw splitsError
      }

      await refreshData({ silent: true, reason: `Expense "${title}" added.` })
    },
    [refreshData, user.id],
  )

  const createSettlement = useCallback(
    async ({ groupId, fromUser, toUser, amount, status = 'pending' }) => {
      const { error } = await supabase.from('settlements').insert({
        group_id: groupId,
        from_user: fromUser,
        to_user: toUser,
        amount: Number(amount),
        status,
        created_by: user.id,
        completed_at: status === 'completed' ? new Date().toISOString() : null,
      })

      if (error) {
        throw error
      }

      await refreshData({
        silent: true,
        reason:
          status === 'completed'
            ? 'Settlement recorded and balances recalculated.'
            : 'Settlement request created.',
      })
    },
    [refreshData, user.id],
  )

  const completeSettlement = useCallback(
    async (settlementId) => {
      const { error } = await supabase
        .from('settlements')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
        })
        .eq('id', settlementId)

      if (error) {
        throw error
      }

      await refreshData({
        silent: true,
        reason: 'Settlement marked as completed.',
      })
    },
    [refreshData],
  )

  const deleteGroup = useCallback(
    async (groupId) => {
      const group = groups.find((currentGroup) => currentGroup.id === groupId)

      if (!group) {
        throw new Error('Group not found.')
      }

      if (group.created_by !== user.id) {
        throw new Error('Only the group creator can delete this group.')
      }

      const expenseIds = group.expenses.map((expense) => expense.id)

      if (expenseIds.length) {
        const { error: splitsError } = await supabase
          .from('expense_splits')
          .delete()
          .in('expense_id', expenseIds)

        if (splitsError) {
          throw splitsError
        }
      }

      const { error: expensesError } = await supabase
        .from('expenses')
        .delete()
        .eq('group_id', groupId)

      if (expensesError) {
        throw expensesError
      }

      const { error: settlementsError } = await supabase
        .from('settlements')
        .delete()
        .eq('group_id', groupId)

      if (settlementsError) {
        throw settlementsError
      }

      const { error: membersError } = await supabase
        .from('group_members')
        .delete()
        .eq('group_id', groupId)

      if (membersError) {
        throw membersError
      }

      const { error: groupError } = await supabase
        .from('groups')
        .delete()
        .eq('id', groupId)

      if (groupError) {
        throw groupError
      }

      await refreshData({
        silent: true,
        reason: `Group "${group.name}" deleted successfully.`,
      })
    },
    [groups, refreshData, user.id],
  )

  return {
    groups,
    dashboard,
    loading,
    refreshing,
    error,
    notice,
    actions: {
      refresh: refreshData,
      createGroup,
      inviteToGroup,
      addExpense,
      createSettlement,
      completeSettlement,
      deleteGroup,
    },
  }
}

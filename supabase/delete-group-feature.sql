create or replace function public.can_delete_expense_split(target_expense_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.expenses
    where id = target_expense_id
      and public.is_group_creator(group_id)
  );
$$;

drop policy if exists "Group creators can delete groups" on public.groups;
create policy "Group creators can delete groups"
on public.groups
for delete
to authenticated
using (created_by = auth.uid());

drop policy if exists "Group creators can delete memberships" on public.group_members;
create policy "Group creators can delete memberships"
on public.group_members
for delete
to authenticated
using (public.is_group_creator(group_id));

drop policy if exists "Group creators can delete expenses" on public.expenses;
create policy "Group creators can delete expenses"
on public.expenses
for delete
to authenticated
using (public.is_group_creator(group_id));

drop policy if exists "Group creators can delete expense splits" on public.expense_splits;
create policy "Group creators can delete expense splits"
on public.expense_splits
for delete
to authenticated
using (public.can_delete_expense_split(expense_id));

drop policy if exists "Group creators can delete settlements" on public.settlements;
create policy "Group creators can delete settlements"
on public.settlements
for delete
to authenticated
using (public.is_group_creator(group_id));

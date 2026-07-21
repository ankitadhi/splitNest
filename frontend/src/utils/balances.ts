import type { Balance, Expense, Group } from "../types";

export function calculateBalances(groups: Group[], expenses: Expense[], settledIds: string[]) {
  const balanceMap = new Map<string, Balance>();

  expenses.forEach((expense) => {
    if (expense.participants.length === 0) {
      return;
    }

    const contributions = getExpenseContributions(expense);

    expense.participants
      .filter((participant) => participant !== expense.paidBy)
      .forEach((participant) => {
        const shareAmount = contributions[participant] ?? 0;
        if (shareAmount <= 0) {
          return;
        }
        const forwardKey = `${expense.groupId}:${participant}:${expense.paidBy}`;
        const reverseKey = `${expense.groupId}:${expense.paidBy}:${participant}`;
        const reverseBalance = balanceMap.get(reverseKey);

        if (reverseBalance) {
          reverseBalance.amount -= shareAmount;
          if (reverseBalance.amount < 0) {
            balanceMap.delete(reverseKey);
            balanceMap.set(forwardKey, {
              id: forwardKey,
              groupId: expense.groupId,
              from: participant,
              to: expense.paidBy,
              amount: Math.abs(reverseBalance.amount),
              isSettled: settledIds.includes(forwardKey),
            });
          }
          return;
        }

        const existing = balanceMap.get(forwardKey);
        balanceMap.set(forwardKey, {
          id: forwardKey,
          groupId: expense.groupId,
          from: participant,
          to: expense.paidBy,
          amount: (existing?.amount ?? 0) + shareAmount,
          isSettled: settledIds.includes(forwardKey),
        });
      });
  });

  const groupIds = new Set(groups.map((group) => group.id));
  return Array.from(balanceMap.values()).filter((balance) => groupIds.has(balance.groupId) && balance.amount > 0);
}

export function getExpenseContributions(expense: Expense) {
  const participants = expense.participants.length > 0 ? expense.participants : [expense.paidBy];

  if (expense.splitType === "exact") {
    return participants.reduce<Record<string, number>>((items, member) => {
      items[member] = Number(expense.splitValues[member] ?? 0);
      return items;
    }, {});
  }

  if (expense.splitType === "percentage") {
    return participants.reduce<Record<string, number>>((items, member) => {
      items[member] = Math.round((expense.amount * Number(expense.splitValues[member] ?? 0)) / 100);
      return items;
    }, {});
  }

  if (expense.splitType === "shares") {
    const totalShares = participants.reduce((sum, member) => sum + Number(expense.splitValues[member] ?? 1), 0);
    return participants.reduce<Record<string, number>>((items, member) => {
      const shares = Number(expense.splitValues[member] ?? 1);
      items[member] = totalShares > 0 ? Math.round((expense.amount * shares) / totalShares) : 0;
      return items;
    }, {});
  }

  const shareAmount = Math.round(expense.amount / participants.length);
  return participants.reduce<Record<string, number>>((items, member) => {
    items[member] = shareAmount;
    return items;
  }, {});
}

export function getGroupNetBalance(groupId: string, balances: Balance[], currentUser: string) {
  return balances
    .filter((balance) => balance.groupId === groupId && !balance.isSettled)
    .reduce((total, balance) => {
      if (balance.to === currentUser) {
        return total + balance.amount;
      }
      if (balance.from === currentUser) {
        return total - balance.amount;
      }
      return total;
    }, 0);
}

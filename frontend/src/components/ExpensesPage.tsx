import { ReceiptText } from "lucide-react";
import type { Expense, Group } from "../types";
import { currency, formatDate } from "../utils/currency";

type ExpensesPageProps = {
  expenses: Expense[];
  groups: Group[];
  searchTerm: string;
};

export function ExpensesPage({ expenses, groups, searchTerm }: ExpensesPageProps) {
  const groupNames = new Map(groups.map((g) => [g.id, g.name]));
  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filtered = expenses.filter((expense) => {
    const group = groups.find((g) => g.id === expense.groupId);
    return [expense.title, expense.category, expense.paidBy, group?.name ?? ""]
      .join(" ")
      .toLowerCase()
      .includes(normalizedSearch);
  });

  const totalAmount = filtered.reduce((sum, e) => sum + e.amount, 0);

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">All expenses</p>
          <h2>Expense History</h2>
        </div>
        <div className="page-stat">
          <span>Total: </span>
          <strong>{currency.format(totalAmount)}</strong>
          <span className="muted"> ({filtered.length} expenses)</span>
        </div>
      </div>

      <div className="expense-list">
        {filtered.length === 0 ? (
          <div className="empty-state-large">
            <ReceiptText size={48} />
            <h3>No expenses yet</h3>
            <p>Add expenses from within a group to start tracking spending.</p>
          </div>
        ) : (
          filtered.map((expense) => (
            <article className="expense-row" key={expense.id}>
              <div className="category-badge">{expense.category.slice(0, 2)}</div>
              <div>
                <strong>{expense.title}</strong>
                <span>
                  {groupNames.get(expense.groupId)} · paid by {expense.paidBy} · {formatDate(expense.date)}
                </span>
              </div>
              <em>{currency.format(expense.amount)}</em>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

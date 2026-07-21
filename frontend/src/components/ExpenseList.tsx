import { Edit3, ReceiptText } from "lucide-react";
import type { Expense, Group } from "../types";
import { currency, formatDate } from "../utils/currency";

type ExpenseListProps = {
  expenses: Expense[];
  groups: Group[];
  showCreateButton?: boolean;
  onCreateExpense?: () => void;
  onEditExpense?: (expense: Expense) => void;
};

export function ExpenseList({ expenses, groups, showCreateButton = true, onCreateExpense, onEditExpense }: ExpenseListProps) {
  const groupNames = new Map(groups.map((group) => [group.id, group.name]));

  return (
    <div className="panel wide">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Expenses</p>
          <h2>Recent activity</h2>
        </div>
        {showCreateButton ? (
          <button className="secondary-button" onClick={onCreateExpense}>
            <ReceiptText size={18} />
            <span>Add expense</span>
          </button>
        ) : null}
      </div>

      <div className="expense-list">
        {expenses.length === 0 ? (
          <p className="empty-state">No expenses match your search.</p>
        ) : (
          expenses.map((expense) => (
            <article className="expense-row" key={expense.id}>
              <div className="category-badge">{expense.category.slice(0, 2)}</div>
              <div>
                <strong>{expense.title}</strong>
                <span>
                  {groupNames.get(expense.groupId)} / paid by {expense.paidBy} / {formatDate(expense.date)}
                </span>
              </div>
              <em>{currency.format(expense.amount)}</em>
              {onEditExpense ? (
                <button className="settle-button" onClick={() => onEditExpense(expense)} aria-label={`Edit ${expense.title}`}>
                  <Edit3 size={16} />
                </button>
              ) : null}
            </article>
          ))
        )}
      </div>
    </div>
  );
}

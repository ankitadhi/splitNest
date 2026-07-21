import { Download, FileText, Plus, Repeat2, UserPlus } from "lucide-react";
import { useState } from "react";
import type { Activity, Balance, Expense, Group } from "../types";
import { getExpenseContributions } from "../utils/balances";
import { currency, formatDate } from "../utils/currency";
import { BalanceList } from "./BalanceList";
import { ExpenseList } from "./ExpenseList";
import { InviteMemberForm } from "./InviteMemberForm";

type GroupDetailProps = {
  group: Group;
  expenses: Expense[];
  balances: Balance[];
  activities: Activity[];
  currentUser: string;
  filterCategory: string;
  onFilterCategoryChange: (value: string) => void;
  onAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
  onSettle: (balanceId: string) => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
  onRunRecurring: () => void;
  onRefresh: () => void;
  accessDenied?: boolean;
};

export function GroupDetail({
  group,
  expenses,
  balances,
  activities,
  currentUser,
  filterCategory,
  onFilterCategoryChange,
  onAddExpense,
  onEditExpense,
  onSettle,
  onExportCsv,
  onExportPdf,
  onRunRecurring,
  onRefresh,
  accessDenied,
}: GroupDetailProps) {
  const [showInvite, setShowInvite] = useState(false);

  if (accessDenied) {
    return (
      <section className="group-detail">
        <div className="panel access-denied">
          <h2>Access Denied</h2>
          <p>You don't have access to this group. You need an invitation from an existing member.</p>
        </div>
      </section>
    );
  }

  const memberTotals = group.members.map((member) => ({
    member,
    paid: expenses.filter((e) => e.paidBy === member).reduce((sum, e) => sum + e.amount, 0),
    share: expenses.reduce((sum, e) => sum + (getExpenseContributions(e)[member] ?? 0), 0),
  }));

  return (
    <section className="group-detail">
      <div className="panel group-toolbar">
        <div>
          <p className="eyebrow">Group</p>
          <h2>{group.name}</h2>
          <span className="group-desc">{group.description}</span>
        </div>
        <div className="toolbar-actions">
          <select value={filterCategory} onChange={(e) => onFilterCategoryChange(e.target.value)} aria-label="Filter expenses">
            <option value="all">All categories</option>
            <option value="Food">Food</option>
            <option value="Travel">Travel</option>
            <option value="Shopping">Shopping</option>
            <option value="Bills">Bills</option>
            <option value="Entertainment">Entertainment</option>
            <option value="Others">Others</option>
          </select>
          <button className="secondary-button" onClick={onAddExpense}>
            <Plus size={18} />
            <span>Add expense</span>
          </button>
          <button className="ghost-form-button" onClick={() => setShowInvite(!showInvite)}>
            <UserPlus size={18} />
            <span>Invite</span>
          </button>
          <button className="ghost-form-button" onClick={onExportCsv}>
            <Download size={18} />
            <span>CSV</span>
          </button>
          <button className="ghost-form-button" onClick={onExportPdf}>
            <FileText size={18} />
            <span>PDF</span>
          </button>
          <button className="ghost-form-button" onClick={onRunRecurring}>
            <Repeat2 size={18} />
            <span>Recurring</span>
          </button>
        </div>
      </div>

      {showInvite && (
        <div className="panel">
          <InviteMemberForm
            groupId={group.id}
            existingMembers={group.members}
            onInvited={() => {
              setShowInvite(false);
              onRefresh();
            }}
          />
        </div>
      )}

      <div className="content-grid">
        <ExpenseList expenses={expenses} groups={[group]} showCreateButton={false} onEditExpense={onEditExpense} />
        <MemberSummary totals={memberTotals} />
        <BalanceList balances={balances} currentUser={currentUser} onSettle={onSettle} />
        <Timeline activities={activities} />
      </div>
    </section>
  );
}

function MemberSummary({ totals }: { totals: { member: string; paid: number; share: number }[] }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Members</p>
          <h2>Contribution summary</h2>
        </div>
      </div>
      <div className="summary-list">
        {totals.length === 0 ? (
          <p className="empty-state">No members yet.</p>
        ) : (
          totals.map((item) => (
            <div className="summary-row" key={item.member}>
              <strong>{item.member}</strong>
              <span>Paid {currency.format(item.paid)}</span>
              <em>Share {currency.format(item.share)}</em>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function Timeline({ activities }: { activities: Activity[] }) {
  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Activity</p>
          <h2>Timeline</h2>
        </div>
      </div>
      <div className="timeline-list">
        {activities.length === 0 ? (
          <p className="empty-state">No activity yet.</p>
        ) : (
          activities.map((activity) => (
            <article className="timeline-item" key={activity.id}>
              <strong>{activity.message}</strong>
              <span>{formatDate(activity.date)}</span>
            </article>
          ))
        )}
      </div>
    </div>
  );
}

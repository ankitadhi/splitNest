import { WalletCards } from "lucide-react";
import type { Balance, Group } from "../types";
import { currency } from "../utils/currency";

type BalancesPageProps = {
  balances: Balance[];
  groups: Group[];
  currentUser: string;
  onSettle: (balanceId: string) => void;
};

export function BalancesPage({ balances, groups, currentUser, onSettle }: BalancesPageProps) {
  const groupNames = new Map(groups.map((g) => [g.id, g.name]));
  const openBalances = balances.filter((b) => !b.isSettled);

  const youOwe = openBalances
    .filter((b) => b.from === currentUser)
    .reduce((sum, b) => sum + b.amount, 0);
  const youAreOwed = openBalances
    .filter((b) => b.to === currentUser)
    .reduce((sum, b) => sum + b.amount, 0);

  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">All balances</p>
          <h2>Who Owes Whom</h2>
        </div>
        <div className="balance-summary-cards">
          <div className="balance-mini-card danger">
            <span>You owe</span>
            <strong>{currency.format(youOwe)}</strong>
          </div>
          <div className="balance-mini-card success">
            <span>You are owed</span>
            <strong>{currency.format(youAreOwed)}</strong>
          </div>
        </div>
      </div>

      <div className="balance-list">
        {openBalances.length === 0 ? (
          <div className="empty-state-large">
            <WalletCards size={48} />
            <h3>All settled up</h3>
            <p>No outstanding balances. Add expenses to groups to start splitting.</p>
          </div>
        ) : (
          openBalances.map((balance) => (
            <div className="balance-row" key={balance.id}>
              <div>
                <strong>
                  {balance.from} → {balance.to}
                </strong>
                <span>
                  {groupNames.get(balance.groupId)} · {balance.from === currentUser ? "You owe" : balance.to === currentUser ? "Owes you" : ""}
                </span>
              </div>
              <em className={balance.from === currentUser ? "negative" : "positive"}>
                {currency.format(balance.amount)}
              </em>
              <button className="settle-button" onClick={() => onSettle(balance.id)} aria-label={`Settle ${balance.from} to ${balance.to}`}>
                Settle
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

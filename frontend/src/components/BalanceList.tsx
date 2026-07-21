import { Check } from "lucide-react";
import type { Balance } from "../types";
import { currency } from "../utils/currency";

type BalanceListProps = {
  balances: Balance[];
  currentUser: string;
  onSettle: (balanceId: string) => void;
};

export function BalanceList({ balances, currentUser, onSettle }: BalanceListProps) {
  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Balances</p>
          <h2>Who owes whom</h2>
        </div>
      </div>
      <div className="balance-list">
        {balances.length === 0 ? (
          <p className="empty-state">All balances are settled.</p>
        ) : (
          balances.map((balance) => (
            <div className={balance.isSettled ? "balance-row settled" : "balance-row"} key={balance.id}>
              <div>
                <strong>
                  {balance.from} {"->"} {balance.to}
                </strong>
                <span>{balance.isSettled ? "Settled" : balance.from === currentUser ? "You owe" : "Owes you"}</span>
              </div>
              <em>{currency.format(balance.amount)}</em>
              <button className="settle-button" onClick={() => onSettle(balance.id)} aria-label={`Settle ${balance.from} to ${balance.to}`}>
                <Check size={16} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

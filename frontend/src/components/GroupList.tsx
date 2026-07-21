import { ChevronRight, Plus, Users } from "lucide-react";
import type { Balance, Group } from "../types";
import { currency } from "../utils/currency";
import { getGroupNetBalance } from "../utils/balances";

type GroupListProps = {
  groups: Group[];
  balances: Balance[];
  currentUser: string;
  selectedGroupId: string | null;
  onSelectGroup: (groupId: string) => void;
  onCreateGroup: () => void;
};

export function GroupList({ groups, balances, currentUser, selectedGroupId, onSelectGroup, onCreateGroup }: GroupListProps) {
  return (
    <div className="panel wide">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Groups</p>
          <h2>Shared spaces</h2>
        </div>
        <button className="primary-button" onClick={onCreateGroup}>
          <Plus size={18} />
          <span>New group</span>
        </button>
      </div>

      <div className="group-list">
        {groups.length === 0 ? (
          <div className="empty-state-large">
            <Users size={48} />
            <h3>No groups yet</h3>
            <p>Create your first group to start splitting expenses with friends.</p>
            <button className="primary-button" onClick={onCreateGroup}>
              <Plus size={18} />
              <span>Create group</span>
            </button>
          </div>
        ) : (
          groups.map((group) => {
            const netBalance = getGroupNetBalance(group.id, balances, currentUser);
            return (
              <button
                className={selectedGroupId === group.id ? `group-card ${group.color} selected` : `group-card ${group.color}`}
                key={group.id}
                onClick={() => onSelectGroup(group.id)}
              >
                <div className="group-icon">
                  <Users size={18} />
                </div>
                <div>
                  <strong>{group.name}</strong>
                  <span>{group.members.length} members</span>
                </div>
                <em className={netBalance < 0 ? "negative" : netBalance > 0 ? "positive" : ""}>
                  {netBalance !== 0 ? currency.format(Math.abs(netBalance)) : "—"}
                </em>
                <ChevronRight size={18} />
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

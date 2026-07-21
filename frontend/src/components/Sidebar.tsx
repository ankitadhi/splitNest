import { CircleDollarSign, Home, LogOut, ReceiptText, Settings, Users, WalletCards } from "lucide-react";
import type { NavItem, Page } from "../types";

const navItems: (NavItem & { page: Page })[] = [
  { label: "Dashboard", icon: Home, page: "dashboard" },
  { label: "Groups", icon: Users, page: "groups" },
  { label: "Expenses", icon: ReceiptText, page: "expenses" },
  { label: "Balances", icon: WalletCards, page: "balances" },
  { label: "Settings", icon: Settings, page: "settings" },
];

type SidebarProps = {
  activePage: Page;
  onNavigate: (page: Page) => void;
  onLogout: () => void;
};

export function Sidebar({ activePage, onNavigate, onLogout }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark">
          <CircleDollarSign size={24} />
        </div>
        <div>
          <strong>SplitNest</strong>
          <span>Expense Splitter</span>
        </div>
      </div>

      <nav className="nav-list" aria-label="Primary navigation">
        {navItems.map((item) => {
          const isActive = activePage === item.page || (item.page === "groups" && activePage === "group-detail");
          return (
            <button
              className={isActive ? "nav-item active" : "nav-item"}
              key={item.label}
              onClick={() => onNavigate(item.page)}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <button className="ghost-button" onClick={onLogout}>
        <LogOut size={18} />
        <span>Logout</span>
      </button>
    </aside>
  );
}

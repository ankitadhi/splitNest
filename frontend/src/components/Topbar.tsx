import { Moon, Search, Sun, User } from "lucide-react";

type TopbarProps = {
  darkMode: boolean;
  searchTerm: string;
  userName: string;
  onSearchTermChange: (value: string) => void;
  onThemeToggle: () => void;
};

export function Topbar({ darkMode, searchTerm, userName, onSearchTermChange, onThemeToggle }: TopbarProps) {
  return (
    <header className="topbar">
      <div>
        <p className="eyebrow">Welcome back</p>
        <h1>{userName}</h1>
      </div>

      <div className="topbar-actions">
        <label className="search" aria-label="Search expenses">
          <Search size={18} />
          <input
            placeholder="Search groups, expenses..."
            value={searchTerm}
            onChange={(event) => onSearchTermChange(event.target.value)}
          />
        </label>
        <button className="icon-button" onClick={onThemeToggle} aria-label="Toggle theme">
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <div className="user-avatar">
          <User size={18} />
        </div>
      </div>
    </header>
  );
}

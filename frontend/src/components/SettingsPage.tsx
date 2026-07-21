import { Moon, Sun, User } from "lucide-react";

type SettingsPageProps = {
  userName: string;
  darkMode: boolean;
  onThemeToggle: () => void;
};

export function SettingsPage({ userName, darkMode, onThemeToggle }: SettingsPageProps) {
  return (
    <section className="page-section">
      <div className="page-header">
        <div>
          <p className="eyebrow">Preferences</p>
          <h2>Settings</h2>
        </div>
      </div>

      <div className="settings-grid">
        <div className="panel settings-panel">
          <div className="settings-row">
            <div className="settings-icon">
              <User size={20} />
            </div>
            <div>
              <strong>Profile</strong>
              <span>Logged in as <em>{userName}</em></span>
            </div>
          </div>
        </div>

        <div className="panel settings-panel">
          <div className="settings-row">
            <div className="settings-icon">
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </div>
            <div>
              <strong>Theme</strong>
              <span>Switch between light and dark mode</span>
            </div>
            <button className="ghost-form-button" onClick={onThemeToggle}>
              {darkMode ? "Light mode" : "Dark mode"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

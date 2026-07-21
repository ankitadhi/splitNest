import { useState } from "react";
import { Mail, UserPlus } from "lucide-react";
import { apiInviteToGroup } from "../services/api";

type InviteMemberFormProps = {
  groupId: string;
  existingMembers: string[];
  onInvited: () => void;
};

export function InviteMemberForm({ groupId, existingMembers, onInvited }: InviteMemberFormProps) {
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const emails = input
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (emails.length === 0) {
      setError("Enter at least one email address");
      return;
    }

    // Basic email format validation
    const invalid = emails.filter((e) => !e.includes("@"));
    if (invalid.length > 0) {
      setError(`Invalid email(s): ${invalid.join(", ")}`);
      return;
    }

    setLoading(true);
    try {
      await apiInviteToGroup(groupId, emails);
      setSuccess(`Invite sent to ${emails.join(", ")}`);
      setInput("");
      onInvited();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(msg || "Failed to send invites");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="invite-form" onSubmit={handleSubmit}>
      <p className="invite-hint">
        <Mail size={14} /> Invite members by email. They'll receive a pending invite they can accept.
      </p>
      <div className="invite-input-row">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="email1@example.com, email2@example.com"
          className="invite-input"
          disabled={loading}
        />
        <button type="submit" className="secondary-button invite-button" disabled={loading}>
          <UserPlus size={16} />
          <span>{loading ? "Sending..." : "Invite"}</span>
        </button>
      </div>
      {error && <span className="form-error">{error}</span>}
      {success && <span className="form-success">{success}</span>}
    </form>
  );
}

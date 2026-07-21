import { Check, Mail, X } from "lucide-react";
import { useState } from "react";
import { apiAcceptInvite, apiDeclineInvite } from "../services/api";

export type PendingInvite = {
  id: string;
  group_id: string;
  group_name: string;
  invited_by: string;
  token: string;
  expires_at: string;
};

type InvitationsPanelProps = {
  invites: PendingInvite[];
  onInviteActioned: () => void;
};

export function InvitationsPanel({ invites, onInviteActioned }: InvitationsPanelProps) {
  const [processing, setProcessing] = useState<string | null>(null);

  if (invites.length === 0) return null;

  async function handleAccept(token: string) {
    setProcessing(token);
    try {
      await apiAcceptInvite(token);
      onInviteActioned();
    } catch {
      // handled by interceptor
    } finally {
      setProcessing(null);
    }
  }

  async function handleDecline(token: string) {
    setProcessing(token);
    try {
      await apiDeclineInvite(token);
      onInviteActioned();
    } catch {
      // handled by interceptor
    } finally {
      setProcessing(null);
    }
  }

  return (
    <div className="panel invitations-panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Pending</p>
          <h2>Invitations ({invites.length})</h2>
        </div>
      </div>
      <div className="invite-list">
        {invites.map((invite) => (
          <div className="invite-card" key={invite.id}>
            <div className="invite-icon">
              <Mail size={18} />
            </div>
            <div className="invite-info">
              <strong>{invite.group_name}</strong>
              <span>Invited by {invite.invited_by}</span>
            </div>
            <div className="invite-actions">
              <button
                className="accept-button"
                onClick={() => handleAccept(invite.token)}
                disabled={processing === invite.token}
                aria-label="Accept invite"
              >
                <Check size={16} />
              </button>
              <button
                className="decline-button"
                onClick={() => handleDecline(invite.token)}
                disabled={processing === invite.token}
                aria-label="Decline invite"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

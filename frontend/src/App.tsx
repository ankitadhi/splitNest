import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CreditCard, Users } from "lucide-react";
import { AnalyticsPanel } from "./components/AnalyticsPanel";
import { AuthPage } from "./components/AuthPage";
import { BalancesPage } from "./components/BalancesPage";
import { ExpenseForm } from "./components/ExpenseForm";
import { ExpensesPage } from "./components/ExpensesPage";
import { GroupDetail } from "./components/GroupDetail";
import { GroupForm } from "./components/GroupForm";
import { GroupList } from "./components/GroupList";
import { InvitationsPanel, type PendingInvite } from "./components/InvitationsPanel";
import { Modal } from "./components/Modal";
import { SettingsPage } from "./components/SettingsPage";
import { Sidebar } from "./components/Sidebar";
import { StatCard } from "./components/StatCard";
import { Topbar } from "./components/Topbar";
import type { Activity, Balance, Expense, Group, Page } from "./types";
import { currency } from "./utils/currency";
import {
  apiCreateExpense, apiCreateGroup, apiCreateSettlement,
  apiGetActivity, apiGetBalances, apiGetExpenses, apiGetGroups,
  apiGetMe, apiGetMyInvites, apiUpdateExpense,
} from "./services/api";

type ActiveModal = "group" | "expense" | "edit-expense" | null;

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!localStorage.getItem("splitnest_token"));
  const [userId, setUserId] = useState("");
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [darkMode, setDarkMode] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [page, setPage] = useState<Page>("dashboard");
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>();
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  // --- Data fetching from backend ---
  const fetchAllData = useCallback(async () => {
    if (!isAuthenticated) return;
    setDataLoading(true);
    try {
      const [groupsRes, expensesRes, balancesRes, activityRes] = await Promise.all([
        apiGetGroups().catch(() => []),
        apiGetExpenses().catch(() => []),
        apiGetBalances().catch(() => []),
        apiGetActivity().catch(() => []),
      ]);
      // Map API response to frontend types
      setGroups(groupsRes.map((g: any) => ({
        id: g.id, name: g.name, description: g.description,
        members: g.member_ids.map((id: string) => g.member_names?.[id] || id),
        memberIds: g.member_ids,
        memberNames: g.member_names || {},
        color: "indigo" as const, createdBy: g.created_by,
      })));
      setExpenses(expensesRes.map((e: any) => ({
        id: e.id, groupId: e.group_id, title: e.title,
        description: e.description, amount: e.amount, paidBy: e.paid_by,
        participants: e.participant_ids || [], splitType: e.split_type,
        splitValues: e.split_values || {}, category: e.category,
        date: e.date, recurring: e.recurring,
      })));
      setBalances(balancesRes.map((b: any) => ({
        id: b.id, groupId: b.group_id, from: b.from_user,
        to: b.to_user, amount: b.amount, isSettled: b.is_settled,
      })));
      setActivities(activityRes.map((a: any) => ({
        id: a.id, message: a.message, date: a.date,
      })));
    } catch { /* errors handled per-call */ }
    setDataLoading(false);
  }, [isAuthenticated]);

  // Fetch user profile on mount
  useEffect(() => {
    if (isAuthenticated) {
      apiGetMe()
        .then((user) => { setUserId(user.id); setUserName(user.username); setUserEmail(user.email); })
        .catch(() => { localStorage.removeItem("splitnest_token"); setIsAuthenticated(false); });
    }
  }, [isAuthenticated]);

  // Fetch all data when authenticated
  useEffect(() => { fetchAllData(); }, [fetchAllData]);

  // Fetch pending invites
  const fetchInvites = useCallback(() => {
    if (isAuthenticated) {
      apiGetMyInvites().then(setPendingInvites).catch(() => setPendingInvites([]));
    }
  }, [isAuthenticated]);
  useEffect(() => { fetchInvites(); }, [fetchInvites]);

  // --- Derived state ---
  const selectedGroup = groups.find((g) => g.id === selectedGroupId) ?? null;
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredExpenses = expenses.filter((expense) => {
    const group = groups.find((g) => g.id === expense.groupId);
    return [expense.title, expense.category, expense.paidBy, group?.name ?? ""]
      .join(" ").toLowerCase().includes(normalizedSearch);
  });
  const openBalances = balances.filter((b) => !b.isSettled);
  const selectedGroupExpenses = selectedGroup
    ? filteredExpenses.filter((e) => e.groupId === selectedGroupId && (categoryFilter === "all" || e.category === categoryFilter))
    : [];
  const selectedGroupBalances = selectedGroup
    ? openBalances.filter((b) => b.groupId === selectedGroupId)
    : [];
  const selectedGroupActivities = selectedGroup
    ? activities.filter((a) => [selectedGroup.name, ...selectedGroup.members].some((item) => a.message.includes(item)))
    : [];
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const youOwe = openBalances.filter((b) => b.from === userName).reduce((sum, b) => sum + b.amount, 0);
  const youAreOwed = openBalances.filter((b) => b.to === userName).reduce((sum, b) => sum + b.amount, 0);

  // --- Actions (all go through backend API) ---
  async function addGroup(group: Group) {
    try {
      await apiCreateGroup(group.name, group.description, group.members);
      await fetchAllData();
      setActiveModal(null);
      setPage("group-detail");
      // Select the newly created group (first in list since backend returns newest)
      const refreshedGroups = await apiGetGroups();
      if (refreshedGroups.length > 0) {
        setSelectedGroupId(refreshedGroups[0].id);
      }
    } catch { /* handled by interceptor */ }
  }

  async function addExpense(expense: Expense) {
    try {
      await apiCreateExpense({
        group_id: expense.groupId,
        paid_by: expense.paidBy,
        title: expense.title,
        description: expense.description,
        amount: expense.amount,
        category: expense.category,
        participant_ids: expense.participants,
        split_type: expense.splitType,
        split_values: expense.splitValues,
        recurring: expense.recurring,
      });
      await fetchAllData();
      setActiveModal(null);
    } catch { /* handled by interceptor */ }
  }

  async function updateExpense(expense: Expense) {
    try {
      await apiUpdateExpense(expense.id, {
        group_id: expense.groupId,
        paid_by: expense.paidBy,
        title: expense.title,
        description: expense.description,
        amount: expense.amount,
        category: expense.category,
        participant_ids: expense.participants,
        split_type: expense.splitType,
        split_values: expense.splitValues,
        recurring: expense.recurring,
      });
      await fetchAllData();
      setActiveModal(null);
      setEditingExpense(undefined);
    } catch { /* handled by interceptor */ }
  }

  async function settleBalance(balanceId: string) {
    const balance = balances.find((b) => b.id === balanceId);
    if (!balance) return;
    try {
      await apiCreateSettlement({
        group_id: balance.groupId,
        payer: balance.from,
        receiver: balance.to,
        amount: balance.amount,
      });
      await fetchAllData();
    } catch { /* handled by interceptor */ }
  }

  function selectGroup(groupId: string) {
    setSelectedGroupId(groupId);
    setPage("group-detail");
  }

  function openEditExpense(expense: Expense) {
    setEditingExpense(expense);
    setActiveModal("edit-expense");
  }

  function handleNavigate(targetPage: Page) {
    setPage(targetPage);
    if (targetPage === "groups" && groups.length > 0 && !selectedGroupId) {
      setSelectedGroupId(groups[0].id);
    }
  }

  function handleLogout() {
    localStorage.removeItem("splitnest_token");
    setIsAuthenticated(false);
    setUserName(""); setUserId(""); setUserEmail("");
    setGroups([]); setExpenses([]); setBalances([]);
    setActivities([]); setPendingInvites([]);
  }

  function handleInviteActioned() {
    fetchInvites();
    fetchAllData();
  }

  function runRecurringExpenses() {
    // For recurring, we create new expenses via the API for each recurring one
    if (!selectedGroupId) return;
    const recurring = expenses.filter((e) => e.groupId === selectedGroupId && e.recurring !== "none");
    if (recurring.length === 0) return;
    Promise.all(
      recurring.map((e) =>
        apiCreateExpense({
          group_id: e.groupId, paid_by: e.paidBy,
          title: `${e.title} (renewal)`, description: e.description,
          amount: e.amount, category: e.category,
          participant_ids: e.participants, split_type: e.splitType,
          split_values: e.splitValues, recurring: e.recurring,
        })
      )
    ).then(() => fetchAllData());
  }

  // --- Export functions ---
  function exportCsv() {
    if (!selectedGroup) return;
    const lines: string[] = [];
    lines.push(`"SplitNest Expense Report"`);
    lines.push(`"Group","${selectedGroup.name}"`);
    lines.push(`"Description","${selectedGroup.description}"`);
    lines.push(`"Members","${selectedGroup.members.join(", ")}"`);
    lines.push(`"Generated","${new Date().toLocaleDateString()}"`);
    lines.push("");
    lines.push(`"EXPENSE DETAILS"`);
    lines.push(`"Title","Amount (NPR)","Paid By","Category","Split Type","Participants","Recurring","Date","Description"`);
    selectedGroupExpenses.forEach((e) => {
      lines.push([`"${e.title}"`,`"${e.amount}"`,`"${e.paidBy}"`,`"${e.category}"`,
        `"${e.splitType}"`,`"${e.participants.join("; ")}"`,`"${e.recurring}"`,
        `"${new Date(e.date).toLocaleDateString()}"`,`"${e.description||"-"}"`].join(","));
    });
    lines.push("");
    lines.push(`"BALANCE SUMMARY - Who Owes Whom"`);
    lines.push(`"From (Debtor)","To (Creditor)","Amount Owed (NPR)","Status"`);
    selectedGroupBalances.forEach((b) => {
      lines.push(`"${b.from}","${b.to}","${b.amount}","${b.isSettled?"Settled":"Pending"}"`);
    });
    if (selectedGroupBalances.length === 0) lines.push(`"All balances settled","","",""`);
    lines.push("");
    lines.push(`"MEMBER CONTRIBUTION SUMMARY"`);
    lines.push(`"Member","Total Paid (NPR)","Total Share (NPR)","Net Balance (NPR)"`);
    selectedGroup.members.forEach((m) => {
      const paid = selectedGroupExpenses.filter((e) => e.paidBy === m).reduce((s, e) => s + e.amount, 0);
      const share = selectedGroupExpenses.reduce((s, e) => s + (getContribs(e)[m] ?? 0), 0);
      lines.push(`"${m}","${paid}","${share}","${paid-share}"`);
    });
    downloadFile(`${selectedGroup.name}-report.csv`, lines.join("\n"), "text/csv");
  }

  function exportPdf() {
    if (!selectedGroup) return;
    const total = selectedGroupExpenses.reduce((s, e) => s + e.amount, 0);
    let html = `<!DOCTYPE html><html><head><title>${selectedGroup.name} Report</title>
<style>body{font-family:system-ui,sans-serif;padding:40px;color:#111;line-height:1.6}h1{color:#6366f1}h2{border-bottom:2px solid #e5e7eb;padding-bottom:8px;margin-top:28px}table{width:100%;border-collapse:collapse;margin:12px 0;font-size:14px}th{background:#f1f5f9;text-align:left;padding:10px;border-bottom:2px solid #e2e8f0}td{padding:10px;border-bottom:1px solid #f1f5f9}.amt{font-weight:700;text-align:right}.pos{color:#16a34a}.neg{color:#dc2626}.footer{margin-top:40px;border-top:1px solid #e5e7eb;padding-top:12px;color:#94a3b8;font-size:12px}</style></head><body>
<h1>${selectedGroup.name}</h1><p>${selectedGroup.description}</p>
<p><b>Members:</b> ${selectedGroup.members.join(", ")} | <b>Total:</b> NPR ${total.toLocaleString()}</p>
<h2>Expense Details</h2><table><thead><tr><th>Title</th><th>Paid By</th><th>Category</th><th>Split</th><th class="amt">Amount</th></tr></thead><tbody>`;
    selectedGroupExpenses.forEach((e) => { html += `<tr><td>${e.title}</td><td>${e.paidBy}</td><td>${e.category}</td><td>${e.splitType}</td><td class="amt">NPR ${e.amount.toLocaleString()}</td></tr>`; });
    html += `</tbody></table><h2>Who Owes Whom</h2>`;
    if (selectedGroupBalances.length === 0) html += `<p>All settled!</p>`;
    else { html += `<table><thead><tr><th>From</th><th>To</th><th class="amt">Amount</th></tr></thead><tbody>`; selectedGroupBalances.forEach((b) => { html += `<tr><td>${b.from}</td><td>${b.to}</td><td class="amt neg">NPR ${b.amount.toLocaleString()}</td></tr>`; }); html += `</tbody></table>`; }
    html += `<h2>Member Summary</h2><table><thead><tr><th>Member</th><th class="amt">Paid</th><th class="amt">Share</th><th class="amt">Net</th></tr></thead><tbody>`;
    selectedGroup.members.forEach((m) => { const paid = selectedGroupExpenses.filter((e) => e.paidBy === m).reduce((s, e) => s + e.amount, 0); const share = selectedGroupExpenses.reduce((s, e) => s + (getContribs(e)[m] ?? 0), 0); const net = paid-share; html += `<tr><td>${m}</td><td class="amt">NPR ${paid.toLocaleString()}</td><td class="amt">NPR ${share.toLocaleString()}</td><td class="amt ${net>0?'pos':net<0?'neg':''}">${net>0?'+':''}NPR ${net.toLocaleString()}</td></tr>`; });
    html += `</tbody></table><div class="footer">Generated by SplitNest · ${new Date().toLocaleString()}</div></body></html>`;
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); setTimeout(() => w.print(), 300); }
  }

  // --- Render ---
  if (!isAuthenticated) {
    return <AuthPage onAuthenticated={(id, name, email) => {
      setUserId(id); setUserName(name || "User"); setUserEmail(email); setIsAuthenticated(true);
    }} />;
  }

  return (
    <main className={darkMode ? "app dark" : "app"}>
      <Sidebar activePage={page} onNavigate={handleNavigate} onLogout={handleLogout} />
      <section className="workspace">
        <Topbar darkMode={darkMode} searchTerm={searchTerm} userName={userName || "User"}
          onSearchTermChange={setSearchTerm} onThemeToggle={() => setDarkMode((v) => !v)} />

        {page === "dashboard" && (
          <>
            <section className="stat-grid" aria-label="Expense summary">
              <StatCard icon={Users} label="Total groups" value={groups.length.toString()} helper="Active shared spaces" />
              <StatCard icon={CreditCard} label="Total expenses" value={currency.format(totalExpenses)} helper="Across all groups" />
              <StatCard icon={ArrowDownLeft} label="You owe" value={currency.format(youOwe)} helper="Pending settlements" tone="danger" />
              <StatCard icon={ArrowUpRight} label="You are owed" value={currency.format(youAreOwed)} helper="Collectable balance" tone="success" />
            </section>
            {pendingInvites.length > 0 && <InvitationsPanel invites={pendingInvites} onInviteActioned={handleInviteActioned} />}
            <section className="content-grid">
              <GroupList groups={groups} balances={balances} currentUser={userName}
                selectedGroupId={selectedGroupId} onSelectGroup={selectGroup} onCreateGroup={() => setActiveModal("group")} />
              <AnalyticsPanel expenses={filteredExpenses} />
            </section>
          </>
        )}

        {page === "groups" && (
          <section className="page-section">
            {pendingInvites.length > 0 && <InvitationsPanel invites={pendingInvites} onInviteActioned={handleInviteActioned} />}
            <GroupList groups={groups} balances={balances} currentUser={userName}
              selectedGroupId={selectedGroupId} onSelectGroup={selectGroup} onCreateGroup={() => setActiveModal("group")} />
          </section>
        )}

        {page === "group-detail" && selectedGroup && (
          <GroupDetail group={selectedGroup} expenses={selectedGroupExpenses}
            balances={selectedGroupBalances} activities={selectedGroupActivities}
            currentUser={userName} filterCategory={categoryFilter}
            onFilterCategoryChange={setCategoryFilter} onAddExpense={() => setActiveModal("expense")}
            onEditExpense={openEditExpense} onSettle={settleBalance}
            onExportCsv={exportCsv} onExportPdf={exportPdf}
            onRunRecurring={runRecurringExpenses} onRefresh={fetchAllData} />
        )}

        {page === "expenses" && <ExpensesPage expenses={expenses} groups={groups} searchTerm={searchTerm} />}
        {page === "balances" && <BalancesPage balances={balances} groups={groups} currentUser={userName} onSettle={settleBalance} />}
        {page === "settings" && <SettingsPage userName={userName} darkMode={darkMode} onThemeToggle={() => setDarkMode((v) => !v)} />}
      </section>

      {activeModal === "group" && (
        <Modal title="Create group" onClose={() => setActiveModal(null)}>
          <GroupForm currentUser={userName} onSubmit={addGroup} onCancel={() => setActiveModal(null)} />
        </Modal>
      )}
      {activeModal === "expense" && selectedGroup && (
        <Modal title="Add expense" onClose={() => setActiveModal(null)}>
          <ExpenseForm group={selectedGroup} currentUser={userName} onSubmit={addExpense} onCancel={() => setActiveModal(null)} />
        </Modal>
      )}
      {activeModal === "edit-expense" && editingExpense && selectedGroup && (
        <Modal title="Edit expense" onClose={() => setActiveModal(null)}>
          <ExpenseForm group={selectedGroup} currentUser={userName} expense={editingExpense} onSubmit={updateExpense} onCancel={() => setActiveModal(null)} />
        </Modal>
      )}
    </main>
  );
}

export default App;

// --- Utilities ---
function downloadFile(fileName: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = fileName; link.click();
  URL.revokeObjectURL(url);
}

function getContribs(expense: { amount: number; participants: string[]; splitType: string; splitValues: Record<string, number>; paidBy: string }) {
  const participants = expense.participants.length > 0 ? expense.participants : [expense.paidBy];
  if (expense.splitType === "exact") return participants.reduce<Record<string, number>>((r, m) => { r[m] = Number(expense.splitValues[m] ?? 0); return r; }, {});
  if (expense.splitType === "percentage") return participants.reduce<Record<string, number>>((r, m) => { r[m] = Math.round((expense.amount * Number(expense.splitValues[m] ?? 0)) / 100); return r; }, {});
  if (expense.splitType === "shares") { const total = participants.reduce((s, m) => s + Number(expense.splitValues[m] ?? 1), 0); return participants.reduce<Record<string, number>>((r, m) => { r[m] = total > 0 ? Math.round((expense.amount * Number(expense.splitValues[m] ?? 1)) / total) : 0; return r; }, {}); }
  const share = Math.round(expense.amount / participants.length);
  return participants.reduce<Record<string, number>>((r, m) => { r[m] = share; return r; }, {});
}

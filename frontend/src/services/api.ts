import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api",
});

// Attach JWT token from localStorage on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("splitnest_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On 401, clear token and redirect to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("splitnest_token");
      // The app will detect missing token and show login
    }
    return Promise.reject(error);
  },
);

// --- Auth ---
export async function apiRegister(username: string, email: string, password: string) {
  const { data } = await api.post("/auth/register", { username, email, password });
  return data as { access_token: string; token_type: string };
}

export async function apiLogin(email: string, password: string) {
  const { data } = await api.post("/auth/login", { email, password });
  return data as { access_token: string; token_type: string };
}

export async function apiGetMe() {
  const { data } = await api.get("/auth/me");
  return data as { id: string; username: string; email: string; avatar: string | null };
}

// --- Groups ---
export async function apiGetGroups() {
  const { data } = await api.get("/groups");
  return data as Array<{
    id: string; name: string; description: string;
    created_by: string; member_ids: string[]; created_at: string;
  }>;
}

export async function apiCreateGroup(name: string, description: string, member_ids: string[]) {
  const { data } = await api.post("/groups", { name, description, member_ids });
  return data;
}

export async function apiGetGroup(groupId: string) {
  const { data } = await api.get(`/groups/${groupId}`);
  return data;
}

export async function apiInviteToGroup(groupId: string, emails: string[]) {
  const { data } = await api.post(`/groups/${groupId}/invite`, { emails });
  return data;
}

// --- Invites ---
export async function apiGetMyInvites() {
  const { data } = await api.get("/invites");
  return data as Array<{
    id: string; group_id: string; group_name: string;
    invited_email: string; invited_by: string; status: string;
    token: string; created_at: string; expires_at: string;
  }>;
}

export async function apiAcceptInvite(token: string) {
  const { data } = await api.post(`/invites/${token}/accept`);
  return data as { status: string; group_id: string; message: string };
}

export async function apiDeclineInvite(token: string) {
  const { data } = await api.post(`/invites/${token}/decline`);
  return data as { status: string; group_id: string; message: string };
}

// --- Expenses ---
export async function apiGetExpenses() {
  const { data } = await api.get("/expenses");
  return data;
}

export async function apiGetGroupExpenses(groupId: string) {
  const { data } = await api.get(`/expenses/group/${groupId}`);
  return data;
}

export async function apiCreateExpense(expense: Record<string, unknown>) {
  const { data } = await api.post("/expenses", expense);
  return data;
}

export async function apiUpdateExpense(expenseId: string, expense: Record<string, unknown>) {
  const { data } = await api.put(`/expenses/${expenseId}`, expense);
  return data;
}

export async function apiDeleteExpense(expenseId: string) {
  const { data } = await api.delete(`/expenses/${expenseId}`);
  return data;
}

// --- Balances ---
export async function apiGetBalances() {
  const { data } = await api.get("/balances");
  return data;
}

export async function apiGetGroupBalances(groupId: string) {
  const { data } = await api.get(`/balances/group/${groupId}`);
  return data;
}

// --- Settlements ---
export async function apiCreateSettlement(settlement: Record<string, unknown>) {
  const { data } = await api.post("/settlements", settlement);
  return data;
}

// --- Activity ---
export async function apiGetActivity() {
  const { data } = await api.get("/activity");
  return data;
}

export async function apiGetGroupActivity(groupId: string) {
  const { data } = await api.get(`/activity/group/${groupId}`);
  return data;
}

import type { LucideIcon } from "lucide-react";

export type Group = {
  id: string;
  name: string;
  description: string;
  members: string[];       // Display names for UI
  memberIds: string[];     // Raw user IDs for API calls
  memberNames: Record<string, string>;  // user_id -> username mapping
  color: "coral" | "teal" | "amber" | "indigo";
  createdBy: string;
};

export type ExpenseCategory = "Food" | "Travel" | "Shopping" | "Bills" | "Entertainment" | "Others";
export type SplitType = "equal" | "exact" | "percentage" | "shares";
export type RecurringFrequency = "none" | "weekly" | "monthly";

export type Expense = {
  id: string;
  groupId: string;
  title: string;
  description: string;
  amount: number;
  paidBy: string;
  participants: string[];
  splitType: SplitType;
  splitValues: Record<string, number>;
  category: ExpenseCategory;
  date: string;
  recurring: RecurringFrequency;
};

export type Balance = {
  id: string;
  groupId: string;
  from: string;
  to: string;
  amount: number;
  isSettled: boolean;
};

export type CategoryStat = {
  label: ExpenseCategory | "Others";
  value: number;
  color: string;
};

export type NavItem = {
  label: string;
  icon: LucideIcon;
};

export type Activity = {
  id: string;
  message: string;
  date: string;
};

export type Page = "dashboard" | "groups" | "group-detail" | "expenses" | "balances" | "settings";

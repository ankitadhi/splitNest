import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { Expense, ExpenseCategory, Group, RecurringFrequency, SplitType } from "../types";

const categories: ExpenseCategory[] = ["Food", "Travel", "Shopping", "Bills", "Entertainment", "Others"];

const expenseSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters"),
  description: z.string().optional(),
  amount: z.coerce.number().positive("Amount must be positive"),
  paidBy: z.string().min(1, "Select who paid"),
  category: z.enum(categories),
  splitType: z.enum(["equal", "exact", "percentage", "shares"]),
  recurring: z.enum(["none", "weekly", "monthly"]),
});

type ExpenseFormValues = z.infer<typeof expenseSchema>;

type ExpenseFormProps = {
  group: Group;
  currentUser: string;
  expense?: Expense;
  onSubmit: (expense: Expense) => void;
  onCancel: () => void;
};

export function ExpenseForm({ group, currentUser, expense, onSubmit, onCancel }: ExpenseFormProps) {
  // Use memberIds for API values, memberNames for display
  const memberIds = group.memberIds || [];
  const memberNames = group.memberNames || {};

  // Find the current user's ID from memberNames (reverse lookup)
  const currentUserId = Object.entries(memberNames).find(([, name]) => name === currentUser)?.[0]
    || memberIds.find((id) => memberNames[id] === currentUser)
    || (memberIds.length > 0 ? memberIds[0] : "");

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<ExpenseFormValues>({
    defaultValues: {
      title: expense?.title ?? "",
      description: expense?.description ?? "",
      amount: expense?.amount ?? 0,
      paidBy: expense?.paidBy ?? currentUserId,
      category: expense?.category ?? "Food",
      splitType: expense?.splitType ?? "equal",
      recurring: expense?.recurring ?? "none",
    },
  });

  const splitType = watch("splitType") as SplitType;

  // Track split values per member (by ID)
  const [splitValues, setSplitValues] = useState<Record<string, string>>(() => {
    if (expense && expense.splitType !== "equal") {
      const entries: Record<string, string> = {};
      for (const [key, val] of Object.entries(expense.splitValues)) {
        entries[key] = String(val);
      }
      return entries;
    }
    return {};
  });

  // Track selected participants (by ID)
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>(
    expense?.participants ?? memberIds
  );

  function toggleParticipant(memberId: string) {
    setSelectedParticipants((prev) =>
      prev.includes(memberId) ? prev.filter((m) => m !== memberId) : [...prev, memberId]
    );
  }

  function handleSplitValueChange(memberId: string, value: string) {
    setSplitValues((prev) => ({ ...prev, [memberId]: value }));
  }

  function getDisplayName(id: string): string {
    return memberNames[id] || id;
  }

  function submit(values: ExpenseFormValues) {
    const parsed = expenseSchema.safeParse(values);
    if (!parsed.success) return;

    const participants = selectedParticipants.length > 0 ? selectedParticipants : memberIds;

    const numericSplitValues: Record<string, number> = {};
    if (parsed.data.splitType !== "equal") {
      for (const memberId of participants) {
        const val = Number(splitValues[memberId] || 0);
        if (val > 0) numericSplitValues[memberId] = val;
      }
    }

    onSubmit({
      id: expense?.id ?? crypto.randomUUID(),
      groupId: group.id,
      title: parsed.data.title,
      description: parsed.data.description ?? "",
      amount: parsed.data.amount,
      paidBy: parsed.data.paidBy,
      participants,
      splitType: parsed.data.splitType,
      splitValues: numericSplitValues,
      category: parsed.data.category,
      date: expense?.date ?? new Date().toISOString(),
      recurring: parsed.data.recurring as RecurringFrequency,
    });
  }

  return (
    <form className="form-grid" onSubmit={handleSubmit(submit)}>
      <label>
        Title *
        <input {...register("title", { required: true })} placeholder="Dinner, rent, train tickets" />
        {errors.title && <span className="form-error">{errors.title.message}</span>}
      </label>

      <label>
        Amount (NPR) *
        <input {...register("amount", { required: true })} min="1" type="number" step="any" placeholder="0" />
        {errors.amount && <span className="form-error">{errors.amount.message}</span>}
      </label>

      <label>
        Paid by *
        <select {...register("paidBy", { required: true })}>
          {memberIds.map((id) => (
            <option value={id} key={id}>
              {getDisplayName(id)}
            </option>
          ))}
        </select>
      </label>

      <label>
        Category
        <select {...register("category", { required: true })}>
          {categories.map((category) => (
            <option value={category} key={category}>
              {category}
            </option>
          ))}
        </select>
      </label>

      <label>
        Split method
        <select {...register("splitType", { required: true })}>
          <option value="equal">Equal split</option>
          <option value="exact">Exact amounts</option>
          <option value="percentage">Percentages</option>
          <option value="shares">Weighted shares</option>
        </select>
      </label>

      <fieldset className="participants-fieldset">
        <legend>Participants</legend>
        <div className="participants-grid">
          {memberIds.map((id) => (
            <label key={id} className="participant-checkbox">
              <input
                type="checkbox"
                checked={selectedParticipants.includes(id)}
                onChange={() => toggleParticipant(id)}
              />
              <span>{getDisplayName(id)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {splitType !== "equal" && (
        <fieldset className="split-fieldset">
          <legend>
            {splitType === "exact" && "Enter exact amount each person owes"}
            {splitType === "percentage" && "Enter percentage for each person (total = 100%)"}
            {splitType === "shares" && "Enter share weight for each person"}
          </legend>
          <div className="split-inputs">
            {selectedParticipants.map((id) => (
              <label key={id} className="split-input-row">
                <span>{getDisplayName(id)}</span>
                <input
                  type="number" step="any" min="0"
                  placeholder={splitType === "percentage" ? "%" : "0"}
                  value={splitValues[id] ?? ""}
                  onChange={(e) => handleSplitValueChange(id, e.target.value)}
                />
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <label>
        Recurring
        <select {...register("recurring", { required: true })}>
          <option value="none">Not recurring</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
      </label>

      <label>
        Description (optional)
        <input {...register("description")} placeholder="Add a note about this expense" />
      </label>

      <div className="split-preview">
        {splitType === "equal"
          ? `Equal split among ${selectedParticipants.length} participants.`
          : splitType === "exact"
            ? "Enter the exact amount each participant owes."
            : splitType === "percentage"
              ? "Enter percentages that add up to 100%."
              : "Enter weight shares. Higher weight = higher share."}
      </div>

      <div className="form-actions">
        <button className="ghost-form-button" type="button" onClick={onCancel}>
          Cancel
        </button>
        <button className="secondary-button" type="submit" disabled={isSubmitting}>
          {expense ? "Save changes" : "Add expense"}
        </button>
      </div>
    </form>
  );
}

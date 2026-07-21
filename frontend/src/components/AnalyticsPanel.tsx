import { useMemo } from "react";
import type { CategoryStat, Expense } from "../types";
import { currency } from "../utils/currency";

const categoryColors: Record<string, string> = {
  Food: "#22C55E",
  Travel: "#06B6D4",
  Shopping: "#EC4899",
  Bills: "#6366F1",
  Entertainment: "#F97316",
  Others: "#F59E0B",
};

type AnalyticsPanelProps = {
  expenses: Expense[];
};

export function AnalyticsPanel({ expenses }: AnalyticsPanelProps) {
  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const categories = useMemo<CategoryStat[]>(() => {
    if (total === 0) {
      return [{ label: "Others", value: 100, color: categoryColors.Others }];
    }

    const totals = expenses.reduce<Record<string, number>>((items, expense) => {
      items[expense.category] = (items[expense.category] ?? 0) + expense.amount;
      return items;
    }, {});

    return Object.entries(totals).map(([label, amount]) => ({
      label: label as CategoryStat["label"],
      value: Math.round((amount / total) * 100),
      color: categoryColors[label] ?? categoryColors.Others,
    }));
  }, [expenses, total]);

  const chartGradient = useMemo(
    () =>
      `conic-gradient(${categories
        .map((category, index) => {
          const previous = categories.slice(0, index).reduce((sum, item) => sum + item.value, 0);
          return `${category.color} ${previous}% ${previous + category.value}%`;
        })
        .join(", ")})`,
    [categories],
  );

  return (
    <div className="panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Analytics</p>
          <h2>Category spend</h2>
        </div>
      </div>
      <div className="donut" style={{ background: chartGradient }}>
        <div>{currency.format(total)}</div>
      </div>
      <div className="legend">
        {categories.map((category) => (
          <span key={category.label}>
            <i style={{ background: category.color }} />
            {category.label}
          </span>
        ))}
      </div>
    </div>
  );
}

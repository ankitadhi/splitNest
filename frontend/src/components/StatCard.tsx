import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

type StatCardProps = {
  icon: LucideIcon;
  label: string;
  value: string;
  helper: string;
  tone?: "default" | "danger" | "success";
};

export function StatCard({ icon: Icon, label, value, helper, tone = "default" }: StatCardProps) {
  return (
    <motion.article className="stat-card" whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
      <div className={`stat-icon ${tone}`}>
        <Icon size={20} />
      </div>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{helper}</small>
    </motion.article>
  );
}

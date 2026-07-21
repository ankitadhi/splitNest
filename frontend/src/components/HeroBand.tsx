import { motion } from "framer-motion";
import type { Group } from "../types";
import { currency } from "../utils/currency";

type HeroBandProps = {
  group: Group;
};

export function HeroBand({ group }: HeroBandProps) {
  return (
    <section className="hero-band">
      <motion.div
        className="hero-copy"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <p>Current group</p>
        <h2>{group.name}</h2>
        <span>{group.description}</span>
      </motion.div>
      <div className="hero-visual" aria-hidden="true">
        <div className="phone-frame">
          <div className="receipt-strip">
            <span>Equal split</span>
            <strong>{currency.format(4000)}</strong>
          </div>
          <div className="mini-row paid" />
          <div className="mini-row owe" />
          <div className="mini-row neutral" />
        </div>
      </div>
    </section>
  );
}

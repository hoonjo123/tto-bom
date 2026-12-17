import type { Drink } from "@/lib/park/coffee";
import styles from "./ParkPanel.module.css";

const DRINKS: { id: Drink; label: string; color: string }[] = [
  { id: "americano", label: "아메리카노", color: "#5d3823" },
  { id: "latte", label: "카페라떼", color: "#cfa075" },
  { id: "strawberry", label: "딸기라떼", color: "#f4a9b8" },
];

export function DrinkPanel({ onOrder }: { onOrder: (drink: Drink) => void }) {
  return (
    <div className={styles.panel}>
      <h2 className={styles.title}>무엇을 마실까요?</h2>
      {DRINKS.map(({ id, label, color }) => (
        <button key={id} className={styles.choice} onClick={() => onOrder(id)}>
          <span className={styles.drink} style={{ background: color }} />
          {label}
        </button>
      ))}
    </div>
  );
}

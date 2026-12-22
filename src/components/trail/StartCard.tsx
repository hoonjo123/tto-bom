import Link from "next/link";
import button from "@/components/ui/button.module.css";
import styles from "./StartCard.module.css";

type Props = {
  title: string;
  description?: string;
  href?: string;
  action: string;
};

export function StartCard({ title, description, href, action }: Props) {
  return (
    <section className={styles.card} aria-label="오늘 할 일">
      <p className={styles.text}>
        <strong>{title}</strong>
        {description && <span>{description}</span>}
      </p>
      {href && (
        <Link className={`${button.primary} ${styles.button}`} href={href}>
          {action}
        </Link>
      )}
    </section>
  );
}

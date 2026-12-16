import { useEffect, useRef, type ReactNode } from "react";
import styles from "./question.module.css";

export function QuestionTitle({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);

  return (
    <h1 ref={ref} className={styles.title} tabIndex={-1}>
      {children}
    </h1>
  );
}

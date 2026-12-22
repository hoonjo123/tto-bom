import { useEffect, useRef, type ReactNode } from "react";
import styles from "./question.module.css";

type Props = {
  children: ReactNode;
  isLarge?: boolean;
};

export function QuestionTitle({ children, isLarge = false }: Props) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);

  return (
    <h1
      ref={ref}
      className={`${styles.title} ${isLarge ? styles.large : ""}`}
      tabIndex={-1}
    >
      {children}
    </h1>
  );
}

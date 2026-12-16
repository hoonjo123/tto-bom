import type { ReactNode, Ref } from "react";
import styles from "./Dialog.module.css";

type Props = {
  ref: Ref<HTMLDialogElement>;
  label: string;
  children: ReactNode;
};

export function Dialog({ ref, label, children }: Props) {
  return (
    <dialog ref={ref} className={styles.dialog} aria-label={label}>
      {children}
    </dialog>
  );
}

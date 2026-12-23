import type { ReactNode, Ref } from "react";
import styles from "./Dialog.module.css";

type Props = {
  ref: Ref<HTMLDialogElement>;
  label: string;
  children: ReactNode;
  onClose?: () => void;
};

export function Dialog({ ref, label, children, onClose }: Props) {
  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-label={label}
      onClose={onClose}
    >
      {children}
    </dialog>
  );
}

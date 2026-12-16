import Link from "next/link";
import { Tomi } from "@/components/mascot/Tomi";
import button from "@/components/ui/button.module.css";
import styles from "./EmptySession.module.css";

export function EmptySession({ message }: { message: string }) {
  return (
    <main className={styles.page}>
      <Tomi pose="hello" width={150} />
      <h1 className={styles.title}>{message}</h1>
      <Link className={button.primary} href="/" scroll={false}>
        산책길로 가기
      </Link>
    </main>
  );
}

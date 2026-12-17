import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import styles from "./TabBar.module.css";

export const TABS = [
  { href: "/", label: "학습", icon: "trail" },
  { href: "/words", label: "단어장", icon: "book" },
  { href: "/notes", label: "오답노트", icon: "note" },
  { href: "/park", label: "산책", icon: "blossom" },
  { href: "/my", label: "마이", icon: "person" },
] as const;

export function TabBar({ pathname }: { pathname: string }) {
  return (
    <nav className={styles.bar} aria-label="주 메뉴">
      {TABS.map(({ href, label, icon }) => (
        <Link
          key={href}
          href={href}
          scroll={href !== "/"}
          className={styles.tab}
          aria-current={pathname === href ? "page" : undefined}
        >
          <span className={styles.icon}>
            <Icon name={icon} size={23} />
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );
}

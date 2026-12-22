"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { Rabbit } from "@/components/mascot/Rabbit";
import { TomiPreload } from "@/components/mascot/TomiPreload";
import { StudyGate } from "@/components/study/StudyGate";
import { StudyProvider, useStudy } from "@/components/study/StudyProvider";
import { TabBar, TABS } from "./TabBar";
import styles from "./AppShell.module.css";

const PUBLIC_PATHS = ["/privacy"];

function MainMenu() {
  const pathname = usePathname();
  const { isReady, plan } = useStudy();
  const isTabPage = TABS.some(({ href }) => href === pathname);

  return isReady && plan && isTabPage ? <TabBar pathname={pathname} /> : null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { account, isLoading } = useAuth();

  if (PUBLIC_PATHS.includes(pathname)) {
    return children;
  }
  if (isLoading) {
    return (
      <div className={styles.loading} role="status" aria-label="불러오는 중">
        <Rabbit pose="walk" size={170} />
      </div>
    );
  }
  if (!account) {
    return <LoginScreen />;
  }
  return (
    <StudyProvider key={account.id} userId={account.id}>
      <StudyGate>
        <TomiPreload />
        {children}
      </StudyGate>
      <MainMenu />
    </StudyProvider>
  );
}

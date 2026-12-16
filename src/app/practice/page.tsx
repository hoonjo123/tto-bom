import type { Metadata } from "next";
import { Suspense } from "react";
import { PracticeScreen } from "@/components/session/PracticeScreen";

export const metadata: Metadata = {
  title: "다시 하기 | 또봄",
};

export default function PracticePage() {
  return (
    <Suspense>
      <PracticeScreen />
    </Suspense>
  );
}

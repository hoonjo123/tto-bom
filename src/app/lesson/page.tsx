import type { Metadata } from "next";
import { Suspense } from "react";
import { LessonScreen } from "@/components/session/LessonScreen";

export const metadata: Metadata = {
  title: "레슨 | 또봄",
};

export default function LessonPage() {
  return (
    <Suspense>
      <LessonScreen />
    </Suspense>
  );
}

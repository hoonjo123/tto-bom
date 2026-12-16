import type { Metadata } from "next";
import { PlanPicker } from "@/components/plan/PlanPicker";

export const metadata: Metadata = {
  title: "모드 고르기 | 또봄",
};

export default function PlanPage() {
  return <PlanPicker />;
}

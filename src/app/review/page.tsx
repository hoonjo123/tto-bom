import type { Metadata } from "next";
import { ReviewScreen } from "@/components/session/ReviewScreen";

export const metadata: Metadata = {
  title: "복습 | 또봄",
};

export default function ReviewPage() {
  return <ReviewScreen />;
}

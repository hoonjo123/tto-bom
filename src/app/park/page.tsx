import type { Metadata } from "next";
import { ParkScreen } from "@/components/park/ParkScreen";

export const metadata: Metadata = {
  title: "산책 | 또봄",
};

export default function ParkPage() {
  return <ParkScreen />;
}

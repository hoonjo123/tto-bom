import type { Metadata } from "next";
import { MyScreen } from "@/components/my/MyScreen";

export const metadata: Metadata = {
  title: "마이 | 또봄",
};

export default function MyPage() {
  return <MyScreen />;
}

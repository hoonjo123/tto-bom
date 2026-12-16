import type { Metadata } from "next";
import { WordsScreen } from "@/components/words/WordsScreen";

export const metadata: Metadata = {
  title: "단어장 | 또봄",
};

export default function WordsPage() {
  return <WordsScreen />;
}

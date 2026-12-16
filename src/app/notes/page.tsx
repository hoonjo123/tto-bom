import type { Metadata } from "next";
import { NotesScreen } from "@/components/notes/NotesScreen";

export const metadata: Metadata = {
  title: "오답노트 | 또봄",
};

export default function NotesPage() {
  return <NotesScreen />;
}

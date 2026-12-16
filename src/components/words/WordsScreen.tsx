"use client";

import { useMemo, useState } from "react";
import { Page } from "@/components/layout/Page";
import { useStudy } from "@/components/study/StudyProvider";
import { isLearned } from "@/lib/progress";
import { getWords } from "@/lib/words";
import { EmptyWords } from "./EmptyWords";
import { WordList } from "./WordList";
import styles from "./WordsScreen.module.css";

export function WordsScreen() {
  const { progress } = useStudy();
  const [keyword, setKeyword] = useState("");
  const [topic, setTopic] = useState("");

  const studiedWords = useMemo(
    () =>
      getWords(
        Object.values(progress)
          .filter((item) => item.known || isLearned(item))
          .sort(
            (a, b) =>
              b.startedOn.localeCompare(a.startedOn) || a.wordId - b.wordId,
          )
          .map((item) => item.wordId),
      ),
    [progress],
  );
  const topics = [...new Set(studiedWords.map((word) => word.topic))];
  const query = keyword.trim().toLowerCase();
  const visibleWords = studiedWords.filter(
    (word) =>
      (!topic || word.topic === topic) &&
      (word.word.toLowerCase().includes(query) || word.meaning.includes(query)),
  );

  if (studiedWords.length === 0) {
    return (
      <Page>
        <h1 className={styles.title}>단어장</h1>
        <EmptyWords
          pose="read"
          title="아직 외운 단어가 없어요"
          description={"레슨을 하나 끝내면\n외운 단어가 여기에 모여요."}
        />
      </Page>
    );
  }

  return (
    <Page>
      <h1 className={styles.title}>단어장</h1>
      <div className={styles.filters}>
        <input
          className={styles.field}
          type="search"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="단어, 뜻 검색"
          aria-label="단어 검색"
        />
        <select
          className={`${styles.field} ${styles.select}`}
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          aria-label="주제 선택"
        >
          <option value="">모든 주제</option>
          {topics.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      <p className={styles.count} role="status">
        {visibleWords.length > 0
          ? `${visibleWords.length}개`
          : "찾는 단어가 없어요. 검색어나 주제를 바꿔 보세요."}
      </p>
      {visibleWords.length > 0 && <WordList words={visibleWords} />}
    </Page>
  );
}

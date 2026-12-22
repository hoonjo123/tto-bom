import { useEffect, useState } from "react";
import { NoteButton } from "@/components/notes/NoteButton";
import { Icon } from "@/components/ui/Icon";
import { playCorrectSound, playWrongSound } from "@/lib/effects";
import type { Talker } from "@/lib/park/callers";
import type { Choice, Option } from "@/lib/quiz";
import { speak, stopSpeaking } from "@/lib/speak";
import type { TodayCount } from "./useParkTalk";
import { TALKERS } from "./talkers";
import styles from "./TalkPanel.module.css";

const SPEAK_DELAY_MS = 480;

type Props = {
  talker: Talker;
  question: Choice;
  today: TodayCount | null;
  onAnswer: (isCorrect: boolean) => void;
  onClose: () => void;
};

function getAsk({ type, word }: Choice): string {
  switch (type) {
    case "word":
      return `“${word.meaning}”, 영어로 뭐였지?`;
    case "blank":
      return `“${word.meaning}”, 빈칸에 영어로 뭐라고 써야 해?`;
    case "form":
      return `“${word.word}”, 빈칸에는 어떤 형태로 써야 해?`;
    default:
      return `“${word.word}”, 무슨 뜻이었지?`;
  }
}

function getTodayText({ recalled, total }: TodayCount): string {
  return recalled === total
    ? "오늘 공부한 단어를 모두 떠올렸어요!"
    : `오늘 공부한 단어 ${total}개 중 ${recalled}개를 떠올렸어요.`;
}

export function TalkPanel({
  talker,
  question,
  today,
  onAnswer,
  onClose,
}: Props) {
  const { type, word, options, sentence, reason } = question;
  const [isOpen, setIsOpen] = useState(false);
  const [picked, setPicked] = useState<Option | null>(null);
  const { name, hello } = TALKERS[talker];
  const isKorean = type === "meaning";
  const answer = sentence?.parts.join("") ?? word.word;
  const isCorrect = picked?.isAnswer ?? false;

  useEffect(() => {
    if (isKorean) {
      speak(word.word);
    }
    return stopSpeaking;
  }, [isKorean, word]);

  useEffect(() => {
    if (!picked) {
      return;
    }
    const timer = setTimeout(() => speak(answer), SPEAK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [picked, answer]);

  const pick = (option: Option) => {
    setPicked(option);
    if (option.isAnswer) {
      playCorrectSound(1);
    } else {
      playWrongSound();
    }
    onAnswer(option.isAnswer);
  };

  const shownOptions = picked
    ? options.filter((option) => option.isAnswer || option === picked)
    : options;

  const getOptionClass = (option: Option) => {
    if (!picked) {
      return "";
    }
    return option.isAnswer ? styles.correct : styles.wrong;
  };

  return (
    <section className={styles.panel} aria-label={`${name}와 이야기`}>
      <h2 className={styles.name}>{name}</h2>
      {picked ? (
        <p className={styles.line} role="status">
          {isCorrect
            ? "맞아, 그거였어! 고마워. 당근 받아!"
            : "아, 그거였구나. 우리 같이 외우자!"}
        </p>
      ) : (
        <div>
          <p className={styles.hello}>{hello}</p>
          <p className={styles.line}>{getAsk(question)}</p>
        </div>
      )}
      {sentence && (
        <div className={styles.sentence}>
          <p lang="en">
            {sentence.parts[0]}
            <span className={styles.blank}>{picked && sentence.parts[1]}</span>
            {sentence.parts[2]}
          </p>
          {picked && (
            <p className={styles.translation}>{sentence.translation}</p>
          )}
        </div>
      )}
      {!isOpen && (
        <>
          <p className={styles.note}>
            먼저 답을 생각해 보세요. 안 떠올라도 괜찮아요.
          </p>
          <button className={styles.submit} onClick={() => setIsOpen(true)}>
            보기 열기
          </button>
        </>
      )}
      {isOpen && !isCorrect && (
        <fieldset
          className={styles.options}
          disabled={picked !== null}
          lang={isKorean ? undefined : "en"}
        >
          <legend className={styles.legend}>보기</legend>
          {shownOptions.map((option) => (
            <button
              key={option.text}
              className={`${styles.option} ${getOptionClass(option)}`}
              onClick={() => pick(option)}
            >
              {option.text}
            </button>
          ))}
        </fieldset>
      )}
      {picked && (
        <>
          <div className={styles.result}>
            <button
              className={styles.sound}
              onClick={() => speak(answer)}
              aria-label="다시 듣기"
            >
              <Icon name="sound" size={20} />
            </button>
            <p>
              <b lang="en">{word.word}</b> {word.meaning}
              {reason && <span className={styles.reason}>{reason}</span>}
            </p>
            {!isCorrect && <NoteButton wordId={word.id} />}
          </div>
          {today && <p className={styles.note}>{getTodayText(today)}</p>}
          <button className={styles.submit} onClick={onClose}>
            계속 걷기
          </button>
        </>
      )}
    </section>
  );
}

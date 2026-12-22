export type CarrotBasket = {
  total: number;
  date: string;
  wordIds: number[];
};

const getStorageKey = (userId: string) => `ttobom:carrots:${userId}`;

export function readBasket(userId: string): CarrotBasket {
  try {
    const saved = window.localStorage.getItem(getStorageKey(userId));
    return saved ? JSON.parse(saved) : { total: 0, date: "", wordIds: [] };
  } catch {
    return { total: 0, date: "", wordIds: [] };
  }
}

export function saveBasket(userId: string, basket: CarrotBasket) {
  try {
    window.localStorage.setItem(getStorageKey(userId), JSON.stringify(basket));
  } catch {
    return;
  }
}

export function addCarrot(
  basket: CarrotBasket,
  wordId: number,
  today: string,
): CarrotBasket {
  const wordIds = basket.date === today ? basket.wordIds : [];
  return wordIds.includes(wordId)
    ? basket
    : {
        total: basket.total + 1,
        date: today,
        wordIds: [...wordIds, wordId],
      };
}

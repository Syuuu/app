// src/hooks/useStudyState.js
import { useEffect, useState } from 'react';
import { words as wordList } from '../data/words';

const STORAGE_KEY = 'jpStudyApp_v6';

const initProgressForWord = () => ({
  level: 0, // 0~5 熟练度
  correct: 0,
  wrong: 0,
  reviewed: 0,
});

function initState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      const progress = { ...parsed.progress };
      for (const w of wordList) {
        if (!progress[w.id]) progress[w.id] = initProgressForWord();
      }
      return { ...parsed, progress };
    }
  } catch (e) {
    console.warn('加载进度失败，使用默认值', e);
  }

  const progress = {};
  for (const w of wordList) {
    progress[w.id] = initProgressForWord();
  }
  return {
    progress,
    totalReviewed: 0,
    correctCount: 0,
    wrongCount: 0,
    streak: 0,
  };
}

export default function useStudyState() {
  const [state, setState] = useState(() => initState());

  // 自动保存
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('保存进度失败', e);
    }
  }, [state]);

  // 更新某个单词的熟练度 & 统计
  const updateProgress = (wordId, isCorrect) => {
    setState((prev) => {
      const oldEntry = prev.progress[wordId] || initProgressForWord();
      const diff = isCorrect ? 1 : -1;
      const newLevel = Math.min(5, Math.max(0, oldEntry.level + diff));

      const newEntry = {
        ...oldEntry,
        level: newLevel,
        reviewed: oldEntry.reviewed + 1,
        correct: oldEntry.correct + (isCorrect ? 1 : 0),
        wrong: oldEntry.wrong + (isCorrect ? 0 : 1),
      };

      const totalReviewed = prev.totalReviewed + 1;
      const correctCount = prev.correctCount + (isCorrect ? 1 : 0);
      const wrongCount = prev.wrongCount + (isCorrect ? 0 : 1);
      const streak = isCorrect ? prev.streak + 1 : 0;

      return {
        ...prev,
        progress: {
          ...prev.progress,
          [wordId]: newEntry,
        },
        totalReviewed,
        correctCount,
        wrongCount,
        streak,
      };
    });
  };

  // 根据熟练度加权，选出下一个要学的单词
  // 可选参数 excludeId：尽量避免跟上一题相同
  const getNextWord = (category = null, excludeId = null) => {
    let candidates = wordList.filter(
      (w) => !category || w.category === category
    );
    if (candidates.length === 0) return null;

    // 如果当前分类已经全部掌握，返回 null，交由上层显示提示
    if (
      category &&
      candidates.every((w) => (state.progress[w.id]?.level ?? 0) >= 4)
    ) {
      return null;
    }

    // 优先选未“掌握”的（level < 4）
    const notMastered = candidates.filter(
      (w) => (state.progress[w.id]?.level ?? 0) < 4
    );
    const basePool = notMastered.length > 0 ? notMastered : candidates;

    // 尽量避免抽到刚刚那一个
    let pool = basePool;
    if (excludeId && basePool.length > 1) {
      const filtered = basePool.filter((w) => w.id !== excludeId);
      if (filtered.length > 0) pool = filtered;
    }

    // 权重：低熟练度更容易被抽中
    const weights = pool.map((w) => {
      const lvl = state.progress[w.id]?.level ?? 0;
      return 1 / (1 + lvl); // level 0 权重最大
    });

    const sum = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * sum;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  };

  // 剩余“需要学”的单词数（按类别）
  // 定义：level < 4 视为还没完全掌握
  const getRemainingCount = (category = null) => {
    let count = 0;
    for (const w of wordList) {
      if (category && w.category !== category) continue;
      const lvl = state.progress[w.id]?.level ?? 0;
      if (lvl < 4) count++;
    }
    return count;
  };

  // 统计信息
  const getStats = () => {
    const byLevel = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let masteredCount = 0;
    let learningCount = 0;
    let newCount = 0;

    for (const w of wordList) {
      const entry = state.progress[w.id] || initProgressForWord();
      const lvl = entry.level;

      if (byLevel[lvl] !== undefined) byLevel[lvl] += 1;
      if (lvl >= 4) masteredCount += 1;
      if (lvl === 0) newCount += 1;
      if (lvl > 0 && lvl < 4) learningCount += 1;
    }

    const { totalReviewed, correctCount, wrongCount, streak } = state;
    const totalAns = correctCount + wrongCount;
    const accuracy =
      totalAns === 0 ? 0 : Math.round((correctCount / totalAns) * 100);

    return {
      totalReviewed,
      accuracy,
      streak,
      byLevel,
      masteredCount,
      totalWords: wordList.length,
      learningCount,
      newCount,
    };
  };

  return {
    state,
    updateProgress,
    getNextWord,
    getRemainingCount,
    getStats,
    words: wordList,
  };
}

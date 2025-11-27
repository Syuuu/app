import React, { useState, useMemo, useEffect } from "react";
import useStudyState from "../hooks/useStudyState";

const SESSION_LIMIT_BASE = 10;

export default function StudyPage() {
  const {
    updateProgress,
    getNextWord,
    getStats,
    getRemainingCount,
    words
  } = useStudyState();

  const [showBack, setShowBack] = useState(false);
  const [filter, setFilter] = useState(null);
  const [sessionCount, setSessionCount] = useState(0);
  const [sessionFinished, setSessionFinished] = useState(false);
  const [currentWord, setCurrentWord] = useState(null);
  const [sessionLimit, setSessionLimit] = useState(SESSION_LIMIT_BASE); // ✅ 固定一轮的上限

  const stats = getStats();

  const categories = ["名词", "动词", "形容词"];
  const levelColors = ["#f0f0f0", "#fff4e6", "#ffe6e6", "#e6f3ff", "#e6f5e6", "#d4edda"];
  const levelLabels = ["新", "初", "中", "高", "很强", "精通"];

  const filteredWords = useMemo(
    () => words.filter((w) => !filter || w.category === filter),
    [words, filter]
  );

  const allMastered = stats.masteredCount === stats.totalWords;
  const remainingInFilter = getRemainingCount(filter);

  // 开始新的一轮（或切换分类）时：确定这一轮的 sessionLimit + 初始单词
  useEffect(() => {
    if (allMastered) return;

    const remaining = getRemainingCount(filter);
    const baseCount = filteredWords.length;
    const limit = remaining === 0 && filter
      ? 0
      : Math.min(SESSION_LIMIT_BASE, remaining || baseCount || SESSION_LIMIT_BASE);

    setSessionLimit(limit);
    setSessionCount(0);
    setSessionFinished(limit === 0);
    setShowBack(false);

    const next = limit === 0 ? null : getNextWord(filter);
    setCurrentWord(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, allMastered]); // ❗ 不把 getNextWord / getRemainingCount 放进去

  const currentIndex =
    currentWord && filteredWords.length > 0
      ? filteredWords.findIndex((w) => w.id === currentWord.id)
      : -1;

  const goNextWord = (prevWordId) => {
    const next = getNextWord(filter, prevWordId);
    setCurrentWord(next);
    setShowBack(false);
    return next;
  };

  const handleChoice = (isCorrect) => {
    if (!currentWord) return;

    const answeredId = currentWord.id;
    updateProgress(answeredId, isCorrect);

    setSessionCount((prev) => {
      const nextCount = prev + 1;

      if (nextCount >= sessionLimit) {
        // 本轮结束
        setSessionFinished(true);
      } else {
        // 继续下一题，如果当前分类已经掌握则不再出题
        const hasNext = goNextWord(answeredId);
        if (!hasNext) {
          setSessionFinished(true);
        }
      }

      return nextCount;
    });
  };

  const resetSession = () => {
    const remaining = getRemainingCount(filter);
    const baseCount = filteredWords.length;
    const limit = remaining === 0 && filter
      ? 0
      : Math.min(SESSION_LIMIT_BASE, remaining || baseCount || SESSION_LIMIT_BASE);

    setSessionLimit(limit);
    setSessionCount(0);
    setSessionFinished(limit === 0);
    setShowBack(false);

    const next = limit === 0 ? null : getNextWord(filter);
    setCurrentWord(next);
  };

  // 1️⃣ 全部掌握
  if (allMastered) {
    return (
      <div className="study-page">
        <div className="study-header">
          <h2>全部单词都掌握啦 🎉</h2>
          <p>辛苦了！这个词库已经完全征服了 👏</p>
          <p>总复习：{stats.totalReviewed} 次，正确率：{stats.accuracy}%</p>
        </div>
      </div>
    );
  }

  // 1.5️⃣ 当前分类已掌握
  if (filter && remainingInFilter === 0) {
    return (
      <div className="study-page">
        <div className="study-header">
          <h2>{filter} 都掌握了 🎉</h2>
          <p>可以切换到“全部”继续巩固或选择其他分类。</p>
        </div>
        <div className="study-actions">
          <button className="btn btn-familiar" onClick={() => setFilter(null)}>
            查看全部
          </button>
          <button className="btn btn-unfamiliar" onClick={resetSession}>
            重新开始本分类
          </button>
        </div>
      </div>
    );
  }

  // 2️⃣ 本轮结束
  if (sessionFinished) {
    return (
      <div className="study-page">
        <div className="study-header">
          <h2>本轮学习完成 ✅</h2>
          <p>这一轮已经学习了 {sessionLimit} 个单词。</p>
          <p>当前正确率：{stats.accuracy}%，连胜：{stats.streak}</p>
        </div>
        <div className="study-actions">
          <button className="btn btn-familiar" onClick={resetSession}>
            再来 {Math.min(
              SESSION_LIMIT_BASE,
              getRemainingCount(filter) || filteredWords.length || SESSION_LIMIT_BASE
            )} 个
          </button>
        </div>
      </div>
    );
  }

  // 3️⃣ 正常学习界面
  if (!currentWord) {
    return (
      <div className="study-page">
        <p>正在为你准备单词...</p>
      </div>
    );
  }

  return (
    <div className="study-page">
      <div className="study-header">
        <div className="stats-bar">
          <div className="stat">
            <span className="stat-label">总复习</span>
            <span className="stat-value">{stats.totalReviewed}</span>
          </div>
          <div className="stat">
            <span className="stat-label">正确率</span>
            <span className="stat-value">{stats.accuracy}%</span>
          </div>
          <div className="stat">
            <span className="stat-label">连胜</span>
            <span className="stat-value">{stats.streak}</span>
          </div>
        </div>
      </div>

      <div className="category-filter">
        <button
          className={!filter ? "filter-btn active" : "filter-btn"}
          onClick={() => setFilter(null)}
        >
          全部
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            className={filter === cat ? "filter-btn active" : "filter-btn"}
            onClick={() => setFilter(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="word-progress">
        <span className="word-count">
          {currentIndex >= 0 ? currentIndex + 1 : "-"} / {filteredWords.length}
        </span>
        <span className="session-count">
          本轮：{sessionCount} / {sessionLimit}
        </span>
      </div>

      <div
        className="study-card"
        onClick={() => setShowBack(!showBack)}
      >
        {!showBack ? (
          <div className="card-content">
            <div className="jp-text">{currentWord.jp}</div>
            <div className="reading-text">{currentWord.reading}</div>
            <div className="hint-text">点击查看中文</div>
          </div>
        ) : (
          <div className="card-content flipped">
            <div className="jp-text">{currentWord.jp}</div>
            <div className="cn-text">{currentWord.cn}</div>
            <div className="category-badge">{currentWord.category}</div>
          </div>
        )}
      </div>

      <div className="study-actions">
        <button
          className="btn btn-unfamiliar"
          onClick={() => handleChoice(false)}
        >
          <span className="btn-text">还不熟</span>
          <span className="btn-icon">↓</span>
        </button>
        <button
          className="btn btn-familiar"
          onClick={() => handleChoice(true)}
        >
          <span className="btn-text">记住了</span>
          <span className="btn-icon">↑</span>
        </button>
      </div>

      <div className="progress-levels">
        {Object.keys(levelLabels).map((level) => {
          const count = stats.byLevel[level] || 0;
          return (
            <div key={level} className="level-item">
              <div
                className="level-dot"
                style={{ backgroundColor: levelColors[level] }}
              >
                {count}
              </div>
              <div className="level-label">{levelLabels[level]}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

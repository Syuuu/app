import React, { useState } from 'react';
import useStudyState from '../hooks/useStudyState';

const QUIZ_LIMIT = 10; // 一轮做 10 题

export default function QuizPage() {
  const { words, updateProgress, getStats, state } = useStudyState();
  const stats = getStats();

  const [quizMode, setQuizMode] = useState(null); // random / weak / strong
  const [quizState, setQuizState] = useState(null); // 当前题目
  const [quizStats, setQuizStats] = useState({ total: 0, correct: 0 });
  const [quizFinished, setQuizFinished] = useState(false);

  // 根据单词 id 取熟练度
  const getLevel = (id) => state.progress[id]?.level ?? 0;

  const startQuiz = (mode) => {
    setQuizMode(mode);
    setQuizStats({ total: 0, correct: 0 });
    setQuizFinished(false);
    generateQuestion(mode);
  };

  const generateQuestion = (mode) => {
    let candidates = [...words];

    if (mode === 'weak') {
      // 弱点：level 0~1
      const weak = words.filter((w) => getLevel(w.id) <= 1);
      if (weak.length > 0) candidates = weak;
    } else if (mode === 'strong') {
      // 强化：level 4~5
      const strong = words.filter((w) => getLevel(w.id) >= 4);
      if (strong.length > 0) candidates = strong;
    }

    if (candidates.length < 4) {
      // 太少的话就从全库里随机凑 4 个
      candidates = [...words];
    }

    const correct = candidates[Math.floor(Math.random() * candidates.length)];
    const options = [correct];

    while (options.length < 4 && candidates.length > 0) {
      const w = candidates[Math.floor(Math.random() * candidates.length)];
      if (!options.find((o) => o.id === w.id)) options.push(w);
    }

    setQuizState({
      correct,
      options: options.sort(() => Math.random() - 0.5),
      answered: null,
      isCorrect: null,
      needsManualNext: false,
    });
  };

  const handleAnswer = (option) => {
    if (!quizState || quizFinished) return;

    const isCorrect = option.id === quizState.correct.id;
    updateProgress(quizState.correct.id, isCorrect);

    setQuizState((prev) => ({
      ...prev,
      answered: option.id,
      isCorrect,
      needsManualNext: !isCorrect,
    }));

    setQuizStats((prev) => {
      const newTotal = prev.total + 1;
      const newCorrect = prev.correct + (isCorrect ? 1 : 0);
      const finished = newTotal >= QUIZ_LIMIT;

      if (finished) {
        setQuizFinished(true);
      } else if (isCorrect) {
        // 答对时自动切到下一题
        setTimeout(() => {
          generateQuestion(quizMode);
        }, 800);
      }

      return {
        total: newTotal,
        correct: newCorrect,
      };
    });
  };

  const goToNextQuestion = () => {
    if (!quizMode || !quizState?.needsManualNext || quizFinished) return;
    generateQuestion(quizMode);
  };

  const endQuiz = () => {
    setQuizMode(null);
    setQuizState(null);
    setQuizFinished(false);
  };

  const restartQuiz = () => {
    if (!quizMode) return;
    setQuizStats({ total: 0, correct: 0 });
    setQuizFinished(false);
    generateQuestion(quizMode);
  };

  // 还没选模式的页面
  if (!quizMode) {
    return (
      <div className="quiz-page">
        <div className="quiz-welcome">
          <h2>选择测试模式</h2>
          <div className="quiz-modes">
            <button
              className="mode-btn mode-random"
              onClick={() => startQuiz('random')}
            >
              <div className="mode-icon">🎲</div>
              <div className="mode-name">随机测试</div>
              <div className="mode-desc">测试所有单词</div>
            </button>
            <button
              className="mode-btn mode-weak"
              onClick={() => startQuiz('weak')}
            >
              <div className="mode-icon">📚</div>
              <div className="mode-name">弱点测试</div>
              <div className="mode-desc">重点复习不熟悉的</div>
            </button>
            <button
              className="mode-btn mode-strong"
              onClick={() => startQuiz('strong')}
            >
              <div className="mode-icon">⭐</div>
              <div className="mode-name">强化测试</div>
              <div className="mode-desc">巩固已学词汇</div>
            </button>
          </div>

          {/* 这里顺便展示整体掌握情况 */}
          <div className="quiz-stats">
            <div className="stat-card">
              <div className="stat-title">掌握</div>
              <div className="stat-count">{stats.masteredCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-title">学习中</div>
              <div className="stat-count">{stats.learningCount ?? 0}</div>
            </div>
            <div className="stat-card">
              <div className="stat-title">新单词</div>
              <div className="stat-count">{stats.newCount ?? 0}</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 选了模式但还没生成题目
  if (!quizState) {
    return <div className="quiz-page">加载中...</div>;
  }

  const accuracy =
    quizStats.total > 0
      ? Math.round((quizStats.correct / quizStats.total) * 100)
      : 0;

  // 一轮完成后的总结页面
  if (quizFinished) {
    return (
      <div className="quiz-page">
        <div className="quiz-header">
          <button className="close-btn" onClick={endQuiz}>
            ✕
          </button>
        </div>
        <div className="quiz-summary">
          <h2>本轮测试完成 ✅</h2>
          <p>
            共答题：{quizStats.total} / {QUIZ_LIMIT}
          </p>
          <p>正确：{quizStats.correct} 题</p>
          <p>正确率：{accuracy}%</p>
          <div className="summary-actions">
            <button className="btn btn-familiar" onClick={restartQuiz}>
              再来一轮
            </button>
            <button className="btn btn-unfamiliar" onClick={endQuiz}>
              返回模式选择
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 正常答题界面
  return (
    <div className="quiz-page">
      <div className="quiz-header">
        <button className="close-btn" onClick={endQuiz}>
          ✕
        </button>
        <div className="quiz-progress">
          <span className="progress-text">
            {quizStats.total} / {QUIZ_LIMIT}
          </span>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${(quizStats.total / QUIZ_LIMIT) * 100}%` }}
            />
          </div>
        </div>
        <div className="quiz-accuracy">正确率: {accuracy}%</div>
      </div>

      <div className="quiz-card">
        <div className="question-text">
          {quizState.correct.jp}
          <div className="question-reading">{quizState.correct.reading}</div>
        </div>

        <div className="quiz-options">
          {quizState.options.map((option) => (
            <button
              key={option.id}
              className={`option-btn ${
                quizState.answered
                  ? option.id === quizState.correct.id
                    ? 'correct'
                    : option.id === quizState.answered
                    ? 'wrong'
                    : ''
                  : ''
              }`}
              onClick={() => handleAnswer(option)}
              disabled={quizState.answered !== null}
            >
              <span className="option-text">{option.cn}</span>
              {quizState.answered && option.id === quizState.correct.id && (
                <span className="option-icon">✓</span>
              )}
              {quizState.answered &&
                option.id === quizState.answered &&
                option.id !== quizState.correct.id && (
                  <span className="option-icon">✗</span>
                )}
            </button>
          ))}
        </div>

        {quizState.answered && (
          <div
            className={`answer-feedback ${
              quizState.isCorrect ? 'correct' : 'wrong'
            }`}
          >
            <div className="feedback-icon">
              {quizState.isCorrect ? '✓ 正确' : '✗ 错误'}
            </div>
            <div className="feedback-detail">
              {quizState.correct.jp} → {quizState.correct.cn}
            </div>
            {quizState.needsManualNext && (
              <button className="btn btn-next" onClick={goToNextQuestion}>
                下一题
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

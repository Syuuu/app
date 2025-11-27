import React, { useState } from 'react';
import StudyPage from './pages/StudyPage';
import QuizPage from './pages/QuizPage';
import './styles.css';

export default function App() {
  const [page, setPage] = useState('study');

  return (
    <div className="app">
      <nav className="navbar">
        <button
          className={page === 'study' ? 'active' : ''}
          onClick={() => setPage('study')}
        >
          <span>📚</span> 学习
        </button>
        <button
          className={page === 'quiz' ? 'active' : ''}
          onClick={() => setPage('quiz')}
        >
          <span>✓</span> 测试
        </button>
      </nav>

      {page === 'study' && <StudyPage />}
      {page === 'quiz' && <QuizPage />}
    </div>
  );
}

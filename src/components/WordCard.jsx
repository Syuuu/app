// src/components/WordCard.jsx
import { useState } from "react";

export default function WordCard({ word }) {
  const [showBack, setShowBack] = useState(false);

  if (!word) {
    return <div className="card">没有单词了 🎉</div>;
  }

  const handleToggle = () => {
    setShowBack((prev) => !prev);
  };

  return (
    <div className="card" onClick={handleToggle}>
      <div className="card-inner">
        {!showBack ? (
          <div className="card-front">
            <div className="word-jp">{word.jp}</div>
            {word.reading && <div className="word-reading">{word.reading}</div>}
            <div className="hint">点击卡片查看中文意思</div>
          </div>
        ) : (
          <div className="card-back">
            <div className="word-jp">{word.jp}</div>
            {word.reading && <div className="word-reading">{word.reading}</div>}
            <div className="word-cn">{word.cn}</div>
            <div className="hint">再点一下可以翻回去</div>
          </div>
        )}
      </div>
    </div>
  );
}

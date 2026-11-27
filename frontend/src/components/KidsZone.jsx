import React, { useState, useEffect } from 'react';
import {
  RotateCcw,
  Sparkles,
  Coins,
  Gift,
  CheckCircle2,
  HelpCircle,
  Zap,
  Award
} from 'lucide-react';
import { trackEvent } from '../services/api';

const FOOD_CARDS = ['🍛', '🥟', '🍗', '🥭', '🫓', '🍮'];

const TRIVIA_QUESTIONS = [
  {
    q: 'Which spice gives Hyderabadi Biryani its royal golden color & aroma?',
    options: ['Saffron', 'Black Salt', 'Oregano', 'Paprika'],
    answer: 0
  },
  {
    q: 'What is traditional Indian Paneer made from?',
    options: ['Chickpea Flour', 'Fresh Milk', 'Rice Starch', 'Coconut'],
    answer: 1
  },
  {
    q: 'Which sweet Indian yogurt drink is famous with Mango?',
    options: ['Chai', 'Lassi', 'Falooda', 'Rasam'],
    answer: 1
  },
  {
    q: 'What clay oven is used to bake Garlic Naan & Tandoori Chicken?',
    options: ['Tawa', 'Kadai', 'Tandoor', 'Handi'],
    answer: 2
  },
  {
    q: 'South Indian Masala Dosa is usually served with which two sides?',
    options: ['Sambar & Chutney', 'Ketchup & Mayo', 'Raita & Pickle', 'Soy & Vinegar'],
    answer: 0
  }
];

const WHEEL_PRIZES = [
  { label: '+15 Coins', coins: 15, color: '#f97316' },
  { label: '+30 Coins', coins: 30, color: '#eab308' },
  { label: '+10 Coins', coins: 10, color: '#10b981' },
  { label: '+50 Jackpot', coins: 50, color: '#ec4899' },
  { label: '+20 Coins', coins: 20, color: '#8b5cf6' },
  { label: '+25 Bonus', coins: 25, color: '#3b82f6' }
];

export function KidsZone({ restaurantId, tableId }) {
  const [activeGame, setActiveGame] = useState('memory'); // 'memory' | 'tictactoe' | 'spin' | 'quiz'
  const [coins, setCoins] = useState(() => parseInt(localStorage.getItem('bawarchi_foodie_coins') || '20', 10));
  const [claimedTier, setClaimedTier] = useState(null);

  // Memory Game State
  const [cards, setCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0);
  const [gameWon, setGameWon] = useState(false);

  // Tic Tac Toe State
  const [board, setBoard] = useState(Array(9).fill(null));
  const [winner, setWinner] = useState(null);

  // Spin Wheel State
  const [wheelRotation, setWheelRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinResult, setSpinResult] = useState(null);

  // Food Quiz State
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [quizFeedback, setQuizFeedback] = useState(null);

  const awardCoins = (amount) => {
    setCoins((prev) => {
      const next = prev + amount;
      localStorage.setItem('bawarchi_foodie_coins', String(next));
      return next;
    });
  };

  const initMemoryGame = () => {
    const deck = [...FOOD_CARDS, ...FOOD_CARDS]
      .sort(() => Math.random() - 0.5)
      .map((emoji, index) => ({ id: index, emoji }));
    setCards(deck);
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setGameWon(false);

    trackEvent({
      restaurantId,
      tableId,
      eventType: 'game_play',
      eventData: { game: 'Memory Match', action: 'start' }
    });
  };

  useEffect(() => {
    initMemoryGame();
  }, []);

  const handleCardClick = (index) => {
    if (flipped.length === 2 || flipped.includes(index) || matched.includes(index)) return;

    const newFlipped = [...flipped, index];
    setFlipped(newFlipped);

    if (newFlipped.length === 2) {
      setMoves((m) => m + 1);
      const [firstIdx, secondIdx] = newFlipped;
      if (cards[firstIdx].emoji === cards[secondIdx].emoji) {
        const newMatched = [...matched, firstIdx, secondIdx];
        setMatched(newMatched);
        setFlipped([]);
        awardCoins(10);

        if (newMatched.length === cards.length) {
          setGameWon(true);
          awardCoins(50);
          trackEvent({
            restaurantId,
            tableId,
            eventType: 'game_play',
            eventData: { game: 'Memory Match', action: 'win', moves: moves + 1 }
          });
        }
      } else {
        setTimeout(() => setFlipped([]), 800);
      }
    }
  };

  const checkWinner = (squares) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];
    for (let i = 0; i < lines.length; i++) {
      const [a, b, c] = lines[i];
      if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
        return squares[a];
      }
    }
    if (squares.every(Boolean)) return 'Tie';
    return null;
  };

  const handleSquareClick = (idx) => {
    if (board[idx] || winner) return;

    const newBoard = [...board];
    newBoard[idx] = '🍛';
    setBoard(newBoard);

    const win = checkWinner(newBoard);
    if (win) {
      setWinner(win);
      if (win === '🍛') awardCoins(30);
      return;
    }

    setTimeout(() => {
      const emptyIdxs = newBoard.map((val, i) => (val === null ? i : null)).filter((val) => val !== null);
      if (emptyIdxs.length > 0) {
        const randomPick = emptyIdxs[Math.floor(Math.random() * emptyIdxs.length)];
        newBoard[randomPick] = '🤖';
        setBoard([...newBoard]);
        const finalWin = checkWinner(newBoard);
        if (finalWin) setWinner(finalWin);
      }
    }, 350);
  };

  const resetTicTacToe = () => {
    setBoard(Array(9).fill(null));
    setWinner(null);
  };

  const handleSpin = () => {
    if (isSpinning) return;
    setIsSpinning(true);
    setSpinResult(null);

    const sliceAngle = 360 / WHEEL_PRIZES.length;
    const prizeIndex = Math.floor(Math.random() * WHEEL_PRIZES.length);
    const extraSpins = 360 * 5;
    const targetAngle = extraSpins + (360 - prizeIndex * sliceAngle - sliceAngle / 2);
    const nextRotation = wheelRotation + targetAngle - (wheelRotation % 360);

    setWheelRotation(nextRotation);
    trackEvent({
      restaurantId,
      tableId,
      eventType: 'game_play',
      eventData: { game: 'Lucky Spin', action: 'spin' }
    });

    setTimeout(() => {
      const prize = WHEEL_PRIZES[prizeIndex];
      setIsSpinning(false);
      setSpinResult(prize);
      awardCoins(prize.coins);
    }, 3100);
  };

  const handleQuizAnswer = (optIdx) => {
    if (selectedOption !== null) return;
    setSelectedOption(optIdx);
    const currentQ = TRIVIA_QUESTIONS[quizIndex];
    if (optIdx === currentQ.answer) {
      setQuizFeedback('correct');
      awardCoins(20);
      trackEvent({
        restaurantId,
        tableId,
        eventType: 'game_play',
        eventData: { game: 'Food Quiz', action: 'correct' }
      });
    } else {
      setQuizFeedback('wrong');
    }
  };

  const handleNextQuestion = () => {
    setSelectedOption(null);
    setQuizFeedback(null);
    setQuizIndex((prev) => (prev + 1) % TRIVIA_QUESTIONS.length);
  };

  const rewardGoal = 100;
  const rewardProgress = Math.min(100, Math.round((coins / rewardGoal) * 100));
  const currentQ = TRIVIA_QUESTIONS[quizIndex];

  const gameTabs = [
    { id: 'memory', label: 'Pairs', icon: '🃏' },
    { id: 'tictactoe', label: 'Tic-Tac', icon: '❌' },
    { id: 'spin', label: 'Spin', icon: '🎡' },
    { id: 'quiz', label: 'Quiz', icon: '🧠' }
  ];

  return (
    <div className="space-y-2 pb-1">
      {/* Play, Earn & Eat Hero Banner */}
      <div className="bg-gradient-to-br from-amber-500/20 via-orange-500/15 to-purple-600/25 border border-amber-400/35 p-3 rounded-2xl shadow-lg backdrop-blur-md space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-1.5">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <h3 className="font-black text-sm bg-gradient-to-r from-amber-200 via-orange-200 to-amber-300 bg-clip-text text-transparent">
              Play, Earn &amp; Eat!
            </h3>
          </div>
          <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-black shrink-0">
            <Coins className="w-3.5 h-3.5 text-amber-300" />
            <span className="tabular-nums">{coins}</span>
          </div>
        </div>

        {/* 4-Game Selector Bar */}
        <div className="grid grid-cols-4 gap-1 bg-slate-950/75 p-1 rounded-xl border border-white/10">
          {gameTabs.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setActiveGame(g.id)}
              className={`py-1 px-1 rounded-lg text-[11px] font-black transition flex items-center justify-center gap-1 ${
                activeGame === g.id
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <span>{g.icon}</span>
              <span>{g.label}</span>
            </button>
          ))}
        </div>

        {/* Reward Progress */}
        <div className="bg-slate-950/60 border border-white/10 rounded-xl px-2.5 py-1.5 space-y-1">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-bold text-amber-300">Next Treat Goal</span>
            <span className="font-bold text-slate-300">
              {coins >= rewardGoal ? 'Unlocked! 🎁' : `${rewardGoal - coins} coins to Free Dessert 🍮`}
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 via-orange-500 to-emerald-400 rounded-full transition-all duration-500"
              style={{ width: `${rewardProgress}%` }}
            />
          </div>
        </div>
      </div>

      {/* GAME 1: MEMORY PAIRS */}
      {activeGame === 'memory' && (
        <div className="bg-white/[0.04] backdrop-blur-md p-3 rounded-2xl border border-amber-500/25 shadow-xl text-center">
          <div className="flex items-center justify-between mb-2.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-300">
                Moves: <strong className="text-amber-300">{moves}</strong>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                +10 / pair • +50 win
              </span>
            </div>
            <button
              onClick={initMemoryGame}
              className="flex items-center space-x-1 text-[11px] font-bold text-amber-200 bg-white/10 hover:bg-white/15 border border-white/15 px-2 py-1 rounded-lg transition"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          {gameWon ? (
            <div className="py-4 bg-gradient-to-br from-amber-500/15 to-emerald-500/15 border border-amber-400/40 rounded-2xl p-3 space-y-1.5">
              <span className="text-3xl block">🏆</span>
              <h4 className="text-sm font-black text-amber-300">Super Bawarchi Chef!</h4>
              <p className="text-[11px] text-slate-200">
                Matched all dishes in {moves} moves! You earned <strong className="text-amber-300">+50 Coins</strong>!
              </p>
              <button
                onClick={initMemoryGame}
                className="mt-1 py-1.5 px-4 rounded-xl font-black bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs shadow-md"
              >
                Play Again
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2 max-w-[260px] mx-auto">
              {cards.map((card, idx) => {
                const isFlipped = flipped.includes(idx) || matched.includes(idx);
                const isMatched = matched.includes(idx);

                return (
                  <button
                    key={card.id}
                    onClick={() => handleCardClick(idx)}
                    className={`h-12 rounded-xl text-xl flex items-center justify-center transition-all duration-200 ${
                      isMatched
                        ? 'bg-emerald-500/20 border-2 border-emerald-400 scale-95 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                        : isFlipped
                        ? 'bg-amber-500/25 border-2 border-amber-300 scale-100 shadow-lg'
                        : 'bg-gradient-to-br from-orange-500/80 to-amber-600/80 hover:from-orange-400 hover:to-amber-500 border border-amber-300/60 text-white shadow-md hover:scale-105 active:scale-95'
                    }`}
                  >
                    {isFlipped ? (
                      card.emoji
                    ) : (
                      <span className="text-sm font-black text-amber-100 drop-shadow">?</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* GAME 2: TIC-TAC-TOE */}
      {activeGame === 'tictactoe' && (
        <div className="bg-white/[0.04] backdrop-blur-md p-3 rounded-2xl border border-amber-500/25 shadow-xl text-center">
          <div className="flex items-center justify-between mb-2.5 text-xs">
            <span className="font-bold text-slate-200">You (🍛) vs Chef Bot (🤖)</span>
            <button
              onClick={resetTicTacToe}
              className="flex items-center space-x-1 text-[11px] font-bold text-amber-200 bg-white/10 hover:bg-white/15 border border-white/15 px-2 py-1 rounded-lg transition"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          {winner && (
            <div className="mb-2 py-1.5 px-3 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 font-black text-[11px]">
              {winner === 'Tie'
                ? "It's a Delicious Tie!"
                : winner === '🍛'
                ? '🏆 You Won! +30 Foodie Coins!'
                : '🤖 Chef Bot won! Try again!'}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 max-w-[186px] mx-auto">
            {board.map((cell, idx) => (
              <button
                key={idx}
                onClick={() => handleSquareClick(idx)}
                className="w-14 h-14 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-amber-500/30 hover:border-amber-400 text-xl font-bold flex items-center justify-center transition shadow-md"
              >
                {cell}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* GAME 3: LUCKY SPIN WHEEL */}
      {activeGame === 'spin' && (
        <div className="bg-white/[0.04] backdrop-blur-md p-3 rounded-2xl border border-amber-500/25 shadow-xl text-center space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Bawarchi Lucky Spin</span>
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              Up to +50 Coins!
            </span>
          </div>

          <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
            {/* Top Pointer */}
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[8px] border-r-[8px] border-t-[14px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-md" />

            {/* Wheel Disc */}
            <div
              className="w-34 h-34 w-[136px] h-[136px] rounded-full border-4 border-amber-300/80 shadow-[0_0_20px_rgba(245,158,11,0.3)] relative overflow-hidden"
              style={{
                transform: `rotate(${wheelRotation}deg)`,
                transition: 'transform 3s cubic-bezier(0.17, 0.67, 0.12, 0.99)',
                background: `conic-gradient(${WHEEL_PRIZES.map(
                  (p, i) => `${p.color} ${(i * 100) / WHEEL_PRIZES.length}% ${((i + 1) * 100) / WHEEL_PRIZES.length}%`
                ).join(', ')})`
              }}
            >
              {WHEEL_PRIZES.map((p, idx) => {
                const angle = idx * (360 / WHEEL_PRIZES.length) + 30;
                return (
                  <div
                    key={p.label}
                    className="absolute inset-0 flex justify-center pt-2 pointer-events-none"
                    style={{ transform: `rotate(${angle}deg)` }}
                  >
                    <span className="text-[9px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                      +{p.coins}
                    </span>
                  </div>
                );
              })}
              <div className="absolute inset-0 m-auto w-9 h-9 rounded-full bg-slate-950 border-2 border-amber-300 flex items-center justify-center text-xs shadow-inner">
                🎡
              </div>
            </div>
          </div>

          {spinResult && (
            <div className="py-1.5 px-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-black text-[11px]">
              🎉 You won {spinResult.label}!
            </div>
          )}

          <button
            type="button"
            onClick={handleSpin}
            disabled={isSpinning}
            className="w-full py-2 rounded-xl font-black text-xs bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white shadow-lg shadow-orange-500/25 transition disabled:opacity-60"
          >
            {isSpinning ? 'Spinning...' : '🎡 Spin to Earn Coins!'}
          </button>
        </div>
      )}

      {/* GAME 4: INDIAN FOOD TRIVIA QUIZ */}
      {activeGame === 'quiz' && (
        <div className="bg-white/[0.04] backdrop-blur-md p-3 rounded-2xl border border-amber-500/25 shadow-xl space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
              <span>Foodie Trivia ({quizIndex + 1}/{TRIVIA_QUESTIONS.length})</span>
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              +20 Coins
            </span>
          </div>

          <p className="text-xs font-extrabold text-white leading-snug">{currentQ.q}</p>

          <div className="grid grid-cols-2 gap-1.5">
            {currentQ.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrect = idx === currentQ.answer;
              let btnStyle = 'bg-white/[0.06] hover:bg-white/[0.12] border-white/15 text-slate-200';
              if (selectedOption !== null) {
                if (isCorrect) {
                  btnStyle = 'bg-emerald-500/25 border-emerald-400 text-emerald-200';
                } else if (isSelected) {
                  btnStyle = 'bg-rose-500/25 border-rose-400 text-rose-200';
                } else {
                  btnStyle = 'bg-white/[0.03] border-white/10 text-slate-500';
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleQuizAnswer(idx)}
                  disabled={selectedOption !== null}
                  className={`w-full text-left px-2.5 py-2 rounded-xl border text-[11px] font-bold transition flex items-center justify-between ${btnStyle}`}
                >
                  <span className="truncate">{opt}</span>
                  {selectedOption !== null && isCorrect && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                </button>
              );
            })}
          </div>

          {quizFeedback && (
            <div className="flex items-center justify-between pt-0.5">
              <span className={`text-[11px] font-black ${quizFeedback === 'correct' ? 'text-emerald-300' : 'text-rose-300'}`}>
                {quizFeedback === 'correct' ? '🎉 +20 Coins!' : 'Try the next one!'}
              </span>
              <button
                type="button"
                onClick={handleNextQuestion}
                className="px-3 py-1 rounded-lg text-[11px] font-black bg-gradient-to-r from-orange-500 to-amber-500 text-white"
              >
                Next →
              </button>
            </div>
          )}
        </div>
      )}

      {/* EARN & EAT REWARD TIERS */}
      <div className="bg-white/[0.04] backdrop-blur-md p-2.5 rounded-2xl border border-amber-500/20 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black text-amber-200 flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span>Earn &amp; Eat Rewards</span>
          </span>
          <span className="text-[10px] text-slate-400">Show Venky to redeem</span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {[
            { target: 50, title: 'Chef High-Five', icon: '⭐' },
            { target: 100, title: 'Free Sweet Treat', icon: '🍮' },
            { target: 200, title: '10% Off Dessert', icon: '🥭' }
          ].map((tier) => {
            const unlocked = coins >= tier.target;
            const isClaimed = claimedTier === tier.target;
            return (
              <button
                key={tier.target}
                type="button"
                disabled={!unlocked}
                onClick={() => setClaimedTier(tier.target)}
                className={`p-1.5 rounded-xl border text-center transition ${
                  isClaimed
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : unlocked
                    ? 'bg-amber-500/15 border-amber-400/50 hover:border-amber-300 text-white'
                    : 'bg-white/[0.02] border-white/10 text-slate-500 opacity-70'
                }`}
              >
                <div className="text-base leading-none">{tier.icon}</div>
                <div className="text-[10px] font-black leading-tight mt-1">{tier.title}</div>
                <div className="text-[9px] font-bold text-amber-300">
                  {isClaimed ? 'Claimed ✓' : `${tier.target} Coins`}
                </div>
              </button>
            );
          })}
        </div>

        {claimedTier && (
          <div className="p-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-center text-[10px] font-bold text-emerald-200 flex items-center justify-center gap-1.5">
            <Gift className="w-3 h-3 text-emerald-300" />
            <span>Code: <strong className="text-white">BAWARCHI-{claimedTier}</strong> (Show Waiter Venky!)</span>
          </div>
        )}
      </div>
    </div>
  );
}

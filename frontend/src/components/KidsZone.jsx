import React, { useState, useEffect } from 'react';
import {
  RotateCcw,
  Sparkles,
  Coins,
  Gift,
  CheckCircle2,
  HelpCircle,
  Zap,
  Award,
  ArrowLeft,
  Play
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

const GAME_CARDS = [
  {
    id: 'memory',
    title: 'Memory Pairs',
    subtitle: 'Match tasty dishes',
    reward: '+50 Win',
    icon: '🃏',
    border: 'border-orange-500/40 hover:border-orange-400',
    bg: 'from-orange-500/20 to-amber-500/10'
  },
  {
    id: 'tictactoe',
    title: 'Chef Tic-Tac',
    subtitle: 'Beat Chef Bot',
    reward: '+30 Win',
    icon: '❌',
    border: 'border-purple-500/40 hover:border-purple-400',
    bg: 'from-purple-500/20 to-indigo-500/10'
  },
  {
    id: 'spin',
    title: 'Lucky Spin',
    subtitle: 'Spin & win coins',
    reward: 'Up to +50',
    icon: '🎡',
    border: 'border-pink-500/40 hover:border-pink-400',
    bg: 'from-pink-500/20 to-rose-500/10'
  },
  {
    id: 'quiz',
    title: 'Foodie Quiz',
    subtitle: 'Indian food trivia',
    reward: '+20 / Q',
    icon: '🧠',
    border: 'border-emerald-500/40 hover:border-emerald-400',
    bg: 'from-emerald-500/20 to-teal-500/10'
  }
];

export function KidsZone({ restaurantId, tableId }) {
  const [activeScreen, setActiveScreen] = useState('splash'); // 'splash' | 'hub' | 'memory' | 'tictactoe' | 'spin' | 'quiz'
  const [introStep, setIntroStep] = useState(0); // 0: Play, 1: Earn, 2: Eat
  const [coins, setCoins] = useState(() => parseInt(localStorage.getItem('bawarchi_foodie_coins') || '20', 10));
  const [coinPopup, setCoinPopup] = useState(null);
  const [claimedTier, setClaimedTier] = useState(null);

  useEffect(() => {
    if (activeScreen !== 'splash') return;
    const timer = setInterval(() => {
      setIntroStep((prev) => (prev + 1) % 3);
    }, 2400);
    return () => clearInterval(timer);
  }, [activeScreen]);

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
    setCoinPopup(`+${amount}`);
    setTimeout(() => setCoinPopup(null), 1400);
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
  };

  useEffect(() => {
    initMemoryGame();
  }, []);

  const openGameScreen = (gameId) => {
    setActiveScreen(gameId);
    trackEvent({
      restaurantId,
      tableId,
      eventType: 'game_play',
      eventData: { game: gameId, action: 'open' }
    });
  };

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
  const activeGameMeta = GAME_CARDS.find((g) => g.id === activeScreen);

  // ============================================================================
  // SCREEN 0: FULL-SCREEN REALISTIC VECTOR SLIDE BANNER (NO LABELS, JUST PLAY)
  // ============================================================================
  if (activeScreen === 'splash') {
    const slides = [
      { img: '/arcade/slide_play.jpg', alt: 'Play games at your table' },
      { img: '/arcade/slide_earn.jpg', alt: 'Win Foodie Coins' },
      { img: '/arcade/eat_icon.jpg', alt: 'Enjoy delicious food' }
    ];

    return (
      <div className="flex-1 relative -mx-3 -my-2 w-[calc(100%+1.5rem)] min-h-full overflow-hidden flex flex-col justify-end">
        {/* Full-Screen Edge-to-Edge Sliding Images (No card border, no bg overlay) */}
        {slides.map((slide, idx) => (
          <img
            key={slide.img}
            src={slide.img}
            alt={slide.alt}
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ${
              introStep === idx ? 'opacity-100 scale-105' : 'opacity-0 scale-100'
            }`}
          />
        ))}

        {/* Bottom Overlay: Glossy 3D Play Button + Slide Dots */}
        <div className="relative z-10 p-5 flex flex-col items-center text-center space-y-3.5">
          <button
            type="button"
            onClick={() => setActiveScreen('hub')}
            className="w-full max-w-[260px] relative py-3.5 rounded-full font-black text-base tracking-widest uppercase text-white bg-gradient-to-b from-amber-400 via-orange-500 to-orange-600 border-2 border-amber-200/75 shadow-[0_7px_0_#9a3412,0_14px_30px_rgba(245,158,11,0.5)] hover:brightness-110 active:translate-y-1 active:shadow-[0_3px_0_#9a3412,0_8px_18px_rgba(245,158,11,0.4)] transition-all flex items-center justify-center gap-2.5"
          >
            <span className="absolute inset-x-6 top-1 h-1.5 rounded-full bg-white/35 pointer-events-none" />
            <Play className="w-5 h-5 fill-white drop-shadow" />
            <span className="drop-shadow">Play</span>
          </button>

          {/* Slide Dots */}
          <div className="flex items-center gap-2 pt-0.5">
            {slides.map((s, idx) => (
              <button
                key={s.img}
                type="button"
                onClick={() => setIntroStep(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  introStep === idx ? 'w-6 bg-amber-400' : 'w-2 bg-white/45'
                }`}
                aria-label={`Slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // SCREEN 1: PLAY, EARN & EAT GAME SELECTION & REWARDS HUB
  // ============================================================================
  if (activeScreen === 'hub') {
    return (
      <div className="space-y-3 pb-2">
        {/* Hero Banner */}
        <div className="bg-gradient-to-br from-amber-500/20 via-orange-500/15 to-purple-600/25 border border-amber-400/35 p-3.5 rounded-2xl shadow-lg backdrop-blur-md space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveScreen('splash')}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white transition"
                title="Back to Arcade Intro"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <div>
                <h3 className="font-black text-sm bg-gradient-to-r from-amber-200 via-orange-200 to-amber-300 bg-clip-text text-transparent">
                  Choose Your Game
                </h3>
                <p className="text-[10px] text-slate-300">Win coins &amp; claim rewards</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/45 text-amber-200 text-xs font-black shrink-0">
              <Coins className="w-4 h-4 text-amber-300" />
              <span className="tabular-nums">{coins}</span>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2 space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-amber-300">Next Treat Goal</span>
              <span className="font-bold text-slate-300">
                {coins >= rewardGoal ? 'Free Treat Unlocked! 🎁' : `${rewardGoal - coins} coins to Free Treat 🍮`}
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

        {/* 2x2 Game Launcher Cards */}
        <div className="grid grid-cols-2 gap-2.5">
          {GAME_CARDS.map((game) => (
            <button
              key={game.id}
              type="button"
              onClick={() => openGameScreen(game.id)}
              className={`bg-gradient-to-br ${game.bg} border ${game.border} rounded-2xl p-3.5 text-left transition-all shadow-lg hover:scale-[1.02] active:scale-[0.98] flex flex-col justify-between space-y-2.5`}
            >
              <div className="flex items-start justify-between">
                <span className="text-3xl leading-none">{game.icon}</span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-950/60 text-amber-300 border border-amber-400/30">
                  {game.reward}
                </span>
              </div>
              <div>
                <h4 className="font-black text-sm text-white leading-tight">{game.title}</h4>
                <p className="text-[11px] text-slate-300/85 mt-0.5">{game.subtitle}</p>
              </div>
              <div className="flex items-center gap-1 text-[11px] font-black text-amber-300">
                <Play className="w-3 h-3 fill-amber-300" />
                <span>Play Now</span>
              </div>
            </button>
          ))}
        </div>

        {/* Earn & Eat Rewards */}
        <div className="bg-white/[0.04] backdrop-blur-md p-3 rounded-2xl border border-amber-500/20 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-amber-200 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>Earn &amp; Eat Rewards</span>
            </span>
            <span className="text-[10px] text-slate-400">Tap unlocked reward</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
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
                  className={`p-2 rounded-xl border text-center transition ${
                    isClaimed
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : unlocked
                      ? 'bg-amber-500/15 border-amber-400/50 hover:border-amber-300 text-white'
                      : 'bg-white/[0.02] border-white/10 text-slate-500 opacity-70'
                  }`}
                >
                  <div className="text-lg leading-none">{tier.icon}</div>
                  <div className="text-[10px] font-black leading-tight mt-1">{tier.title}</div>
                  <div className="text-[9px] font-bold text-amber-300 mt-0.5">
                    {isClaimed ? 'Claimed ✓' : `${tier.target} Coins`}
                  </div>
                </button>
              );
            })}
          </div>

          {claimedTier && (
            <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-center text-[11px] font-bold text-emerald-200 flex items-center justify-center gap-1.5">
              <Gift className="w-3.5 h-3.5 text-emerald-300" />
              <span>Code: <strong className="text-white">BAWARCHI-{claimedTier}</strong> (Show Waiter Venky!)</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // DEDICATED GAME SCREENS (1 SCREEN PER GAME)
  // ============================================================================
  return (
    <div className="space-y-3 pb-2">
      {/* Dedicated Game Top Navigation Bar */}
      <div className="bg-white/[0.05] backdrop-blur-md border border-amber-500/25 px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-2 shadow-lg">
        <button
          type="button"
          onClick={() => setActiveScreen('hub')}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Games</span>
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-base">{activeGameMeta?.icon}</span>
          <h3 className="font-black text-sm text-white truncate">{activeGameMeta?.title}</h3>
        </div>

        <div className="relative flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-black shrink-0">
          <Coins className="w-3.5 h-3.5 text-amber-300" />
          <span className="tabular-nums">{coins}</span>
          {coinPopup && (
            <span className="absolute -top-4 right-0 text-[11px] font-black text-emerald-300 animate-bounce drop-shadow">
              {coinPopup}
            </span>
          )}
        </div>
      </div>

      {/* GAME SCREEN 1: MEMORY PAIRS */}
      {activeScreen === 'memory' && (
        <div className="bg-white/[0.04] backdrop-blur-md p-4 rounded-2xl border border-orange-500/30 shadow-xl text-center space-y-4">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-300">
                Moves: <strong className="text-amber-300">{moves}</strong>
              </span>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                +10 / pair • +50 win
              </span>
            </div>
            <button
              onClick={initMemoryGame}
              className="flex items-center space-x-1 text-xs font-bold text-amber-200 bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-1.5 rounded-xl transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {gameWon ? (
            <div className="py-8 bg-gradient-to-br from-amber-500/15 to-emerald-500/15 border border-amber-400/40 rounded-2xl p-5 space-y-2.5">
              <span className="text-5xl block">🏆</span>
              <h4 className="text-lg font-black text-amber-300">Super Bawarchi Chef!</h4>
              <p className="text-xs text-slate-200">
                Matched all dishes in {moves} moves! You earned <strong className="text-amber-300">+50 Coins</strong>!
              </p>
              <button
                onClick={initMemoryGame}
                className="mt-2 py-2.5 px-6 rounded-xl font-black bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs shadow-md"
              >
                Play Again
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-3 max-w-[300px] mx-auto py-2">
              {cards.map((card, idx) => {
                const isFlipped = flipped.includes(idx) || matched.includes(idx);
                const isMatched = matched.includes(idx);

                return (
                  <button
                    key={card.id}
                    onClick={() => handleCardClick(idx)}
                    className={`h-16 rounded-xl text-2xl flex items-center justify-center transition-all duration-200 ${
                      isMatched
                        ? 'bg-emerald-500/20 border-2 border-emerald-400 scale-95 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                        : isFlipped
                        ? 'bg-amber-500/25 border-2 border-amber-300 scale-100 shadow-lg'
                        : 'bg-gradient-to-br from-orange-500/85 to-amber-600/85 hover:from-orange-400 hover:to-amber-500 border border-amber-300/60 text-white shadow-md hover:scale-105 active:scale-95'
                    }`}
                  >
                    {isFlipped ? (
                      card.emoji
                    ) : (
                      <span className="text-lg font-black text-amber-100 drop-shadow">?</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* GAME SCREEN 2: TIC-TAC-TOE */}
      {activeScreen === 'tictactoe' && (
        <div className="bg-white/[0.04] backdrop-blur-md p-4 rounded-2xl border border-purple-500/30 shadow-xl text-center space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200">You (🍛) vs Chef Bot (🤖)</span>
            <button
              onClick={resetTicTacToe}
              className="flex items-center space-x-1 text-xs font-bold text-amber-200 bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-1.5 rounded-xl transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {winner && (
            <div className="py-2 px-3 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 font-black text-xs">
              {winner === 'Tie'
                ? "It's a Delicious Tie!"
                : winner === '🍛'
                ? '🏆 You Won! +30 Foodie Coins!'
                : '🤖 Chef Bot won! Try again!'}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 max-w-[240px] mx-auto py-3">
            {board.map((cell, idx) => (
              <button
                key={idx}
                onClick={() => handleSquareClick(idx)}
                className="w-18 h-18 h-[72px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-purple-400/35 hover:border-amber-400 text-3xl font-bold flex items-center justify-center transition shadow-md"
              >
                {cell}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* GAME SCREEN 3: LUCKY SPIN WHEEL */}
      {activeScreen === 'spin' && (
        <div className="bg-white/[0.04] backdrop-blur-md p-5 rounded-2xl border border-pink-500/30 shadow-xl text-center space-y-5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Spin the Bawarchi Wheel</span>
            </span>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              Up to +50 Coins!
            </span>
          </div>

          <div className="relative w-52 h-52 mx-auto flex items-center justify-center">
            <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-amber-300 drop-shadow-md" />

            <div
              className="w-48 h-48 rounded-full border-4 border-amber-300/80 shadow-[0_0_30px_rgba(245,158,11,0.3)] relative overflow-hidden"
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
                    className="absolute inset-0 flex justify-center pt-3.5 pointer-events-none"
                    style={{ transform: `rotate(${angle}deg)` }}
                  >
                    <span className="text-[11px] font-black text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                      +{p.coins}
                    </span>
                  </div>
                );
              })}
              <div className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-slate-950 border-2 border-amber-300 flex items-center justify-center text-base shadow-inner">
                🎡
              </div>
            </div>
          </div>

          {spinResult && (
            <div className="py-2 px-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-black text-xs">
              🎉 You won {spinResult.label}!
            </div>
          )}

          <button
            type="button"
            onClick={handleSpin}
            disabled={isSpinning}
            className="w-full py-3 rounded-xl font-black text-xs bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white shadow-lg shadow-orange-500/25 transition disabled:opacity-60"
          >
            {isSpinning ? 'Spinning...' : '🎡 Spin to Earn Coins!'}
          </button>
        </div>
      )}

      {/* GAME SCREEN 4: INDIAN FOOD TRIVIA QUIZ */}
      {activeScreen === 'quiz' && (
        <div className="bg-white/[0.04] backdrop-blur-md p-4 rounded-2xl border border-emerald-500/30 shadow-xl space-y-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-emerald-400" />
              <span>Question {quizIndex + 1} of {TRIVIA_QUESTIONS.length}</span>
            </span>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              +20 Coins / right answer
            </span>
          </div>

          <p className="text-sm font-extrabold text-white leading-snug">{currentQ.q}</p>

          <div className="grid grid-cols-1 gap-2">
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
                  className={`w-full text-left px-3.5 py-3 rounded-xl border text-xs font-bold transition flex items-center justify-between ${btnStyle}`}
                >
                  <span>{opt}</span>
                  {selectedOption !== null && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                </button>
              );
            })}
          </div>

          {quizFeedback && (
            <div className="flex items-center justify-between pt-1">
              <span className={`text-xs font-black ${quizFeedback === 'correct' ? 'text-emerald-300' : 'text-rose-300'}`}>
                {quizFeedback === 'correct' ? '🎉 Correct! +20 Coins!' : 'Not quite — try the next one!'}
              </span>
              <button
                type="button"
                onClick={handleNextQuestion}
                className="px-4 py-2 rounded-xl text-xs font-black bg-gradient-to-r from-orange-500 to-amber-500 text-white"
              >
                Next Question →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

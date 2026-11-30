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
  Play,
  Layers,
  Grid3X3,
  Disc3,
  BrainCircuit,
  ChevronRight,
  Lock,
  Trophy,
  Gamepad2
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
    subtitle: 'Match signature dishes',
    badge: '+50 WIN',
    Icon: Layers,
    cardBg: 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950',
    subText: 'text-slate-900/80',
    iconBox: 'bg-slate-950 text-amber-400',
    badgeBg: 'bg-slate-950 text-amber-300 -rotate-3',
    tilt: '-rotate-[1.2deg] hover:rotate-0'
  },
  {
    id: 'tictactoe',
    title: 'Chef Tic-Tac',
    subtitle: 'Outsmart Chef Bot',
    badge: '+30 WIN',
    Icon: Grid3X3,
    cardBg: 'bg-amber-50 text-slate-950',
    subText: 'text-slate-600',
    iconBox: 'bg-slate-950 text-orange-400',
    badgeBg: 'bg-orange-500 text-white rotate-2',
    tilt: 'rotate-[1deg] hover:rotate-0'
  },
  {
    id: 'spin',
    title: 'Lucky Spin',
    subtitle: 'Spin for bonus coins',
    badge: 'UP TO +50',
    Icon: Disc3,
    cardBg: 'bg-gradient-to-r from-orange-500 to-amber-500 text-white',
    subText: 'text-amber-100',
    iconBox: 'bg-slate-950 text-amber-400',
    badgeBg: 'bg-slate-950 text-amber-300 -rotate-2',
    tilt: '-rotate-[1deg] hover:rotate-0'
  },
  {
    id: 'quiz',
    title: 'Foodie Quiz',
    subtitle: 'Culinary trivia challenge',
    badge: '+20 / Q',
    Icon: BrainCircuit,
    cardBg: 'bg-amber-50 text-slate-950',
    subText: 'text-slate-600',
    iconBox: 'bg-slate-950 text-amber-400',
    badgeBg: 'bg-slate-950 text-amber-300 rotate-3',
    tilt: 'rotate-[1.2deg] hover:rotate-0'
  }
];

export function KidsZone({ restaurantId, tableId }) {
  const [activeScreen, setActiveScreen] = useState('hub'); // 'hub' | 'memory' | 'tictactoe' | 'spin' | 'quiz'
  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const [coins, setCoins] = useState(() => parseInt(localStorage.getItem('bawarchi_foodie_coins') || '20', 10));
  const [coinPopup, setCoinPopup] = useState(null);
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

  const rewardGoal = coins < 50 ? 50 : coins < 100 ? 100 : 200;
  const allRewardsUnlocked = coins >= 200;
  const rewardProgress = Math.min(100, Math.round((coins / rewardGoal) * 100));
  const currentQ = TRIVIA_QUESTIONS[quizIndex];
  const activeGameMeta = GAME_CARDS.find((g) => g.id === activeScreen);

  // ============================================================================
  // SCREEN 1: PLAY, EARN & EAT GAME SELECTION & REWARDS HUB
  // ============================================================================
  if (activeScreen === 'hub') {
    return (
      <div className="space-y-4 pb-5 pt-1 animate-fadeIn">
        {/* Bold Editorial Header + Coin Pill */}
        <div className="flex items-start justify-between gap-3 px-1">
          <h3 className="text-2xl font-black leading-[1.08] tracking-tight text-white">
            What do<br />
            you want<br />
            to play <span className="text-amber-400 italic font-extrabold">today?</span>
          </h3>

          <div className="flex flex-col items-end gap-1.5 shrink-0 pt-1">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs font-black shadow-md shadow-orange-500/25">
              <Coins className="w-3.5 h-3.5" />
              <span className="tabular-nums">{coins}</span>
            </div>
            <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
              {allRewardsUnlocked ? 'All Unlocked!' : `${rewardGoal - coins} to next`}
            </span>
          </div>
        </div>

        {/* 4 Bold High-Contrast Stacked Game Cards */}
        <div className="space-y-3 px-0.5">
          {GAME_CARDS.map((game) => {
            const IconComp = game.Icon;
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => openGameScreen(game.id)}
                className={`w-full ${game.cardBg} ${game.tilt} rounded-3xl px-4 py-3.5 flex items-center justify-between gap-3 shadow-xl transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] text-left`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className={`w-11 h-11 rounded-full ${game.iconBox} flex items-center justify-center shrink-0 shadow-sm`}>
                    <IconComp className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-black text-base leading-tight tracking-tight truncate">
                      {game.title}
                    </h4>
                    <p className={`text-xs font-medium mt-0.5 truncate ${game.subText}`}>
                      {game.subtitle}
                    </p>
                  </div>
                </div>

                <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black tracking-wide shrink-0 shadow-sm ${game.badgeBg}`}>
                  {game.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* Compact Dining Rewards Strip */}
        <div className="bg-white/5 border border-white/10 p-3.5 rounded-2xl space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Dining Rewards</span>
            </span>
            <span className="text-[10px] font-semibold text-amber-300 tabular-nums">
              {allRewardsUnlocked ? `${coins} coins • Max Tier` : `${coins} / ${rewardGoal} coins`}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { target: 50, title: 'Chef High-Five', Icon: Award },
              { target: 100, title: 'Free Dessert', Icon: Gift },
              { target: 200, title: '10% Off Sweet', Icon: Sparkles }
            ].map((tier) => {
              const unlocked = coins >= tier.target;
              const isClaimed = claimedTier === tier.target;
              const TierIcon = tier.Icon;
              return (
                <button
                  key={tier.target}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => setClaimedTier(tier.target)}
                  className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between gap-1.5 ${
                    isClaimed
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : unlocked
                      ? 'bg-amber-500/15 border-amber-400/50 hover:bg-amber-500/25 text-white'
                      : 'bg-slate-900/70 border-white/10 text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <TierIcon className={`w-4 h-4 ${isClaimed ? 'text-emerald-400' : unlocked ? 'text-amber-400' : 'text-slate-600'}`} />
                    {!unlocked && <Lock className="w-3 h-3 text-slate-600" />}
                  </div>
                  <div>
                    <div className="text-[11px] font-bold leading-tight">{tier.title}</div>
                    <div className={`text-[9px] font-semibold mt-0.5 ${isClaimed ? 'text-emerald-300' : unlocked ? 'text-amber-300' : 'text-slate-500'}`}>
                      {isClaimed ? 'Claimed' : unlocked ? 'Tap to claim' : `${tier.target} coins`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {claimedTier && (
            <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-center text-[11px] font-semibold text-emerald-200 flex items-center justify-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Voucher <strong className="text-white font-bold">BAWARCHI-{claimedTier}</strong> — Show to waiter at Table {tableId || '1'}</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // DEDICATED GAME SCREENS (1 SCREEN PER GAME)
  // ============================================================================
  const ActiveGameIcon = activeGameMeta?.Icon || Gamepad2;
  return (
    <div className="space-y-3.5 pb-4 animate-fadeIn">
      {/* Dedicated Game Top Navigation Bar */}
      <div className="bg-slate-900/90 backdrop-blur-md border border-white/10 px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-2 shadow-lg">
        <button
          type="button"
          onClick={() => setActiveScreen('hub')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white transition"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-amber-400" />
          <span>Games</span>
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
            <ActiveGameIcon className="w-4 h-4" />
          </div>
          <h3 className="font-black text-sm text-white truncate">{activeGameMeta?.title}</h3>
        </div>

        <div className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-white text-xs font-black shrink-0 shadow-sm">
          <Coins className="w-3.5 h-3.5" />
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
        <div className="bg-slate-900/80 backdrop-blur-md p-4 rounded-3xl border border-white/10 shadow-xl text-center space-y-4">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-300">
                Moves: <strong className="text-amber-400">{moves}</strong>
              </span>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30">
                +10 / pair • +50 win
              </span>
            </div>
            <button
              onClick={initMemoryGame}
              className="flex items-center space-x-1 text-xs font-bold text-amber-200 bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-xl transition"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>Reset</span>
            </button>
          </div>

          {gameWon ? (
            <div className="py-8 bg-gradient-to-br from-amber-500/15 to-emerald-500/15 border border-amber-400/40 rounded-2xl p-5 space-y-2.5">
              <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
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
            <div className="grid grid-cols-4 gap-2.5 max-w-[300px] mx-auto py-2">
              {cards.map((card, idx) => {
                const isFlipped = flipped.includes(idx) || matched.includes(idx);
                const isMatched = matched.includes(idx);

                return (
                  <button
                    key={card.id}
                    onClick={() => handleCardClick(idx)}
                    className={`h-16 rounded-2xl text-2xl flex items-center justify-center transition-all duration-200 ${
                      isMatched
                        ? 'bg-emerald-500/20 border-2 border-emerald-400 scale-95 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                        : isFlipped
                        ? 'bg-amber-50 border-2 border-amber-400 scale-100 shadow-lg'
                        : 'bg-gradient-to-br from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 shadow-md hover:scale-105 active:scale-95'
                    }`}
                  >
                    {isFlipped ? (
                      card.emoji
                    ) : (
                      <span className="text-lg font-black text-slate-950/80">?</span>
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
        <div className="bg-slate-900/80 backdrop-blur-md p-4 rounded-3xl border border-white/10 shadow-xl text-center space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200">You (🍛) vs Chef Bot (🤖)</span>
            <button
              onClick={resetTicTacToe}
              className="flex items-center space-x-1 text-xs font-bold text-amber-200 bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-xl transition"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>Reset</span>
            </button>
          </div>

          {winner && (
            <div className="py-2.5 px-3 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 font-black text-xs">
              {winner === 'Tie'
                ? "It's a Delicious Tie!"
                : winner === '🍛'
                ? 'You Won! +30 Foodie Coins!'
                : 'Chef Bot won! Try again!'}
            </div>
          )}

          <div className="grid grid-cols-3 gap-3 max-w-[240px] mx-auto py-3">
            {board.map((cell, idx) => (
              <button
                key={idx}
                onClick={() => handleSquareClick(idx)}
                className={`h-[72px] rounded-2xl border text-3xl font-bold flex items-center justify-center transition shadow-md ${
                  cell
                    ? 'bg-amber-50 border-amber-400 text-slate-950'
                    : 'bg-slate-950/70 hover:bg-slate-950 border-white/15 hover:border-amber-400'
                }`}
              >
                {cell}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* GAME SCREEN 3: LUCKY SPIN WHEEL */}
      {activeScreen === 'spin' && (
        <div className="bg-slate-900/80 backdrop-blur-md p-5 rounded-3xl border border-white/10 shadow-xl text-center space-y-5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Spin the Bawarchi Wheel</span>
            </span>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30">
              Up to +50 Coins!
            </span>
          </div>

          <div className="relative w-52 h-52 mx-auto flex items-center justify-center">
            <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-amber-400 drop-shadow-md" />

            <div
              className="w-48 h-48 rounded-full border-4 border-amber-400/80 shadow-[0_0_30px_rgba(245,158,11,0.3)] relative overflow-hidden"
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
              <div className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-slate-950 border-2 border-amber-400 flex items-center justify-center text-amber-400 shadow-inner">
                <Disc3 className="w-5 h-5" />
              </div>
            </div>
          </div>

          {spinResult && (
            <div className="py-2 px-3 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 font-black text-xs">
              You won {spinResult.label}!
            </div>
          )}

          <button
            type="button"
            onClick={handleSpin}
            disabled={isSpinning}
            className="w-full py-3 rounded-2xl font-black text-xs bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white shadow-lg shadow-orange-500/25 transition disabled:opacity-60 flex items-center justify-center gap-1.5"
          >
            <Zap className="w-4 h-4" />
            <span>{isSpinning ? 'Spinning...' : 'Spin to Earn Coins!'}</span>
          </button>
        </div>
      )}

      {/* GAME SCREEN 4: INDIAN FOOD TRIVIA QUIZ */}
      {activeScreen === 'quiz' && (
        <div className="bg-slate-900/80 backdrop-blur-md p-4 rounded-3xl border border-white/10 shadow-xl space-y-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-amber-400" />
              <span>Question {quizIndex + 1} of {TRIVIA_QUESTIONS.length}</span>
            </span>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-400/30">
              +20 Coins / right answer
            </span>
          </div>

          <p className="text-sm font-extrabold text-white leading-snug">{currentQ.q}</p>

          <div className="grid grid-cols-1 gap-2">
            {currentQ.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrect = idx === currentQ.answer;
              let btnStyle = 'bg-slate-950/70 hover:bg-slate-950 border-white/10 hover:border-amber-400/50 text-slate-200';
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

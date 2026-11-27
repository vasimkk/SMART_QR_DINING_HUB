import React from 'react';
import { UserCheck, Globe } from 'lucide-react';

export function Navbar({
  restaurant,
  tableNumber,
  currentLanguage,
  onOpenLanguageModal,
  mode,
  setMode
}) {
  return (
    <header className="sticky top-0 z-40 bg-transparent px-4 pt-3.5 pb-1.5 shrink-0">
      <div className="flex items-center justify-between relative">

        {/* Left balance spacer */}
        <div className="w-16 flex items-center justify-start" />

        {/* Center: Restaurant Name & TABLE # directly on text (No card, no bg) */}
        <div className="flex-1 flex flex-col items-center justify-center text-center min-w-0">
          <h1 className="text-lg sm:text-xl font-black tracking-wide text-white truncate max-w-full drop-shadow-sm">
            {restaurant?.name || 'Bawarchi Indian Cuisine'}
          </h1>
          {tableNumber ? (
            <div className="flex items-center justify-center gap-2 mt-0.5">
              <span className="w-5 h-px bg-amber-400/50"></span>
              <span className="text-xs font-black text-amber-400 tracking-[0.25em] uppercase">
                TABLE #{tableNumber}
              </span>
              <span className="w-5 h-px bg-amber-400/50"></span>
            </div>
          ) : null}
        </div>

        {/* Right: Clean Glass Language Selector */}
        <div className="w-16 flex items-center justify-end">
          <button
            onClick={onOpenLanguageModal}
            className="flex items-center space-x-1.5 px-2.5 py-1 text-xs font-bold rounded-full bg-white/10 hover:bg-white/15 backdrop-blur-md text-slate-100 border border-white/15 transition active:scale-95"
            title="Change Language"
          >
            <Globe className="w-3.5 h-3.5 text-amber-300" />
            <span className="uppercase text-[10px] font-black tracking-wider text-amber-200">
              {currentLanguage?.language_code || 'EN'}
            </span>
          </button>

          {/* Only shown in Admin/Owner preview mode */}
          {mode === 'owner' && (
            <button
              onClick={() => setMode('customer')}
              className="ml-2 flex items-center space-x-1 px-2 py-1 text-xs font-bold rounded-lg bg-orange-600 text-white hover:bg-orange-700 transition"
            >
              <UserCheck className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

      </div>
    </header>
  );
}

export default Navbar;

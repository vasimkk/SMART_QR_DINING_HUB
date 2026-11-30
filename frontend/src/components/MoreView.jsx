import React, { useState } from 'react';
import { Star, MessageSquareHeart, ExternalLink, Check, Volume2, VolumeX } from 'lucide-react';
import { trackEvent } from '../services/api';

export function MoreView({ restaurant, tableId, ttsEnabled, onToggleTts }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmitReview = () => {
    trackEvent({
      restaurantId: restaurant?.id || 1,
      tableId,
      eventType: 'review_click',
      eventData: { rating, comment, target: 'Google Review / Feedback' }
    });
    setSubmitted(true);
    setTimeout(() => {
      if (restaurant?.settings?.review_url) {
        window.open(restaurant.settings.review_url, '_blank');
      }
      setComment('');
      setSubmitted(false);
    }, 1800);
  };

  return (
    <div className="space-y-4 py-2 pb-6 text-white animate-fadeIn">
      {/* Page Header */}
      <div className="px-1">
        <h2 className="text-base font-black text-amber-200 tracking-wide">More &amp; Feedback</h2>
        <p className="text-xs text-slate-400">Voice settings and your dining review</p>
      </div>

      {/* Waiter Voice Setting Card */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${ttsEnabled ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-400'}`}>
            {ttsEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Waiter Voice</h3>
            <p className="text-[11px] text-slate-400">Venky speaks responses aloud</p>
          </div>
        </div>

        <button
          onClick={onToggleTts}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
            ttsEnabled
              ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
              : 'bg-slate-800 text-slate-300 border border-white/10 hover:bg-slate-700'
          }`}
        >
          {ttsEnabled ? 'On' : 'Muted'}
        </button>
      </div>

      {/* Leave a Review Section */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400">
            <MessageSquareHeart className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Leave a Review</h3>
            <p className="text-[11px] text-slate-400">{restaurant?.name || 'Bawarchi Indian Cuisine'}</p>
          </div>
        </div>

        {submitted ? (
          <div className="py-6 text-center text-emerald-400 animate-fadeIn">
            <Check className="w-11 h-11 mx-auto mb-2 text-emerald-400" />
            <h4 className="font-bold text-sm text-white">Thank you for dining with us!</h4>
            <p className="text-xs text-slate-400 mt-1">Your feedback has been recorded.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-slate-300">
              How was your food and dining experience today? Your feedback helps us serve you better.
            </p>

            {/* Star Rating */}
            <div className="flex justify-center gap-2 py-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 transition hover:scale-110"
                >
                  <Star
                    className={`w-7 h-7 ${
                      star <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>

            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell us what you loved (optional)..."
              rows={3}
              className="w-full text-xs p-3 bg-slate-900/80 text-white placeholder-slate-500 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
            />

            <button
              onClick={handleSubmitReview}
              className="w-full py-3 px-4 rounded-xl font-bold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white shadow-md flex items-center justify-center gap-2 transition text-xs sm:text-sm"
            >
              <span>Submit &amp; Open Google Review</span>
              <ExternalLink className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default MoreView;

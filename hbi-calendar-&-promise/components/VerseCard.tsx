import React from 'react';
import { Verse } from '../types';
import { RefreshCw, BookOpen } from 'lucide-react';

interface VerseCardProps {
  verse: Verse;
  isLoading: boolean;
  onRefresh: () => void;
}

const VerseCard: React.FC<VerseCardProps> = ({ verse, isLoading, onRefresh }) => {
  return (
    <div className="mt-8 relative mx-4 mb-24 md:mb-8">
      {/* Decorative background element */}
      <div className="absolute inset-0 bg-tan transform rotate-1 rounded-2xl shadow-lg opacity-40"></div>
      
      <div className="relative bg-ivory border-2 border-darkbrown rounded-2xl p-6 shadow-retro flex flex-col items-center text-center overflow-hidden">
        {/* Geometric accent */}
        <div className="absolute top-0 left-0 w-16 h-16 border-t-4 border-l-4 border-maroon rounded-tl-2xl opacity-50"></div>
        <div className="absolute bottom-0 right-0 w-16 h-16 border-b-4 border-r-4 border-maroon rounded-br-2xl opacity-50"></div>

        <div className="bg-maroon/10 p-3 rounded-full mb-4">
          <BookOpen size={24} className="text-maroon" />
        </div>

        <h3 className="text-maroon font-bold text-sm tracking-widest uppercase mb-2">Promise of the Day</h3>
        
        <p className="font-serif text-lg md:text-xl text-darkbrown leading-relaxed italic mb-4 px-2">
          "{verse.text}"
        </p>
        
        <p className="text-maroon font-bold border-t border-maroon/20 pt-2 px-8">
          {verse.reference}
        </p>

        <button 
          onClick={onRefresh}
          disabled={isLoading}
          className="absolute top-4 right-4 p-2 text-darkbrown/50 hover:text-maroon transition-colors disabled:animate-spin"
          aria-label="Refresh Verse"
        >
          <RefreshCw size={18} />
        </button>
      </div>
    </div>
  );
};

export default VerseCard;
import React, { useState } from 'react';
import { CalendarEvent } from '../types';
import { Megaphone, X, ChevronDown, ChevronUp } from 'lucide-react';

interface AnnouncementBannerProps {
  announcement: CalendarEvent | null;
  onClose: () => void;
}

const AnnouncementBanner: React.FC<AnnouncementBannerProps> = ({ announcement, onClose }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!announcement) return null;

  return (
    <div className="mb-6 animate-in fade-in slide-in-from-top-4 duration-500">
      <div 
        onClick={() => setIsExpanded(!isExpanded)}
        className="bg-maroon border-2 border-darkbrown rounded-lg shadow-retro cursor-pointer overflow-hidden group"
      >
        {/* Ticker Header */}
        <div className="flex items-center justify-between p-3 text-ivory relative overflow-hidden">
            {/* Background pattern for texture */}
            <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#FDFBF7 1px, transparent 1px)', backgroundSize: '4px 4px' }}></div>
            
            <div className="flex items-center gap-3 relative z-10 w-full">
                <div className="bg-ivory text-maroon p-1.5 rounded-md shrink-0 animate-pulse">
                    <Megaphone size={18} />
                </div>
                
                <div className="flex-1 min-w-0 flex items-center gap-2">
                    <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider shrink-0 animate-pulse">
                        New Announcement
                    </span>
                    <p className="font-bold text-sm md:text-base truncate group-hover:underline decoration-tan underline-offset-4">
                        {announcement.title}
                    </p>
                </div>

                <div className="shrink-0 text-tan">
                    {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </div>
            </div>
        </div>

        {/* Expanded Content */}
        <div 
            className={`
                bg-ivory border-t-2 border-maroon/20 text-darkbrown transition-all duration-300 ease-in-out origin-top
                ${isExpanded ? 'max-h-96 opacity-100 p-4' : 'max-h-0 opacity-0 p-0 overflow-hidden'}
            `}
        >
            <div className="prose prose-sm max-w-none">
                <p className="whitespace-pre-wrap leading-relaxed font-serif text-sm md:text-base">
                    {announcement.description}
                </p>
            </div>
            
            <div className="mt-4 flex justify-between items-center pt-3 border-t border-darkbrown/10">
                <span className="text-xs font-bold text-maroon uppercase tracking-widest">
                    Posted by Admin
                </span>
                <button 
                    onClick={(e) => { e.stopPropagation(); onClose(); }}
                    className="text-xs text-darkbrown/50 hover:text-red-600 flex items-center gap-1 font-bold"
                >
                    <X size={14} /> Dismiss
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default AnnouncementBanner;
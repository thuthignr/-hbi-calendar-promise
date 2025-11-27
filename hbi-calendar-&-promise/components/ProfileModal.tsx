
import React from 'react';
import { User } from '../types';
import { MOCK_USERS } from '../constants';
import { X, Shield } from 'lucide-react';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onUpdateUser: (user: User) => void;
  onSwitchUser: (user: User) => void;
}

const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose, currentUser, onUpdateUser, onSwitchUser }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-darkbrown/60 backdrop-blur-sm">
      <div className="bg-ivory border-4 border-darkbrown rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="bg-darkbrown text-ivory p-4 flex justify-between items-center">
            <h3 className="text-xl font-bold font-serif">User Profile</h3>
            <button onClick={onClose} className="hover:text-maroon transition-colors"><X /></button>
        </div>
        <div className="p-6 space-y-6">
            <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-maroon text-ivory flex items-center justify-center text-2xl font-bold border-4 border-tan shadow-retro">
                    {currentUser.avatar}
                </div>
                <div>
                    <h4 className="text-xl font-bold text-darkbrown">{currentUser.name}</h4>
                    <span className="text-xs font-bold uppercase bg-tan/20 px-2 py-1 rounded text-darkbrown/60 flex items-center gap-1 w-fit mt-1 border border-tan/30">
                        <Shield size={10} /> {currentUser.role || 'User'}
                    </span>
                </div>
            </div>

            <div className="border-t-2 border-dashed border-darkbrown/10 pt-4">
                <h5 className="text-xs font-bold uppercase text-darkbrown/50 mb-3 tracking-widest">Switch User (Demo)</h5>
                <div className="space-y-2">
                    {MOCK_USERS.map(u => (
                        <button 
                            key={u.id}
                            onClick={() => { onSwitchUser(u); onClose(); }}
                            className={`w-full flex items-center justify-between p-3 rounded-xl transition-all border-2 ${currentUser.id === u.id ? 'bg-maroon text-ivory border-maroon shadow-retro' : 'bg-beige hover:bg-white text-darkbrown border-transparent hover:border-tan'}`}
                        >
                            <div className="flex items-center gap-3">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${currentUser.id === u.id ? 'bg-ivory text-maroon' : 'bg-darkbrown text-ivory'}`}>
                                    {u.avatar}
                                </div>
                                <span className="font-bold">{u.name}</span>
                            </div>
                            {currentUser.id === u.id && <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(74,222,128,0.8)]"></div>}
                        </button>
                    ))}
                </div>
            </div>
            
            <div className="text-center">
                <p className="text-[10px] text-darkbrown/40 uppercase tracking-widest font-bold">HBI Calendar v1.0</p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;

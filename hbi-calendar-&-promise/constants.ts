
import { HolidayData, User, Team } from './types';

// A subset of major Indian holidays for 2024-2025 demonstration
export const INDIAN_HOLIDAYS: HolidayData[] = [
  { dateStr: '2024-01-26', name: 'Republic Day' },
  { dateStr: '2024-03-25', name: 'Holi' },
  { dateStr: '2024-04-09', name: 'Ugadi' },
  { dateStr: '2024-04-14', name: 'Tamil New Year' },
  { dateStr: '2024-08-15', name: 'Independence Day' },
  { dateStr: '2024-10-02', name: 'Gandhi Jayanti' },
  { dateStr: '2024-10-31', name: 'Diwali' },
  { dateStr: '2024-12-25', name: 'Christmas' },
  { dateStr: '2025-01-01', name: 'New Year\'s Day' },
  { dateStr: '2025-01-14', name: 'Pongal' },
  { dateStr: '2025-01-26', name: 'Republic Day' },
];

export const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const INITIAL_VERSE = {
  text: "For I know the plans I have for you,” declares the Lord, “plans to prosper you and not to harm you, plans to give you hope and a future.",
  reference: "Jeremiah 29:11"
};

export const MOCK_USERS: User[] = [
  { 
    id: 'u1', 
    name: 'You (Admin)', 
    avatar: 'ME', 
    role: 'admin',
    soundSettings: { announcement: 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3' } 
  },
  { 
    id: 'u2', 
    name: 'Sarah J.', 
    avatar: 'SJ', 
    role: 'staff',
    soundSettings: {} 
  },
  { 
    id: 'u3', 
    name: 'David K.', 
    avatar: 'DK', 
    role: 'student',
    soundSettings: {} 
  },
  { 
    id: 'u4', 
    name: 'Dr. Rao', 
    avatar: 'DR', 
    role: 'staff',
    soundSettings: {} 
  },
];

export const MOCK_TEAMS: Team[] = [
  { id: 't1', name: 'Admin Team', members: ['u1', 'u2', 'u4'] },
  { id: 't2', name: 'Student Affairs', members: ['u1', 'u3'] },
];

export const PRIORITY_COLORS = {
  urgent: 'bg-red-100 text-red-800 border-red-300',
  important: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  low: 'bg-green-100 text-green-800 border-green-300',
  default: 'bg-gray-100 text-gray-800 border-gray-300',
  done: 'bg-slate-100 text-slate-500 border-slate-300'
};

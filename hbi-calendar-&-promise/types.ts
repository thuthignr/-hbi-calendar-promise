
export type Priority = 'urgent' | 'important' | 'low' | 'done';
export type Status = 'todo' | 'in-progress' | 'done';
export type EventType = 'task' | 'event' | 'meeting' | 'announcement' | 'holiday';

export interface SubTask {
  id: string;
  title: string;
  isCompleted: boolean;
}

export interface Comment {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  timestamp: number;
}

export interface TimeLog {
  start: number;
  end?: number; // If undefined, timer is currently running
}

export interface TaskHistory {
  timestamp: number;
  status: Status;
  note?: string; // Daily progress note
  changedBy?: string;
}

export interface User {
  id: string;
  name: string;
  avatar: string; // Initial or URL
  role?: 'admin' | 'staff' | 'student';
  soundSettings: {
    announcement?: string;
    notification?: string;
  };
}

export interface Team {
  id: string;
  name: string;
  members: string[]; // User IDs
}

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  date: Date; // Start date
  dueDate?: Date; // Due date
  time?: string;
  isHoliday?: boolean;
  
  // New Type Discrimination
  eventType?: EventType; 
  location?: string; // For Events
  agenda?: string;   // For Meetings
  reminder?: string; // For Meetings (e.g., '15m', '30m')

  // Legacy support & new fields
  isCompleted?: boolean; // Mapped to status === 'done'
  category?: 'work' | 'personal' | 'urgent'; // Legacy
  files?: string[]; 

  // New Features
  priority?: Priority;
  status?: Status;
  assigneeId?: string;
  teamId?: string;
  subtasks?: SubTask[];
  comments?: Comment[];
  timeLogs?: TimeLog[];
  history?: TaskHistory[]; // Daily progress tracking
  
  // For recurring events
  recurrence?: 'none' | 'daily' | 'weekly' | 'monthly';
  parentId?: string;
}

export interface Verse {
  text: string;
  reference: string;
}

export interface HolidayData {
  dateStr: string; // YYYY-MM-DD
  name: string;
}

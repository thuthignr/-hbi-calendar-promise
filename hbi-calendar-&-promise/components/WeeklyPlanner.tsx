import React, { useState, useMemo } from 'react';
import { 
  endOfWeek, 
  eachDayOfInterval, 
  format, 
  isSameDay, 
  addWeeks, 
  isToday,
  isWithinInterval,
  endOfDay
} from 'date-fns';
import { CalendarEvent, Priority, SubTask } from '../types';
import { PRIORITY_COLORS } from '../constants';
import { ChevronLeft, ChevronRight, CheckCircle2, Circle, GripVertical, AlertTriangle, Paperclip, X, Plus, Mic, Loader2, Users, List as ListIcon, Table2, PieChart, ChevronDown, ChevronUp, CheckSquare, Square, CalendarDays } from 'lucide-react';
import { processVoiceCommand } from '../services/geminiService';

// Helpers for missing date-fns members
const startOfWeek = (date: Date, options?: { weekStartsOn?: number }) => {
    const weekStartsOn = options?.weekStartsOn || 0;
    const newDate = new Date(date);
    const day = newDate.getDay();
    const diff = (day < weekStartsOn ? 7 : 0) + day - weekStartsOn;
    newDate.setDate(newDate.getDate() - diff);
    newDate.setHours(0, 0, 0, 0);
    return newDate;
};
const subWeeks = (date: Date, amount: number) => addWeeks(date, -amount);
const startOfDay = (d: Date) => {
    const newDate = new Date(d);
    newDate.setHours(0,0,0,0);
    return newDate;
};

interface WeeklyPlannerProps {
  events: CalendarEvent[];
  onUpdateEvent: (event: CalendarEvent) => void;
  onViewChange: (mode: 'month' | 'today' | 'weekly' | 'table' | 'reports') => void;
  onAddEvent: (date: Date) => void;
  onVoiceCommand: (cmd: any) => void;
}

const WeeklyPlanner: React.FC<WeeklyPlannerProps> = ({ events, onUpdateEvent, onViewChange, onAddEvent, onVoiceCommand }) => {
  const [currentWeekStart, setCurrentWeekStart] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [draggedEventId, setDraggedEventId] = useState<string | null>(null);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const weekDays = useMemo(() => {
    return eachDayOfInterval({
      start: currentWeekStart,
      end: endOfWeek(currentWeekStart, { weekStartsOn: 1 })
    });
  }, [currentWeekStart]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    weekDays.forEach(day => {
      const dayEvents = events.filter(e => {
          if (e.isHoliday) return isSameDay(e.date, day);
          const start = startOfDay(e.date);
          const end = e.dueDate ? startOfDay(e.dueDate) : start;
          const current = startOfDay(day);
          if (start <= end) {
              return isWithinInterval(current, { start, end });
          }
          return isSameDay(start, current);
      });
      map.set(day.toISOString(), dayEvents);
    });
    return map;
  }, [events, weekDays]);

  const weekEvents = Array.from(eventsByDay.values()).flat().reduce((unique, item) => {
      return unique.some(u => u.id === item.id) ? unique : [...unique, item];
  }, [] as CalendarEvent[]).filter(e => !e.isHoliday);
  
  const completedCount = weekEvents.filter(e => e.isCompleted || e.status === 'done').length;
  const totalCount = weekEvents.length;
  const progressPercentage = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  const handleDragStart = (e: React.DragEvent, eventId: string) => {
    setDraggedEventId(eventId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, targetDate: Date) => {
    e.preventDefault();
    if (draggedEventId) {
      const event = events.find(ev => ev.id === draggedEventId);
      if (event && !isSameDay(event.date, targetDate)) {
        onUpdateEvent({ ...event, date: targetDate });
      }
      setDraggedEventId(null);
    }
  };

  const toggleComplete = (event: CalendarEvent) => {
    const isDone = !event.isCompleted && event.status !== 'done';
    const newHistory = [
        ...(event.history || []), 
        { 
            timestamp: Date.now(), 
            status: isDone ? 'done' : 'in-progress' as any, 
            note: isDone ? 'Marked complete' : 'Reopened task'
        }
    ];

    onUpdateEvent({ 
        ...event, 
        isCompleted: isDone,
        status: isDone ? 'done' : 'in-progress',
        history: newHistory
    });
  };

  const toggleSubtask = (event: CalendarEvent, subtaskId: string) => {
    if (!event.subtasks) return;
    const updatedSubtasks = event.subtasks.map(st => 
        st.id === subtaskId ? { ...st, isCompleted: !st.isCompleted } : st
    );
    onUpdateEvent({ ...event, subtasks: updatedSubtasks });
  };

  const getPriorityColor = (priority?: Priority, isCompleted?: boolean, status?: string) => {
    if (isCompleted || status === 'done' || priority === 'done') {
        return PRIORITY_COLORS.done;
    }
    return PRIORITY_COLORS[priority || 'low'] || PRIORITY_COLORS.low;
  };

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice recognition is not supported in this browser.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = async (event: any) => {
      const text = event.results[0][0].transcript;
      setIsProcessing(true);
      const result = await processVoiceCommand(text);
      setIsProcessing(false);
      if (result.intent !== 'UNKNOWN') {
        onVoiceCommand(result);
      } else {
        alert(`Could not understand: "${text}"`);
      }
    };
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  return (
    <div className="fixed inset-0 z-50 bg-ivory flex flex-col overflow-hidden">
      {/* Header */}
      <div className="bg-darkbrown text-ivory p-4 shadow-md flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
            <button onClick={() => onViewChange('month')} className="p-2 hover:bg-maroon/50 rounded-full transition-colors">
                <X size={24} />
            </button>
            <div className="hidden sm:block">
                <h2 className="text-xl font-bold font-serif">Weekly Planner</h2>
                <p className="text-xs opacity-70 uppercase tracking-widest">
                    {format(currentWeekStart, 'MMM d')} - {format(endOfWeek(currentWeekStart, { weekStartsOn: 1 }), 'MMM d, yyyy')}
                </p>
            </div>
            {/* Quick Nav Menu - UPDATED LABELS */}
            <div className="flex items-center gap-2 ml-4">
                 <button onClick={() => onViewChange('today')} className="hidden md:flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold uppercase transition-colors">
                    <ListIcon size={14} /> Today
                 </button>
                 <button onClick={() => onViewChange('table')} className="hidden md:flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold uppercase transition-colors">
                    <Table2 size={14} /> Task
                 </button>
                 <button onClick={() => onViewChange('reports')} className="hidden md:flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold uppercase transition-colors">
                    <PieChart size={14} /> Report
                 </button>
            </div>
        </div>

        <div className="flex items-center gap-4">
            <button 
                onClick={isListening ? () => {} : startListening}
                className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold text-sm transition-all
                  ${isListening ? 'bg-red-600 animate-pulse text-white' : 'bg-beige text-darkbrown hover:bg-ivory'}
                `}
                disabled={isProcessing}
            >
                {isProcessing ? <Loader2 size={16} className="animate-spin" /> : <Mic size={16} />}
                <span className="hidden md:inline">{isListening ? 'Listening...' : 'Voice Assistant'}</span>
            </button>

            <div className="hidden lg:flex flex-col items-end mr-4">
                <span className="text-xs font-bold uppercase tracking-wider text-tan">Weekly Progress</span>
                <div className="flex items-center gap-2">
                    <div className="w-32 h-3 bg-black/30 rounded-full overflow-hidden">
                        <div 
                            className="h-full bg-tan transition-all duration-500 ease-out" 
                            style={{ width: `${progressPercentage}%` }}
                        ></div>
                    </div>
                    <span className="font-bold text-sm">{completedCount}/{totalCount}</span>
                </div>
            </div>

            <div className="flex gap-2 bg-black/20 p-1 rounded-lg">
                <button onClick={() => setCurrentWeekStart(subWeeks(currentWeekStart, 1))} className="p-1 hover:text-tan transition-colors">
                    <ChevronLeft />
                </button>
                <button onClick={() => setCurrentWeekStart(addWeeks(currentWeekStart, 1))} className="p-1 hover:text-tan transition-colors">
                    <ChevronRight />
                </button>
            </div>
        </div>
      </div>

      {/* Board Area */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden bg-beige/30 p-4">
         <div className="grid grid-cols-1 md:grid-cols-7 gap-4 h-full min-w-[800px] md:min-w-0">
            {weekDays.map((day) => {
                const dayEvents = eventsByDay.get(day.toISOString()) || [];
                const isTodayDate = isToday(day);
                const totalTasks = dayEvents.filter(e => !e.isHoliday).length;
                const completedTasks = dayEvents.filter(e => e.isCompleted || e.status === 'done').length;
                const dayProgress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

                return (
                    <div 
                        key={day.toISOString()}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, day)}
                        className={`
                            flex flex-col h-full rounded-xl border-2 transition-colors relative group/col
                            ${isTodayDate ? 'bg-white border-maroon shadow-retro' : 'bg-ivory/60 border-darkbrown/20'}
                        `}
                    >
                        <div className={`p-3 border-b-2 ${isTodayDate ? 'border-maroon bg-maroon/5' : 'border-darkbrown/10'}`}>
                            <div className="flex justify-between items-center mb-1">
                                <span className={`text-sm font-bold uppercase ${isTodayDate ? 'text-maroon' : 'text-darkbrown/60'}`}>
                                    {format(day, 'EEE')}
                                </span>
                                {totalTasks > 0 && (
                                    <span className="text-[10px] font-bold text-darkbrown/40">{completedTasks}/{totalTasks}</span>
                                )}
                            </div>
                            <div className="flex justify-between items-end">
                                <span className={`text-2xl font-serif font-bold ${isTodayDate ? 'text-maroon' : 'text-darkbrown'}`}>
                                    {format(day, 'd')}
                                </span>
                                {totalTasks > 0 && (
                                    <div className="w-10 h-1 bg-gray-200 rounded-full overflow-hidden mb-1">
                                        <div className="h-full bg-green-600" style={{width: `${dayProgress}%`}}></div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <button 
                            onClick={() => onAddEvent(day)}
                            className="absolute top-3 right-3 p-1 rounded-full bg-darkbrown/10 hover:bg-maroon hover:text-ivory text-darkbrown transition-all opacity-0 group-hover/col:opacity-100 z-10"
                            title="Add Task"
                        >
                            <Plus size={16} />
                        </button>

                        <div className="flex-1 p-2 overflow-y-auto space-y-2">
                            {dayEvents.map((event) => {
                                const isExpanded = expandedTaskId === event.id;
                                const hasSubtasks = event.subtasks && event.subtasks.length > 0;
                                const isDone = event.isCompleted || event.status === 'done';
                                const isMultiDay = event.dueDate && !isSameDay(event.date, event.dueDate);
                                
                                return (
                                <div 
                                    key={event.id}
                                    draggable={!event.isHoliday}
                                    onDragStart={(e) => handleDragStart(e, event.id)}
                                    className={`
                                        relative p-3 rounded-lg border-l-4 shadow-sm hover:shadow-md transition-all group cursor-grab active:cursor-grabbing bg-white
                                        ${getPriorityColor(event.priority, event.isCompleted, event.status)}
                                        ${isDone ? 'opacity-70 grayscale-[0.3]' : ''}
                                        ${event.isHoliday ? 'border-maroon bg-maroon/10 cursor-default' : ''}
                                    `}
                                >
                                    {!event.isHoliday && (
                                        <div className="absolute right-2 top-2 text-darkbrown/20 group-hover:text-darkbrown/60">
                                            <GripVertical size={14} />
                                        </div>
                                    )}

                                    {event.priority === 'urgent' && !isDone && !event.isHoliday && (
                                        <div className="absolute -right-1 -top-1">
                                             <span className="flex h-3 w-3">
                                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                                              </span>
                                        </div>
                                    )}

                                    <div onClick={() => !event.isHoliday && setExpandedTaskId(isExpanded ? null : event.id)} className="cursor-pointer">
                                        <h4 className={`font-bold text-sm pr-4 ${isDone ? 'line-through text-slate-500' : ''}`}>
                                            {event.title}
                                        </h4>
                                        
                                        <div className="flex flex-wrap gap-1 mt-1 mb-2">
                                            {event.time && (
                                                <span className="text-xs opacity-70 flex items-center gap-1"><Circle size={8} />{event.time}</span>
                                            )}
                                            {isMultiDay && (
                                                <span className="text-[10px] bg-darkbrown/10 px-1.5 rounded flex items-center gap-1 font-bold">
                                                    <CalendarDays size={10} />
                                                    {format(event.dueDate!, 'MMM d')}
                                                </span>
                                            )}
                                        </div>
                                        
                                        {hasSubtasks && !isExpanded && (
                                            <div className="flex items-center gap-1 text-[10px] text-darkbrown/50 font-bold bg-black/5 rounded px-2 py-0.5 w-fit mt-1">
                                                <ListIcon size={10} />
                                                <span>{event.subtasks!.filter(s => s.isCompleted).length}/{event.subtasks!.length}</span>
                                                <ChevronDown size={10} />
                                            </div>
                                        )}
                                    </div>

                                    {!event.isHoliday && (
                                        <>
                                        {isExpanded && hasSubtasks && (
                                            <div className="mt-3 pl-1 border-l-2 border-darkbrown/10 space-y-1 animate-in slide-in-from-top-2 duration-200">
                                                {event.subtasks!.map(st => (
                                                    <div key={st.id} className="flex items-start gap-2 text-xs group/st cursor-pointer" onClick={(e) => { e.stopPropagation(); toggleSubtask(event, st.id); }}>
                                                        <span className={st.isCompleted ? 'text-green-600' : 'text-darkbrown/40 group-hover/st:text-darkbrown'}>
                                                            {st.isCompleted ? <CheckSquare size={12} /> : <Square size={12} />}
                                                        </span>
                                                        <span className={`flex-1 ${st.isCompleted ? 'line-through opacity-50' : ''}`}>{st.title}</span>
                                                    </div>
                                                ))}
                                                <div className="pt-1 flex justify-center">
                                                    <button onClick={() => setExpandedTaskId(null)} className="text-[10px] text-darkbrown/40 hover:text-darkbrown"><ChevronUp size={12}/></button>
                                                </div>
                                            </div>
                                        )}

                                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-black/5">
                                            <button 
                                                onClick={() => toggleComplete(event)}
                                                className={`text-xs flex items-center gap-1 font-bold transition-colors ${isDone ? 'text-slate-600' : 'text-darkbrown/50 hover:text-darkbrown'}`}
                                            >
                                                {isDone ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                                                {isDone ? 'Done' : 'Mark'}
                                            </button>

                                            <div className="flex gap-2">
                                                {event.teamId && <Users size={12} className="text-maroon" />}
                                                {event.priority === 'urgent' && <AlertTriangle size={12} className="text-red-600" />}
                                            </div>
                                        </div>
                                        </>
                                    )}

                                    {event.files && event.files.length > 0 && (
                                        <div className="mt-2 flex items-center gap-1 text-[10px] text-blue-800 bg-blue-50 p-1 rounded px-2 w-fit">
                                            <Paperclip size={10} />
                                            <span className="truncate max-w-[100px]">{event.files[0]}</span>
                                        </div>
                                    )}
                                </div>
                                );
                            })}
                            
                            {dayEvents.length === 0 && (
                                <div className="h-24 flex flex-col items-center justify-center text-darkbrown/20 border-2 border-dashed border-darkbrown/10 rounded-lg group/empty hover:border-maroon/30 hover:bg-white/50 transition-all">
                                    <span className="text-xs font-bold uppercase tracking-widest mb-2 group-hover/empty:text-maroon">Empty</span>
                                    <button 
                                        onClick={() => onAddEvent(day)}
                                        className="bg-beige text-darkbrown p-2 rounded-full hover:bg-maroon hover:text-ivory transition-colors shadow-sm"
                                    >
                                        <Plus size={16} />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
         </div>
      </div>
      
      <div className="bg-ivory border-t border-darkbrown/10 p-2 text-center text-xs text-darkbrown/60 italic">
        <span className="font-bold text-maroon">Tip:</span> Drag tasks to reschedule. Click to expand sub-tasks.
      </div>
    </div>
  );
};
export default WeeklyPlanner;
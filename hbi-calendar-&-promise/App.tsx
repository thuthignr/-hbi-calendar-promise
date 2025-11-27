import React, { useState, useEffect, useMemo } from 'react';
import { 
  format, 
  addMonths, 
  endOfMonth, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  isToday,
  isBefore,
  addDays,
  addWeeks,
  isAfter
} from 'date-fns';
import { ChevronLeft, ChevronRight, Plus, Search, Calendar as CalendarIcon, List as ListIcon, Menu, Bell, Clock, LayoutGrid, Table2, PieChart, MapPin, FileText, Megaphone, User as UserIcon, Mail, CheckSquare, Trello, Video, ListTodo } from 'lucide-react';

import { CalendarEvent, Verse, HolidayData, User, Team, EventType } from './types';
import { INDIAN_HOLIDAYS, DAYS_OF_WEEK, INITIAL_VERSE, MOCK_USERS, MOCK_TEAMS } from './constants';
import { fetchVerseOfTheDay } from './services/geminiService';

import EventModal from './components/EventModal';
import ProfileModal from './components/ProfileModal';
import AnnouncementBanner from './components/AnnouncementBanner';
import VerseCard from './components/VerseCard';
import WeeklyPlanner from './components/WeeklyPlanner';
import TaskTableView from './components/TaskTableView';
import ReportsView from './components/ReportsView';
import VoiceAssistant from './components/VoiceAssistant';
import ParticleSphere from './components/ParticleSphere';

// Helper functions for missing date-fns members
const subMonths = (date: Date, amount: number) => addMonths(date, -amount);

const startOfMonth = (date: Date) => {
    const d = new Date(date);
    d.setDate(1);
    d.setHours(0,0,0,0);
    return d;
};

const startOfWeek = (date: Date) => { 
   // Default to Sunday start
   const d = new Date(date);
   const day = d.getDay();
   const diff = d.getDate() - day; 
   d.setDate(diff);
   d.setHours(0,0,0,0);
   return d;
};

const startOfDay = (d: Date) => {
    const newDate = new Date(d);
    newDate.setHours(0,0,0,0);
    return newDate;
};

const parseISO = (str: string) => {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
};

const App: React.FC = () => {
  // --- State ---
  const [currentUser, setCurrentUser] = useState<User>(MOCK_USERS[0]); 
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [teams, setTeams] = useState<Team[]>(MOCK_TEAMS);
  const [verse, setVerse] = useState<Verse>(INITIAL_VERSE);
  
  // Modal State
  const [isEventModalOpen, setIsEventModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [modalInitialType, setModalInitialType] = useState<EventType>('task');

  const [loadingVerse, setLoadingVerse] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'month' | 'today' | 'weekly' | 'table' | 'reports'>('month');

  // --- Initial Data Load ---
  useEffect(() => {
    const storedEvents = localStorage.getItem('hbi_events');
    let parsedEvents: CalendarEvent[] = [];
    
    if (storedEvents) {
      try {
        const raw = JSON.parse(storedEvents);
        parsedEvents = raw.map((e: any) => ({ ...e, date: new Date(e.date), dueDate: e.dueDate ? new Date(e.dueDate) : undefined }));
      } catch (e) {
        console.error("Failed to parse events", e);
      }
    }

    const today = startOfDay(new Date());
    let hasUpdates = false;
    const processedEvents = parsedEvents.map(ev => {
      const isDone = ev.status === 'done' || ev.isCompleted;
      if (ev.eventType === 'task' && !ev.isHoliday && !isDone && isBefore(ev.date, today)) {
        hasUpdates = true;
        return { ...ev, date: today, priority: 'urgent' as const, title: ev.title.startsWith('↪ ') ? ev.title : `↪ ${ev.title}` };
      }
      return ev;
    });

    const holidayEvents: CalendarEvent[] = INDIAN_HOLIDAYS.map((h: HolidayData) => ({
      id: `holiday-${h.dateStr}`,
      title: h.name,
      description: 'Public Holiday',
      date: parseISO(h.dateStr),
      isHoliday: true,
      time: 'All Day',
      eventType: 'holiday'
    }));

    const merged = [...holidayEvents];
    processedEvents.forEach(pe => {
      if (!merged.find(m => m.id === pe.id)) {
        merged.push(pe);
      }
    });

    setEvents(merged);
    if(hasUpdates) {
        localStorage.setItem('hbi_events', JSON.stringify(processedEvents));
    }
    refreshVerse();
  }, []);

  const refreshVerse = async () => {
    setLoadingVerse(true);
    const newVerse = await fetchVerseOfTheDay();
    setVerse(newVerse);
    setLoadingVerse(false);
  };

  const playSound = (type: 'announcement' | 'notification') => {
    const url = currentUser.soundSettings[type];
    if (url) {
        const audio = new Audio(url);
        audio.play().catch(e => console.warn("Audio play failed (user interaction needed)", e));
    }
  };

  const saveEvent = (newEventData: Omit<CalendarEvent, 'id'> | CalendarEvent) => {
    // Check if new announcement
    if (newEventData.eventType === 'announcement' && !('id' in newEventData)) {
        playSound('announcement');
    }

    // Handle Recurrence Generation for New Events
    let eventsToSave: CalendarEvent[] = [];

    if (!('id' in newEventData) && newEventData.recurrence && newEventData.recurrence !== 'none') {
        const baseDate = newEventData.date;
        const occurrences = 10; // Limit for demo
        const parentId = Date.now().toString();

        for (let i = 0; i < occurrences; i++) {
            let nextDate = new Date(baseDate);
            if (newEventData.recurrence === 'daily') nextDate = addDays(baseDate, i);
            if (newEventData.recurrence === 'weekly') nextDate = addWeeks(baseDate, i);
            if (newEventData.recurrence === 'monthly') nextDate = addMonths(baseDate, i);

            eventsToSave.push({
                ...newEventData,
                id: `${parentId}-${i}`,
                date: nextDate,
                parentId
            } as CalendarEvent);
        }
        alert(`Generated ${occurrences} recurring events.`);
    } else {
        if ('id' in newEventData) {
            updateEvent(newEventData as CalendarEvent);
            return;
        } else {
            eventsToSave.push({ ...newEventData, id: Date.now().toString() } as CalendarEvent);
        }
    }
    
    const updatedEvents = [...events, ...eventsToSave];
    setEvents(updatedEvents);
    localStorage.setItem('hbi_events', JSON.stringify(updatedEvents));
  };

  const updateEvent = (updatedEvent: CalendarEvent) => {
    const newEvents = events.map(e => e.id === updatedEvent.id ? updatedEvent : e);
    setEvents(newEvents);
    localStorage.setItem('hbi_events', JSON.stringify(newEvents.filter(e => !e.isHoliday)));
  };

  const deleteEvent = (id: string) => {
      if(id.startsWith('holiday-')) return;
      const updatedEvents = events.filter(e => e.id !== id);
      setEvents(updatedEvents);
      localStorage.setItem('hbi_events', JSON.stringify(updatedEvents));
  }

  const handleCreateTeam = (newTeam: Team) => {
    setTeams([...teams, newTeam]);
    alert(`Team "${newTeam.name}" created successfully!`);
  };

  const handleEditClick = (event: CalendarEvent) => {
    if (event.isHoliday) return;
    setEditingEvent(event);
    setModalInitialType(event.eventType || 'task');
    setIsEventModalOpen(true);
  };

  const handleOpenModal = (type: EventType, date?: Date) => {
    setSelectedDate(date || selectedDate);
    setEditingEvent(null);
    setModalInitialType(type);
    setIsEventModalOpen(true);
  };

  const handleVoiceCommand = (cmd: any) => {
    if (cmd.intent === 'ADD_TASK') {
        const date = cmd.date ? parseISO(cmd.date) : new Date();
        const newEvent: CalendarEvent = {
            id: Date.now().toString(),
            title: cmd.title || 'New Voice Task',
            date: date,
            priority: (cmd.priority as any) || 'low',
            status: 'todo',
            assigneeId: currentUser.id,
            time: cmd.time || '09:00',
            eventType: 'task'
        };
        const updated = [...events, newEvent];
        setEvents(updated);
        localStorage.setItem('hbi_events', JSON.stringify(updated));
        alert("Task added via voice!");
    } else if (cmd.intent === 'CHECK_SCHEDULE') {
        if (cmd.date) {
            const d = parseISO(cmd.date);
            setSelectedDate(d);
            setCurrentDate(d);
            setViewMode('today');
        }
    }
  };

  const activeAnnouncement = useMemo(() => {
    // Get latest announcement
    return events
        .filter(e => e.eventType === 'announcement')
        .sort((a,b) => b.date.getTime() - a.date.getTime())[0] || null;
  }, [events]);

  const filteredEvents = useMemo(() => {
    if (!searchQuery) return events;
    const lowerQ = searchQuery.toLowerCase();
    return events.filter(e => 
      e.title.toLowerCase().includes(lowerQ) || 
      e.description?.toLowerCase().includes(lowerQ)
    );
  }, [events, searchQuery]);

  const selectedDateEvents = useMemo(() => {
    return filteredEvents.filter(e => isSameDay(e.date, selectedDate) && e.eventType !== 'announcement');
  }, [filteredEvents, selectedDate]);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);
  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  const renderHeader = () => {
    const dateFormat = "MMMM yyyy";
    return (
      <div className="flex items-center justify-between mb-6 px-2">
        <button onClick={() => setCurrentDate(subMonths(currentDate, 1))} className="p-2 bg-beige rounded-full border-2 border-darkbrown hover:bg-tan transition-colors shadow-retro-hover active:translate-y-1 active:shadow-none"><ChevronLeft className="text-darkbrown" /></button>
        <div className="text-center">
            <h2 className="text-2xl font-bold text-darkbrown font-serif">{format(currentDate, dateFormat)}</h2>
            <div className="h-1 w-16 bg-maroon mx-auto mt-1 rounded-full"></div>
        </div>
        <button onClick={() => setCurrentDate(addMonths(currentDate, 1))} className="p-2 bg-beige rounded-full border-2 border-darkbrown hover:bg-tan transition-colors shadow-retro-hover active:translate-y-1 active:shadow-none"><ChevronRight className="text-darkbrown" /></button>
      </div>
    );
  };

  const renderDays = () => (
    <div className="grid grid-cols-7 mb-2 text-center">
      {DAYS_OF_WEEK.map(day => <div key={day} className="text-maroon font-bold text-sm uppercase tracking-wider py-2">{day}</div>)}
    </div>
  );

  const renderCells = () => (
    <div className="grid grid-cols-7 gap-2 lg:gap-4 mb-4">
      {calendarDays.map((day) => {
        const isSelected = isSameDay(day, selectedDate);
        const isTodayDate = isToday(day);
        const isCurrentMonth = isSameMonth(day, monthStart);
        const dayEvents = events.filter(e => isSameDay(e.date, day) && e.eventType !== 'announcement');
        const hasHoliday = dayEvents.some(e => e.eventType === 'holiday');
        const hasRegularEvent = dayEvents.some(e => e.eventType !== 'holiday');
        const hasUrgent = dayEvents.some(e => e.priority === 'urgent');

        return (
          <div 
            key={day.toISOString()} 
            className={`relative aspect-square flex flex-col items-center justify-center cursor-pointer transition-all duration-200 group ${!isCurrentMonth ? 'opacity-30' : ''}`}
            onClick={() => { setSelectedDate(day); if(!isSameMonth(day, currentDate)) setCurrentDate(day); }}
          >
            <div className={`w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-full border-2 font-serif text-sm md:text-lg font-bold transition-all relative ${isSelected ? 'bg-maroon border-maroon text-ivory shadow-lg scale-110' : isTodayDate ? 'bg-tan border-darkbrown text-darkbrown ring-2 ring-maroon ring-offset-2 ring-offset-ivory' : 'bg-beige border-transparent text-darkbrown group-hover:border-tan'}`}>
              {format(day, 'd')}
              {hasUrgent && !isSelected && <div className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full animate-pulse" />}
            </div>
            <div className="flex gap-1 mt-1">
              {hasHoliday && <div className="w-1.5 h-1.5 rounded-full bg-maroon" />}
              {hasRegularEvent && <div className="w-1.5 h-1.5 rounded-full bg-darkbrown" />}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-ivory text-darkbrown pb-20 md:pb-0 font-sans relative">
      <div className="fixed inset-0 pointer-events-none opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#4A3B32 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>

      <header className="sticky top-0 z-40 bg-ivory/90 backdrop-blur-md border-b-4 border-darkbrown shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
                <ParticleSphere />
                <div className="bg-maroon text-ivory p-2 rounded-lg font-bold font-serif text-xl border-2 border-darkbrown">HBI</div>
                <div className="hidden sm:block">
                    <h1 className="text-lg font-bold font-serif leading-tight text-darkbrown">Hindustan Bible Institute</h1>
                    <p className="text-xs text-maroon font-bold uppercase tracking-widest">Calendar</p>
                </div>
            </div>
            
            <div className="flex items-center gap-2">
                <div onClick={() => setIsProfileModalOpen(true)} className="flex items-center gap-2 bg-beige px-3 py-1 rounded-full border border-darkbrown/20 mr-2 cursor-pointer hover:bg-tan/30 transition-colors">
                    <div className="w-6 h-6 rounded-full bg-darkbrown text-ivory flex items-center justify-center text-[10px] font-bold">{currentUser.avatar}</div>
                    <span className="text-xs font-bold hidden md:block">{currentUser.name}</span>
                </div>
                <button className="p-2 hover:bg-beige rounded-full transition-colors relative">
                    <Bell size={24} />
                    {activeAnnouncement && <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>}
                </button>
            </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 md:p-6 relative z-10">
        
        <div className="relative mb-6">
            <input type="text" placeholder="Search events..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-3 bg-white border-2 border-darkbrown rounded-xl focus:border-maroon focus:outline-none shadow-retro-hover transition-all placeholder:text-darkbrown/40" />
            <Search className="absolute left-3 top-3.5 text-darkbrown/50" size={20} />
        </div>

        {/* Announcement Section */}
        {activeAnnouncement && (
            <div className="mb-6 animate-in fade-in slide-in-from-top-4 duration-500">
                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-darkbrown/10">
                    <Megaphone className="text-maroon" size={20} />
                    <h3 className="text-lg font-bold font-serif text-darkbrown">Announcements</h3>
                </div>
                <AnnouncementBanner announcement={activeAnnouncement} onClose={() => { /* Could implement hide logic */ }} />
            </div>
        )}

        <div className="flex overflow-x-auto mb-6 bg-beige p-1 rounded-xl border-2 border-darkbrown w-full md:w-fit mx-auto scrollbar-hide">
            {[{ id: 'month', label: 'Month', icon: CalendarIcon }, { id: 'today', label: 'Today', icon: ListIcon }, { id: 'weekly', label: 'Planner', icon: LayoutGrid }, { id: 'table', label: 'Tasks', icon: Table2 }, { id: 'reports', label: 'Reports', icon: PieChart }].map((v) => (
                <button key={v.id} onClick={() => { setViewMode(v.id as any); if (v.id === 'today') { setSelectedDate(new Date()); setCurrentDate(new Date()); } }} className={`px-4 py-1.5 rounded-lg flex items-center gap-2 font-bold transition-all whitespace-nowrap ${viewMode === v.id ? 'bg-maroon text-ivory shadow-sm' : 'text-darkbrown hover:bg-tan/50'}`}>
                    <v.icon size={16} /> {v.label}
                </button>
            ))}
        </div>

        {viewMode === 'month' && (
            <div className="bg-white rounded-3xl p-4 md:p-6 border-2 border-darkbrown shadow-retro mb-8 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-20 h-20 bg-tan/20 rounded-br-full -translate-x-10 -translate-y-10"></div>
                <div className="absolute bottom-0 right-0 w-20 h-20 bg-maroon/10 rounded-tl-full translate-x-10 translate-y-10"></div>
                {renderHeader()} {renderDays()} {renderCells()}
            </div>
        )}

        {viewMode === 'table' && <TaskTableView events={events} onUpdateEvent={updateEvent} />}
        {viewMode === 'reports' && <ReportsView events={events} />}

        {(viewMode === 'month' || viewMode === 'today') && (
        <div className="mb-8">
            <div className="flex flex-wrap items-center justify-between mb-4 gap-2">
                <h3 className="text-xl font-bold font-serif border-l-4 border-maroon pl-3">{isToday(selectedDate) ? "Today's Schedule" : format(selectedDate, 'eeee, MMMM do')}</h3>
                <div className="flex items-center gap-2">
                    <button onClick={() => handleOpenModal('event')} className="flex items-center gap-1 text-xs font-bold bg-beige text-darkbrown border border-darkbrown/20 px-3 py-1.5 rounded-full hover:bg-tan transition-colors"><MapPin size={12} /> ADD EVENT</button>
                    <button onClick={() => handleOpenModal('meeting')} className="flex items-center gap-1 text-xs font-bold bg-beige text-darkbrown border border-darkbrown/20 px-3 py-1.5 rounded-full hover:bg-tan transition-colors"><FileText size={12} /> ADD MEETING</button>
                    <button onClick={() => handleOpenModal('task')} className="flex items-center gap-1 text-xs font-bold bg-darkbrown text-ivory px-3 py-1.5 rounded-full hover:bg-maroon transition-colors"><Plus size={14} /> ADD TASK</button>
                    {currentUser.role === 'admin' && (
                        <button onClick={() => handleOpenModal('announcement')} className="flex items-center gap-1 text-xs font-bold bg-red-800 text-ivory px-3 py-1.5 rounded-full hover:bg-red-900 transition-colors"><Megaphone size={14} /> ANNOUNCE</button>
                    )}
                </div>
            </div>

            <div className="space-y-3">
                {selectedDateEvents.length === 0 ? (
                    <div className="p-6 text-center bg-white/50 border-2 border-dashed border-darkbrown/30 rounded-xl"><p className="text-darkbrown/60 italic">No events scheduled for this day.</p></div>
                ) : (
                    selectedDateEvents.map(evt => {
                        const isDone = evt.status === 'done' || evt.isCompleted;
                        return (
                        <div key={evt.id} onClick={() => handleEditClick(evt)} className={`p-4 rounded-xl border-l-4 shadow-sm flex justify-between items-start group cursor-pointer transition-transform hover:-translate-y-0.5 ${evt.eventType === 'holiday' ? 'bg-maroon/5 border-maroon' : isDone ? 'bg-gray-100 border-gray-400 opacity-70' : 'bg-white border-darkbrown'}`}>
                            <div>
                                <h4 className={`font-bold ${evt.eventType === 'holiday' ? 'text-maroon' : 'text-darkbrown'} ${isDone ? 'line-through' : ''}`}>{evt.title}</h4>
                                <div className="text-sm text-darkbrown/70 flex items-center gap-2 mt-1">
                                    <Clock size={14} /><span>{evt.time || 'All Day'}</span>
                                    {evt.eventType !== 'holiday' && <span className="text-[10px] uppercase font-bold bg-black/5 px-1.5 rounded">{evt.eventType || 'task'}</span>}
                                    {evt.priority && evt.eventType !== 'holiday' && <span className={`text-[10px] uppercase font-bold px-1.5 rounded ${evt.priority === 'urgent' ? 'bg-red-100 text-red-800' : 'bg-gray-200'}`}>{evt.priority}</span>}
                                </div>
                                {evt.description && <p className="text-sm mt-2 opacity-80 line-clamp-2">{evt.description}</p>}
                                {evt.location && <p className="text-xs mt-1 flex items-center gap-1 text-darkbrown/60"><MapPin size={10}/> {evt.location}</p>}
                                {evt.agenda && <p className="text-xs mt-1 flex items-center gap-1 text-darkbrown/60"><FileText size={10}/> Agenda: {evt.agenda.substring(0, 30)}...</p>}
                            </div>
                            {evt.eventType !== 'holiday' && (
                                <div className="flex flex-col items-end gap-2">
                                     {evt.assigneeId && <div className="w-6 h-6 rounded-full bg-tan text-ivory text-[10px] font-bold flex items-center justify-center">{MOCK_USERS.find(u => u.id === evt.assigneeId)?.avatar || '?'}</div>}
                                    <button onClick={(e) => { e.stopPropagation(); deleteEvent(evt.id); }} className="text-darkbrown/30 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"><span className="text-xs font-bold">DEL</span></button>
                                </div>
                            )}
                            {evt.eventType === 'holiday' && <span className="text-[10px] font-bold uppercase bg-maroon/10 text-maroon px-2 py-1 rounded">Holiday</span>}
                        </div>
                    )})
                )}
            </div>
        </div>
        )}

        <VerseCard verse={verse} isLoading={loadingVerse} onRefresh={refreshVerse} />
        
        {/* Integration Icons Footer */}
        <div className="mt-12 mb-8 pt-6 border-t border-darkbrown/10">
            <h3 className="text-center text-darkbrown/50 text-xs font-bold uppercase tracking-widest mb-4">Integrations</h3>
            <div className="flex justify-center gap-6 text-darkbrown/40">
                <div className="flex flex-col items-center gap-1 cursor-pointer hover:text-blue-600 transition-colors">
                    <Mail size={24} /> <span className="text-[10px] font-bold">Outlook</span>
                </div>
                <div className="flex flex-col items-center gap-1 cursor-pointer hover:text-blue-500 transition-colors">
                    <CheckSquare size={24} /> <span className="text-[10px] font-bold">To Do</span>
                </div>
                <div className="flex flex-col items-center gap-1 cursor-pointer hover:text-red-500 transition-colors">
                    <Mail size={24} className="text-red-500" /> <span className="text-[10px] font-bold">Gmail</span>
                </div>
                <div className="flex flex-col items-center gap-1 cursor-pointer hover:text-blue-600 transition-colors">
                    <CalendarIcon size={24} /> <span className="text-[10px] font-bold">G-Cal</span>
                </div>
                <div className="flex flex-col items-center gap-1 cursor-pointer hover:text-blue-600 transition-colors">
                    <ListTodo size={24} /> <span className="text-[10px] font-bold">G-Tasks</span>
                </div>
                <div className="flex flex-col items-center gap-1 cursor-pointer hover:text-blue-700 transition-colors">
                    <Trello size={24} /> <span className="text-[10px] font-bold">Trello</span>
                </div>
                <div className="flex flex-col items-center gap-1 cursor-pointer hover:text-blue-400 transition-colors">
                    <Video size={24} /> <span className="text-[10px] font-bold">Zoom</span>
                </div>
            </div>
        </div>

        <div className="text-center mb-10">
            <button 
                onClick={() => alert("Simulated: Syncing with Cloud...")}
                className="text-sm font-bold text-darkbrown/60 hover:text-maroon underline decoration-dotted underline-offset-4"
            >
                Sync Status: Last synced 2m ago
            </button>
        </div>
      </main>

      {viewMode === 'weekly' && <WeeklyPlanner events={events} onUpdateEvent={updateEvent} onViewChange={setViewMode} onAddEvent={(date) => handleOpenModal('task', date)} onVoiceCommand={handleVoiceCommand} />}
      {viewMode !== 'weekly' && <VoiceAssistant onCommand={handleVoiceCommand} />}

      <EventModal isOpen={isEventModalOpen} onClose={() => { setIsEventModalOpen(false); setEditingEvent(null); }} onSave={saveEvent} selectedDate={selectedDate} existingEvent={editingEvent} initialType={modalInitialType} currentUser={currentUser} teams={teams} onCreateTeam={handleCreateTeam} />
      
      <ProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} currentUser={currentUser} onUpdateUser={setCurrentUser} onSwitchUser={setCurrentUser} />
    </div>
  );
};

export default App;
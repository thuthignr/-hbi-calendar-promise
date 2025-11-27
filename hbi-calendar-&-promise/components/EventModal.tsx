import React, { useState, useEffect } from 'react';
import { CalendarEvent, Priority, Status, SubTask, Comment, User, Team, TaskHistory, EventType } from '../types';
import { MOCK_USERS, PRIORITY_COLORS } from '../constants';
import { X, Calendar as CalendarIcon, Clock, AlignLeft, Tag, Paperclip, CheckSquare, MessageSquare, Play, Square, UserPlus, Users, Send, User as UserIcon, Plus, CalendarDays, MapPin, Bell, FileText } from 'lucide-react';
import { format } from 'date-fns';

// Helper functions for date-fns members that might be missing in certain environments
const parseISO = (str: string) => {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
};
const startOfDay = (d: Date) => {
    const newDate = new Date(d);
    newDate.setHours(0,0,0,0);
    return newDate;
};

interface EventModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (event: Omit<CalendarEvent, 'id'> | CalendarEvent) => void;
  selectedDate: Date;
  existingEvent?: CalendarEvent | null;
  initialType?: EventType;
  currentUser: User;
  teams: Team[];
  onCreateTeam: (team: Team) => void;
}

const EventModal: React.FC<EventModalProps> = ({ isOpen, onClose, onSave, selectedDate, existingEvent, initialType = 'task', currentUser, teams, onCreateTeam }) => {
  const [activeTab, setActiveTab] = useState<'details' | 'subtasks' | 'chat'>('details');
  
  // Form State
  const [eventType, setEventType] = useState<EventType>(initialType);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [agenda, setAgenda] = useState('');
  const [reminder, setReminder] = useState('');
  const [time, setTime] = useState('09:00');
  const [dueDate, setDueDate] = useState<string>(''); // YYYY-MM-DD string for input
  const [priority, setPriority] = useState<Priority>('low');
  const [status, setStatus] = useState<Status>('todo');
  const [assigneeId, setAssigneeId] = useState<string>(''); 
  const [isTeamAssignment, setIsTeamAssignment] = useState(false);
  const [fileName, setFileName] = useState('');
  
  // Team Creation State
  const [isCreatingTeam, setIsCreatingTeam] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamMembers, setNewTeamMembers] = useState<string[]>([currentUser.id]);

  // Complex State
  const [subtasks, setSubtasks] = useState<SubTask[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [timeLogs, setTimeLogs] = useState<{start: number, end?: number}[]>([]);
  const [progressNote, setProgressNote] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (existingEvent) {
        setEventType(existingEvent.eventType || 'task');
        setTitle(existingEvent.title);
        setDescription(existingEvent.description || '');
        setLocation(existingEvent.location || '');
        setAgenda(existingEvent.agenda || '');
        setReminder(existingEvent.reminder || '');
        setTime(existingEvent.time || '09:00');
        
        const dDate = existingEvent.dueDate ? existingEvent.dueDate : existingEvent.date;
        setDueDate(format(dDate, 'yyyy-MM-dd'));
        
        setPriority(existingEvent.priority || 'low');
        setStatus(existingEvent.status || (existingEvent.isCompleted ? 'done' : 'todo'));
        
        if (existingEvent.teamId) {
            setAssigneeId(existingEvent.teamId);
            setIsTeamAssignment(true);
        } else {
            setAssigneeId(existingEvent.assigneeId || '');
            setIsTeamAssignment(false);
        }

        setSubtasks(existingEvent.subtasks || []);
        setComments(existingEvent.comments || []);
        setTimeLogs(existingEvent.timeLogs || []);
        setFileName(existingEvent.files?.[0] || '');
      } else {
        // Reset for new event
        setEventType(initialType);
        setTitle('');
        setDescription('');
        setLocation('');
        setAgenda('');
        setReminder('');
        setTime('09:00');
        setDueDate(format(selectedDate, 'yyyy-MM-dd'));
        setPriority('low');
        setStatus('todo');
        setAssigneeId(currentUser.id);
        setIsTeamAssignment(false);
        setSubtasks([]);
        setComments([]);
        setTimeLogs([]);
        setFileName('');
      }
      setProgressNote('');
      setIsCreatingTeam(false);
      setNewTeamName('');
      setNewTeamMembers([currentUser.id]);
      setActiveTab('details');
    }
  }, [isOpen, existingEvent, currentUser, selectedDate, initialType]);

  if (!isOpen) return null;

  // --- Handlers ---

  const handleAssignmentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const val = e.target.value;
      if (val === 'create_new_team') {
          setIsCreatingTeam(true);
          setAssigneeId('');
      } else {
          setIsCreatingTeam(false);
          setAssigneeId(val);
          const isTeam = teams.some(t => t.id === val);
          setIsTeamAssignment(isTeam);
      }
  };

  const handleSave = () => {
    if (!title.trim()) return;
    
    let finalAssigneeId = assigneeId;
    let finalIsTeam = isTeamAssignment;
    if (isCreatingTeam && newTeamName.trim()) {
        const newTeam: Team = {
            id: `team-${Date.now()}`,
            name: newTeamName,
            members: newTeamMembers
        };
        onCreateTeam(newTeam);
        finalAssigneeId = newTeam.id;
        finalIsTeam = true;
    }

    const currentHistory = existingEvent?.history || [];
    const newHistoryEntry: TaskHistory = {
        timestamp: Date.now(),
        status: status,
        note: progressNote || (existingEvent ? `Updated status to ${status}` : `${eventType} created`),
        changedBy: currentUser.name
    };

    const eventData: any = {
      eventType,
      title,
      description,
      location,
      agenda,
      reminder,
      date: existingEvent ? existingEvent.date : selectedDate,
      dueDate: dueDate ? startOfDay(parseISO(dueDate)) : (existingEvent ? existingEvent.date : selectedDate),
      time,
      isHoliday: false,
      isCompleted: status === 'done',
      priority,
      status,
      assigneeId: !finalIsTeam ? finalAssigneeId : undefined,
      teamId: finalIsTeam ? finalAssigneeId : undefined,
      subtasks,
      comments,
      timeLogs,
      files: fileName ? [fileName] : [],
      history: [...currentHistory, newHistoryEntry]
    };

    if (existingEvent) {
      onSave({ ...existingEvent, ...eventData });
    } else {
      onSave(eventData);
    }
    onClose();
  };

  const addSubtask = () => {
    if (!newSubtaskTitle.trim()) return;
    setSubtasks([...subtasks, { id: Date.now().toString(), title: newSubtaskTitle, isCompleted: false }]);
    setNewSubtaskTitle('');
  };

  const toggleSubtask = (id: string) => {
    setSubtasks(subtasks.map(t => t.id === id ? { ...t, isCompleted: !t.isCompleted } : t));
  };

  const addComment = () => {
    if (!newComment.trim()) return;
    const comment: Comment = {
      id: Date.now().toString(),
      authorId: currentUser.id,
      authorName: currentUser.name,
      text: newComment,
      timestamp: Date.now()
    };
    setComments([...comments, comment]);
    setNewComment('');
  };

  const toggleTimer = () => {
    const isRunning = timeLogs.length > 0 && !timeLogs[timeLogs.length - 1].end;
    if (isRunning) {
      const newLogs = [...timeLogs];
      newLogs[newLogs.length - 1].end = Date.now();
      setTimeLogs(newLogs);
    } else {
      setTimeLogs([...timeLogs, { start: Date.now() }]);
    }
  };

  const isTimerRunning = timeLogs.length > 0 && !timeLogs[timeLogs.length - 1].end;
  const totalTimeMs = timeLogs.reduce((acc, log) => acc + ((log.end || Date.now()) - log.start), 0);
  const totalTimeMins = Math.floor(totalTimeMs / 60000);

  const getModalTitle = () => {
      if (existingEvent) return `Edit ${eventType.charAt(0).toUpperCase() + eventType.slice(1)}`;
      return `New ${eventType.charAt(0).toUpperCase() + eventType.slice(1)}`;
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-darkbrown/60 backdrop-blur-sm">
      <div className="bg-ivory border-4 border-darkbrown rounded-2xl w-full max-w-lg shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-darkbrown text-ivory p-4 flex justify-between items-center shrink-0">
            <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold font-serif">{getModalTitle()}</h3>
                {/* Type badge */}
                <span className="text-[10px] uppercase font-bold bg-ivory text-darkbrown px-2 py-0.5 rounded-full">{eventType}</span>
            </div>
            <button onClick={onClose} className="hover:bg-maroon/50 p-1 rounded-full"><X size={24} /></button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-darkbrown/20 bg-beige shrink-0">
            <button 
                onClick={() => setActiveTab('details')}
                className={`flex-1 py-3 font-bold text-sm flex items-center justify-center gap-2 ${activeTab === 'details' ? 'bg-ivory border-t-2 border-maroon text-maroon' : 'text-darkbrown/60 hover:bg-tan/20'}`}
            >
                <AlignLeft size={16} /> Overview
            </button>
            <button 
                onClick={() => setActiveTab('subtasks')}
                className={`flex-1 py-3 font-bold text-sm flex items-center justify-center gap-2 ${activeTab === 'subtasks' ? 'bg-ivory border-t-2 border-maroon text-maroon' : 'text-darkbrown/60 hover:bg-tan/20'}`}
            >
                <CheckSquare size={16} /> Sub-tasks ({subtasks.filter(t => t.isCompleted).length}/{subtasks.length})
            </button>
            <button 
                onClick={() => setActiveTab('chat')}
                className={`flex-1 py-3 font-bold text-sm flex items-center justify-center gap-2 ${activeTab === 'chat' ? 'bg-ivory border-t-2 border-maroon text-maroon' : 'text-darkbrown/60 hover:bg-tan/20'}`}
            >
                <MessageSquare size={16} /> Chat ({comments.length})
            </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">
            {activeTab === 'details' && (
                <div className="space-y-4">
                    {/* Title */}
                    <div>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder={eventType === 'meeting' ? "Meeting Title" : "Title"}
                            className="w-full text-xl font-bold bg-transparent border-b-2 border-darkbrown/20 focus:border-maroon focus:outline-none py-2 placeholder:text-darkbrown/30"
                            autoFocus
                        />
                    </div>

                    {/* Meta Row 1 */}
                    <div className="flex gap-4">
                        <div className="flex-1 space-y-3">
                             <div>
                                <label className="text-xs font-bold uppercase text-darkbrown/50 mb-1 block">Time</label>
                                <div className="flex items-center bg-beige rounded-lg px-3 py-2">
                                    <Clock size={16} className="text-maroon mr-2" />
                                    <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="bg-transparent w-full focus:outline-none" />
                                </div>
                             </div>
                             
                             {/* Due Date (For Tasks) or Date (For Event/Meeting) */}
                             <div>
                                <label className="text-xs font-bold uppercase text-darkbrown/50 mb-1 block">{eventType === 'task' ? 'Due Date' : 'Date'}</label>
                                <div className="flex items-center bg-beige rounded-lg px-3 py-2">
                                    <CalendarDays size={16} className="text-maroon mr-2" />
                                    <input 
                                        type="date" 
                                        value={dueDate} 
                                        onChange={(e) => setDueDate(e.target.value)} 
                                        className="bg-transparent w-full focus:outline-none text-sm font-bold text-darkbrown" 
                                    />
                                </div>
                             </div>
                        </div>
                        <div className="flex-1">
                             <label className="text-xs font-bold uppercase text-darkbrown/50 mb-1 block">Priority</label>
                             <select 
                                value={priority} 
                                onChange={(e) => setPriority(e.target.value as Priority)}
                                className={`w-full rounded-lg px-3 py-2 appearance-none border-2 font-bold capitalize ${PRIORITY_COLORS[priority].replace('bg-', 'bg-opacity-20 ')}`}
                             >
                                <option value="urgent" className="text-red-800 bg-red-100">Urgent (Red)</option>
                                <option value="important" className="text-yellow-800 bg-yellow-100">Important (Yellow)</option>
                                <option value="low" className="text-green-800 bg-green-100">Low (Green)</option>
                                <option value="done" className="text-slate-500 bg-slate-100">Done (Gray)</option>
                             </select>
                        </div>
                    </div>

                    {/* Conditional Fields based on Type */}
                    {eventType === 'event' && (
                         <div>
                            <label className="text-xs font-bold uppercase text-darkbrown/50 mb-1 block">Location</label>
                            <div className="flex items-center bg-beige rounded-lg px-3 py-2">
                                <MapPin size={16} className="text-maroon mr-2" />
                                <input 
                                    type="text" 
                                    value={location} 
                                    onChange={(e) => setLocation(e.target.value)} 
                                    placeholder="Add location..."
                                    className="bg-transparent w-full focus:outline-none" 
                                />
                            </div>
                         </div>
                    )}

                    {eventType === 'meeting' && (
                        <div className="flex gap-4">
                             <div className="flex-1">
                                <label className="text-xs font-bold uppercase text-darkbrown/50 mb-1 block">Reminder / Alarm</label>
                                <div className="flex items-center bg-beige rounded-lg px-3 py-2">
                                    <Bell size={16} className="text-maroon mr-2" />
                                    <select value={reminder} onChange={(e) => setReminder(e.target.value)} className="bg-transparent w-full focus:outline-none">
                                        <option value="">None</option>
                                        <option value="5m">5 min before</option>
                                        <option value="15m">15 min before</option>
                                        <option value="30m">30 min before</option>
                                        <option value="1h">1 hour before</option>
                                    </select>
                                </div>
                             </div>
                        </div>
                    )}

                    {/* Assignment & Status */}
                    <div className="flex gap-4">
                         <div className="flex-1">
                             <label className="text-xs font-bold uppercase text-darkbrown/50 mb-1 block">Assign To</label>
                             {!isCreatingTeam ? (
                                 <div className="relative">
                                    <Users size={16} className="absolute left-3 top-3 text-darkbrown/50" />
                                    <select 
                                        value={isCreatingTeam ? 'create_new_team' : assigneeId}
                                        onChange={handleAssignmentChange}
                                        className="w-full bg-beige rounded-lg pl-9 pr-3 py-2 focus:outline-none appearance-none"
                                    >
                                        <option value="">Unassigned</option>
                                        <optgroup label="People">
                                            {MOCK_USERS.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                                        </optgroup>
                                        <optgroup label="Teams">
                                            {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                        </optgroup>
                                        <option value="create_new_team" className="text-maroon font-bold">+ Create New Team</option>
                                    </select>
                                 </div>
                             ) : (
                                 <div className="bg-beige p-3 rounded-lg border border-maroon">
                                     <div className="flex justify-between items-center mb-2">
                                        <span className="text-xs font-bold text-maroon">New Team</span>
                                        <button onClick={() => setIsCreatingTeam(false)} className="text-xs text-darkbrown/50 hover:text-darkbrown">Cancel</button>
                                     </div>
                                     <input 
                                        type="text" 
                                        placeholder="Team Name" 
                                        value={newTeamName}
                                        onChange={(e) => setNewTeamName(e.target.value)}
                                        className="w-full text-sm bg-white border border-darkbrown/20 rounded px-2 py-1 mb-2"
                                     />
                                     <div className="max-h-24 overflow-y-auto text-xs bg-white p-2 rounded border border-darkbrown/20">
                                         {MOCK_USERS.map(u => (
                                             <label key={u.id} className="flex items-center gap-2 mb-1">
                                                 <input 
                                                    type="checkbox" 
                                                    checked={newTeamMembers.includes(u.id)}
                                                    onChange={(e) => {
                                                        if(e.target.checked) setNewTeamMembers([...newTeamMembers, u.id]);
                                                        else setNewTeamMembers(newTeamMembers.filter(id => id !== u.id));
                                                    }}
                                                 />
                                                 <span>{u.name}</span>
                                             </label>
                                         ))}
                                     </div>
                                 </div>
                             )}
                         </div>
                         <div className="flex-1">
                             <label className="text-xs font-bold uppercase text-darkbrown/50 mb-1 block">Status</label>
                             <select 
                                value={status}
                                onChange={(e) => setStatus(e.target.value as Status)}
                                className="w-full bg-beige rounded-lg px-3 py-2 focus:outline-none capitalize"
                             >
                                <option value="todo">To Do</option>
                                <option value="in-progress">In Progress</option>
                                <option value="done">Done</option>
                             </select>
                         </div>
                    </div>

                    {/* Daily Progress Note */}
                    {existingEvent && (
                        <div>
                             <label className="text-xs font-bold uppercase text-darkbrown/50 mb-1 block">Daily Progress Update</label>
                             <input
                                type="text"
                                value={progressNote}
                                onChange={(e) => setProgressNote(e.target.value)}
                                placeholder="E.g. Completed initial draft..."
                                className="w-full bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-300"
                             />
                        </div>
                    )}

                    {/* Agenda for Meetings / Description for others */}
                    <div>
                        <label className="text-xs font-bold uppercase text-darkbrown/50 mb-1 block flex items-center gap-2">
                            {eventType === 'meeting' ? <><FileText size={12}/> Meeting Agenda</> : 'Description'}
                        </label>
                        {eventType === 'meeting' ? (
                             <textarea
                                value={agenda}
                                onChange={(e) => setAgenda(e.target.value)}
                                rows={4}
                                className="w-full bg-beige rounded-lg p-3 focus:outline-none resize-none"
                                placeholder="Outline key discussion points..."
                            />
                        ) : (
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows={4}
                                className="w-full bg-beige rounded-lg p-3 focus:outline-none resize-none"
                                placeholder="Add details..."
                            />
                        )}
                    </div>

                    {/* Time Tracking Widget */}
                    <div className="bg-tan/10 rounded-xl p-3 flex justify-between items-center border border-tan/30">
                        <div className="flex items-center gap-3">
                            <div className="text-xs font-bold uppercase text-darkbrown/50">Time Spent</div>
                            <div className="font-mono text-xl text-darkbrown">{totalTimeMins} min</div>
                        </div>
                        <button 
                            onClick={toggleTimer}
                            className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold text-sm transition-all ${isTimerRunning ? 'bg-red-600 text-white animate-pulse' : 'bg-green-700 text-white'}`}
                        >
                            {isTimerRunning ? <><Square size={14} fill="currentColor" /> Stop</> : <><Play size={14} fill="currentColor" /> Start</>}
                        </button>
                    </div>

                    {/* File Attachment */}
                    <div className="flex items-center gap-2 text-sm text-darkbrown/60 bg-beige/50 p-2 rounded-lg border border-dashed border-darkbrown/20">
                        <Paperclip size={16} />
                        <input 
                            type="text" 
                            value={fileName} 
                            onChange={(e) => setFileName(e.target.value)} 
                            placeholder="Simulate attachment (e.g. spec.pdf)"
                            className="bg-transparent flex-1 focus:outline-none"
                        />
                    </div>
                </div>
            )}

            {activeTab === 'subtasks' && (
                <div className="space-y-4">
                    <div className="flex gap-2">
                        <input 
                            type="text"
                            value={newSubtaskTitle}
                            onChange={(e) => setNewSubtaskTitle(e.target.value)}
                            placeholder="Add a step..."
                            className="flex-1 bg-beige rounded-lg px-4 py-2 focus:outline-none"
                            onKeyDown={(e) => e.key === 'Enter' && addSubtask()}
                        />
                        <button onClick={addSubtask} className="bg-darkbrown text-ivory px-4 rounded-lg font-bold">+</button>
                    </div>
                    <div className="space-y-2">
                        {subtasks.length === 0 && <p className="text-center text-darkbrown/40 italic py-4">No sub-tasks yet.</p>}
                        {subtasks.map(t => (
                            <div key={t.id} className="flex items-center gap-3 p-3 bg-white border border-darkbrown/10 rounded-lg group hover:border-maroon/30 transition-colors">
                                <button onClick={() => toggleSubtask(t.id)} className={`p-1 rounded ${t.isCompleted ? 'text-green-600' : 'text-darkbrown/30'}`}>
                                    {t.isCompleted ? <CheckSquare size={20} /> : <Square size={20} />}
                                </button>
                                <span className={`flex-1 ${t.isCompleted ? 'line-through text-darkbrown/40' : 'text-darkbrown'}`}>{t.title}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'chat' && (
                <div className="flex flex-col h-full">
                    <div className="flex-1 space-y-4 mb-4 overflow-y-auto max-h-[300px] pr-2">
                        {comments.length === 0 && <p className="text-center text-darkbrown/40 italic py-8">Start the conversation...</p>}
                        {comments.map(c => (
                            <div key={c.id} className={`flex flex-col ${c.authorId === currentUser.id ? 'items-end' : 'items-start'}`}>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-xs font-bold text-darkbrown/60">{c.authorName}</span>
                                    <span className="text-[10px] text-darkbrown/30">{format(c.timestamp, 'MMM d, h:mm a')}</span>
                                </div>
                                <div className={`p-3 rounded-2xl max-w-[80%] text-sm ${c.authorId === currentUser.id ? 'bg-maroon text-ivory rounded-tr-none' : 'bg-beige text-darkbrown rounded-tl-none'}`}>
                                    {c.text}
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="flex gap-2 mt-auto">
                        <input 
                            type="text"
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            placeholder="Type a message (@mention)..."
                            className="flex-1 bg-white border border-darkbrown/20 rounded-full px-4 py-2 focus:outline-none focus:border-maroon"
                            onKeyDown={(e) => e.key === 'Enter' && addComment()}
                        />
                        <button onClick={addComment} className="bg-maroon text-ivory p-2 rounded-full hover:bg-maroon/90"><Send size={18} /></button>
                    </div>
                </div>
            )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-darkbrown/10 bg-ivory shrink-0">
            <button 
                onClick={handleSave}
                className="w-full bg-darkbrown text-ivory py-3 rounded-xl font-bold hover:bg-maroon shadow-retro active:translate-y-1 active:shadow-none transition-all"
            >
                {isCreatingTeam ? `Create Team & Save ${eventType}` : (existingEvent ? `Save Changes` : `Create ${eventType.charAt(0).toUpperCase() + eventType.slice(1)}`)}
            </button>
        </div>
      </div>
    </div>
  );
};

export default EventModal;
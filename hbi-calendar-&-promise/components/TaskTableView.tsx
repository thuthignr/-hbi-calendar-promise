
import React, { useState } from 'react';
import { CalendarEvent, User } from '../types';
import { MOCK_USERS, PRIORITY_COLORS } from '../constants';
import { format } from 'date-fns';
import { ChevronDown, ChevronUp, User as UserIcon, Calendar, CheckCircle2, Circle } from 'lucide-react';

interface TaskTableViewProps {
  events: CalendarEvent[];
  onUpdateEvent: (event: CalendarEvent) => void;
}

const TaskTableView: React.FC<TaskTableViewProps> = ({ events, onUpdateEvent }) => {
  const [sortField, setSortField] = useState<keyof CalendarEvent>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const getUser = (id?: string) => MOCK_USERS.find(u => u.id === id);

  const handleSort = (field: keyof CalendarEvent) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const sortedEvents = [...events].filter(e => !e.isHoliday).sort((a, b) => {
    const aVal = a[sortField];
    const bVal = b[sortField];
    if (aVal === undefined || bVal === undefined) return 0;
    
    if (aVal < bVal) return sortDir === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  const getStatusColor = (status?: string) => {
    switch(status) {
      case 'done': return 'bg-blue-100 text-blue-800';
      case 'in-progress': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-600';
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 border-2 border-darkbrown shadow-retro mb-8 overflow-hidden">
        <h3 className="text-xl font-bold font-serif mb-4 text-darkbrown">Team Tasks Dashboard</h3>
        
        <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="border-b-2 border-darkbrown/10 text-xs font-bold uppercase text-darkbrown/50">
                        <th className="p-3 cursor-pointer hover:text-maroon" onClick={() => handleSort('title')}>Task Name</th>
                        <th className="p-3 cursor-pointer hover:text-maroon" onClick={() => handleSort('assigneeId')}>Assigned To</th>
                        <th className="p-3 cursor-pointer hover:text-maroon" onClick={() => handleSort('priority')}>Priority</th>
                        <th className="p-3 cursor-pointer hover:text-maroon" onClick={() => handleSort('date')}>Due Date</th>
                        <th className="p-3 cursor-pointer hover:text-maroon" onClick={() => handleSort('status')}>Status</th>
                        <th className="p-3">Progress</th>
                    </tr>
                </thead>
                <tbody className="text-sm">
                    {sortedEvents.map(event => {
                        const assignee = getUser(event.assigneeId);
                        const completedSub = event.subtasks?.filter(s => s.isCompleted).length || 0;
                        const totalSub = event.subtasks?.length || 0;
                        const percent = totalSub > 0 ? Math.round((completedSub / totalSub) * 100) : (event.status === 'done' ? 100 : 0);

                        return (
                            <tr key={event.id} className="border-b border-gray-100 hover:bg-beige/30 transition-colors">
                                <td className="p-3 font-bold text-darkbrown">{event.title}</td>
                                <td className="p-3">
                                    {assignee ? (
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-tan text-ivory flex items-center justify-center text-[10px] font-bold">
                                                {assignee.avatar}
                                            </div>
                                            <span className="truncate max-w-[100px]">{assignee.name}</span>
                                        </div>
                                    ) : (
                                        <span className="text-gray-400 italic text-xs">Unassigned</span>
                                    )}
                                </td>
                                <td className="p-3">
                                    <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase ${PRIORITY_COLORS[event.priority || 'low']}`}>
                                        {event.priority || 'low'}
                                    </span>
                                </td>
                                <td className="p-3 text-darkbrown/70">{format(event.date, 'MMM d')}</td>
                                <td className="p-3">
                                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${getStatusColor(event.status)}`}>
                                        {event.status || 'todo'}
                                    </span>
                                </td>
                                <td className="p-3 w-32">
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                                            <div className="h-full bg-green-600 rounded-full" style={{ width: `${percent}%` }}></div>
                                        </div>
                                        <span className="text-[10px] font-mono">{percent}%</span>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            {sortedEvents.length === 0 && (
                <div className="p-8 text-center text-darkbrown/40 italic">No active tasks found.</div>
            )}
        </div>
    </div>
  );
};

export default TaskTableView;

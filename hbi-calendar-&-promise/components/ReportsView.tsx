import React, { useState } from 'react';
import { CalendarEvent, User } from '../types';
import { MOCK_USERS } from '../constants';
import { format, isSameWeek, endOfWeek } from 'date-fns';
import { PieChart, Clock, CheckCircle, Activity, ChevronRight } from 'lucide-react';

interface ReportsViewProps {
  events: CalendarEvent[];
}

const ReportsView: React.FC<ReportsViewProps> = ({ events }) => {
  const [selectedTaskForTimeline, setSelectedTaskForTimeline] = useState<CalendarEvent | null>(null);
  const completedEvents = events.filter(e => e.status === 'done' || e.isCompleted);
  
  // Calculate Time Per User
  const userTimeStats: Record<string, number> = {};
  const userTaskStats: Record<string, number> = {};

  events.forEach(e => {
    if (e.assigneeId) {
        // Count tasks
        if (e.status === 'done' || e.isCompleted) {
            userTaskStats[e.assigneeId] = (userTaskStats[e.assigneeId] || 0) + 1;
        }

        // Count time
        if (e.timeLogs) {
            const totalMs = e.timeLogs.reduce((acc, log) => acc + ((log.end || Date.now()) - log.start), 0);
            userTimeStats[e.assigneeId] = (userTimeStats[e.assigneeId] || 0) + totalMs;
        }
    }
  });

  return (
    <div className="space-y-6 pb-20">
        {/* Header */}
        <div className="bg-maroon text-ivory p-6 rounded-3xl shadow-retro">
            <h2 className="text-2xl font-bold font-serif mb-2">Productivity Reports</h2>
            <p className="opacity-80">Track team performance, completion rates, and time logs.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Completed Tasks Card */}
            <div className="bg-white p-6 rounded-2xl border-2 border-darkbrown shadow-sm">
                <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-2">
                    <CheckCircle className="text-green-600" />
                    <h3 className="font-bold text-darkbrown">Tasks Completed (All Time)</h3>
                </div>
                <div className="space-y-3">
                    {MOCK_USERS.map(user => {
                        const count = userTaskStats[user.id] || 0;
                        const totalCompleted = Object.values(userTaskStats).reduce((a, b) => a + b, 0) || 1;
                        const percentage = Math.round((count / totalCompleted) * 100);
                        
                        return (
                            <div key={user.id} className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-tan text-ivory flex items-center justify-center font-bold text-xs">{user.avatar}</div>
                                <div className="flex-1">
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="font-bold text-darkbrown">{user.name}</span>
                                        <span className="text-darkbrown/60">{count} tasks</span>
                                    </div>
                                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                        <div className="h-full bg-green-500" style={{ width: `${percentage}%` }}></div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Time Tracking Card */}
            <div className="bg-white p-6 rounded-2xl border-2 border-darkbrown shadow-sm">
                <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-2">
                    <Clock className="text-maroon" />
                    <h3 className="font-bold text-darkbrown">Time Logged</h3>
                </div>
                <div className="space-y-3">
                    {MOCK_USERS.map(user => {
                        const ms = userTimeStats[user.id] || 0;
                        const mins = Math.round(ms / 60000);
                        const hrs = (mins / 60).toFixed(1);
                        
                        return (
                            <div key={user.id} className="flex justify-between items-center p-3 bg-beige/30 rounded-lg">
                                <div className="flex items-center gap-2">
                                     <div className="w-6 h-6 rounded-full bg-darkbrown text-ivory flex items-center justify-center font-bold text-[10px]">{user.avatar}</div>
                                     <span className="text-sm font-bold">{user.name}</span>
                                </div>
                                <div className="font-mono text-maroon font-bold">{hrs} hrs</div>
                            </div>
                        );
                    })}
                    {Object.keys(userTimeStats).length === 0 && <p className="text-center text-gray-400 text-sm py-4">No time logs recorded.</p>}
                </div>
            </div>
        </div>

        {/* Task Timeline & History */}
        <div className="bg-white p-6 rounded-2xl border-2 border-darkbrown shadow-sm">
             <div className="flex items-center gap-2 mb-4 border-b border-gray-100 pb-2">
                <Activity className="text-maroon" />
                <h3 className="font-bold text-darkbrown">Daily Progress History</h3>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-1 border-r border-gray-100 pr-4">
                    <p className="text-xs font-bold uppercase text-gray-400 mb-2">Select Task</p>
                    <div className="max-h-[300px] overflow-y-auto space-y-2">
                        {events.filter(e => e.history && e.history.length > 0).map(e => (
                            <div 
                                key={e.id}
                                onClick={() => setSelectedTaskForTimeline(e)}
                                className={`p-3 rounded-lg text-sm cursor-pointer transition-colors flex justify-between items-center ${selectedTaskForTimeline?.id === e.id ? 'bg-maroon text-ivory' : 'bg-gray-50 hover:bg-gray-100 text-darkbrown'}`}
                            >
                                <span className="truncate font-bold">{e.title}</span>
                                <ChevronRight size={14} />
                            </div>
                        ))}
                        {events.filter(e => e.history && e.history.length > 0).length === 0 && (
                            <p className="text-xs text-gray-400 italic">No activity logged yet.</p>
                        )}
                    </div>
                </div>

                <div className="md:col-span-2">
                    {selectedTaskForTimeline ? (
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <h4 className="font-bold text-lg">{selectedTaskForTimeline.title}</h4>
                                <span className={`text-[10px] uppercase font-bold px-2 py-1 rounded ${selectedTaskForTimeline.status === 'done' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}`}>{selectedTaskForTimeline.status}</span>
                            </div>
                            <div className="relative pl-6 border-l-2 border-maroon/20 space-y-6">
                                {selectedTaskForTimeline.history?.sort((a,b) => b.timestamp - a.timestamp).map((h, idx) => (
                                    <div key={idx} className="relative">
                                        <div className="absolute -left-[29px] top-1 w-3 h-3 bg-maroon rounded-full border-2 border-white"></div>
                                        <div className="text-xs text-gray-400 font-bold mb-1">{format(h.timestamp, 'MMM d, yyyy h:mm a')}</div>
                                        <div className="bg-beige/50 p-3 rounded-lg border border-darkbrown/10">
                                            <p className="text-sm text-darkbrown font-medium">{h.note || 'Status updated'}</p>
                                            <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                                                <span>Status: <span className="font-bold uppercase">{h.status}</span></span>
                                                <span>•</span>
                                                <span>By: {h.changedBy || 'User'}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="h-full flex items-center justify-center text-gray-400 italic">
                            Select a task to view its progress timeline.
                        </div>
                    )}
                </div>
             </div>
        </div>

        {/* Recently Completed */}
        <div className="bg-white p-6 rounded-2xl border-2 border-darkbrown shadow-sm">
            <h3 className="font-bold text-darkbrown mb-4">Recently Completed</h3>
            <div className="space-y-2">
                {completedEvents.slice(0, 5).map(e => (
                    <div key={e.id} className="flex justify-between items-center border-b border-gray-100 py-2">
                        <div>
                            <span className="font-bold text-sm block">{e.title}</span>
                            <span className="text-xs text-gray-500">Completed on {format(e.date, 'MMM d')}</span>
                        </div>
                        <span className="bg-green-100 text-green-800 text-xs font-bold px-2 py-1 rounded">Done</span>
                    </div>
                ))}
            </div>
        </div>
    </div>
  );
};

export default ReportsView;
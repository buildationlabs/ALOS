"use client";

import { useState } from "react";
import {
    format,
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    eachDayOfInterval,
    isSameMonth,
    isSameDay,
    addMonths,
    subMonths,
    isToday
} from "date-fns";
import { ChevronLeft, ChevronRight, Calculator, Calendar as CalendarIcon, Clock } from "lucide-react";
import clsx from "clsx";
import Link from "next/link";

export type CalendarEvent = {
    id: string;
    title: string;
    date: Date;
    type: 'hearing' | 'deadline' | 'other';
    caseId?: string;
};

interface CalendarViewProps {
    events: CalendarEvent[];
}

export function CalendarView({ events }: CalendarViewProps) {
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());

    const startDate = startOfWeek(startOfMonth(currentMonth));
    const endDate = endOfWeek(endOfMonth(currentMonth));

    const dateFormat = "d";
    const days = eachDayOfInterval({
        start: startDate,
        end: endDate,
    });

    const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
    const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

    const selectedDateEvents = events.filter(event => isSameDay(event.date, selectedDate));

    return (
        <div className="flex flex-col lg:flex-row gap-8 h-[calc(100vh-140px)]">
            {/* Calendar Grid */}
            <div className="flex-1 bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col">
                {/* Header */}
                <div className="p-4 flex items-center justify-between border-b border-gray-100">
                    <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                        <CalendarIcon className="w-5 h-5 text-primary" />
                        {format(currentMonth, "MMMM yyyy")}
                    </h2>
                    <div className="flex items-center space-x-2">
                        <button onClick={prevMonth} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                            <ChevronLeft className="w-5 h-5 text-gray-600" />
                        </button>
                        <button onClick={() => setCurrentMonth(new Date())} className="text-xs font-medium px-3 py-1 border rounded hover:bg-gray-50">
                            Today
                        </button>
                        <button onClick={nextMonth} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                            <ChevronRight className="w-5 h-5 text-gray-600" />
                        </button>
                    </div>
                </div>

                {/* Days of Week Header */}
                <div className="grid grid-cols-7 border-b border-gray-100 bg-gray-50">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                        <div key={day} className="py-2 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide">
                            {day}
                        </div>
                    ))}
                </div>

                {/* Days Grid */}
                <div className="flex-1 grid grid-cols-7 auto-rows-fr">
                    {days.map((day, dayIdx) => {
                        const dayEvents = events.filter(e => isSameDay(e.date, day));
                        const isSelected = isSameDay(day, selectedDate);
                        const isCurrentMonth = isSameMonth(day, currentMonth);

                        return (
                            <div
                                key={day.toString()}
                                onClick={() => setSelectedDate(day)}
                                className={clsx(
                                    "min-h-[80px] border-b border-r border-gray-100 p-2 relative cursor-pointer hover:bg-gray-50 transition-colors flex flex-col justify-between",
                                    !isCurrentMonth && "bg-gray-50/50 text-gray-400",
                                    isSelected && "bg-primary/5 ring-1 ring-inset ring-primary",
                                    isToday(day) && !isSelected && "bg-accent/10"
                                )}
                            >
                                <div className="flex justify-between items-start">
                                    <span
                                        className={clsx(
                                            "text-sm font-medium w-6 h-6 flex items-center justify-center rounded-full",
                                            isToday(day) ? "bg-accent text-white" : "text-gray-700"
                                        )}
                                    >
                                        {format(day, dateFormat)}
                                    </span>
                                    {dayEvents.length > 0 && (
                                        <span className="flex h-2 w-2">
                                            <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-primary opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                                        </span>
                                    )}
                                </div>
                                <div className="space-y-1 mt-1">
                                    {dayEvents.slice(0, 2).map((event) => (
                                        <div
                                            key={event.id}
                                            className={clsx(
                                                "text-[10px] px-1 py-0.5 rounded truncate font-medium",
                                                event.type === 'hearing' ? "bg-red-50 text-red-700" : "bg-blue-50 text-blue-700"
                                            )}
                                        >
                                            {event.title}
                                        </div>
                                    ))}
                                    {dayEvents.length > 2 && (
                                        <div className="text-[10px] text-gray-400 pl-1">
                                            +{dayEvents.length - 2} more
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Sidebar: Selected Date Events */}
            <div className="w-full lg:w-80 bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col">
                <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                    <h3 className="font-semibold text-gray-900">
                        {format(selectedDate, "EEEE, MMMM do, yyyy")}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">
                        {selectedDateEvents.length} events scheduled
                    </p>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {selectedDateEvents.length === 0 ? (
                        <div className="text-center py-8 text-gray-400">
                            <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No events scheduled</p>
                            <button className="mt-4 text-xs text-primary hover:underline">
                                + Schedule Event
                            </button>
                        </div>
                    ) : (
                        selectedDateEvents.map((event) => (
                            <Link
                                href={event.caseId ? `/cases/${event.caseId}` : '#'}
                                key={event.id}
                                className="block group"
                            >
                                <div className="bg-white border border-gray-100 rounded p-3 shadow-sm hover:border-primary hover:shadow-md transition-all">
                                    <div className="flex items-start justify-between mb-1">
                                        <span className={clsx(
                                            "text-xs font-bold px-2 py-0.5 rounded capitalize",
                                            event.type === 'hearing' ? "bg-red-100 text-red-800" : "bg-blue-100 text-blue-800"
                                        )}>
                                            {event.type}
                                        </span>
                                        <span className="text-xs text-gray-400">
                                            {format(event.date, "h:mm a")}
                                        </span>
                                    </div>
                                    <h4 className="font-medium text-gray-900 group-hover:text-primary transition-colors">
                                        {event.title}
                                    </h4>
                                    {event.caseId && (
                                        <div className="mt-2 text-xs text-gray-500 flex items-center">
                                            <Calculator className="w-3 h-3 mr-1" />
                                            Case File
                                        </div>
                                    )}
                                </div>
                            </Link>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}

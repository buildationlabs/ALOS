import { createClient } from '@/utils/supabase/server';
import { CalendarView, type CalendarEvent } from '@/components/calendar/CalendarView';
import { addDays, subDays } from 'date-fns';

export const metadata = {
    title: 'Calendar - ALOS',
    description: 'Manage upcoming hearings and filing deadlines.',
};

export default async function CalendarPage() {
    const supabase = await createClient();

    // Fetch cases with upcoming hearings or deadlines
    const { data: cases } = await supabase
        .from('cases')
        .select('id, client_name, case_type, next_hearing_date, filing_deadlines')
        .not('next_hearing_date', 'is', null);

    // Transform database rows into calendar events
    const events: CalendarEvent[] = (cases || []).map((c) => {
        const eventsList = [];

        // 1. Next Hearing
        if (c.next_hearing_date) {
            eventsList.push({
                id: `hearing-${c.id}`,
                title: `Hearing: ${c.client_name}`,
                date: new Date(c.next_hearing_date), // Ensure date object
                type: 'hearing' as const,
                caseId: c.id,
            });
        }

        // 2. Mock Filing Deadline (3 days before hearing)
        if (c.next_hearing_date) {
            const deadline = subDays(new Date(c.next_hearing_date), 3);
            eventsList.push({
                id: `filing-${c.id}`,
                title: `File Motions for ${c.client_name}`,
                date: deadline,
                type: 'deadline' as const,
                caseId: c.id,
            });
        }

        return eventsList;
    }).flat();

    // Add some random "Office" events for fullness (optional/demo)
    const today = new Date();
    events.push({
        id: 'office-meeting',
        title: 'Partner Meeting',
        date: addDays(today, 2),
        type: 'other',
        caseId: undefined
    });

    return (
        <div className="h-full flex flex-col">
            <div className="mb-6 flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Legal Calendar</h1>
                    <p className="text-sm text-gray-500">Track hearings, filings, and crucial deadlines.</p>
                </div>
                <div className="flex space-x-2">
                    <button className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-md hover:bg-primary-light">
                        + Add Event
                    </button>
                    <button className="px-4 py-2 bg-white border border-gray-300 text-gray-700 text-sm font-medium rounded-md hover:bg-gray-50">
                        Sync
                    </button>
                </div>
            </div>

            <CalendarView events={events} />
        </div>
    );
}

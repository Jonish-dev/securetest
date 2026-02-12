import { v4 as uuidv4 } from 'uuid';

export type AttemptStatus = 'active' | 'submitted' | 'expired' | 'locked' | 'error';

export interface LogEvent {
    id: string;
    eventType: string;
    timestamp: string; // ISO string (client reported)
    serverReceivedAt: string; // ISO string (server trusted)
    metadata: any;
}

export interface AttemptRecord {
    id: string;
    status: AttemptStatus;
    serverStartTime: string;
    durationMinutes: number;
    events: LogEvent[];
    submittedAt: string | null;
    lockedAt: string | null;
    violationScore: number;
}

// In-memory store (volatile, would be Redis/DB in prod)
const attempts = new Map<string, AttemptRecord>();

export const AttemptModel = {
    create: (durationMinutes: number): AttemptRecord => {
        const id = uuidv4();
        const record: AttemptRecord = {
            id,
            status: 'active',
            serverStartTime: new Date().toISOString(),
            durationMinutes,
            events: [],
            submittedAt: null,
            lockedAt: null,
            violationScore: 0,
        };
        attempts.set(id, record);
        return record;
    },

    get: (id: string): AttemptRecord | undefined => {
        return attempts.get(id);
    },

    updateStatus: (id: string, status: AttemptStatus) => {
        const record = attempts.get(id);
        if (record) {
            record.status = status;
            if (status === 'submitted') record.submittedAt = new Date().toISOString();
            if (status === 'locked') record.lockedAt = new Date().toISOString();
        }
    },

    addEvents: (id: string, events: Omit<LogEvent, 'serverReceivedAt'>[]) => {
        const record = attempts.get(id);
        if (record && record.status === 'active') { // Only accept logs if active
            const stampedEvents = events.map(e => ({
                ...e,
                serverReceivedAt: new Date().toISOString(),
            }));
            record.events.push(...stampedEvents);
        }
    },

    getRemainingSeconds: (id: string): number => {
        const record = attempts.get(id);
        if (!record) return 0;
        if (record.status !== 'active') return 0;

        const now = Date.now();
        const start = new Date(record.serverStartTime).getTime();
        const durationMs = record.durationMinutes * 60 * 1000;
        const end = start + durationMs;
        const remaining = Math.max(0, Math.ceil((end - now) / 1000));

        return remaining;
    }
};

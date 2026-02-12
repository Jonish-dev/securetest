import { v4 as uuidv4 } from 'uuid';
import { apiSlice, type LogEvent as ApiLogEvent } from '../store/apiSlice';
import { StorageService } from './storage';

export interface LogEvent {
    id: string;
    eventType: string;
    timestamp: string; // ISO string
    attemptId: string | null;
    questionId?: string;
    metadata: {
        browser?: string;
        focusState?: string;
        fullscreen?: boolean;
        networkStatus?: 'online' | 'offline';
        [key: string]: any;
    };
}

const BATCH_SIZE = 10;
const FLUSH_INTERVAL_MS = 10000;
const MAX_RETRIES = 3;
const DEDUP_WINDOW_MS = 500;

class LoggerServiceImpl {
    private flushTimer: number | null = null;
    private attemptId: string | null = null;
    private isLocked: boolean = false;
    private serverOffset: number = 0;
    private isFlushing: boolean = false;
    private retryCount: number = 0;
    private store: any = null;

    // Deduplication tracking
    private lastLogSignature: string = '';
    private lastLogTimestamp: number = 0;

    constructor() {
        this.startAutoFlush();

        window.addEventListener('beforeunload', () => {
            this.flush(true);
        });

        // Network-aware: Flush immediately on reconnect
        window.addEventListener('online', () => {
            console.log('[Logger] Reconnected. Flushing queue...');
            this.retryCount = 0;
            this.flush();
        });
    }

    setStore(store: any) {
        this.store = store;
    }

    setAttemptId(id: string) {
        this.attemptId = id;
    }

    setServerOffset(offset: number) {
        this.serverOffset = offset;
    }

    lock() {
        if (this.isLocked) return;
        this.flush(true);
        this.isLocked = true;
        console.log('[Logger] Frozen. No further logs will be accepted.');
    }

    log(eventType: string, metadata: LogEvent['metadata'] = {}, questionId?: string) {
        if (this.isLocked) return;

        // ─── 1. Deduplication ────────────────────────────────────
        const signature = `${eventType}:${questionId || ''}`;
        const now = Date.now();
        if (signature === this.lastLogSignature && (now - this.lastLogTimestamp) < DEDUP_WINDOW_MS) {
            return; // Suppress rapid duplicates
        }
        this.lastLogSignature = signature;
        this.lastLogTimestamp = now;

        // ─── 2. Enrichment ───────────────────────────────────────
        const event: LogEvent = {
            id: uuidv4(),
            eventType,
            timestamp: new Date(now + this.serverOffset).toISOString(),
            attemptId: this.attemptId,
            questionId,
            metadata: {
                browser: navigator.userAgent,
                focusState: document.visibilityState,
                fullscreen: !!document.fullscreenElement,
                networkStatus: navigator.onLine ? 'online' : 'offline',
                status: 'pending',
                ...metadata,
            },
        };

        // Persist immediately to IDB
        StorageService.db.addLogs([event]);

        // If high priority (e.g. red flag), try to flush immediately
        if (eventType.includes('LOCKED') || eventType.includes('SUBMITTED') || eventType.includes('CRITICAL')) {
            this.flush();
        }
    }

    private startAutoFlush() {
        if (this.flushTimer) return;
        this.flushTimer = window.setInterval(() => {
            if (navigator.onLine) {
                this.flush();
            }
        }, FLUSH_INTERVAL_MS);
    }

    async flush(isUrgent = false) {
        if (this.isFlushing && !isUrgent) return;
        if (!navigator.onLine && !isUrgent) return; // Pause if offline

        this.isFlushing = true;

        try {
            const pendingEvents = await StorageService.db.getLogs();
            if (pendingEvents.length === 0) {
                this.isFlushing = false;
                this.retryCount = 0;
                return;
            }

            // Batch send
            const batch = pendingEvents.slice(0, BATCH_SIZE);

            // Backend expects just { id, eventType, timestamp, metadata } mostly.
            // Our local LogEvent has extra fields. The API type is defined in events.ts.
            // We map it to ensure type safety.
            const apiEvents: ApiLogEvent[] = batch.map(e => ({
                id: e.id,
                eventType: e.eventType,
                timestamp: e.timestamp,
                metadata: e.metadata,
                // attemptId is sent in body
            }));

            if (this.attemptId) {
                if (isUrgent && typeof navigator.sendBeacon === 'function') {
                    // Manual Beacon implementation as RTK Query doesn't support it directly
                    const blob = new Blob([JSON.stringify({ attemptId: this.attemptId, events: apiEvents })], { type: 'application/json' });
                    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
                    const url = `${baseUrl}/events/batch`;
                    navigator.sendBeacon(url, blob);
                } else if (this.store) {
                    // Use RTK Query via store dispatch
                    await this.store.dispatch(apiSlice.endpoints.logEvents.initiate({
                        attemptId: this.attemptId,
                        events: apiEvents
                    })).unwrap();

                    // Success: Remove from IDB
                    const ids = batch.map(e => e.id);
                    await StorageService.db.clearLogs(ids);
                    this.retryCount = 0; // Reset retries on success
                }
            }

            // If there's more, schedule immediate next batch
            if (pendingEvents.length > BATCH_SIZE && !isUrgent) {
                setTimeout(() => this.flush(), 100);
            }
        } catch (error) {
            console.error('Failed to flush logs', error);

            // Retry logic with exponential backoff
            if (this.retryCount < MAX_RETRIES && !isUrgent) {
                this.retryCount++;
                const delay = Math.pow(2, this.retryCount) * 1000;
                console.log(`[Logger] Retrying flush in ${delay}ms (Attempt ${this.retryCount}/${MAX_RETRIES})`);
                setTimeout(() => this.flush(), delay);
            }
        } finally {
            this.isFlushing = false;
        }
    }
}

export const LoggerService = new LoggerServiceImpl();

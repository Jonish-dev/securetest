import { AttemptModel } from '../models/Attempt';
import { AppError } from '../utils/AppError';

export class EventService {
    static logBatch(attemptId: string, events: any[]) {
        if (!attemptId) {
            throw new AppError('Missing attemptId', 400);
        }
        if (!Array.isArray(events)) {
            throw new AppError('Invalid events payload', 400);
        }

        const attempt = AttemptModel.get(attemptId);
        if (!attempt) {
            // We throw 404 here, trusting the controller to handle it.
            // In a production system, we might log this as an anomaly.
            throw new AppError('Attempt not found', 404);
        }

        // Strict security: Reject logs if attempt is finalized (submitted/expired/locked)
        // This prevents post-exam tampering or spam.
        if (attempt.status !== 'active') {
            // We can silently drop or throw. 
            // Throwing 403 tells client to stop sending.
            throw new AppError('Attempt is finalized; logs rejected', 403);
        }

        // Basic validation of events structure could go here
        // For now, we trust the shape mostly but ensure they are objects
        const validEvents = events.filter(e => e && typeof e === 'object' && e.eventType);

        if (validEvents.length > 0) {
            AttemptModel.addEvents(attemptId, validEvents);
        }

        return { received: validEvents.length };
    }
}

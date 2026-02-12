import { AttemptModel } from '../models/Attempt';
import { AppError } from '../utils/AppError';

const DEFAULT_DURATION = parseInt(process.env.DEFAULT_DURATION_MINUTES || '60', 10);

export class AttemptService {
    static start(resumeAttemptId?: string) {
        if (resumeAttemptId) {
            const existing = AttemptModel.get(resumeAttemptId);
            if (existing && existing.status === 'active') {
                // Check if expired based on time before returning
                const remaining = AttemptModel.getRemainingSeconds(resumeAttemptId);
                if (remaining <= 0) {
                    AttemptModel.updateStatus(resumeAttemptId, 'expired');
                    throw new AppError('Attempt expired', 403);
                }
                return {
                    attemptId: existing.id,
                    durationMinutes: existing.durationMinutes,
                    serverStartTime: existing.serverStartTime,
                    restored: true
                };
            }
        }

        const newAttempt = AttemptModel.create(DEFAULT_DURATION);
        return {
            attemptId: newAttempt.id,
            durationMinutes: newAttempt.durationMinutes,
            serverStartTime: newAttempt.serverStartTime
        };
    }

    static getStatus(attemptId: string) {
        const attempt = AttemptModel.get(attemptId);
        if (!attempt) {
            throw new AppError('Attempt not found', 404);
        }

        const remainingSeconds = AttemptModel.getRemainingSeconds(attemptId);

        // Authoritative auto-expire
        if (remainingSeconds <= 0 && attempt.status === 'active') {
            AttemptModel.updateStatus(attemptId, 'expired');
            attempt.status = 'expired';
        }

        return {
            status: attempt.status,
            remainingSeconds,
            serverTime: new Date().toISOString()
        };
    }

    static submit(attemptId: string) {
        const attempt = AttemptModel.get(attemptId);
        if (!attempt) {
            throw new AppError('Attempt not found', 404);
        }

        if (attempt.status !== 'active') {
            throw new AppError('Attempt already finalized', 400);
        }

        AttemptModel.updateStatus(attemptId, 'submitted');
        return { success: true, submittedAt: new Date().toISOString() };
    }
}

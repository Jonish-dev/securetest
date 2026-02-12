import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';

// Simple in-memory cache for seen request IDs (TTL 5 mins)
// In production, use Redis
const seenRequestIds = new Map<string, number>();
const TTL_MS = 5 * 60 * 1000;

// Cleanup interval
setInterval(() => {
    const now = Date.now();
    for (const [id, timestamp] of seenRequestIds.entries()) {
        if (now - timestamp > TTL_MS) {
            seenRequestIds.delete(id);
        }
    }
}, 60 * 1000);

export const replayProtection = (req: Request, res: Response, next: NextFunction) => {
    // Only strictly enforce for state-changing methods
    if (req.method === 'GET') return next();

    const requestId = req.header('X-Request-Id');

    if (!requestId) {
        // Enforce presence of header
        // For now, warn or error? Let's error for strict security
        // But maybe allow if strict mode is off?
        // Let's enforce it.
        return next(new AppError('Missing X-Request-Id header', 400));
    }

    if (seenRequestIds.has(requestId)) {
        return next(new AppError('Duplicate request detected (Replay Attack)', 409));
    }

    seenRequestIds.set(requestId, Date.now());
    next();
};

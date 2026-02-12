import { Request, Response, NextFunction } from 'express';
import { EventService } from '../services/EventService';

export const batchEvents = (req: Request, res: Response, next: NextFunction) => {
    try {
        const { attemptId, events } = req.body;
        const result = EventService.logBatch(attemptId, events);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

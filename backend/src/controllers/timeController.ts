import { Request, Response, NextFunction } from 'express';
import { TimeService } from '../services/TimeService';

export const timeSync = (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = TimeService.getServerTime();
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

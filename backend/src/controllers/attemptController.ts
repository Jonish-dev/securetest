import { Request, Response, NextFunction } from 'express';
import { AttemptService } from '../services/AttemptService';

export const startAttempt = (req: Request, res: Response, next: NextFunction) => {
    try {
        const { resumeAttemptId } = req.body;
        const result = AttemptService.start(resumeAttemptId);

        // Use 200 for resume, 201 for create? Service returns opaque result.
        // We can check if 'restored' is present to decide status code if strict correctness matters.
        const status = (result as any).restored ? 200 : 201;

        res.status(status).json(result);
    } catch (error) {
        next(error);
    }
};

export const getAttemptStatus = (req: Request, res: Response, next: NextFunction) => {
    try {
        const attemptId = req.params.attemptId as string;
        const result = AttemptService.getStatus(attemptId);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

export const submitAttempt = (req: Request, res: Response, next: NextFunction) => {
    try {
        const { attemptId } = req.body;
        const result = AttemptService.submit(attemptId);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
};

import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal Server Error';

    // Log the error
    console.error(`[Error] ${statusCode} - ${message}`, err);

    res.status(statusCode).json({
        status: 'error',
        statusCode,
        message,
        // Only show stack in dev
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
};

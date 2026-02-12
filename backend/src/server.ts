import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import { replayProtection } from './middlewares/replayProtection';
import routes from './routes';
import { errorHandler } from './middlewares/errorHandler';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Security & Utility Middleware ───────────────────────────
app.use(helmet());
app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '1mb' })); // Limit body size
app.use(replayProtection); // Prevent replay attacks

// ─── Rate Limiting ───────────────────────────────────────────
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 500, // Limit each IP to 500 requests per window
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', apiLimiter);

// ─── Routes ──────────────────────────────────────────────────
app.use('/api', routes);

// ─── Error Handling ──────────────────────────────────────────
app.use(errorHandler);

// ─── Server Start ────────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`
    🛡️  Secure Assessment Backend
    🚀  Server running on http://localhost:${PORT}
    ALLOWED_ORIGIN: ${process.env.CORS_ORIGIN}
    `);
});

export default app;

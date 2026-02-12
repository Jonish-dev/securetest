import { Router } from 'express';
import { startAttempt, getAttemptStatus, submitAttempt } from '../controllers/attemptController';
import { batchEvents } from '../controllers/eventsController';
import { timeSync } from '../controllers/timeController';

const router = Router();

// Attempt Lifecycle
router.post('/attempt/start', startAttempt);
router.get('/attempt/:attemptId/status', getAttemptStatus);
router.post('/attempt/submit', submitAttempt);

// Event Logging
router.post('/events/batch', batchEvents);

// Time Sync
router.get('/time-sync', timeSync);

export default router;

import { configureStore } from '@reduxjs/toolkit';
import { apiSlice } from './apiSlice';

import attemptReducer from '../modules/attempt/attemptSlice';
import timerReducer from '../modules/timer/timerSlice';
import enforcementReducer from '../modules/enforcement/enforcementSlice';
import quizReducer from '../modules/quiz/quizSlice';

export const store = configureStore({
    reducer: {
        [apiSlice.reducerPath]: apiSlice.reducer,
        attempt: attemptReducer,
        timer: timerReducer,
        enforcement: enforcementReducer,
        quiz: quizReducer,
    },
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({
            serializableCheck: false,
        }).concat(apiSlice.middleware),
});

export type AppDispatch = typeof store.dispatch;
export type RootState = ReturnType<typeof store.getState>;

import type { Question } from './types';

/**
 * 10 sample assessment questions.
 * - 6 Multiple Choice
 * - 2 Short Answer
 * - 2 Problem Solving (text-based)
 */
export const QUESTIONS: Question[] = [
    // ─── Multiple Choice (6) ─────────────────────────────────

    {
        id: 'q1',
        index: 0,
        type: 'choice',
        section: 'Multiple Choice',
        text: 'Which of the following is NOT a valid HTTP status code category?',
        required: true,
        options: [
            { id: 'a', label: '1xx — Informational' },
            { id: 'b', label: '2xx — Success' },
            { id: 'c', label: '6xx — Server Maintenance' },
            { id: 'd', label: '5xx — Server Error' },
        ],
    },
    {
        id: 'q2',
        index: 1,
        type: 'choice',
        section: 'Multiple Choice',
        text: 'What is the time complexity of binary search on a sorted array of n elements?',
        required: true,
        options: [
            { id: 'a', label: 'O(n)' },
            { id: 'b', label: 'O(log n)' },
            { id: 'c', label: 'O(n log n)' },
            { id: 'd', label: 'O(1)' },
        ],
    },
    {
        id: 'q3',
        index: 2,
        type: 'choice',
        section: 'Multiple Choice',
        text: 'In a relational database, what does ACID stand for?',
        required: true,
        options: [
            { id: 'a', label: 'Atomicity, Consistency, Isolation, Durability' },
            { id: 'b', label: 'Association, Concurrency, Integrity, Distribution' },
            { id: 'c', label: 'Abstraction, Consistency, Inheritance, Dependency' },
            { id: 'd', label: 'Atomicity, Compilation, Isolation, Debugging' },
        ],
    },
    {
        id: 'q4',
        index: 3,
        type: 'choice',
        section: 'Multiple Choice',
        text: 'Which data structure uses FIFO (First In, First Out) ordering?',
        required: true,
        options: [
            { id: 'a', label: 'Stack' },
            { id: 'b', label: 'Queue' },
            { id: 'c', label: 'Binary Tree' },
            { id: 'd', label: 'Hash Map' },
        ],
    },
    {
        id: 'q5',
        index: 4,
        type: 'choice',
        section: 'Multiple Choice',
        text: 'What does the "S" in SOLID principles stand for?',
        required: true,
        options: [
            { id: 'a', label: 'Substitution Principle' },
            { id: 'b', label: 'Single Responsibility Principle' },
            { id: 'c', label: 'Separation of Concerns' },
            { id: 'd', label: 'Static Typing Principle' },
        ],
    },
    {
        id: 'q6',
        index: 5,
        type: 'choice',
        section: 'Multiple Choice',
        text: 'Which of the following is true about TCP compared to UDP?',
        required: true,
        options: [
            { id: 'a', label: 'TCP is connectionless' },
            { id: 'b', label: 'TCP guarantees ordered delivery' },
            { id: 'c', label: 'UDP provides error correction' },
            { id: 'd', label: 'TCP is faster than UDP' },
        ],
    },

    // ─── Short Answer (2) ────────────────────────────────────

    {
        id: 'q7',
        index: 6,
        type: 'text',
        section: 'Short Answer',
        text: 'Explain the difference between a process and a thread. Provide at least two key distinctions.',
        required: true,
    },
    {
        id: 'q8',
        index: 7,
        type: 'text',
        section: 'Short Answer',
        text: 'What is a race condition? Describe a scenario where it might occur and how you would prevent it.',
        required: true,
    },

    // ─── Problem Solving (2) ─────────────────────────────────

    {
        id: 'q9',
        index: 8,
        type: 'text',
        section: 'Problem Solving',
        text: 'You have an array of integers. Write the logic (pseudocode or description) for an algorithm that finds the two numbers which sum to a given target. What is the most efficient time complexity you can achieve?',
        required: true,
    },
    {
        id: 'q10',
        index: 9,
        type: 'text',
        section: 'Problem Solving',
        text: 'A web application is experiencing intermittent 504 Gateway Timeout errors during peak traffic. Describe your systematic approach to diagnosing and resolving this issue. Include at least three potential root causes.',
        required: true,
    },
];

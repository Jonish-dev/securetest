/**
 * TabGuardService
 * 
 * Leader-election based multi-tab detection using BroadcastChannel + localStorage heartbeat.
 * Only one tab may hold the exam session at a time.
 */

import { v4 as uuidv4 } from 'uuid';
import { LoggerService } from './logger';

const CHANNEL_NAME = 'secure_assessment_tab_guard';
const LEADER_KEY = 'tabGuard:leaderId';
const LEADER_TS_KEY = 'tabGuard:leaderTimestamp';
const HEARTBEAT_MS = 2000;
const STALE_THRESHOLD_MS = 6000;

type ViolationCallback = (type: string, metadata?: Record<string, any>) => void;

interface TabMessage {
    type: 'HEARTBEAT' | 'CLAIM_LEADER' | 'CHALLENGE' | 'RELINQUISH';
    tabId: string;
    timestamp: number;
}

class TabGuardServiceImpl {
    private tabId = uuidv4();
    private channel: BroadcastChannel | null = null;
    private heartbeatTimer: number | null = null;
    private staleCheckTimer: number | null = null;
    private isLeader = false;
    private onViolation: ViolationCallback | null = null;
    private active = false;

    init(onViolation: ViolationCallback) {
        // If already active, tear down first to avoid duplicate listeners/timers
        if (this.active) {
            this.destroy();
        }

        this.onViolation = onViolation;
        this.active = true;

        try {
            this.channel = new BroadcastChannel(CHANNEL_NAME);
            this.channel.onmessage = (e: MessageEvent<TabMessage>) => this.handleMessage(e.data);
        } catch {
            // BroadcastChannel not supported — fall through to localStorage only
        }

        this.tryClaimLeader();
        this.startHeartbeat();
        this.startStaleCheck();
    }

    private tryClaimLeader() {
        const existingLeader = localStorage.getItem(LEADER_KEY);
        const existingTs = Number(localStorage.getItem(LEADER_TS_KEY) || '0');

        if (!existingLeader || Date.now() - existingTs > STALE_THRESHOLD_MS) {
            // No leader or stale leader — claim
            if (existingLeader && existingLeader !== this.tabId) {
                LoggerService.log('TAB_CONTROL_TRANSFERRED', {
                    fromTabId: existingLeader,
                    toTabId: this.tabId,
                    reason: 'stale_leader',
                });
            }
            this.becomeLeader();
        } else if (existingLeader !== this.tabId) {
            // Another tab is leader — this is a duplicate
            this.reportDuplicate('init');
        }
    }

    private becomeLeader() {
        this.isLeader = true;
        localStorage.setItem(LEADER_KEY, this.tabId);
        localStorage.setItem(LEADER_TS_KEY, String(Date.now()));
        this.broadcast({ type: 'CLAIM_LEADER', tabId: this.tabId, timestamp: Date.now() });
    }

    private startHeartbeat() {
        this.heartbeatTimer = window.setInterval(() => {
            if (this.isLeader) {
                localStorage.setItem(LEADER_TS_KEY, String(Date.now()));
                this.broadcast({ type: 'HEARTBEAT', tabId: this.tabId, timestamp: Date.now() });
            }
        }, HEARTBEAT_MS);
    }

    private startStaleCheck() {
        this.staleCheckTimer = window.setInterval(() => {
            if (this.isLeader) return;

            const leaderTs = Number(localStorage.getItem(LEADER_TS_KEY) || '0');
            if (Date.now() - leaderTs > STALE_THRESHOLD_MS) {
                LoggerService.log('TAB_CONTROL_TRANSFERRED', {
                    fromTabId: localStorage.getItem(LEADER_KEY),
                    toTabId: this.tabId,
                    reason: 'leader_stale',
                });
                this.becomeLeader();
            }
        }, STALE_THRESHOLD_MS);
    }

    private handleMessage(msg: TabMessage) {
        if (msg.tabId === this.tabId) return; // Ignore own messages

        switch (msg.type) {
            case 'HEARTBEAT':
                if (this.isLeader) {
                    // Another tab also thinks it's leader — challenge
                    this.broadcast({ type: 'CHALLENGE', tabId: this.tabId, timestamp: Date.now() });
                    this.reportDuplicate('heartbeat_conflict');
                }
                break;

            case 'CLAIM_LEADER':
                if (this.isLeader) {
                    // Takeover attempt
                    LoggerService.log('TAB_TAKEOVER_ATTEMPT', {
                        challengerTabId: msg.tabId,
                        currentTabId: this.tabId,
                    });
                    this.onViolation?.('TAB_TAKEOVER_ATTEMPT', { challengerTabId: msg.tabId });
                } else {
                    this.reportDuplicate('new_leader_claimed');
                }
                break;

            case 'CHALLENGE':
                // Another leader exists — both tabs detected
                this.reportDuplicate('challenge_received');
                break;

            case 'RELINQUISH':
                if (!this.isLeader) {
                    this.becomeLeader();
                    LoggerService.log('TAB_CONTROL_TRANSFERRED', {
                        fromTabId: msg.tabId,
                        toTabId: this.tabId,
                        reason: 'relinquished',
                    });
                }
                break;
        }
    }

    private reportDuplicate(trigger: string) {
        LoggerService.log('MULTIPLE_TAB_DETECTED', { trigger, tabId: this.tabId });
        this.onViolation?.('multiple_tabs_active', { trigger, tabId: this.tabId });
    }

    private broadcast(msg: TabMessage) {
        try {
            this.channel?.postMessage(msg);
        } catch { /* channel may be closed */ }
    }

    destroy() {
        if (!this.active) return;
        this.active = false;

        if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
        if (this.staleCheckTimer) clearInterval(this.staleCheckTimer);

        if (this.isLeader) {
            this.broadcast({ type: 'RELINQUISH', tabId: this.tabId, timestamp: Date.now() });
            localStorage.removeItem(LEADER_KEY);
            localStorage.removeItem(LEADER_TS_KEY);
        }

        try { this.channel?.close(); } catch { /* ignore */ }
        this.channel = null;
        this.onViolation = null;
    }
}

export const TabGuardService = new TabGuardServiceImpl();

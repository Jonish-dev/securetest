/**
 * KeyboardGuard
 * 
 * Intercepts and blocks dangerous keyboard shortcuts.
 * Logs all blocked attempts with the exact key combination.
 * 
 * Key fixes applied:
 * - Case-insensitive key matching (e.key can vary with CapsLock / Shift)
 * - stopImmediatePropagation to block ALL downstream listeners
 * - keyup listener for PrintScreen (which fires only on keyup in most browsers)
 * - Clipboard events (copy/cut/paste/selectstart) blocked at document level
 * - Additional shortcuts blocked: Ctrl+U, Ctrl+S, Ctrl+G, Ctrl+F, Ctrl+L, etc.
 */

import { LoggerService } from './logger';

type ViolationCallback = (type: string, metadata?: Record<string, any>) => void;

interface ShortcutRule {
    /** Human-readable name */
    name: string;
    /** Event type to log */
    eventType: string;
    /** Violation type to dispatch */
    violationType: string;
    /** Violation score weight */
    points: number;
    /** Match function — receives event with key already lowercased via wrapper */
    match: (e: KeyboardEvent, keyLower: string) => boolean;
}

/**
 * All match functions receive the original event PLUS a pre-lowered key string
 * so that CapsLock / Shift state never causes a missed match.
 */
const SHORTCUT_RULES: ShortcutRule[] = [
    // ─── Clipboard ────────────────────────────────────────────
    {
        name: 'Ctrl+C (Copy)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'copy_attempt',
        points: 1,
        match: (e, k) => (e.ctrlKey || e.metaKey) && !e.shiftKey && k === 'c',
    },
    {
        name: 'Ctrl+V (Paste)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'paste_attempt',
        points: 1,
        match: (e, k) => (e.ctrlKey || e.metaKey) && !e.shiftKey && k === 'v',
    },
    {
        name: 'Ctrl+X (Cut)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'cut_attempt',
        points: 1,
        match: (e, k) => (e.ctrlKey || e.metaKey) && !e.shiftKey && k === 'x',
    },
    {
        name: 'Ctrl+A (Select All)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'select_all_attempt',
        points: 1,
        match: (e, k) => (e.ctrlKey || e.metaKey) && !e.shiftKey && k === 'a',
    },

    // ─── DevTools ─────────────────────────────────────────────
    {
        name: 'Ctrl+Shift+I (DevTools)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'devtools_shortcut',
        points: 5,
        match: (e, k) => (e.ctrlKey || e.metaKey) && e.shiftKey && k === 'i',
    },
    {
        name: 'Ctrl+Shift+J (Console)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'devtools_shortcut',
        points: 5,
        match: (e, k) => (e.ctrlKey || e.metaKey) && e.shiftKey && k === 'j',
    },
    {
        name: 'Ctrl+Shift+C (Inspector)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'devtools_shortcut',
        points: 5,
        match: (e, k) => (e.ctrlKey || e.metaKey) && e.shiftKey && k === 'c',
    },
    {
        name: 'F12 (DevTools)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'devtools_shortcut',
        points: 5,
        match: (e, _k) => e.key === 'F12',
    },
    {
        name: 'Ctrl+U (View Source)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'devtools_shortcut',
        points: 5,
        match: (e, k) => (e.ctrlKey || e.metaKey) && !e.shiftKey && k === 'u',
    },

    // ─── Print ────────────────────────────────────────────────
    {
        name: 'Ctrl+P (Print)',
        eventType: 'PRINT_ATTEMPT',
        violationType: 'print_attempt',
        points: 3,
        match: (e, k) => (e.ctrlKey || e.metaKey) && k === 'p',
    },

    // ─── Save / Find / Location bar ──────────────────────────
    {
        name: 'Ctrl+S (Save Page)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'save_page_attempt',
        points: 2,
        match: (e, k) => (e.ctrlKey || e.metaKey) && !e.shiftKey && k === 's',
    },
    {
        name: 'Ctrl+F (Find)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'find_attempt',
        points: 1,
        match: (e, k) => (e.ctrlKey || e.metaKey) && !e.shiftKey && k === 'f',
    },
    {
        name: 'Ctrl+G (Find Next)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'find_attempt',
        points: 1,
        match: (e, k) => (e.ctrlKey || e.metaKey) && k === 'g',
    },
    {
        name: 'Ctrl+L (Location Bar)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'location_bar_attempt',
        points: 2,
        match: (e, k) => (e.ctrlKey || e.metaKey) && !e.shiftKey && k === 'l',
    },
    {
        name: 'Ctrl+D (Bookmark)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'bookmark_attempt',
        points: 1,
        match: (e, k) => (e.ctrlKey || e.metaKey) && !e.shiftKey && k === 'd',
    },

    // ─── Tab switching ────────────────────────────────────────
    {
        name: 'Ctrl+Tab (Switch Tab)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'tab_switch_shortcut',
        points: 1,
        match: (e, _k) => e.ctrlKey && e.key === 'Tab',
    },
    {
        name: 'Ctrl+W (Close Tab)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'close_tab_attempt',
        points: 3,
        match: (e, k) => (e.ctrlKey || e.metaKey) && k === 'w',
    },
    {
        name: 'Ctrl+N (New Window)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'new_window_attempt',
        points: 2,
        match: (e, k) => (e.ctrlKey || e.metaKey) && !e.shiftKey && k === 'n',
    },
    {
        name: 'Ctrl+T (New Tab)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'new_tab_attempt',
        points: 2,
        match: (e, k) => (e.ctrlKey || e.metaKey) && !e.shiftKey && k === 't',
    },
    {
        name: 'Ctrl+Shift+T (Reopen Tab)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'reopen_tab_attempt',
        points: 2,
        match: (e, k) => (e.ctrlKey || e.metaKey) && e.shiftKey && k === 't',
    },

    // ─── Refresh ──────────────────────────────────────────────
    {
        name: 'Ctrl+R (Refresh)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'refresh_attempt',
        points: 1,
        match: (e, k) => (e.ctrlKey || e.metaKey) && !e.shiftKey && k === 'r',
    },
    {
        name: 'Ctrl+Shift+R (Hard Refresh)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'hard_refresh_attempt',
        points: 1,
        match: (e, k) => (e.ctrlKey || e.metaKey) && e.shiftKey && k === 'r',
    },
    {
        name: 'F5 (Refresh)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'refresh_attempt',
        points: 1,
        match: (e, _k) => e.key === 'F5',
    },

    // ─── Screenshot (PrintScreen) ─────────────────────────────
    {
        name: 'PrintScreen',
        eventType: 'SCREENSHOT_SUSPECTED',
        violationType: 'screenshot_suspected',
        points: 3,
        match: (e, _k) => e.key === 'PrintScreen',
    },

    // ─── History navigation ───────────────────────────────────
    {
        name: 'Alt+Left (Back)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'history_navigation',
        points: 2,
        match: (e, _k) => e.altKey && e.key === 'ArrowLeft',
    },
    {
        name: 'Alt+Right (Forward)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'history_navigation',
        points: 2,
        match: (e, _k) => e.altKey && e.key === 'ArrowRight',
    },

    // ─── Misc dangerous shortcuts ─────────────────────────────
    {
        name: 'Ctrl+Shift+Delete (Clear Data)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'clear_data_shortcut',
        points: 3,
        match: (e, _k) => (e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Delete',
    },
    {
        name: 'Alt+F4 (Close Window)',
        eventType: 'SHORTCUT_BLOCKED',
        violationType: 'close_window_attempt',
        points: 3,
        match: (e, _k) => e.altKey && e.key === 'F4',
    },
];

class KeyboardGuardImpl {
    private onViolation: ViolationCallback | null = null;
    private active = false;
    private boundKeyDown: ((e: KeyboardEvent) => void) | null = null;
    private boundKeyUp: ((e: KeyboardEvent) => void) | null = null;
    private boundPrintHandler: ((e: Event) => void) | null = null;
    private boundClipboardHandler: ((e: Event) => void) | null = null;
    private boundDragHandler: ((e: Event) => void) | null = null;
    private boundSelectHandler: ((e: Event) => void) | null = null;

    init(onViolation: ViolationCallback) {
        // If already active, tear down first to avoid duplicate listeners
        if (this.active) {
            this.destroy();
        }

        this.onViolation = onViolation;
        this.active = true;

        this.boundKeyDown = this.handleKeyDown.bind(this);
        this.boundKeyUp = this.handleKeyUp.bind(this);
        this.boundPrintHandler = this.handleBeforePrint.bind(this);
        this.boundClipboardHandler = this.handleClipboard.bind(this);
        this.boundDragHandler = this.handleDrag.bind(this);
        this.boundSelectHandler = this.handleSelectStart.bind(this);

        // Capture phase (true) ensures we fire BEFORE any other listener
        document.addEventListener('keydown', this.boundKeyDown, true);
        document.addEventListener('keyup', this.boundKeyUp, true);
        window.addEventListener('beforeprint', this.boundPrintHandler);

        // Block clipboard at the DOM event level (backup — even if keydown is missed)
        document.addEventListener('copy', this.boundClipboardHandler, true);
        document.addEventListener('cut', this.boundClipboardHandler, true);
        document.addEventListener('paste', this.boundClipboardHandler, true);

        // Block drag operations (prevents drag-copy of text)
        document.addEventListener('dragstart', this.boundDragHandler, true);

        // Block text selection via mouse (selectstart)
        document.addEventListener('selectstart', this.boundSelectHandler, true);
    }

    /** Main handler for keydown events */
    private handleKeyDown(e: KeyboardEvent) {
        const keyLower = e.key.toLowerCase();

        for (const rule of SHORTCUT_RULES) {
            if (rule.match(e, keyLower)) {
                // Triple-block: prevent default, stop to parent, stop siblings
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                (e as any).returnValue = false;

                LoggerService.log(rule.eventType, {
                    shortcut: rule.name,
                    key: e.key,
                    code: e.code,
                    ctrlKey: e.ctrlKey,
                    shiftKey: e.shiftKey,
                    metaKey: e.metaKey,
                    altKey: e.altKey,
                });

                this.onViolation?.(rule.violationType, {
                    shortcut: rule.name,
                });

                return; // Only match first rule
            }
        }
    }

    /** 
     * Handle keyup — PrintScreen only fires on keyup in most browsers.
     * Also catches any key-up events for keys we blocked on keydown.
     */
    private handleKeyUp(e: KeyboardEvent) {
        if (e.key === 'PrintScreen') {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();

            LoggerService.log('SCREENSHOT_SUSPECTED', {
                shortcut: 'PrintScreen (keyup)',
                key: e.key,
            });

            this.onViolation?.('screenshot_suspected', {
                shortcut: 'PrintScreen (keyup)',
            });
        }
    }

    /** Block clipboard events at the DOM level */
    private handleClipboard(e: Event) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        const eventType = e.type; // 'copy' | 'cut' | 'paste'
        LoggerService.log('CLIPBOARD_BLOCKED', {
            clipboardEvent: eventType,
            source: 'dom_event',
        });

        this.onViolation?.(`${eventType}_attempt`, {
            source: 'clipboard_event',
        });
    }

    /** Block drag to prevent drag-copy text extraction */
    private handleDrag(e: Event) {
        e.preventDefault();
        e.stopPropagation();

        LoggerService.log('DRAG_BLOCKED', { source: 'dragstart_event' });
    }

    /** Block text selection via mouse to prevent copy */
    private handleSelectStart(e: Event) {
        // Allow selection inside input/textarea elements for usability
        const target = e.target as HTMLElement;
        const tagName = target?.tagName?.toLowerCase();
        if (tagName === 'input' || tagName === 'textarea' || target?.isContentEditable) {
            return; // Allow typing in form fields
        }

        e.preventDefault();
        e.stopPropagation();
    }

    private handleBeforePrint(e: Event) {
        e.preventDefault();
        LoggerService.log('PRINT_ATTEMPT', { source: 'beforeprint_event' });
        this.onViolation?.('print_attempt', { source: 'beforeprint_event' });
    }

    destroy() {
        if (!this.active) return;
        this.active = false;
        if (this.boundKeyDown) document.removeEventListener('keydown', this.boundKeyDown, true);
        if (this.boundKeyUp) document.removeEventListener('keyup', this.boundKeyUp, true);
        if (this.boundPrintHandler) window.removeEventListener('beforeprint', this.boundPrintHandler);
        if (this.boundClipboardHandler) {
            document.removeEventListener('copy', this.boundClipboardHandler, true);
            document.removeEventListener('cut', this.boundClipboardHandler, true);
            document.removeEventListener('paste', this.boundClipboardHandler, true);
        }
        if (this.boundDragHandler) document.removeEventListener('dragstart', this.boundDragHandler, true);
        if (this.boundSelectHandler) document.removeEventListener('selectstart', this.boundSelectHandler, true);
        this.boundKeyDown = null;
        this.boundKeyUp = null;
        this.boundPrintHandler = null;
        this.boundClipboardHandler = null;
        this.boundDragHandler = null;
        this.boundSelectHandler = null;
        this.onViolation = null;
    }
}

export const KeyboardGuard = new KeyboardGuardImpl();

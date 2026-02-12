/**
 * StorageService
 * Wraps localStorage to provide a unified interface, potential encryption hooks,
 * and error handling.
 */

const PREFIX = 'secure-assessment:';

export const StorageService = {
    /**
     * Set a value in localStorage with the app prefix
     */
    setItem: (key: string, value: any) => {
        try {
            const serializedValue = JSON.stringify(value);
            localStorage.setItem(`${PREFIX}${key}`, serializedValue);
        } catch (error) {
            console.error('StorageService: setItem failed', error);
        }
    },

    /**
     * Get a value from localStorage
     */
    getItem: <T>(key: string): T | null => {
        try {
            const item = localStorage.getItem(`${PREFIX}${key}`);
            if (!item) return null;
            return JSON.parse(item) as T;
        } catch (error) {
            console.error('StorageService: getItem failed', error);
            return null;
        }
    },

    /**
     * Remove a value from localStorage
     */
    removeItem: (key: string) => {
        try {
            localStorage.removeItem(`${PREFIX}${key}`);
        } catch (error) {
            console.error('StorageService: removeItem failed', error);
        }
    },

    /**
     * Clear all app-related keys
     */
    clearAll: () => {
        try {
            Object.keys(localStorage).forEach((key) => {
                if (key.startsWith(PREFIX)) {
                    localStorage.removeItem(key);
                }
            });
        } catch (error) {
            console.error('StorageService: clearAll failed', error);
        }
    },

    // IndexedDB Helper for Logs
    db: {
        dbName: 'SecureAssessmentDB',
        storeName: 'logs',
        version: 1,

        async open(): Promise<IDBDatabase> {
            return new Promise((resolve, reject) => {
                const request = indexedDB.open(this.dbName, this.version);

                request.onupgradeneeded = (event: any) => {
                    const db = event.target.result;
                    if (!db.objectStoreNames.contains(this.storeName)) {
                        db.createObjectStore(this.storeName, { keyPath: 'id' });
                    }
                };

                request.onsuccess = (event: any) => resolve(event.target.result);
                request.onerror = (event: any) => reject(event.target.error);
            });
        },

        async addLogs(logs: any[]): Promise<void> {
            try {
                const db = await this.open();
                const tx = db.transaction(this.storeName, 'readwrite');
                const store = tx.objectStore(this.storeName);

                logs.forEach(log => store.put(log));

                return new Promise((resolve, reject) => {
                    tx.oncomplete = () => resolve();
                    tx.onerror = () => reject(tx.error);
                });
            } catch (e) {
                console.error("IndexedDB Add Failed", e);
            }
        },

        async getLogs(): Promise<any[]> {
            try {
                const db = await this.open();
                return new Promise((resolve, reject) => {
                    const tx = db.transaction(this.storeName, 'readonly');
                    const store = tx.objectStore(this.storeName);
                    const request = store.getAll();

                    request.onsuccess = () => resolve(request.result);
                    request.onerror = () => reject(request.error);
                });
            } catch (e) {
                console.error("IndexedDB Get Failed", e);
                return [];
            }
        },

        async clearLogs(logIds: string[]): Promise<void> {
            try {
                const db = await this.open();
                const tx = db.transaction(this.storeName, 'readwrite');
                const store = tx.objectStore(this.storeName);

                logIds.forEach(id => store.delete(id));

                return new Promise((resolve, reject) => {
                    tx.oncomplete = () => resolve();
                    tx.onerror = () => reject(tx.error);
                });
            } catch (e) {
                console.error("IndexedDB Clear Failed", e);
            }
        }
    }
};

export class TimeService {
    static getServerTime() {
        return {
            serverTime: new Date().toISOString()
        };
    }
}

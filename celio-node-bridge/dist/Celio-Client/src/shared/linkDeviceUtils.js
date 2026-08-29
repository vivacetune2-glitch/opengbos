"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LinkDeviceUtils = void 0;
const common_1 = require("./linkExchange/common");
class LinkDeviceUtils {
    static sendCancel(statusEmitter) {
        return new Promise((resolve, reject) => {
            statusEmitter
                .receiveCommand(common_1.CommandType.Cancel, new Uint8Array(0))
                .then(ok => {
                if (!ok) {
                    reject(new Error('Failed to send Cancel command'));
                    return;
                }
                resolve();
            });
        });
    }
    static enableLinkMode(statusEmitter, mode = common_1.LinkMode.onlineLink, variant) {
        let args = new Uint8Array(variant === undefined ? 1 : 2);
        args[0] = mode;
        if (variant !== undefined) {
            args[1] = variant;
        }
        return new Promise((resolve, reject) => {
            statusEmitter
                .receiveCommand(common_1.CommandType.SetMode, args)
                .then(ok => {
                if (!ok) {
                    reject(new Error('Failed to send SetMode command'));
                    return;
                }
                resolve();
            });
        });
    }
    static createReadyPromise(statusEmitter, timeoutMs = 2500) {
        return new Promise((resolve, reject) => {
            const subscription = statusEmitter
                .status$()
                .subscribe(status => {
                console.log("Status: " +
                    common_1.LinkStatus[status]);
                if (status ===
                    common_1.LinkStatus.DeviceReady) {
                    cleanup();
                    resolve();
                }
            });
            const timer = setTimeout(() => {
                cleanup();
                reject(new Error('Timed out waiting for device to get ready'));
            }, timeoutMs);
            const cleanup = () => {
                clearTimeout(timer);
                subscription.unsubscribe();
            };
        });
    }
    static async tryEnableLinkMode(statusEmitter, mode = common_1.LinkMode.onlineLink, variant) {
        const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
        const waitForReady = this.createReadyPromise(statusEmitter);
        await this.sendCancel(statusEmitter);
        await delay(500);
        await this.enableLinkMode(statusEmitter, mode, variant);
        await waitForReady;
    }
}
exports.LinkDeviceUtils = LinkDeviceUtils;

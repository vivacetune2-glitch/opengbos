"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatusEmitterLinkDevice = void 0;
const statusEmitter_abstract_1 = require("./statusEmitter.abstract");
const rxjs_1 = require("rxjs");
class StatusEmitterLinkDevice extends statusEmitter_abstract_1.StatusEmitterAbstract {
    constructor(linkDeviceServe) {
        super();
        this.linkDeviceServe = linkDeviceServe;
        this.subscriptions = new rxjs_1.Subscription();
        this.subscriptions.add(this.linkDeviceServe
            .statusEvents$
            .subscribe((status) => {
            this.statusSubject.next(status);
        }));
        this.subscriptions.add(this.linkDeviceServe
            .dataEvents$
            .subscribe((data) => {
            this.dataSubject.next(data);
        }));
    }
    receiveCommand(command, args = new Uint8Array(0)) {
        return this.linkDeviceServe.sendCommand(command, args);
    }
    receiveData(data) {
        return this.linkDeviceServe.sendData(data);
    }
    destroy() {
        this.subscriptions.unsubscribe();
    }
}
exports.StatusEmitterLinkDevice = StatusEmitterLinkDevice;

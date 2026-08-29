"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandEmitterSocketIO = void 0;
const commandEmitter_abstract_1 = require("./commandEmitter.abstract");
const rxjs_1 = require("rxjs");
class CommandEmitterSocketIO extends commandEmitter_abstract_1.CommandEmitterAbstract {
    constructor(websocketService) {
        super();
        this.websocketService = websocketService;
        this.subscriptions = new rxjs_1.Subscription();
        this.subscriptions.add(this.websocketService
            .fromEventWithAck('deviceData')
            .subscribe(({ data, ack }) => {
            ack(true); //FIXME better ack handling
            this.dataSubject.next(data);
        }));
        this.subscriptions.add(this.websocketService
            .fromEvent('deviceCommand')
            .subscribe((commandPacket) => {
            this.commandSubject.next(commandPacket);
        }));
        this.subscriptions.add(this.websocketService
            .fromEvent('sessionClose')
            .subscribe(() => {
            console.log("LinkSession: Unsubscribing from events...");
            this.closeSubject.next();
            this.destroy();
        }));
    }
    receiveData(data) {
        this.websocketService.emit('deviceData', data);
    }
    receiveStatus(status) {
        this.websocketService.emit('deviceStatus', status);
    }
    destroy() {
        this.subscriptions.unsubscribe();
    }
}
exports.CommandEmitterSocketIO = CommandEmitterSocketIO;

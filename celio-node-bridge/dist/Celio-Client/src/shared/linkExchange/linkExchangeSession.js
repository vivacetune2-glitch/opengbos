"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LinkExchangeSession = void 0;
const rxjs_1 = require("rxjs");
const uuid_1 = require("uuid");
const common_1 = require("./common");
const linkDeviceUtils_1 = require("../linkDeviceUtils");
class LinkExchangeSession {
    constructor(commandEmitter, statusEmitter) {
        this.commandEmitter = commandEmitter;
        this.statusEmitter = statusEmitter;
        this.subscriptions = new rxjs_1.Subscription();
        this.bufferedPackets = new Map();
        this.deviceQueue = [];
        this.commandSet = new Set;
        this.expectedPacketSequence = 0;
        this.transmittedPacketCounter = 0;
        this.subscriptions.add(statusEmitter.status$().subscribe(status => {
            this.handleDeviceStatusToSocket(status);
        }));
        this.subscriptions.add(statusEmitter.data$().subscribe(data => {
            this.handleDeviceDataToSocket(data);
        }));
        this.subscriptions.add(this.commandEmitter.data$().subscribe((data) => {
            this.handleSocketDataToDevice(new common_1.DataPacket(data.sequence, data.data));
        }));
        this.subscriptions.add(this.commandEmitter.command$().subscribe((commandPacket) => {
            this.handleSocketCommandToDevice(commandPacket);
        }));
        this.subscriptions.add(this.commandEmitter.close$().subscribe(() => {
            console.log("LinkSession: Unsubscribing from events...");
            this.subscriptions.unsubscribe();
        }));
        console.log("LinkSession: Subscribing to events...");
    }
    handleDeviceDataToSocket(data) {
        let packet = new common_1.DataPacket(this.transmittedPacketCounter, data);
        this.commandEmitter.receiveData(packet);
        this.transmittedPacketCounter++;
        console.log("%c Outgoing: " + packet.toString(), 'color: #3366ff');
    }
    handleSocketDataToDevice(packet) {
        console.log("%c Incoming: " + packet.toString(), 'color: #00cc66');
        if (this.expectedPacketSequence > packet.sequence) {
            console.warn("Received data packet has already been received, discarding...");
            return;
        }
        else if (this.expectedPacketSequence < packet.sequence) {
            console.warn("Received data out of order, saved to queue " + JSON.stringify(packet));
            return this.handleOutOfOrderPaket(packet);
        }
        this.deviceQueue.push(packet.data);
        const queued = this.deviceQueue.shift();
        if (this.deviceQueue.length > 10) {
            console.warn("Queue status: " + JSON.stringify(this.deviceQueue));
        }
        if (queued) {
            this.statusEmitter.receiveData(queued).then(null, () => {
                console.log("Transmit data to device: ERROR, Unshift data to queue...");
                this.deviceQueue.unshift(queued);
            });
        }
        this.expectedPacketSequence++;
    }
    handleOutOfOrderPaket(packet) {
        this.bufferedPackets.set(packet.sequence, packet.data);
        console.warn(this.expectedPacketSequence);
        let nextPacket = this.bufferedPackets.get(this.expectedPacketSequence);
        while (nextPacket) {
            console.warn("Putting buffered packet into device queue: " + JSON.stringify(nextPacket));
            this.deviceQueue.push(nextPacket);
            this.bufferedPackets.delete(this.expectedPacketSequence);
            this.expectedPacketSequence++;
            nextPacket = this.bufferedPackets.get(this.expectedPacketSequence);
        }
    }
    handleDeviceStatusToSocket(status) {
        console.log("Celio device has emitted a LinkStatus event: " + common_1.LinkStatus[status]);
        switch (status) {
            case common_1.LinkStatus.DeviceReady:
            case common_1.LinkStatus.EmuTradeSessionFinished:
            case common_1.LinkStatus.StatusDebug:
                return;
            default:
        }
        const statusPacket = { uuid: (0, uuid_1.v4)(), linkStatus: status };
        this.commandEmitter.receiveStatus(statusPacket);
    }
    handleSocketCommandToDevice(commandPacket) {
        if (this.commandSet.has(commandPacket.uuid))
            return;
        this.commandSet.add(commandPacket.uuid);
        this.statusEmitter.receiveCommand(commandPacket.command, new Uint8Array(0)).then(() => console.log("Command '" + common_1.CommandType[commandPacket.command] + "' has been send to Celio device"), () => console.log("Command send to Celio device failed with: ERROR"));
    }
    destroy() {
        console.log("Destroying LinkSession...");
        this.subscriptions.unsubscribe();
        this.commandEmitter.destroy();
        linkDeviceUtils_1.LinkDeviceUtils.sendCancel(this.statusEmitter);
        this.statusEmitter.destroy();
    }
}
exports.LinkExchangeSession = LinkExchangeSession;

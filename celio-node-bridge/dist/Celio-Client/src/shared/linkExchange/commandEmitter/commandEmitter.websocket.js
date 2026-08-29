"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandEmitterWebsocket = void 0;
const commandEmitter_abstract_1 = require("./commandEmitter.abstract");
const common_1 = require("../common");
const uuid_1 = require("uuid");
class CommandEmitterWebsocket extends commandEmitter_abstract_1.CommandEmitterAbstract {
    constructor() {
        super(...arguments);
        this.retry = true;
        this.sequence = 0;
    }
    open(retryDelay = 1000) {
        return new Promise((resolve, reject) => {
            const connect = () => {
                console.log("Trying to connect...");
                try {
                    this.socket = new WebSocket("http://localhost:51784", "celio_local");
                }
                catch (e) {
                    if (this.retry) {
                        console.log(`Retrying in ${retryDelay}ms...`);
                        setTimeout(connect, retryDelay);
                    }
                    else {
                        this.closeSubject.next();
                        console.log("Connection closed");
                    }
                }
                if (this.socket == undefined)
                    return;
                this.socket.onopen = () => {
                    console.log("Connected!");
                    this.retry = false;
                    this.socket.binaryType = "arraybuffer";
                    resolve();
                };
                this.socket.onerror = () => {
                    this.socket?.close(); // ensures onclose fires
                };
                this.socket.onclose = () => {
                    if (this.retry) {
                        console.log(`Retrying in ${retryDelay}ms...`);
                        setTimeout(connect, retryDelay);
                    }
                    else {
                        this.closeSubject.next();
                        console.log("Connection closed");
                    }
                };
                this.socket.onmessage = (event) => {
                    if (event.data instanceof ArrayBuffer) {
                        const buffer = event.data;
                        const view = new DataView(buffer);
                        const dataArray = Array.from({ length: 32 }, (_, i) => view.getUint16(i * 2, false) // false = big-endian
                        );
                        this.dataSubject.next(new common_1.DataPacket(this.sequence, dataArray));
                        this.sequence++;
                    }
                    else if (event.data === 'sessionClose') {
                        this.destroy();
                    }
                    else if (event.data === '0.2') {
                        if (this.versionRequest) {
                            clearTimeout(this.versionRequest.timeout);
                            this.versionRequest.resolve(true);
                            this.versionRequest = undefined;
                        }
                    }
                    else {
                        const cmd = Number(event.data);
                        const commandPacket = { uuid: (0, uuid_1.v4)(), command: cmd };
                        this.commandSubject.next(commandPacket);
                    }
                };
            };
            connect();
        });
    }
    /*
    this version check is an absolute disgrace in terms of code quality, but the way the socket protocol ic currently
    structured leaves no other way.
  
    DO NOT TAKE THIS AS AN EXAMPLE, IT IS A HORRIBLE WAY TO DO THIS AND WILL BE REMOVED IN THE FUTURE
    */
    checkVersion() {
        if (!this.socket) {
            return Promise.reject(new Error("Socket not connected"));
        }
        return new Promise((resolve, reject) => {
            this.versionRequest = {
                resolve,
                reject,
                timeout: setTimeout(() => {
                    this.versionRequest = undefined;
                    resolve(false);
                }, 1000),
            };
            this.socket.send("getVersion");
        });
    }
    receiveData(data) {
        const typedArray = new Uint16Array(data.data);
        if (this.socket?.readyState == this.socket?.OPEN) {
            this.socket?.send(typedArray);
        }
    }
    receiveStatus(status) {
        if (this.socket?.readyState == this.socket?.OPEN) {
            this.socket?.send(status.linkStatus.toString());
        }
    }
    destroy() {
        console.log("Destroying websocket bridge...");
        this.retry = false;
        this.socket?.close();
    }
}
exports.CommandEmitterWebsocket = CommandEmitterWebsocket;

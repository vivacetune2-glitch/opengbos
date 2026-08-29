"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebSocketService = void 0;
const core_1 = require("@angular/core");
const socket_io_client_1 = require("socket.io-client");
const rxjs_1 = require("rxjs");
const uuid_1 = require("uuid");
const environment_1 = require("../environments/environment");
let WebSocketService = class WebSocketService {
    constructor() {
        this.socket = (0, socket_io_client_1.io)(environment_1.environment.apiUrl, {
            transports: ["websocket"],
            autoConnect: false,
            reconnectionAttempts: 4,
            reconnectionDelay: 100,
            reconnectionDelayMax: 1000,
            timeout: 5000
        });
        this.clientId = (0, uuid_1.v4)();
        this.onDisconnect$ = (0, rxjs_1.fromEvent)(this.socket, 'disconnect');
        this.onConnect$ = (0, rxjs_1.fromEvent)(this.socket, 'connect');
        this.onConnectError$ = (0, rxjs_1.fromEvent)(this.socket, 'connect_error');
        this.socket.auth = { clientId: this.clientId };
    }
    /**
     * Create an observable from a socket.io event.
     * @param event - The name of the event to listen for.
     */
    fromEvent(event) {
        return (0, rxjs_1.fromEvent)(this.socket, event);
    }
    /**
     * Create an observable from a socket.io event with ack.
     * @param event - The name of the event to listen for.s
     */
    fromEventWithAck(event) {
        return new rxjs_1.Observable((observer) => {
            this.socket.on(event, (data, ack) => {
                observer.next({ data, ack });
            });
        });
    }
    /**
     * Emit an event to the server.
     * @param event - The name of the event to emit.
     * @param args - Optional arguments to pass to the event handler.
     */
    emit(event, ...args) {
        this.socket.emit(event, ...args);
    }
    async connect() {
        console.log("Connecting Socket.IO to:", environment_1.environment.apiUrl);
        if (this.socket.connected) {
            console.log("Socket.IO already connected");
            return true;
        }
        console.log("Connecting Socket.IO to:", environment_1.environment.apiUrl);
        const success$ = this.onConnect$.pipe((0, rxjs_1.take)(1), (0, rxjs_1.map)(() => {
            console.log("Socket.IO connected!");
            return true;
        }));
        const error$ = this.onConnectError$.pipe((0, rxjs_1.take)(1), (0, rxjs_1.map)((error) => {
            console.error("Socket.IO connection error:", error);
            return false;
        }));
        this.socket.connect();
        return (0, rxjs_1.firstValueFrom)((0, rxjs_1.race)(success$, error$));
    }
    /**
     * Disconnect from the server. Diconnecting a not-connected socket will do nothing.
     */
    disconnect() {
        if (this.socket.connected) {
            this.socket.disconnect();
        }
    }
};
exports.WebSocketService = WebSocketService;
exports.WebSocketService = WebSocketService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root', })
], WebSocketService);

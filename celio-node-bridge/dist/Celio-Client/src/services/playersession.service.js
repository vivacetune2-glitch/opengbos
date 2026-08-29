"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlayerSessionService = exports.ErrorType = void 0;
const core_1 = require("@angular/core");
const rxjs_1 = require("rxjs");
const true_myth_1 = require("true-myth");
var ErrorType;
(function (ErrorType) {
    ErrorType["NotFound"] = "Session not found";
    ErrorType["AlreadyExists"] = "Already Exists";
})(ErrorType || (exports.ErrorType = ErrorType = {}));
let PlayerSessionService = class PlayerSessionService {
    reviveResult(raw) {
        if (raw && raw.variant === "Ok")
            return true_myth_1.Result.ok(raw.value);
        if (raw && raw.variant === "Err")
            return true_myth_1.Result.err(raw.error);
        throw new Error("Not a valid Result");
    }
    constructor(websocketService) {
        this.websocketService = websocketService;
        this.inSession = false;
        this.partnerEventSubject = new rxjs_1.Subject();
        this.partnerEvents$ = this.partnerEventSubject.asObservable();
        this.sessionCloseSubject = new rxjs_1.Subject();
        this.sessionClose$ = this.sessionCloseSubject.asObservable();
        this.socketEventHandlers = {
            partnerJoined: () => {
                this.partnerEventSubject.next(true);
            },
            partnerLeft: () => {
                this.partnerEventSubject.next(false);
            },
            sessionClose: () => {
                this.inSession = false;
                this.sessionCloseSubject.next();
            }
        };
        this.subscriptions = new rxjs_1.Subscription();
        Object.entries(this.socketEventHandlers).forEach(([event, handler]) => {
            const sub = this.websocketService.fromEvent(event).subscribe(value => handler(value));
            this.subscriptions.add(sub);
        });
        websocketService.onDisconnect$.subscribe(() => { this.inSession = false; });
    }
    ngOnDestroy() {
        this.subscriptions.unsubscribe();
    }
    enterSession(sessionId) {
        let eventString = "sessionCreate";
        let eventArgs = undefined;
        if (sessionId) {
            eventString = "sessionJoin";
            eventArgs = sessionId;
        }
        return new Promise((resolve, reject) => {
            const callback = (raw) => {
                const result = this.reviveResult(raw);
                if (result.isOk) {
                    this.inSession = true;
                    resolve(result.value);
                }
                else {
                    reject(result.error);
                }
            };
            if (sessionId) {
                this.websocketService.emit("sessionJoin", sessionId, callback);
            }
            else {
                this.websocketService.emit("sessionCreate", callback);
            }
        });
    }
    /**
     * Leave the current session. Leaving without being in a session will do nothing.
     */
    leaveSession() {
        if (this.inSession) {
            this.inSession = false;
            this.websocketService.emit("sessionLeft");
        }
    }
};
exports.PlayerSessionService = PlayerSessionService;
exports.PlayerSessionService = PlayerSessionService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], PlayerSessionService);

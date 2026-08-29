"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CelioSessionComponent = exports.SessionState = void 0;
const core_1 = require("@angular/core");
const common_1 = require("@angular/common");
const stepStateHelper_1 = require("../../../shared/stepStateHelper");
var SessionState;
(function (SessionState) {
    SessionState[SessionState["Start"] = 0] = "Start";
    SessionState[SessionState["Waiting"] = 1] = "Waiting";
    SessionState[SessionState["Commit"] = 2] = "Commit";
})(SessionState || (exports.SessionState = SessionState = {}));
let CelioSessionComponent = class CelioSessionComponent {
    constructor(playerSessionService, socket, toastService) {
        this.playerSessionService = playerSessionService;
        this.socket = socket;
        this.toastService = toastService;
        this.linkSession = undefined;
        this.sessionId = "";
        this.state = SessionState.Start;
        this.active = false;
        this.sessionStateChange = new core_1.EventEmitter();
        this.createSessionEvent = new core_1.EventEmitter();
        this.SessionState = SessionState;
        this.partnerSubscription = this.playerSessionService.partnerEvents$.subscribe(partnerConnected => {
            if (partnerConnected) {
                this.updateSessionState(SessionState.Commit);
            }
            else {
                this.toastService.show("Partner has disconnected");
                this.updateSessionState(SessionState.Waiting);
            }
        });
        this.linkSessionCloseSubscription = this.playerSessionService.sessionClose$.subscribe(() => {
            this.toastService.show("Session has ended", "info");
            this.socket.disconnect();
            this.linkSession?.destroy();
            this.updateSessionState(SessionState.Start);
        });
    }
    ngOnDestroy() {
        this.linkSessionCloseSubscription.unsubscribe();
        this.partnerSubscription.unsubscribe();
    }
    setLinkSession(linkSession) {
        this.linkSession?.destroy();
        this.linkSession = linkSession;
    }
    updateSessionState(state) {
        if (this.state == state)
            return;
        this.state = state;
        this.sessionStateChange.emit(state);
    }
    async enterSession(userSessionId) {
        if (userSessionId !== undefined) {
            userSessionId = userSessionId.trim();
            if (!/^\d{4}$/.test(userSessionId)) {
                this.toastService.show("Session code must be 4 digits", "error", 3000);
                return;
            }
        }
        if (!await this.socket.connect()) {
            this.toastService.show("Could not connect to Server", 'error', 4000);
            console.error("Could not connect to Server");
            return;
        }
        this.playerSessionService.enterSession(userSessionId)
            .then(session => {
            this.createSessionEvent.emit();
            if (userSessionId) {
                this.updateSessionState(SessionState.Commit);
            }
            else {
                this.updateSessionState(SessionState.Waiting);
            }
            this.sessionId = session.code;
        })
            .catch(error => {
            this.toastService.show(error, 'error', 4000);
            console.error(error);
            this.socket.disconnect();
            this.updateSessionState(SessionState.Start);
        });
    }
    leaveSession() {
        this.playerSessionService.leaveSession();
        this.socket.disconnect();
        this.linkSession?.destroy();
        this.updateSessionState(SessionState.Start);
    }
    copySessionId() {
        navigator.clipboard.writeText(this.sessionId);
        this.toastService.show("Session Id copied", 'info', 1800);
    }
};
exports.CelioSessionComponent = CelioSessionComponent;
__decorate([
    (0, core_1.Input)()
], CelioSessionComponent.prototype, "active", void 0);
__decorate([
    (0, core_1.Output)()
], CelioSessionComponent.prototype, "sessionStateChange", void 0);
__decorate([
    (0, core_1.Output)()
], CelioSessionComponent.prototype, "createSessionEvent", void 0);
exports.CelioSessionComponent = CelioSessionComponent = __decorate([
    (0, core_1.Component)({
        selector: 'celio-session-panel',
        imports: [
            common_1.NgIf,
            stepStateHelper_1.ReachedPipe,
            stepStateHelper_1.CurrentPipe
        ],
        templateUrl: './session.component.html'
    })
], CelioSessionComponent);

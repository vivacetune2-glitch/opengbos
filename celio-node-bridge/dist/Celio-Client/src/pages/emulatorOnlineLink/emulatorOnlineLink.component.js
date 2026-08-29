"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmulatorOnlineLinkComponent = void 0;
const core_1 = require("@angular/core");
const common_1 = require("@angular/common");
const rxjs_1 = require("rxjs");
const linkExchangeSession_1 = require("../../shared/linkExchange/linkExchangeSession");
const emulatorSelection_service_1 = require("../../services/emulatorSelection.service");
const linkDeviceUtils_1 = require("../../shared/linkDeviceUtils");
const statusEmitter_websocket_1 = require("../../shared/linkExchange/statusEmitter/statusEmitter.websocket");
const commandEmitter_socketIO_1 = require("../../shared/linkExchange/commandEmitter/commandEmitter.socketIO");
const celioPage_abstact_1 = require("../shared/celioPage.abstact");
const session_compomemt_1 = require("../../component/panel/session/session.compomemt");
var StepsState;
(function (StepsState) {
    StepsState[StepsState["ChooseEmulator"] = 0] = "ChooseEmulator";
    StepsState[StepsState["DownloadPlugin"] = 1] = "DownloadPlugin";
    StepsState[StepsState["WaitForLocalServer"] = 2] = "WaitForLocalServer";
    StepsState[StepsState["JoiningSession"] = 3] = "JoiningSession";
    StepsState[StepsState["WaitingForPartner"] = 4] = "WaitingForPartner";
    StepsState[StepsState["SettingLinkMode"] = 5] = "SettingLinkMode";
    StepsState[StepsState["Ready"] = 6] = "Ready";
})(StepsState || (StepsState = {}));
let EmulatorOnlineLinkComponent = class EmulatorOnlineLinkComponent extends celioPage_abstact_1.CelioPageAbstract {
    constructor(cd, toastService, socket, emulatorSelection) {
        super(cd);
        this.toastService = toastService;
        this.socket = socket;
        this.emulatorSelection = emulatorSelection;
        this.StepsState = StepsState;
        this.SupportedEmulators = emulatorSelection_service_1.SupportedEmulators;
        this.closing = false;
        this.statusEmitterWebsocket = undefined;
        this.stepState = StepsState.ChooseEmulator;
    }
    ngOnInit() {
        if (this.emulatorSelection.isSetupComplete()) {
            this.startWaitForServer();
        }
    }
    ngAfterViewInit() {
        this.sessionPanel.createSessionEvent.subscribe(() => {
            if (this.statusEmitterWebsocket == undefined)
                return;
            this.sessionPanel.setLinkSession(new linkExchangeSession_1.LinkExchangeSession(new commandEmitter_socketIO_1.CommandEmitterSocketIO(this.socket), this.statusEmitterWebsocket));
        });
        this.sessionPanel.sessionStateChange.subscribe(state => {
            switch (state) {
                case session_compomemt_1.SessionState.Start:
                    this.advanceLinkState(StepsState.JoiningSession);
                    this.statusEmitterWebsocket?.destroy();
                    break;
                case session_compomemt_1.SessionState.Waiting:
                    if (this.stepState == StepsState.Ready) {
                        this.statusEmitterWebsocket?.destroy();
                    }
                    else {
                        this.advanceLinkState(StepsState.WaitingForPartner);
                    }
                    break;
                case session_compomemt_1.SessionState.Commit:
                    this.advanceLinkState(StepsState.SettingLinkMode);
                    break;
            }
        });
    }
    ngOnDestroy() {
        this.closing = true;
        this.statusEmitterWebsocket?.destroy();
    }
    emulatorSelected(emulator) {
        this.emulatorSelection.setSelectedEmulator(emulator);
        this.advanceLinkState(StepsState.DownloadPlugin);
    }
    cleanup() {
        console.log("Cleanup");
        this.sessionPanel.leaveSession();
        if (!this.closing)
            this.startWaitForServer();
    }
    startWaitForServer(delay = 1000) {
        this.emulatorSelection.setSetupComplete(true);
        if (this.stepState == StepsState.WaitForLocalServer)
            return;
        this.advanceLinkState(StepsState.WaitForLocalServer);
        this.statusEmitterWebsocket = new statusEmitter_websocket_1.StatusEmitterWebsocket();
        this.statusEmitterWebsocket.close$()
            .pipe((0, rxjs_1.take)(1))
            .subscribe(() => { this.cleanup(); });
        this.closing = false;
        this.timeoutId = setTimeout(() => {
            this.statusEmitterWebsocket?.open().then(() => {
                this.timeoutId = undefined;
                this.statusEmitterWebsocket?.checkVersion().then((passedCheck) => {
                    console.log("Passed version check: " + passedCheck);
                    if (passedCheck) {
                        this.advanceLinkState(StepsState.JoiningSession);
                    }
                    else {
                        this.emulatorSelection.setSetupComplete(false);
                        this.closing = true;
                        this.statusEmitterWebsocket?.destroy();
                        this.advanceLinkState(StepsState.DownloadPlugin);
                        this.toastService.show("Please download the newest script version.", 'error', 3000);
                    }
                });
            });
        }, delay);
    }
    start() {
        linkDeviceUtils_1.LinkDeviceUtils.tryEnableLinkMode(this.statusEmitterWebsocket)
            .then(() => {
            this.advanceLinkState(StepsState.Ready);
        })
            .catch(error => {
            this.toastService.show(error, 'error', 4000);
            this.statusEmitterWebsocket?.destroy();
            console.error(error);
        });
    }
    disconnect() {
        this.statusEmitterWebsocket?.destroy();
    }
};
exports.EmulatorOnlineLinkComponent = EmulatorOnlineLinkComponent;
__decorate([
    (0, core_1.ViewChild)(session_compomemt_1.CelioSessionComponent)
], EmulatorOnlineLinkComponent.prototype, "sessionPanel", void 0);
exports.EmulatorOnlineLinkComponent = EmulatorOnlineLinkComponent = __decorate([
    (0, core_1.Component)({
        selector: 'app-tradeEmu',
        standalone: true,
        imports: [
            common_1.NgIf,
            common_1.NgClass,
            session_compomemt_1.CelioSessionComponent
        ],
        templateUrl: './emulatorOnlineLink.component.html'
    })
], EmulatorOnlineLinkComponent);

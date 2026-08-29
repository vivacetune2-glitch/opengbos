"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmulatorLinkComponent = void 0;
const core_1 = require("@angular/core");
const common_1 = require("@angular/common");
const common_2 = require("../../shared/linkExchange/common");
const linkdevice_service_1 = require("../../services/linkdevice.service");
const rxjs_1 = require("rxjs");
const linkExchangeSession_1 = require("../../shared/linkExchange/linkExchangeSession");
const commandEmitter_websocket_1 = require("../../shared/linkExchange/commandEmitter/commandEmitter.websocket");
const linkDeviceUtils_1 = require("../../shared/linkDeviceUtils");
const statusEmitter_linkDevice_1 = require("../../shared/linkExchange/statusEmitter/statusEmitter.linkDevice");
const celioPage_abstact_1 = require("../shared/celioPage.abstact");
const emulatorSelection_service_1 = require("../../services/emulatorSelection.service");
const connect_component_1 = require("../../component/panel/connect/connect.component");
var StepsState;
(function (StepsState) {
    StepsState[StepsState["ConnectingCelioDevice"] = 0] = "ConnectingCelioDevice";
    StepsState[StepsState["ChooseEmulator"] = 1] = "ChooseEmulator";
    StepsState[StepsState["DownloadPlugin"] = 2] = "DownloadPlugin";
    StepsState[StepsState["WaitForLocalServer"] = 3] = "WaitForLocalServer";
    StepsState[StepsState["SettingLinkMode"] = 4] = "SettingLinkMode";
    StepsState[StepsState["Ready"] = 5] = "Ready";
})(StepsState || (StepsState = {}));
let EmulatorLinkComponent = class EmulatorLinkComponent extends celioPage_abstact_1.CelioPageAbstract {
    constructor(cd, toastService, emulatorSelection) {
        super(cd);
        this.toastService = toastService;
        this.emulatorSelection = emulatorSelection;
        this.linkDeviceService = (0, core_1.inject)(linkdevice_service_1.LinkDeviceService);
        this.linkDeviceConnected = false;
        this.StepsState = StepsState;
        this.SupportedEmulators = emulatorSelection_service_1.SupportedEmulators;
        this.closing = false;
        this.linkSession = undefined;
        this.stepState = StepsState.ConnectingCelioDevice;
        this.disconnectSubscription = this.linkDeviceService.disconnectEvents$.subscribe(() => {
            this.linkDeviceConnected = false;
            this.advanceLinkState(StepsState.ConnectingCelioDevice);
            this.linkSession?.destroy();
            this.linkSession = undefined;
        });
        this.statusSubscription = this.linkDeviceService.statusEvents$.subscribe(statusEvents => {
            console.log("Status: " + common_2.LinkStatus[statusEvents]);
            if (statusEvents === common_2.LinkStatus.LinkClosed) {
                if (this.stepState == StepsState.WaitForLocalServer)
                    return;
                this.linkSession?.destroy();
                this.linkSession = undefined;
            }
        });
    }
    ngOnInit() {
        if (this.linkDeviceService.isConnected()) {
            if (this.emulatorSelection.isSetupComplete()) {
                this.startWaitForServer();
            }
            else {
                this.advanceLinkState(StepsState.ChooseEmulator);
            }
        }
    }
    ngAfterViewInit() {
        this.connectionPanel.next.subscribe(() => { this.advanceLinkState(StepsState.ChooseEmulator); });
    }
    ngOnDestroy() {
        this.closing = true;
        clearTimeout(this.timeoutId);
        this.disconnectSubscription.unsubscribe();
        this.statusSubscription.unsubscribe();
        this.linkSession?.destroy();
    }
    emulatorSelected(emulator) {
        this.emulatorSelection.setSelectedEmulator(emulator);
        this.advanceLinkState(StepsState.DownloadPlugin);
    }
    startWaitForServer(delay = 1000) {
        this.emulatorSelection.setSetupComplete(true);
        console.log("Start Wait for Server");
        this.advanceLinkState(StepsState.WaitForLocalServer);
        let commandEmitterWebsocket = new commandEmitter_websocket_1.CommandEmitterWebsocket();
        if (this.linkSession != undefined) {
            this.linkSession?.destroy();
        }
        this.linkSession = new linkExchangeSession_1.LinkExchangeSession(commandEmitterWebsocket, new statusEmitter_linkDevice_1.StatusEmitterLinkDevice(this.linkDeviceService));
        commandEmitterWebsocket.close$()
            .pipe((0, rxjs_1.take)(1))
            .subscribe(() => {
            if (this.linkDeviceService.isConnected()) {
                this.linkDeviceService.sendCommand(common_2.CommandType.Cancel);
                console.log("Starting after Close$ fired");
                if (!this.closing)
                    this.startWaitForServer();
            }
        });
        this.closing = false;
        this.timeoutId = setTimeout(() => {
            commandEmitterWebsocket.open().then(() => {
                this.timeoutId = undefined;
                commandEmitterWebsocket?.checkVersion().then((passedCheck) => {
                    console.log("Passed version check: " + passedCheck);
                    if (passedCheck) {
                        this.advanceLinkState(StepsState.SettingLinkMode);
                    }
                    else {
                        this.emulatorSelection.setSetupComplete(false);
                        this.closing = true;
                        this.linkSession?.destroy();
                        this.advanceLinkState(StepsState.DownloadPlugin);
                        this.toastService.show("Please download the newest script version.", 'error', 3000);
                    }
                });
            });
        }, delay);
    }
    start() {
        linkDeviceUtils_1.LinkDeviceUtils.tryEnableLinkMode(new statusEmitter_linkDevice_1.StatusEmitterLinkDevice(this.linkDeviceService))
            .then(() => {
            this.advanceLinkState(StepsState.Ready);
        })
            .catch(error => {
            this.toastService.show(error, 'error', 4000);
            console.error(error);
            this.disconnect();
            this.linkSession?.destroy();
            this.linkSession = undefined;
        });
    }
    disconnect() {
        this.linkDeviceService.sendCommand(common_2.CommandType.Cancel);
    }
};
exports.EmulatorLinkComponent = EmulatorLinkComponent;
__decorate([
    (0, core_1.ViewChild)(connect_component_1.CelioConnectionStatusComponent)
], EmulatorLinkComponent.prototype, "connectionPanel", void 0);
exports.EmulatorLinkComponent = EmulatorLinkComponent = __decorate([
    (0, core_1.Component)({
        selector: 'app-tradeEmu',
        standalone: true,
        imports: [
            common_1.NgIf,
            common_1.NgClass,
            connect_component_1.CelioConnectionStatusComponent
        ],
        templateUrl: './emulatorLink.component.html'
    })
], EmulatorLinkComponent);

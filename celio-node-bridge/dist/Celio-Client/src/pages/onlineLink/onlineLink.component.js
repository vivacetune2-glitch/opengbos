"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OnlineLinkComponent = void 0;
const core_1 = require("@angular/core");
const common_1 = require("@angular/common");
const common_2 = require("../../shared/linkExchange/common");
const linkExchangeSession_1 = require("../../shared/linkExchange/linkExchangeSession");
const linkDeviceUtils_1 = require("../../shared/linkDeviceUtils");
const commandEmitter_socketIO_1 = require("../../shared/linkExchange/commandEmitter/commandEmitter.socketIO");
const linkdevice_service_1 = require("../../services/linkdevice.service");
const statusEmitter_linkDevice_1 = require("../../shared/linkExchange/statusEmitter/statusEmitter.linkDevice");
const celioPage_abstact_1 = require("../shared/celioPage.abstact");
const connect_component_1 = require("../../component/panel/connect/connect.component");
const session_compomemt_1 = require("../../component/panel/session/session.compomemt");
var StepsState;
(function (StepsState) {
    StepsState[StepsState["ConnectingCelioDevice"] = 0] = "ConnectingCelioDevice";
    StepsState[StepsState["JoiningSession"] = 1] = "JoiningSession";
    StepsState[StepsState["WaitingForPartner"] = 2] = "WaitingForPartner";
    StepsState[StepsState["SettingLinkMode"] = 3] = "SettingLinkMode";
    StepsState[StepsState["Ready"] = 4] = "Ready";
})(StepsState || (StepsState = {}));
let OnlineLinkComponent = class OnlineLinkComponent extends celioPage_abstact_1.CelioPageAbstract {
    constructor(cd, toastService, socket) {
        super(cd);
        this.toastService = toastService;
        this.socket = socket;
        this.linkDeviceService = (0, core_1.inject)(linkdevice_service_1.LinkDeviceService);
        this.StepsState = StepsState;
        this.stepState = StepsState.ConnectingCelioDevice;
        this.disconnectSubscription = this.linkDeviceService.disconnectEvents$.subscribe(disconnect => {
            this.sessionPanel.leaveSession();
            this.advanceLinkState(StepsState.ConnectingCelioDevice);
        });
    }
    ngOnInit() {
        if (this.linkDeviceService.isConnected()) {
            this.advanceLinkState(StepsState.JoiningSession);
        }
    }
    ngAfterViewInit() {
        this.connectionPanel.next.subscribe(() => { this.advanceLinkState(StepsState.JoiningSession); });
        this.sessionPanel.createSessionEvent.subscribe(() => {
            this.sessionPanel.setLinkSession(new linkExchangeSession_1.LinkExchangeSession(new commandEmitter_socketIO_1.CommandEmitterSocketIO(this.socket), new statusEmitter_linkDevice_1.StatusEmitterLinkDevice(this.linkDeviceService)));
        });
        this.sessionPanel.sessionStateChange.subscribe(state => {
            switch (state) {
                case session_compomemt_1.SessionState.Start:
                    this.advanceLinkState(StepsState.JoiningSession);
                    break;
                case session_compomemt_1.SessionState.Waiting:
                    this.advanceLinkState(StepsState.WaitingForPartner);
                    break;
                case session_compomemt_1.SessionState.Commit:
                    this.advanceLinkState(StepsState.SettingLinkMode);
                    break;
            }
        });
    }
    ngOnDestroy() {
        this.disconnectSubscription.unsubscribe();
        this.sessionPanel.leaveSession();
    }
    start() {
        linkDeviceUtils_1.LinkDeviceUtils.tryEnableLinkMode(new statusEmitter_linkDevice_1.StatusEmitterLinkDevice(this.linkDeviceService))
            .then(() => {
            this.advanceLinkState(StepsState.Ready);
        })
            .catch(error => {
            this.toastService.show(error, 'error', 4000);
            console.error(error);
            this.disconnectCelioDevice();
        });
    }
    disconnectCelioDevice() {
        this.linkDeviceService.sendCommand(common_2.CommandType.Cancel);
        this.sessionPanel.leaveSession();
    }
};
exports.OnlineLinkComponent = OnlineLinkComponent;
__decorate([
    (0, core_1.ViewChild)(connect_component_1.CelioConnectionStatusComponent)
], OnlineLinkComponent.prototype, "connectionPanel", void 0);
__decorate([
    (0, core_1.ViewChild)(session_compomemt_1.CelioSessionComponent)
], OnlineLinkComponent.prototype, "sessionPanel", void 0);
exports.OnlineLinkComponent = OnlineLinkComponent = __decorate([
    (0, core_1.Component)({
        selector: 'app-onlineLink',
        standalone: true,
        imports: [
            common_1.NgIf,
            common_1.NgClass,
            connect_component_1.CelioConnectionStatusComponent,
            session_compomemt_1.CelioSessionComponent
        ],
        templateUrl: './onlineLink.component.html'
    })
], OnlineLinkComponent);

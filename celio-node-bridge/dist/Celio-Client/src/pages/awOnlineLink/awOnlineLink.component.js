"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var AwOnlineLinkComponent_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AwOnlineLinkComponent = void 0;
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
    StepsState[StepsState["SelectGame"] = 1] = "SelectGame";
    StepsState[StepsState["JoiningSession"] = 2] = "JoiningSession";
    StepsState[StepsState["WaitingForPartner"] = 3] = "WaitingForPartner";
    StepsState[StepsState["SettingLinkMode"] = 4] = "SettingLinkMode";
    StepsState[StepsState["Ready"] = 5] = "Ready";
})(StepsState || (StepsState = {}));
let AwOnlineLinkComponent = class AwOnlineLinkComponent extends celioPage_abstact_1.CelioPageAbstract {
    static { AwOnlineLinkComponent_1 = this; }
    // The Advance Wars protocol proxy shipped in firmware 2.2.0; the relay in
    // older builds can't link over the internet, so block AW sessions early
    // instead of failing mid-handshake. Other modes work on older firmware.
    static { this.awMinFirmware = { major: 2, minor: 2, patch: 0 }; }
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
    async ngOnInit() {
        if (this.linkDeviceService.isConnected()) {
            this.advanceLinkState(StepsState.SelectGame);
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
    async selectAwVariant(variant) {
        if (!await this.checkAwFirmware())
            return;
        this.awVariant = variant;
        this.preStartInstruction = "Before you press Start, connect your Game Boy Advance with the link cable and bring "
            + (variant === 2 ? "Advance Wars 2" : "Advance Wars") + " to the <b>\"Preparing to link\"</b> screen.";
        this.readyInstruction = (variant === 2 ? "Advance Wars 2" : "Advance Wars")
            + "<br>Link Mode is now ready! Tip: Advance through setup menus carefully to avoid desyncs. Transferring custom maps can take several minutes.";
        this.advanceLinkState(StepsState.JoiningSession);
    }
    resetAwVariant() {
        this.awVariant = undefined;
        this.sessionPanel.leaveSession();
        this.advanceLinkState(StepsState.SelectGame);
    }
    async checkAwFirmware() {
        const min = AwOnlineLinkComponent_1.awMinFirmware;
        const version = await linkDeviceUtils_1.LinkDeviceUtils.getFirmwareVersion(this.linkDeviceService);
        const ok = version !== undefined && (version.major !== min.major ? version.major > min.major :
            version.minor !== min.minor ? version.minor > min.minor :
                version.patch >= min.patch);
        if (ok)
            return true;
        const have = version ? `v${version.major}.${version.minor}.${version.patch}` : 'an unknown version';
        this.toastService.show(`Advance Wars needs firmware v${min.major}.${min.minor}.${min.patch} or newer — this adapter is running ${have}. Update it from the GBLink launcher and reconnect.`, 'error', 8000);
        await this.linkDeviceService.disconnect();
        return false;
    }
    start() {
        linkDeviceUtils_1.LinkDeviceUtils.tryEnableLinkMode(new statusEmitter_linkDevice_1.StatusEmitterLinkDevice(this.linkDeviceService), common_2.LinkMode.advanceWars, this.awVariant)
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
exports.AwOnlineLinkComponent = AwOnlineLinkComponent;
__decorate([
    (0, core_1.ViewChild)(connect_component_1.CelioConnectionStatusComponent)
], AwOnlineLinkComponent.prototype, "connectionPanel", void 0);
__decorate([
    (0, core_1.ViewChild)(session_compomemt_1.CelioSessionComponent)
], AwOnlineLinkComponent.prototype, "sessionPanel", void 0);
exports.AwOnlineLinkComponent = AwOnlineLinkComponent = AwOnlineLinkComponent_1 = __decorate([
    (0, core_1.Component)({
        selector: 'app-onlineLink',
        standalone: true,
        imports: [
            common_1.NgIf,
            common_1.NgClass,
            connect_component_1.CelioConnectionStatusComponent,
            session_compomemt_1.CelioSessionComponent
        ],
        templateUrl: './awOnlineLink.component.html'
    })
], AwOnlineLinkComponent);

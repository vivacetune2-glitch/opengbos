"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TradeEmuComponent = void 0;
const core_1 = require("@angular/core");
const common_1 = require("@angular/common");
const common_2 = require("../../shared/linkExchange/common");
const pkmnFile_1 = require("./pkmnFile");
const linkdevice_service_1 = require("../../services/linkdevice.service");
const celioPage_abstact_1 = require("../shared/celioPage.abstact");
const connect_component_1 = require("../../component/panel/connect/connect.component");
var StepsState;
(function (StepsState) {
    StepsState[StepsState["ConnectingCelioDevice"] = 0] = "ConnectingCelioDevice";
    StepsState[StepsState["SelectingPokemon"] = 1] = "SelectingPokemon";
    StepsState[StepsState["UploadingPokemon"] = 2] = "UploadingPokemon";
    StepsState[StepsState["Ready"] = 3] = "Ready";
})(StepsState || (StepsState = {}));
let TradeEmuComponent = class TradeEmuComponent extends celioPage_abstact_1.CelioPageAbstract {
    constructor(cd) {
        super(cd);
        this.linkDeviceService = (0, core_1.inject)(linkdevice_service_1.LinkDeviceService);
        this.linkDeviceConnected = false;
        this.StepsState = StepsState;
        this.pkmFiles = [];
        this.stepState = StepsState.ConnectingCelioDevice;
        this.disconnectSubscription = this.linkDeviceService.disconnectEvents$.subscribe(disconnect => {
            this.linkDeviceConnected = false;
            this.pkmFiles = [];
            this.advanceLinkState(StepsState.ConnectingCelioDevice);
        });
        this.statusSubscription = this.linkDeviceService.statusEvents$.subscribe(statusEvents => {
            console.log("Status: " + common_2.LinkStatus[statusEvents]);
            if (statusEvents === common_2.LinkStatus.EmuTradeSessionFinished) {
                this.pkmFiles = [];
                this.stepState = StepsState.SelectingPokemon;
                this.advanceLinkState(StepsState.SelectingPokemon);
            }
        });
    }
    ngOnInit() {
        if (this.linkDeviceService.isConnected()) {
            this.stepState = StepsState.SelectingPokemon;
        }
    }
    ngAfterViewInit() {
        this.connectionPanel.next.subscribe(() => { this.advanceLinkState(StepsState.SelectingPokemon); });
    }
    ngOnDestroy() {
        this.disconnectSubscription.unsubscribe();
        this.statusSubscription.unsubscribe();
    }
    connect(kind = 'usb') {
        //if (kind === 'usb' ? !this.usbSupported : !this.serialSupported) return;
        this.linkDeviceService.connectDevice(kind)
            .then(isConnected => {
            this.linkDeviceConnected = isConnected;
            if (isConnected) {
                this.advanceLinkState(StepsState.SelectingPokemon);
            }
        });
    }
    disconnect() {
        this.linkDeviceService.sendCommand(common_2.CommandType.Cancel);
        this.pkmFiles = [];
        this.advanceLinkState(StepsState.SelectingPokemon);
    }
    slotSelected($event) {
        const input = $event.target; // typecast to HTMLInputElement
        if (input.files && input.files.length > 0 && input.files[0].size == 100) {
            pkmnFile_1.PkmnFile.fromFile(input.files[0]).then(pkmFile => {
                this.pkmFiles.push(pkmFile);
                input.value = '';
            });
        }
        else if (input.files && input.files.length > 0 && input.files[0].size == 80) {
            pkmnFile_1.PkmnFile.fromFile(input.files[0]).then(pkmFile => {
                this.pkmFiles.push(pkmFile);
                input.value = '';
            });
        }
    }
    async enableTradeMode() {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                subscription.unsubscribe();
                reject(new Error('Timed out waiting for device to get ready'));
            }, 2000);
            const subscription = this.linkDeviceService.statusEvents$.subscribe(statusEvent => {
                if (statusEvent === common_2.LinkStatus.DeviceReady) {
                    clearTimeout(timeout);
                    subscription.unsubscribe();
                    resolve(true);
                }
            });
            this.linkDeviceService.sendCommand(common_2.CommandType.Cancel).then(ok => {
                if (!ok) {
                    clearTimeout(timeout);
                    subscription.unsubscribe();
                    reject(new Error('Failed to send Cancel command'));
                }
            });
            let args = new Uint8Array(1);
            args[0] = common_2.LinkMode.tradeEmu;
            this.linkDeviceService.sendCommand(common_2.CommandType.SetMode, args).then(ok => {
                if (!ok) {
                    clearTimeout(timeout);
                    subscription.unsubscribe();
                    reject(new Error('Failed to send SetMode command'));
                }
            });
        });
    }
    confirmSelection() {
        this.stepState = StepsState.UploadingPokemon;
    }
    async upload() {
        let success = await this.enableTradeMode();
        if (!success)
            return;
        for (const file of this.pkmFiles) {
            const bytes = file.encryptedBuffer;
            await this.linkDeviceService.sendDataRaw(bytes.slice(0, 50));
            await this.linkDeviceService.sendDataRaw(bytes.slice(50));
        }
        this.stepState = StepsState.Ready;
    }
    remove(index) {
        this.pkmFiles = this.pkmFiles.filter((_, i) => i !== index);
    }
};
exports.TradeEmuComponent = TradeEmuComponent;
__decorate([
    (0, core_1.ViewChild)(connect_component_1.CelioConnectionStatusComponent)
], TradeEmuComponent.prototype, "connectionPanel", void 0);
exports.TradeEmuComponent = TradeEmuComponent = __decorate([
    (0, core_1.Component)({
        selector: 'app-tradeEmu',
        standalone: true,
        imports: [
            common_1.NgIf,
            common_1.NgClass,
            common_1.NgForOf,
            connect_component_1.CelioConnectionStatusComponent
        ],
        templateUrl: './tradeEmu.component.html'
    })
], TradeEmuComponent);

"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CelioConnectionStatusComponent = void 0;
const core_1 = require("@angular/core");
const linkdevice_service_1 = require("../../../services/linkdevice.service");
const common_1 = require("@angular/common");
let CelioConnectionStatusComponent = class CelioConnectionStatusComponent {
    constructor() {
        this.active = false;
        this.next = new core_1.EventEmitter();
        this.linkDeviceService = (0, core_1.inject)(linkdevice_service_1.LinkDeviceService);
        this.usbSupported = typeof navigator !== 'undefined' && navigator.usb !== undefined;
        this.serialSupported = typeof navigator !== 'undefined' && navigator.serial !== undefined;
    }
    get webUsbError() {
        return !this.usbSupported && !this.serialSupported;
    }
    // Prefer WebUSB; fall back to WebSerial only when WebUSB is unavailable
    // (e.g. Firefox 151+, or Chromium with WebUSB disabled).
    connectTransport() {
        return this.usbSupported ? 'usb' : (this.serialSupported ? 'serial' : null);
    }
    connectLabel() {
        return this.connectTransport() === 'serial' ? 'Connect via Serial' : 'Connect via USB';
    }
    connect() {
        const kind = this.connectTransport();
        if (!kind)
            return;
        this.linkDeviceService.connectDevice(kind)
            .then(async (isConnected) => {
            if (isConnected) {
                this.next.emit();
            }
        });
    }
};
exports.CelioConnectionStatusComponent = CelioConnectionStatusComponent;
__decorate([
    (0, core_1.Input)()
], CelioConnectionStatusComponent.prototype, "active", void 0);
__decorate([
    (0, core_1.Output)()
], CelioConnectionStatusComponent.prototype, "next", void 0);
exports.CelioConnectionStatusComponent = CelioConnectionStatusComponent = __decorate([
    (0, core_1.Component)({
        selector: 'celio-connection-panel',
        imports: [
            common_1.NgIf
        ],
        templateUrl: './connect.component.html'
    })
], CelioConnectionStatusComponent);

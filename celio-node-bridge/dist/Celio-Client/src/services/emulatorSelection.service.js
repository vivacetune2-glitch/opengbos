"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmulatorSelectionService = exports.SupportedEmulators = void 0;
const core_1 = require("@angular/core");
var SupportedEmulators;
(function (SupportedEmulators) {
    SupportedEmulators[SupportedEmulators["none"] = 0] = "none";
    SupportedEmulators[SupportedEmulators["mGBA"] = 1] = "mGBA";
})(SupportedEmulators || (exports.SupportedEmulators = SupportedEmulators = {}));
let EmulatorSelectionService = class EmulatorSelectionService {
    constructor() {
        this.emulatorSetupComplete = false;
        this.selectedEmulator = SupportedEmulators.none;
    }
    isSetupComplete() {
        return this.emulatorSetupComplete;
    }
    setSetupComplete(complete) {
        this.emulatorSetupComplete = complete;
    }
    getSelectedEmulator() {
        return this.selectedEmulator;
    }
    setSelectedEmulator(emulator) {
        this.selectedEmulator = emulator;
    }
};
exports.EmulatorSelectionService = EmulatorSelectionService;
exports.EmulatorSelectionService = EmulatorSelectionService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root', })
], EmulatorSelectionService);

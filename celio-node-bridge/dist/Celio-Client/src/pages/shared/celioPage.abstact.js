"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CelioPageAbstract = void 0;
const core_1 = require("@angular/core");
const environment_1 = require("../../environments/environment");
let CelioPageAbstract = class CelioPageAbstract {
    constructor(cd) {
        this.cd = cd;
        // @ts-ignore
        this.stepState = 0;
    }
    hasReached(step) {
        return this.stepState >= step;
    }
    yetToReach(step) {
        return this.stepState < step;
    }
    isCurrentlyIn(step) {
        return this.stepState == step;
    }
    advanceLinkState(step) {
        this.stepState = step;
        this.cd.detectChanges();
    }
    handleKeyboardEvent(event) {
        if (environment_1.environment.production)
            return;
        if (event.key === 'ArrowUp') {
            // @ts-ignore
            this.stepState++;
        }
        if (event.key === 'ArrowDown') {
            // @ts-ignore
            this.stepState--;
        }
    }
};
exports.CelioPageAbstract = CelioPageAbstract;
__decorate([
    (0, core_1.HostListener)('document:keydown', ['$event'])
], CelioPageAbstract.prototype, "handleKeyboardEvent", null);
exports.CelioPageAbstract = CelioPageAbstract = __decorate([
    (0, core_1.Directive)()
], CelioPageAbstract);

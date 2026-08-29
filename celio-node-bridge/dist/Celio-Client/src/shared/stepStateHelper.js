"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CurrentPipe = exports.ReachedPipe = void 0;
const core_1 = require("@angular/core");
let ReachedPipe = class ReachedPipe {
    transform(current, step) {
        return current >= step;
    }
};
exports.ReachedPipe = ReachedPipe;
exports.ReachedPipe = ReachedPipe = __decorate([
    (0, core_1.Pipe)({
        name: 'hasReachedState',
        standalone: true,
    })
], ReachedPipe);
let CurrentPipe = class CurrentPipe {
    transform(current, step) {
        return current == step;
    }
};
exports.CurrentPipe = CurrentPipe;
exports.CurrentPipe = CurrentPipe = __decorate([
    (0, core_1.Pipe)({
        name: 'isCurrentlyInState',
        standalone: true,
    })
], CurrentPipe);

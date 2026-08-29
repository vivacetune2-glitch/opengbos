"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ToastService = void 0;
const core_1 = require("@angular/core");
const rxjs_1 = require("rxjs");
let ToastService = class ToastService {
    constructor() {
        this.toastSubject = new rxjs_1.Subject();
        this.toast$ = this.toastSubject.asObservable();
    }
    show(text, type = 'warning', duration = 3000) {
        this.toastSubject.next({ text, type, duration });
    }
};
exports.ToastService = ToastService;
exports.ToastService = ToastService = __decorate([
    (0, core_1.Injectable)({
        providedIn: 'root'
    })
], ToastService);

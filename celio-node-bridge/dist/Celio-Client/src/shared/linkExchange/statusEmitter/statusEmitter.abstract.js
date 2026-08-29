"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatusEmitterAbstract = void 0;
const rxjs_1 = require("rxjs");
class StatusEmitterAbstract {
    constructor() {
        this.statusSubject = new rxjs_1.Subject();
        this.dataSubject = new rxjs_1.Subject();
    }
    data$() {
        return this.dataSubject.asObservable();
    }
    status$() {
        return this.statusSubject.asObservable();
    }
}
exports.StatusEmitterAbstract = StatusEmitterAbstract;

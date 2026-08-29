"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandEmitterAbstract = void 0;
const rxjs_1 = require("rxjs");
class CommandEmitterAbstract {
    constructor() {
        this.closeSubject = new rxjs_1.Subject();
        this.commandSubject = new rxjs_1.Subject();
        this.dataSubject = new rxjs_1.Subject();
    }
    data$() {
        return this.dataSubject.asObservable();
    }
    command$() {
        return this.commandSubject.asObservable();
    }
    close$() {
        return this.closeSubject.asObservable();
    }
}
exports.CommandEmitterAbstract = CommandEmitterAbstract;

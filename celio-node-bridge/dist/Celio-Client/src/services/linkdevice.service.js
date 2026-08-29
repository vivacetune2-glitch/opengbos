"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LinkDeviceService = void 0;
const core_1 = require("@angular/core");
const rxjs_1 = require("rxjs");
// SerialLayer frame format (GBLink firmware):
//   | 0x47 0x42 | channel:1 | len:2 LE | payload[len] |
//     sync 'GB'   0=cmd,1=data,2=status
const SYNC_0 = 0x47;
const SYNC_1 = 0x42;
const CH_CMD = 0x00;
const CH_DATA = 0x01;
const CH_STATUS = 0x02;
const MAX_PAYLOAD = 64;
let LinkDeviceService = class LinkDeviceService {
    constructor() {
        this.device = undefined;
        this.port = undefined;
        this.reader = undefined;
        this.writer = undefined;
        this.mode = undefined;
        this.statusEndpoint = 1;
        this.dataEndpoint = 2;
        this.endPointBufferSize = 64;
        this.options = {
            filters: [
                { vendorId: 0x2fe3, productId: 0x0100 },
                { vendorId: 0x2fe3, productId: 0x00a },
                { vendorId: 0x8086, productId: 0xf8a1 },
            ],
        };
        this.serialOptions = {
            filters: [{ usbVendorId: 0x2fe3 }],
        };
        this.statusEventSubject = new rxjs_1.Subject();
        this.statusEvents$ = this.statusEventSubject.asObservable();
        this.dataEventSubject = new rxjs_1.Subject();
        this.dataEvents$ = this.dataEventSubject.asObservable();
        // Data-channel payloads that aren't 64-byte link packets — command replies
        // like GetFirmwareInfo (5 bytes: [0x0F, major, minor, patch, flags]).
        this.dataRawEventSubject = new rxjs_1.Subject();
        this.dataRawEvents$ = this.dataRawEventSubject.asObservable();
        this.disconnectEventSubject = new rxjs_1.Subject();
        this.disconnectEvents$ = this.disconnectEventSubject.asObservable();
        // Framing parser state (serial only).
        this.rxState = 'sync1';
        this.rxChannel = 0;
        this.rxLen = 0;
        this.rxBuf = null;
        this.rxPos = 0;
        if (typeof navigator !== 'undefined' && navigator.usb != undefined) {
            navigator.usb.ondisconnect = event => {
                if (this.mode === 'usb') {
                    console.log("USB device disconnected:", event.device);
                    this.device = undefined;
                    this.mode = undefined;
                    this.disconnectEventSubject.next();
                }
            };
        }
    }
    isConnected() {
        return this.mode === 'usb' ? this.device != undefined : this.port != undefined;
    }
    async connectDevice(kind = 'usb') {
        if (kind === 'serial')
            return this.connectSerial();
        return this.connectUsb();
    }
    async connectUsb() {
        try {
            this.device = await navigator.usb.requestDevice(this.options);
            if (!this.device)
                return false;
            await this.device.open();
            await this.device.selectConfiguration(1);
            await this.device.claimInterface(0);
            this.mode = 'usb';
            this.readStatus();
            this.readData();
            return true;
        }
        catch (err) {
            console.log('USB connection to Celio Device failed', err);
            return false;
        }
    }
    async connectSerial() {
        try {
            this.port = await navigator.serial.requestPort(this.serialOptions);
            await this.port.open({ baudRate: 115200 });
            this.writer = this.port.writable.getWriter();
            this.reader = this.port.readable.getReader();
            this.mode = 'serial';
            this.rxState = 'sync1';
            this.runSerialReadLoop();
            return true;
        }
        catch (err) {
            console.log('Serial connection to Celio Device failed', err);
            this.port = undefined;
            this.reader = undefined;
            this.writer = undefined;
            return false;
        }
    }
    async runSerialReadLoop() {
        try {
            while (this.reader) {
                const { value, done } = await this.reader.read();
                if (done)
                    break;
                if (!value || value.length === 0)
                    continue;
                for (let i = 0; i < value.length; i++)
                    this.feedByte(value[i]);
            }
        }
        catch (e) {
            console.log('Serial read loop error:', e);
        }
        finally {
            if (this.mode === 'serial') {
                this.port = undefined;
                this.reader = undefined;
                this.writer = undefined;
                this.mode = undefined;
                this.disconnectEventSubject.next();
            }
        }
    }
    feedByte(b) {
        switch (this.rxState) {
            case 'sync1':
                if (b === SYNC_0)
                    this.rxState = 'sync2';
                break;
            case 'sync2':
                if (b === SYNC_1)
                    this.rxState = 'channel';
                else if (b === SYNC_0)
                    this.rxState = 'sync2';
                else
                    this.rxState = 'sync1';
                break;
            case 'channel':
                this.rxChannel = b;
                this.rxState = 'lenLo';
                break;
            case 'lenLo':
                this.rxLen = b;
                this.rxState = 'lenHi';
                break;
            case 'lenHi':
                this.rxLen |= b << 8;
                if (this.rxLen > MAX_PAYLOAD) {
                    this.rxState = 'sync1';
                    break;
                }
                this.rxPos = 0;
                this.rxBuf = new Uint8Array(this.rxLen);
                if (this.rxLen === 0) {
                    this.dispatchFrame();
                    this.rxState = 'sync1';
                }
                else {
                    this.rxState = 'payload';
                }
                break;
            case 'payload':
                this.rxBuf[this.rxPos++] = b;
                if (this.rxPos >= this.rxLen) {
                    this.dispatchFrame();
                    this.rxState = 'sync1';
                }
                break;
        }
    }
    dispatchFrame() {
        if (!this.rxBuf)
            return;
        if (this.rxChannel === CH_DATA && this.rxBuf.byteLength === 64) {
            const uint16Array = new Uint16Array(this.rxBuf.buffer, this.rxBuf.byteOffset, 32);
            const dataArray = Array.from(uint16Array);
            this.dataEventSubject.next(dataArray);
        }
        else if (this.rxChannel === CH_DATA && this.rxBuf.byteLength > 0) {
            this.dataRawEventSubject.next(this.rxBuf);
        }
        else if (this.rxChannel === CH_STATUS && this.rxBuf.byteLength === 2) {
            const status = new Uint16Array(this.rxBuf.buffer, this.rxBuf.byteOffset, 1);
            this.statusEventSubject.next(status[0]);
        }
    }
    async writeFrame(channel, payload) {
        if (!this.writer)
            return false;
        if (payload.length > MAX_PAYLOAD)
            return false;
        const frame = new Uint8Array(5 + payload.length);
        frame[0] = SYNC_0;
        frame[1] = SYNC_1;
        frame[2] = channel;
        frame[3] = payload.length & 0xFF;
        frame[4] = (payload.length >> 8) & 0xFF;
        frame.set(payload, 5);
        try {
            await this.writer.write(frame);
            return true;
        }
        catch (e) {
            console.error('Serial write failed:', e);
            return false;
        }
    }
    readData() {
        this.device.transferIn(this.dataEndpoint, this.endPointBufferSize).then((result) => {
            if (result.data && result.data.byteLength == 64) {
                const uint16Array = new Uint16Array(result.data.buffer, result.data.byteOffset, 32);
                const dataArray = Array.from(uint16Array);
                this.dataEventSubject.next(dataArray);
            }
            else if (result.data && result.data.byteLength > 0) {
                this.dataRawEventSubject.next(new Uint8Array(result.data.buffer, result.data.byteOffset, result.data.byteLength));
            }
            if (this.mode === 'usb')
                this.readData();
        }, (err) => {
            console.log(err);
        });
    }
    readStatus() {
        this.device.transferIn(this.statusEndpoint, this.endPointBufferSize).then((result) => {
            if (result.data?.byteLength == 2) {
                const status = new Uint16Array(result.data.buffer);
                this.statusEventSubject.next(status[0]);
                if (this.mode === 'usb')
                    this.readStatus();
            }
        }, (err) => { console.log(err); });
    }
    sendData(data) {
        const uint16Array = new Uint16Array(data);
        if (this.mode === 'serial') {
            return this.writeFrame(CH_DATA, new Uint8Array(uint16Array.buffer));
        }
        return this.device.transferOut(this.dataEndpoint, uint16Array).then((result) => { return true; }, (err) => { console.log(err); return false; });
    }
    async sendDataRaw(data) {
        if (data.length > 64)
            return false;
        if (this.mode === 'serial') {
            return this.writeFrame(CH_DATA, data);
        }
        try {
            await this.device.transferOut(this.dataEndpoint, data);
            return true;
        }
        catch (error) {
            console.error("Error when sending raw data to device: " + JSON.stringify(error));
            return false;
        }
    }
    async sendCommand(command, args = new Uint8Array(0)) {
        let message = new Uint8Array(1 + args.length);
        message[0] = command;
        message.set(args, 1);
        if (this.mode === 'serial') {
            return this.writeFrame(CH_CMD, message);
        }
        try {
            const result = await this.device.transferOut(this.statusEndpoint, message);
            if (result.status != "ok") {
                console.log("Send Command to device result :" + JSON.stringify(result));
            }
            return true;
        }
        catch (error) {
            console.error(error);
            return false;
        }
    }
    async disconnect() {
        if (this.mode === 'serial') {
            try {
                if (this.reader)
                    await this.reader.cancel();
            }
            catch (_) { }
            try {
                this.reader?.releaseLock();
            }
            catch (_) { }
            try {
                this.writer?.releaseLock();
            }
            catch (_) { }
            try {
                await this.port?.close();
            }
            catch (_) { }
            this.reader = undefined;
            this.writer = undefined;
            this.port = undefined;
            this.mode = undefined;
        }
        else if (this.mode === 'usb') {
            await this.device.close();
            this.device = undefined;
            this.mode = undefined;
        }
    }
};
exports.LinkDeviceService = LinkDeviceService;
exports.LinkDeviceService = LinkDeviceService = __decorate([
    (0, core_1.Injectable)({ providedIn: 'root' })
], LinkDeviceService);

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DataPacket = exports.LinkMode = exports.CommandType = exports.LinkStatus = void 0;
var LinkStatus;
(function (LinkStatus) {
    LinkStatus[LinkStatus["AwaitModeEmulator"] = 65281] = "AwaitModeEmulator";
    LinkStatus[LinkStatus["AwaitMode"] = 65282] = "AwaitMode";
    LinkStatus[LinkStatus["HandshakeReceived"] = 65283] = "HandshakeReceived";
    LinkStatus[LinkStatus["HandshakeFinished"] = 65284] = "HandshakeFinished";
    LinkStatus[LinkStatus["LinkConnected"] = 65285] = "LinkConnected";
    LinkStatus[LinkStatus["LinkReconnecting"] = 65286] = "LinkReconnecting";
    LinkStatus[LinkStatus["LinkClosed"] = 65287] = "LinkClosed";
    LinkStatus[LinkStatus["DeviceReady"] = 65288] = "DeviceReady";
    LinkStatus[LinkStatus["EmuTradeSessionFinished"] = 65289] = "EmuTradeSessionFinished";
    LinkStatus[LinkStatus["EmuSessionStarted"] = 65290] = "EmuSessionStarted";
    LinkStatus[LinkStatus["StatusDebug"] = 65535] = "StatusDebug";
})(LinkStatus || (exports.LinkStatus = LinkStatus = {}));
var CommandType;
(function (CommandType) {
    CommandType[CommandType["SetMode"] = 0] = "SetMode";
    CommandType[CommandType["Cancel"] = 1] = "Cancel";
    CommandType[CommandType["GetFirmwareInfo"] = 15] = "GetFirmwareInfo";
    CommandType[CommandType["SetModeMaster"] = 16] = "SetModeMaster";
    CommandType[CommandType["SetModeSlave"] = 17] = "SetModeSlave";
    CommandType[CommandType["StartHandshake"] = 18] = "StartHandshake";
    CommandType[CommandType["ConnectLink"] = 19] = "ConnectLink";
    CommandType[CommandType["EmuSessionStart"] = 65290] = "EmuSessionStart";
})(CommandType || (exports.CommandType = CommandType = {}));
var LinkMode;
(function (LinkMode) {
    LinkMode[LinkMode["tradeEmu"] = 0] = "tradeEmu";
    LinkMode[LinkMode["onlineLink"] = 1] = "onlineLink";
    LinkMode[LinkMode["advanceWars"] = 4] = "advanceWars";
})(LinkMode || (exports.LinkMode = LinkMode = {}));
class DataPacket {
    constructor(sequence, data) {
        this.sequence = sequence;
        this.data = data;
    }
    dataToString() {
        let out = "";
        for (let i = 0; i < this.data.length; i++) {
            if (i)
                out += " ";
            if (i % 8 == 0)
                out += "\n";
            out += "0x" + (this.data[i] & 0xffff).toString(16).padStart(4, "0").toUpperCase();
        }
        return out;
    }
    toString() {
        return "Sequence = " + this.sequence + this.dataToString();
    }
}
exports.DataPacket = DataPacket;

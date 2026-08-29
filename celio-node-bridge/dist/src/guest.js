"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const ws_1 = __importDefault(require("ws"));
const linkDeviceUtils_1 = require("../../Celio-Client/src/shared/linkDeviceUtils");
// ------------------------------------------------------------
// Node.js WebSocket shim
// ------------------------------------------------------------
class CelioWebSocket extends ws_1.default {
    constructor(url, protocols) {
        let normalizedUrl = url.toString();
        if (normalizedUrl.startsWith('http://')) {
            normalizedUrl =
                'ws://' + normalizedUrl.substring('http://'.length);
        }
        else if (normalizedUrl.startsWith('https://')) {
            normalizedUrl =
                'wss://' + normalizedUrl.substring('https://'.length);
        }
        super(normalizedUrl, protocols);
    }
}
globalThis.WebSocket = CelioWebSocket;
// ------------------------------------------------------------
// Existing CELIO Client components
// ------------------------------------------------------------
const websocket_service_1 = require("../../Celio-Client/src/services/websocket.service");
const playersession_service_1 = require("../../Celio-Client/src/services/playersession.service");
const commandEmitter_socketIO_1 = require("../../Celio-Client/src/shared/linkExchange/commandEmitter/commandEmitter.socketIO");
const linkExchangeSession_1 = require("../../Celio-Client/src/shared/linkExchange/linkExchangeSession");
const statusEmitter_websocket_1 = require("../../Celio-Client/src/shared/linkExchange/statusEmitter/statusEmitter.websocket");
// ------------------------------------------------------------
// Main
// ------------------------------------------------------------
async function main() {
    console.log('');
    console.log('====================================');
    console.log('     CELIO NODE BRIDGE - GUEST');
    console.log('====================================');
    console.log('');
    // ----------------------------------------------------------
    // Session code
    // ----------------------------------------------------------
    const sessionCode = process.argv[2];
    if (!sessionCode) {
        console.error('');
        console.error('ERROR: Session code is required.');
        console.error('');
        console.error('Usage:');
        console.error('  npm run guest -- 6937');
        console.error('');
        process.exit(1);
    }
    console.log('Guest session code:', sessionCode);
    console.log('');
    // ----------------------------------------------------------
    // 1. Socket.IO connection to CELIO Server
    // ----------------------------------------------------------
    console.log('[1/3] Creating WebSocketService...');
    const websocketService = new websocket_service_1.WebSocketService();
    // ----------------------------------------------------------
    // 2. CELIO Server session service
    // ----------------------------------------------------------
    console.log('[2/3] Creating PlayerSessionService...');
    const playerSessionService = new playersession_service_1.PlayerSessionService(websocketService);
    // ----------------------------------------------------------
    // 3. mGBA / Celio-mGBA-Link connection
    // ----------------------------------------------------------
    console.log('[3/3] Creating StatusEmitterWebsocket...');
    const statusEmitter = new statusEmitter_websocket_1.StatusEmitterWebsocket();
    // ----------------------------------------------------------
    // CELIO Server
    // ----------------------------------------------------------
    console.log('');
    console.log('Connecting to CELIO Server...');
    const serverConnected = await websocketService.connect();
    if (!serverConnected) {
        console.error('');
        console.error('ERROR: Could not connect to CELIO Server.');
        process.exit(1);
    }
    console.log('CELIO Server connected!');
    // ----------------------------------------------------------
    // Celio-mGBA-Link
    // ----------------------------------------------------------
    console.log('');
    console.log('Connecting to Celio-mGBA-Link...');
    console.log('Target: ws://localhost:51784');
    console.log('Protocol: celio_online');
    try {
        await statusEmitter.open();
        console.log('Celio-mGBA-Link connected!');
    }
    catch (error) {
        console.error('');
        console.error('ERROR: Could not connect to Celio-mGBA-Link.');
        console.error(error);
        websocketService.disconnect();
        process.exit(1);
    }
    // ----------------------------------------------------------
    // Link Exchange
    // ----------------------------------------------------------
    console.log('');
    console.log('Creating CommandEmitterSocketIO...');
    const commandEmitter = new commandEmitter_socketIO_1.CommandEmitterSocketIO(websocketService);
    console.log('Creating LinkExchangeSession...');
    const linkSession = new linkExchangeSession_1.LinkExchangeSession(commandEmitter, statusEmitter);
    // ----------------------------------------------------------
    // Ready
    // ----------------------------------------------------------
    console.log('');
    console.log('====================================');
    console.log('       CELIO GUEST READY');
    console.log('====================================');
    console.log('');
    console.log('CELIO Server : CONNECTED');
    console.log('mGBA Link    : CONNECTED');
    console.log('Session Code :', sessionCode);
    console.log('');
    // ----------------------------------------------------------
    // Join existing CELIO session
    // ----------------------------------------------------------
    console.log('Joining CELIO session...');
    try {
        const session = await playerSessionService.enterSession(sessionCode);
        console.log('');
        console.log('====================================');
        console.log('       CELIO SESSION JOINED');
        console.log('====================================');
        console.log('');
        console.log('Session ID   :', session.id);
        console.log('Session Code :', session.code);
        console.log('Session Full :', session.full);
        console.log('');
    }
    catch (error) {
        console.error('');
        console.error('ERROR: Could not join CELIO session.');
        console.error(error);
        console.error('');
        linkSession.destroy();
        statusEmitter.destroy();
        websocketService.disconnect();
        process.exit(1);
    }
    // ----------------------------------------------------------
    // Guest link mode
    //
    // Unlike the host version, the guest does not wait for
    // partnerJoined. It has already joined an existing session,
    // so we explicitly start the link mode here.
    // ----------------------------------------------------------
    console.log('====================================');
    console.log('       CELIO GUEST LINK START');
    console.log('====================================');
    console.log('');
    try {
        console.log('Enabling CELIO online link mode...');
        await linkDeviceUtils_1.LinkDeviceUtils.tryEnableLinkMode(statusEmitter);
        console.log('');
        console.log('====================================');
        console.log('       CELIO GUEST LINK READY');
        console.log('====================================');
        console.log('');
    }
    catch (error) {
        console.error('');
        console.error('ERROR: Failed to enable CELIO link mode.');
        console.error(error);
        console.error('');
        linkSession.destroy();
        statusEmitter.destroy();
        websocketService.disconnect();
        process.exit(1);
    }
    // ----------------------------------------------------------
    // Communication
    // ----------------------------------------------------------
    console.log('Waiting for link communication...');
    console.log('');
    // Keep references alive.
    void playerSessionService;
    void linkSession;
    // ----------------------------------------------------------
    // Shutdown
    // ----------------------------------------------------------
    const shutdown = () => {
        console.log('');
        console.log('Shutting down CELIO Guest Node Bridge...');
        try {
            playerSessionService.leaveSession();
        }
        catch (error) {
            console.error('Session shutdown error:', error);
        }
        try {
            linkSession.destroy();
        }
        catch (error) {
            console.error('Link session shutdown error:', error);
        }
        try {
            statusEmitter.destroy();
        }
        catch (error) {
            console.error('Status emitter shutdown error:', error);
        }
        try {
            websocketService.disconnect();
        }
        catch (error) {
            console.error('Socket shutdown error:', error);
        }
        console.log('');
        console.log('CELIO Guest Node Bridge stopped.');
        process.exit(0);
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
}
// ------------------------------------------------------------
// Error handling
// ------------------------------------------------------------
main().catch((error) => {
    console.error('');
    console.error('====================================');
    console.error('   CELIO GUEST NODE BRIDGE ERROR');
    console.error('====================================');
    console.error('');
    console.error(error);
    process.exit(1);
});

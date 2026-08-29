"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const ws_1 = __importDefault(require("ws"));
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
function parseMode() {
    const args = process.argv.slice(2);
    // Default = host
    if (args.length === 0) {
        return {
            type: 'host'
        };
    }
    if (args[0] === '--host') {
        return {
            type: 'host'
        };
    }
    if (args[0] === '--join') {
        const code = args[1]?.trim();
        if (!code || !/^\d{4}$/.test(code)) {
            console.error('');
            console.error('ERROR: --join requires a 4-digit session code.');
            console.error('');
            console.error('Example:');
            console.error('  npm start -- --join 4717');
            console.error('');
            process.exit(1);
        }
        return {
            type: 'guest',
            code
        };
    }
    console.error('');
    console.error('Unknown argument:', args[0]);
    console.error('');
    console.error('Usage:');
    console.error('  npm start -- --host');
    console.error('  npm start -- --join 4717');
    console.error('');
    process.exit(1);
}
// ------------------------------------------------------------
// Main
// ------------------------------------------------------------
async function main() {
    const mode = parseMode();
    console.log('');
    console.log('====================================');
    console.log('       CELIO NODE BRIDGE');
    console.log('====================================');
    console.log('');
    console.log('Mode:', mode.type === 'host'
        ? 'HOST'
        : `GUEST (${mode.code})`);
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
    // mGBA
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
    // Create / Join CELIO session
    // ----------------------------------------------------------
    console.log('');
    console.log(mode.type === 'host'
        ? 'Creating CELIO session...'
        : `Joining CELIO session: ${mode.code}...`);
    try {
        const session = mode.type === 'host'
            ? await playerSessionService.enterSession()
            : await playerSessionService.enterSession(mode.code);
        console.log('');
        console.log('====================================');
        console.log(mode.type === 'host'
            ? '       CELIO SESSION CREATED'
            : '       CELIO SESSION JOINED');
        console.log('====================================');
        console.log('');
        console.log('Mode        :', mode.type === 'host'
            ? 'HOST'
            : 'GUEST');
        console.log('Session ID  :', session.id);
        console.log('Session Code:', session.code);
        console.log('Session Full:', session.full);
        console.log('');
    }
    catch (error) {
        console.error('');
        console.error(mode.type === 'host'
            ? 'ERROR: Could not create CELIO session.'
            : 'ERROR: Could not join CELIO session.');
        console.error(error);
        console.error('');
        linkSession.destroy();
        statusEmitter.destroy();
        websocketService.disconnect();
        process.exit(1);
    }
    // ----------------------------------------------------------
    // Ready
    // ----------------------------------------------------------
    console.log('====================================');
    console.log('       CELIO BRIDGE READY');
    console.log('====================================');
    console.log('');
    console.log('CELIO Server : CONNECTED');
    console.log('mGBA Link    : CONNECTED');
    console.log('Mode         :', mode.type === 'host'
        ? 'HOST'
        : 'GUEST');
    console.log('');
    if (mode.type === 'host') {
        console.log('Waiting for partner...');
    }
    else {
        console.log('Joined session:', mode.code);
        console.log('Waiting for link...');
    }
    console.log('');
    // Keep references alive.
    void playerSessionService;
    void linkSession;
    // ----------------------------------------------------------
    // Shutdown
    // ----------------------------------------------------------
    const shutdown = () => {
        console.log('');
        console.log('Shutting down CELIO Node Bridge...');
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
        console.log('CELIO Node Bridge stopped.');
        process.exit(0);
    };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
}
// ------------------------------------------------------------
// Fatal error
// ------------------------------------------------------------
main().catch((error) => {
    console.error('');
    console.error('====================================');
    console.error('       CELIO NODE BRIDGE ERROR');
    console.error('====================================');
    console.error('');
    console.error(error);
    process.exit(1);
});

import WebSocketImpl from 'ws';
import { LinkDeviceUtils } from '../../Celio-Client/src/shared/linkDeviceUtils';

// ------------------------------------------------------------
// Node.js WebSocket shim
//
// Existing CELIO Client code uses the browser WebSocket API:
//
//     new WebSocket("http://localhost:51784", "celio_online")
//
// Node.js does not necessarily expose the same browser API,
// so we provide a compatible implementation using "ws".
// ------------------------------------------------------------

function emitEvent(event: string, data: any = {}) {
  console.log(
    JSON.stringify({
      event,
      ...data
    })
  );
}

class CelioWebSocket extends WebSocketImpl {

  constructor(url: string | URL, protocols?: string | string[]) {

    let normalizedUrl = url.toString();

    // The existing CELIO Client uses http:// here.
    // WebSocket itself requires ws:// / wss://.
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

// Make the existing StatusEmitterWebsocket see our implementation.
(globalThis as any).WebSocket = CelioWebSocket;


// ------------------------------------------------------------
// Existing CELIO Client components
// ------------------------------------------------------------

import { WebSocketService } from '../../Celio-Client/src/services/websocket.service';
import { PlayerSessionService } from '../../Celio-Client/src/services/playersession.service';

import { CommandEmitterSocketIO } from '../../Celio-Client/src/shared/linkExchange/commandEmitter/commandEmitter.socketIO';
import { LinkExchangeSession } from '../../Celio-Client/src/shared/linkExchange/linkExchangeSession';
import { StatusEmitterWebsocket } from '../../Celio-Client/src/shared/linkExchange/statusEmitter/statusEmitter.websocket';


// ------------------------------------------------------------
// Main
// ------------------------------------------------------------

async function main() {

  console.log('');
  console.log('====================================');
  console.log('       CELIO NODE BRIDGE');
  console.log('====================================');
  console.log('');

  // ----------------------------------------------------------
  // 1. Socket.IO connection to CELIO Server
  // ----------------------------------------------------------

  console.log('[1/3] Creating WebSocketService...');

  const websocketService = new WebSocketService();

  // ----------------------------------------------------------
  // 2. CELIO Server session service
  // ----------------------------------------------------------

  console.log('[2/3] Creating PlayerSessionService...');

  const playerSessionService =
    new PlayerSessionService(websocketService);

  // ----------------------------------------------------------
  // 3. mGBA / Celio-mGBA-Link connection
  // ----------------------------------------------------------

  console.log('[3/3] Creating StatusEmitterWebsocket...');

  const statusEmitter =
    new StatusEmitterWebsocket();

  console.log('');
  console.log('Connecting to CELIO Server...');

  const serverConnected =
    await websocketService.connect();

  if (!serverConnected) {
    console.error('');
    console.error('ERROR: Could not connect to CELIO Server.');
    process.exit(1);
  }

  console.log('CELIO Server connected!');

  console.log('');
  console.log('Connecting to Celio-mGBA-Link...');
  console.log('Target: ws://localhost:51784');
  console.log('Protocol: celio_online');

  try {

    await statusEmitter.open();

    console.log('Celio-mGBA-Link connected!');

  } catch (error) {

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

  const commandEmitter =
    new CommandEmitterSocketIO(websocketService);

  console.log('Creating LinkExchangeSession...');

  const linkSession =
    new LinkExchangeSession(
      commandEmitter,
      statusEmitter
    );


  // ----------------------------------------------------------
  // Ready
  // ----------------------------------------------------------

  console.log('');
  console.log('====================================');
  console.log('       CELIO BRIDGE READY');
  console.log('====================================');
  console.log('');
  console.log('CELIO Server : CONNECTED');
  console.log('mGBA Link    : CONNECTED');
  console.log('');
  
  // ----------------------------------------------------------
  // Partner / Link start handling
  // ----------------------------------------------------------

  playerSessionService.partnerEvents$.subscribe(async (partnerJoined) => {

    if (!partnerJoined) {
      console.log('');
      console.log('CELIO partner disconnected.');
      return;
    }

    console.log('');
    console.log('====================================');
    console.log('       CELIO PARTNER JOINED');
    console.log('====================================');
    console.log('');

    try {

      console.log('Enabling CELIO online link mode...');

      await LinkDeviceUtils.tryEnableLinkMode(
        statusEmitter
      );

      console.log('');
      console.log('====================================');
      console.log('       CELIO LINK READY');
      console.log('====================================');
      console.log('');

    } catch (error) {

      console.error('');
      console.error('ERROR: Failed to enable CELIO link mode.');
      console.error(error);
      console.error('');
    }
  });

  console.log('Creating CELIO session...');

  try {

    const session = await playerSessionService.enterSession();

    emitEvent('session_created', {
      id: session.id,
      code: session.code,
      full: session.full
    });

    console.log('');
    console.log('====================================');
    console.log('       CELIO SESSION CREATED');
    console.log('====================================');
    console.log('');
    console.log('Session ID :', session.id);
    console.log('Session Code:', session.code);
    console.log('Session Full:', session.full);
    console.log('');

  } catch (error) {

    console.error('');
    console.error('ERROR: Could not create CELIO session.');
    console.error(error);
    console.error('');

    linkSession.destroy();
    statusEmitter.destroy();
    websocketService.disconnect();

    process.exit(1);
  }

  console.log('Waiting for communication...');
  console.log('');

  // Keep references alive.
  // These are intentionally not used yet.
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
    } catch (error) {
      console.error('Link session shutdown error:', error);
    }

    try {
      statusEmitter.destroy();
    } catch (error) {
      console.error('Status emitter shutdown error:', error);
    }

    try {
      websocketService.disconnect();
    } catch (error) {
      console.error('Socket shutdown error:', error);
    }

    console.log('CELIO Node Bridge stopped.');

    process.exit(0);
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}


main().catch((error) => {

  console.error('');
  console.error('====================================');
  console.error('       CELIO NODE BRIDGE ERROR');
  console.error('====================================');
  console.error('');
  console.error(error);

  process.exit(1);
});
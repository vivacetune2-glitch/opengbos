import WebSocketImpl from 'ws';
import { LinkDeviceUtils } from '../../Celio-Client/src/shared/linkDeviceUtils';

// ------------------------------------------------------------
// Node.js WebSocket shim
// ------------------------------------------------------------

class CelioWebSocket extends WebSocketImpl {

  constructor(
    url: string | URL,
    protocols?: string | string[]
  ) {

    let normalizedUrl = url.toString();

    if (normalizedUrl.startsWith('http://')) {

      normalizedUrl =
        'ws://' +
        normalizedUrl.substring('http://'.length);

    }
    else if (normalizedUrl.startsWith('https://')) {

      normalizedUrl =
        'wss://' +
        normalizedUrl.substring('https://'.length);

    }

    super(normalizedUrl, protocols);
  }
}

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

  console.log(
    'Guest session code:',
    sessionCode
  );

  console.log('');


  // ----------------------------------------------------------
  // 1. Socket.IO connection to CELIO Server
  // ----------------------------------------------------------

  console.log(
    '[1/3] Creating WebSocketService...'
  );

  const websocketService =
    new WebSocketService();


  // ----------------------------------------------------------
  // 2. CELIO Server session service
  // ----------------------------------------------------------

  console.log(
    '[2/3] Creating PlayerSessionService...'
  );

  const playerSessionService =
    new PlayerSessionService(
      websocketService
    );


  // ----------------------------------------------------------
  // 3. mGBA / Celio-mGBA-Link connection
  // ----------------------------------------------------------

  console.log(
    '[3/3] Creating StatusEmitterWebsocket...'
  );

  const statusEmitter =
    new StatusEmitterWebsocket();


  // ----------------------------------------------------------
  // Connect to CELIO Server
  // ----------------------------------------------------------

  console.log('');
  console.log(
    'Connecting to CELIO Server...'
  );

  const serverConnected =
    await websocketService.connect();

  if (!serverConnected) {

    console.error('');
    console.error(
      'ERROR: Could not connect to CELIO Server.'
    );

    process.exit(1);
  }

  console.log(
    'CELIO Server connected!'
  );


  // ----------------------------------------------------------
  // Connect to Celio-mGBA-Link
  // ----------------------------------------------------------

  console.log('');
  console.log(
    'Connecting to Celio-mGBA-Link...'
  );

  console.log(
    'Target: ws://localhost:51784'
  );

  console.log(
    'Protocol: celio_online'
  );

  try {

    await statusEmitter.open();

    console.log(
      'Celio-mGBA-Link connected!'
    );

  }
  catch (error) {

    console.error('');
    console.error(
      'ERROR: Could not connect to Celio-mGBA-Link.'
    );

    console.error(error);

    websocketService.disconnect();

    process.exit(1);
  }


  // ----------------------------------------------------------
  // Link Exchange
  // ----------------------------------------------------------

  console.log('');
  console.log(
    'Creating CommandEmitterSocketIO...'
  );

  const commandEmitter =
    new CommandEmitterSocketIO(
      websocketService
    );


  console.log(
    'Creating LinkExchangeSession...'
  );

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
  console.log('       CELIO GUEST READY');
  console.log('====================================');
  console.log('');

  console.log(
    'CELIO Server : CONNECTED'
  );

  console.log(
    'mGBA Link    : CONNECTED'
  );

  console.log(
    'Session Code :',
    sessionCode
  );

  console.log('');


  // ----------------------------------------------------------
  // Join existing CELIO session
  // ----------------------------------------------------------

  console.log(
    'Joining CELIO session...'
  );

  try {

    const session =
      await playerSessionService.enterSession(
        sessionCode
      );

    console.log('');
    console.log('====================================');
    console.log('       CELIO SESSION JOINED');
    console.log('====================================');
    console.log('');

    console.log(
      'Session ID   :',
      session.id
    );

    console.log(
      'Session Code :',
      session.code
    );

    console.log(
      'Session Full :',
      session.full
    );

    console.log('');

  }
  catch (error) {

    console.error('');
    console.error(
      'ERROR: Could not join CELIO session.'
    );

    console.error(error);
    console.error('');

    // --------------------------------------------------------
    // Join失敗時の後始末
    // --------------------------------------------------------

    try {

      linkSession.destroy();

    }
    catch (cleanupError) {

      console.error(
        'Link session cleanup error:',
        cleanupError
      );

    }

    try {

      statusEmitter.destroy();

    }
    catch (cleanupError) {

      console.error(
        'Status emitter cleanup error:',
        cleanupError
      );

    }

    try {

      websocketService.disconnect();

    }
    catch (cleanupError) {

      console.error(
        'Socket cleanup error:',
        cleanupError
      );

    }

    process.exit(1);
  }


  // ----------------------------------------------------------
  // Guest link mode
  // ----------------------------------------------------------

  console.log('====================================');
  console.log('       CELIO GUEST LINK START');
  console.log('====================================');
  console.log('');

  try {

    console.log(
      'Enabling CELIO online link mode...'
    );

    await LinkDeviceUtils.tryEnableLinkMode(
      statusEmitter
    );

    console.log('');
    console.log('====================================');
    console.log('       CELIO GUEST LINK READY');
    console.log('====================================');
    console.log('');

  }
  catch (error) {

    console.error('');
    console.error(
      'ERROR: Failed to enable CELIO link mode.'
    );

    console.error(error);
    console.error('');

    try {

      await playerSessionService.leaveSession();

    }
    catch (cleanupError) {

      console.error(
        'Session cleanup error:',
        cleanupError
      );

    }

    try {

      linkSession.destroy();

    }
    catch (cleanupError) {

      console.error(
        'Link session cleanup error:',
        cleanupError
      );

    }

    try {

      statusEmitter.destroy();

    }
    catch (cleanupError) {

      console.error(
        'Status emitter cleanup error:',
        cleanupError
      );

    }

    try {

      websocketService.disconnect();

    }
    catch (cleanupError) {

      console.error(
        'Socket cleanup error:',
        cleanupError
      );

    }

    process.exit(1);
  }


  // ----------------------------------------------------------
  // Communication
  // ----------------------------------------------------------

  console.log(
    'Waiting for link communication...'
  );

  console.log('');


  // ----------------------------------------------------------
  // Keep references alive
  // ----------------------------------------------------------

  void playerSessionService;
  void linkSession;


  // ----------------------------------------------------------
  // Shutdown guard
  //
  // SIGINT / SIGTERMが複数回飛んでも、
  // 終了処理を一度しか実行しない。
  // ----------------------------------------------------------

  let shuttingDown = false;


  // ----------------------------------------------------------
  // Shutdown
  // ----------------------------------------------------------

  const shutdown = async () => {

    if (shuttingDown) {

      console.log(
        'CELIO: Shutdown already in progress.'
      );

      return;
    }

    shuttingDown = true;

    console.log('');
    console.log(
      '===================================='
    );
    console.log(
      ' CELIO GUEST SHUTDOWN'
    );
    console.log(
      '===================================='
    );
    console.log('');


    // --------------------------------------------------------
    // 1. Leave CELIO session
    //
    // まずServer側のSessionから抜ける。
    // --------------------------------------------------------

    try {

      console.log(
        'CELIO: Leaving session...'
      );

      await playerSessionService.leaveSession();

      console.log(
        'CELIO: Session left.'
      );

    }
    catch (error) {

      console.error(
        'Session shutdown error:',
        error
      );

    }


    // --------------------------------------------------------
    // 2. Destroy LinkExchangeSession
    //
    // LinkSessionのイベント購読を解除。
    // --------------------------------------------------------

    try {

      console.log(
        'CELIO: Destroying LinkExchangeSession...'
      );

      linkSession.destroy();

      console.log(
        'CELIO: LinkExchangeSession destroyed.'
      );

    }
    catch (error) {

      console.error(
        'Link session shutdown error:',
        error
      );

    }


    // --------------------------------------------------------
    // 3. Destroy mGBA WebSocket
    // --------------------------------------------------------

    try {

      console.log(
        'CELIO: Destroying StatusEmitter...'
      );

      statusEmitter.destroy();

      console.log(
        'CELIO: StatusEmitter destroyed.'
      );

    }
    catch (error) {

      console.error(
        'Status emitter shutdown error:',
        error
      );

    }


    // --------------------------------------------------------
    // 4. Disconnect CELIO Server
    // --------------------------------------------------------

    try {

      console.log(
        'CELIO: Disconnecting Socket.IO...'
      );

      websocketService.disconnect();

      console.log(
        'CELIO: Socket.IO disconnected.'
      );

    }
    catch (error) {

      console.error(
        'Socket shutdown error:',
        error
      );

    }


    // --------------------------------------------------------
    // Finished
    // --------------------------------------------------------

    console.log('');
    console.log(
      'CELIO Guest Node Bridge stopped.'
    );
    console.log('');

    process.exit(0);
  };


  // ----------------------------------------------------------
  // Signal handlers
  // ----------------------------------------------------------

  process.once(
    'SIGINT',
    () => {
      void shutdown();
    }
  );

  process.once(
    'SIGTERM',
    () => {
      void shutdown();
    }
  );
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

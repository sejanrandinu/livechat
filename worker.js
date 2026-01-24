export default {
  async fetch(request, env) {
    // Durable Object එකකට request එක යවනවා
    const id = env.CHAT_ROOM.idFromName('global-chat');
    const obj = env.CHAT_ROOM.get(id);
    return obj.fetch(request);
  }
};

// Durable Object class එක - මේක තමයි chat messages හැමෝටම බෙදලා යවන්නේ
export class ChatRoom {
  constructor(state, env) {
    this.state = state;
    this.sessions = [];
  }

  async fetch(request) {
    // මේක WebSocket request එකක්ද කියලා බලනවා
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('පිවිසීමට WebSocket අවශ්‍යයි', { status: 426 });
    }

    // WebSocket සම්බන්ධතාවය හදනවා
    const [client, server] = new WebSocketPair();

    server.accept();
    this.sessions.push(server);

    // Message එකක් ආවම හැමෝටම යවනවා (Broadcast)
    server.addEventListener('message', async (msg) => {
      this.broadcast(msg.data);
    });

    // කවුරුහරි අයින් වුණාම list එකෙන් අයින් කරනවා
    server.addEventListener('close', () => {
      this.sessions = this.sessions.filter(s => s !== server);
    });

    return new Response(null, { status: 101, webSocket: client });
  }

  // හැමෝටම message එක යවන function එක
  broadcast(message) {
    this.sessions.forEach(s => {
      try {
        s.send(message);
      } catch (e) {
        // වැහුණු සම්බන්ධතා අයින් කරන්න පුළුවන් මෙතනින්
      }
    });
  }
}

// 引入必要的模块
// WebSocket 服务器模块
const WebSocket = require('ws');
// HTTP 服务器模块
const http = require('http');
// Yjs 文档同步库
const Y = require('yjs');
// Yjs 同步协议实现
const sync = require('y-protocols/dist/sync.cjs');
// Yjs 感知协议实现（用于处理用户存在、光标位置等）
const awareness = require('y-protocols/dist/awareness.cjs');
// 数据编码工具
const encoding = require('lib0/dist/encoding.cjs');
// 数据解码工具
const decoding = require('lib0/dist/decoding.cjs');

// 服务器监听端口
const port = 3003;

// 创建 HTTP 服务器（仅用于返回简单的状态信息）
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Yjs WebSocket Server is running');
});

// 创建 WebSocket 服务器实例，附加到 HTTP 服务器上
const wss = new WebSocket.Server({ server });

// 内存中存储所有房间的文档状态，键为房间名，值为文档和感知状态对象
const docs = new Map();

/**
 * 获取或创建文档及感知状态
 * @param {string} docname - 文档名称（房间名）
 * @param {boolean} gc - 是否启用垃圾回收，默认为 true
 * @returns {Object} 包含文档和感知状态的对象
 */
const getDoc = (docname, gc = true) => {
  // 如果文档不存在，则创建新文档
  if (!docs.has(docname)) {
    // 创建 Y 文档实例，配置是否启用垃圾回收
    const doc = new Y.Doc({ gc });
    // 创建文档对应的感知状态实例
    const docAwareness = new awareness.Awareness(doc);
    
    // 监听文档更新事件
    doc.on('update', (update, origin, doc) => {
      // 创建编码器
      const encoder = encoding.createEncoder();
      // 写入消息类型：0 表示同步消息
      encoding.writeVarUint(encoder, 0); // messageType: Sync
      // 写入更新数据
      sync.writeUpdate(encoder, update);
      // 将编码器内容转换为 Uint8Array 消息
      const message = encoding.toUint8Array(encoder);
      
      // 广播给房间内所有其他客户端（排除更新来源客户端）
      doc.conns.forEach((_, conn) => {
        if (conn !== origin && conn.readyState === WebSocket.OPEN) {
          conn.send(message);
        }
      });
    });

    // 将连接集合绑定到 doc 对象上，方便后续广播操作
    doc.conns = new Map(); 
    // 存储文档和感知状态到内存中
    docs.set(docname, { doc, awareness: docAwareness });
  }
  // 返回文档和感知状态
  return docs.get(docname);
};

/**
 * WebSocket 连接处理函数
 * @param {WebSocket} conn - WebSocket 连接对象
 * @param {http.IncomingMessage} req - HTTP 请求对象
 */
wss.on('connection', (conn, req) => {
  // 解析 URL 获取房间名 (例如: /main-room -> main-room)
  // 如果 y-websocket 客户端没有传任何 path，默认为 'default-room'
  const docName = req.url.slice(1).split('?')[0] || 'default-room';
  
  // 获取或创建文档及感知状态
  const { doc, awareness: docAwareness } = getDoc(docName);
  // 将当前连接添加到文档的连接集合中
  doc.conns.set(conn, new Set());

  // --- 1. 发送 Sync Step 1 (初始同步) ---
  // 创建编码器
  const encoder = encoding.createEncoder();
  // 写入消息类型：0 表示同步消息
  encoding.writeVarUint(encoder, 0); // messageType: Sync
  // 写入同步步骤 1 数据
  sync.writeSyncStep1(encoder, doc);
  // 发送初始同步数据给客户端
  conn.send(encoding.toUint8Array(encoder));

  // --- 2. 发送 Awareness 状态 (光标位置、用户存在等) ---
  // 获取当前所有感知状态
  const awarenessStates = docAwareness.getStates();
  // 如果有感知状态数据，则发送给客户端
  if (awarenessStates.size > 0) {
    // 创建感知状态编码器
    const awEncoder = encoding.createEncoder();
    // 写入消息类型：1 表示感知消息
    encoding.writeVarUint(awEncoder, 1); // messageType: Awareness
    // 编码感知状态更新
    encoding.writeVarUint8Array(awEncoder, awareness.encodeAwarenessUpdate(docAwareness, Array.from(awarenessStates.keys())));
    // 发送感知状态数据给客户端
    conn.send(encoding.toUint8Array(awEncoder));
  }

  // --- 3. 心跳检测 (Ping/Pong) [关键修复] ---
  // y-websocket 客户端需要心跳，否则会认为连接断开
  let pongReceived = true;
  // 每 30 秒发送一次 Ping
  const pingInterval = setInterval(() => {
    // 如果没有收到 Pong 响应，则关闭连接
    if (!pongReceived) {
      if (doc.conns.has(conn)) {
        closeConn();
      }
      return;
    }
    // 重置 Pong 接收标志
    pongReceived = false;
    try {
      // 发送 Ping
      conn.ping();
    } catch (e) {
      // 发送失败则关闭连接
      closeConn();
    }
  }, 30000); // 每 30 秒 Ping 一次

  // 监听 Pong 响应
  conn.on('pong', () => {
    pongReceived = true;
  });

  // --- 4. 监听客户端消息 ---
  conn.on('message', (message) => {
    try {
      // 创建解码器
      const decoder = decoding.createDecoder(new Uint8Array(message));
      // 读取消息类型
      const messageType = decoding.readVarUint(decoder);

      // 处理同步消息 (messageType === 0)
      if (messageType === 0) {
        // 写入消息类型：0 表示同步消息
        encoding.writeVarUint(encoder, 0);
        // 处理同步消息
        sync.readSyncMessage(decoder, encoder, doc, conn);
        
        // 如果有回复消息（Step 2），发送回去
        if (encoding.length(encoder) > 1) {
          conn.send(encoding.toUint8Array(encoder));
        }
      } 
      // 处理感知消息 (messageType === 1)
      else if (messageType === 1) {
        // 应用感知状态更新
        awareness.applyAwarenessUpdate(docAwareness, decoding.readVarUint8Array(decoder), conn);
      }
    } catch (err) {
      // 打印错误日志
      console.error(err);
      // 触发文档错误事件
      doc.emit('error', [err]);
    }
  });

  // 感知状态更新处理函数（广播光标移动、用户存在等变化）
  const updateHandler = ({ added, updated, removed }, origin) => {
    // 合并所有变化的客户端 ID
    const changedClients = added.concat(updated).concat(removed);
    // 创建编码器
    const encoder = encoding.createEncoder();
    // 写入消息类型：1 表示感知消息
    encoding.writeVarUint(encoder, 1); // messageType: Awareness
    // 编码感知状态更新
    encoding.writeVarUint8Array(encoder, awareness.encodeAwarenessUpdate(docAwareness, changedClients));
    // 转换为二进制消息
    const buff = encoding.toUint8Array(encoder);
    
    // 广播给房间内所有客户端
    doc.conns.forEach((_, c) => {
      if (c.readyState === WebSocket.OPEN) {
        c.send(buff);
      }
    });
  };
  
  // 监听感知状态更新事件
  docAwareness.on('update', updateHandler);

  // --- 5. 连接关闭清理逻辑 ---
  const closeConn = () => {
    // 清除心跳定时器
    clearInterval(pingInterval);
    // 如果连接存在于文档连接集合中
    if (doc.conns.has(conn)) {
      // 获取当前连接控制的客户端 ID 集合
      const controlledIds = doc.conns.get(conn);
      // 从文档连接集合中删除当前连接
      doc.conns.delete(conn);
      // 移除当前连接对应的感知状态
      awareness.removeAwarenessStates(docAwareness, Array.from(controlledIds), null);
      
      // 如果房间没人了，是否要销毁 doc 取决于业务需求
      // if (doc.conns.size === 0) { ... }
    }
    // 关闭 WebSocket 连接
    conn.close();
    // 移除感知状态更新监听器
    docAwareness.off('update', updateHandler);
  };

  // 监听连接关闭事件
  conn.on('close', closeConn);
  // 监听连接错误事件
  conn.on('error', (e) => {
    console.error('Conn error', e);
    closeConn();
  });
});

// 启动服务器
server.listen(port, () => {
  console.log(`🚀 WebSocket Server running at ws://localhost:${port}`);
});
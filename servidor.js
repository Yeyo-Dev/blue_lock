// servidor.js — Servidor local mínimo (sin dependencias) para jugar con celulares como control.
// Uso:  node servidor.js     (luego abre http://localhost:3000 en la PC)
// Sirve el juego, la página del control (pad.html) y reenvía los controles por WebSocket.
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const PORT = +process.env.PORT || 3000;
const ROOT = __dirname;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

function lanIPs() {
    const out = [];
    for (const [name, list] of Object.entries(os.networkInterfaces()))
        for (const i of list || []) {
            if (i.family !== 'IPv4' || i.internal) continue;
            let score = 0;
            if (/^192\.168\.(1|0)\./.test(i.address)) score += 5;          // router doméstico típico
            else if (/^192\.168\./.test(i.address)) score += 3;
            else if (/^10\./.test(i.address)) score += 2;
            if (/wi-?fi|wlan|wireless|en0|eth|ethernet/i.test(name)) score += 3;
            if (/virtual|vmware|vbox|vethernet|wsl|docker|hyper-v|loopback|tailscale|zerotier|vpn/i.test(name)) score -= 10;
            if (/^192\.168\.(56|137)\./.test(i.address) || /^169\.254\./.test(i.address) || /^172\.(1[6-9]|2\d|3[01])\./.test(i.address)) score -= 4;
            out.push({ ip: i.address, score });
        }
    return out.sort((a, b) => b.score - a.score).map(x => x.ip);
}

const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/info') {
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        return res.end(JSON.stringify({ ips: lanIPs(), port: PORT }));
    }
    let rel = decodeURIComponent(u.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = path.join(ROOT, path.normalize(rel));
    if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404); return res.end('No encontrado'); }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
        res.end(data);
    });
});

// ---- WebSocket mínimo (RFC 6455, solo texto) ----
const hosts = new Set();
const pads = new Map();   // slot -> socket

function sendWS(sock, text) {
    if (sock.destroyed) return;
    const payload = Buffer.from(text);
    let head;
    if (payload.length < 126) head = Buffer.from([0x81, payload.length]);
    else if (payload.length < 65536) { head = Buffer.alloc(4); head[0] = 0x81; head[1] = 126; head.writeUInt16BE(payload.length, 2); }
    else { head = Buffer.alloc(10); head[0] = 0x81; head[1] = 127; head.writeBigUInt64BE(BigInt(payload.length), 2); }
    sock.write(Buffer.concat([head, payload]));
}

server.on('upgrade', (req, sock) => {
    const u = new URL(req.url, 'http://x');
    const key = req.headers['sec-websocket-key'];
    if (u.pathname !== '/ws' || !key) return sock.destroy();
    const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
    sock.setNoDelay(true);
    const role = u.searchParams.get('role') === 'host' ? 'host' : 'pad';
    const slot = u.searchParams.get('slot') === 'red' ? 'red' : 'blue';
    if (role === 'host') {
        hosts.add(sock);
        for (const s of pads.keys()) sendWS(sock, JSON.stringify({ t: 'join', s }));   // estado actual
    } else {
        const old = pads.get(slot);
        if (old && old !== sock) old.destroy();                                         // el nuevo celular toma el lugar
        pads.set(slot, sock);
        hosts.forEach(h => sendWS(h, JSON.stringify({ t: 'join', s: slot })));
    }
    let buf = Buffer.alloc(0);
    sock.on('data', chunk => {
        buf = Buffer.concat([buf, chunk]);
        while (buf.length >= 2) {
            const op = buf[0] & 0x0f, masked = !!(buf[1] & 0x80);
            let len = buf[1] & 0x7f, off = 2;
            if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
            else if (len === 127) { if (buf.length < 10) return; len = buf.readUInt32BE(6); off = 10; }
            if (buf.length < off + (masked ? 4 : 0) + len) return;
            let payload = buf.slice(off + (masked ? 4 : 0), off + (masked ? 4 : 0) + len);
            if (masked) { const m = buf.slice(off, off + 4); payload = Buffer.from(payload.map((b, i) => b ^ m[i % 4])); }
            buf = buf.slice(off + (masked ? 4 : 0) + len);
            if (op === 0x8) return sock.destroy();
            if (op === 0x9) { sock.write(Buffer.concat([Buffer.from([0x8a, payload.length]), payload])); continue; }
            if (op !== 0x1) continue;
            const text = payload.toString();
            if (role === 'pad') hosts.forEach(h => sendWS(h, text));
            else pads.forEach(p => sendWS(p, text));
        }
    });
    const gone = () => {
        if (role === 'host') hosts.delete(sock);
        else if (pads.get(slot) === sock) { pads.delete(slot); hosts.forEach(h => sendWS(h, JSON.stringify({ t: 'leave', s: slot }))); }
    };
    sock.on('close', gone); sock.on('error', gone);
});

server.listen(PORT, '0.0.0.0', () => {
    console.log('\n  BLUE LOCK: DREAMS 3D — servidor local listo\n');
    console.log('  En esta PC abre:  http://localhost:' + PORT);
    lanIPs().forEach(ip => console.log('  Celulares (misma red Wi-Fi):  http://' + ip + ':' + PORT + '/pad.html'));
    console.log('\n  (Ctrl+C para detener)\n');
});

const net = require('net');
const readline = require('readline');

const HOST = process.argv[2] || 'localhost';
const PORT = Number(process.argv[3]) || 6767;

const socket = net.connect(PORT, HOST);

// Stampa i dati man mano che arrivano (le risposte possono occupare più righe)
socket.on('data', (d) => process.stdout.write(d));
socket.on('close', () => { console.log('Connessione chiusa.'); process.exit(0); });
socket.on('error', (err) => { console.error(`Errore: ${err.message}`); process.exit(1); });

const rl = readline.createInterface({ input: process.stdin });
rl.on('line', (riga) => socket.write(riga + '\n'));
rl.on('close', () => socket.end());

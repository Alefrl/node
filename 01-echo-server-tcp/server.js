const net = require('net');
const readline = require('readline');

const PORT = Number(process.env.PORT) || 6767; // Porta impostata a 6767
const TIMEOUT_MS = Number(process.env.TIMEOUT_MS) || 5 * 60 * 1000;

// Stato globale del server
const stats = {
    totalConnections: 0,
    activeConnections: 0,
    totalBytesReceived: 0,
    totalBytesSent: 0,
    startTime: Date.now()
};
const clients = new Set();               // socket attivi

/** Invia una riga al client aggiornando le statistiche; se chiudi = true chiude dopo l'invio. */
function invia(socket, testo, chiudi = false) {
    const dati = testo + '\n';
    stats.totalBytesSent += Buffer.byteLength(dati);
    if (chiudi) socket.end(dati);
    else socket.write(dati);
}

/** Testo delle statistiche del server. */
function testoStatistiche() {
    const uptime = Math.floor((Date.now() - stats.startTime) / 1000);
    return [
        'Statistiche Server:',
        `  Connessioni totali: ${stats.totalConnections}`,
        `  Connessioni attive: ${stats.activeConnections}`,
        `  Bytes ricevuti: ${stats.totalBytesReceived}`,
        `  Bytes inviati: ${stats.totalBytesSent}`,
        `  Uptime: ${uptime} secondi`
    ].join('\n');
}

/**
 * Decide la risposta a una riga ricevuta.
 * @returns {{ testo: string, chiudi?: boolean }}
 */
function rispondi(riga) {
    const comando = riga.trim().toLowerCase();

    switch (comando) {
        case 'help':
            return {
                testo: [
                    'Comandi disponibili:',
                    '  help  - Mostra questo messaggio',
                    '  stats - Mostra statistiche server',
                    '  quit  - Disconnetti dal server'
                ].join('\n')
            };
        case 'stats':
            return { testo: testoStatistiche() };
        case 'quit':
        case 'exit':
            return { testo: 'Arrivederci!', chiudi: true };
        default:
            return { testo: `Echo: ${riga}` };
    }
}

const server = net.createServer((socket) => {
    const clientId = `${socket.remoteAddress}:${socket.remotePort}`;

    stats.totalConnections++;
    stats.activeConnections++;
    clients.add(socket);
    console.log(`[+] Connesso ${clientId} (attive: ${stats.activeConnections})`);

    invia(socket, `Benvenuto nell'Echo Server!\nIl tuo ID è: ${clientId}\nScrivi 'help' per i comandi.`);

    socket.setTimeout(TIMEOUT_MS);

    socket.on('data', (chunk) => { stats.totalBytesReceived += chunk.length; });

    const righe = readline.createInterface({ input: socket, crlfDelay: Infinity });
    righe.on('line', (riga) => {
        if (riga.trim() === '') return;
        console.log(`[${clientId}]: ${riga}`);       // <--- AGGIUNTO: mostra sul server ciò che scrive il client
        const { testo, chiudi } = rispondi(riga);
        invia(socket, testo, chiudi);
    });

    socket.on('timeout', () => {
        console.log(`[!] Timeout ${clientId}`);
        invia(socket, 'Timeout - connessione chiusa per inattività', true);
    });

    socket.on('error', (err) => {
        console.error(`[x] Errore socket ${clientId}: ${err.code || err.message}`);
    });

    socket.on('close', () => {
        stats.activeConnections--;
        clients.delete(socket);
        console.log(`[-] Disconnesso ${clientId} (attive: ${stats.activeConnections})`);
    });
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`Errore: Porta ${PORT} già in uso!`);
    } else {
        console.error(`Errore server: ${err.message}`);
    }
    process.exit(1);
});

if (require.main === module) {
    server.listen(PORT, '0.0.0.0', () => {
        console.log(`Server TCP in ascolto su 0.0.0.0:${PORT}`);
        console.log(`Test con: telnet localhost ${PORT}`);
    });
}

// <--- AGGIUNTO: permette di scrivere dal terminale del server verso i client
const consoleRl = readline.createInterface({ input: process.stdin });
consoleRl.on('line', (riga) => {
    const testo = riga.trim();
    if (!testo) return;

    if (testo.toLowerCase() === 'stats') {
        console.log(testoStatistiche());
        return;
    }

    for (const socket of clients) {
        invia(socket, `[Server]: ${testo}`);
    }
    console.log(`Inviato a ${clients.size} client: ${testo}`);
});

process.on('SIGINT', () => {
    console.log('\nRicevuto SIGINT - chiusura server...');
    console.log(testoStatistiche());

    for (const socket of clients) {
        invia(socket, 'Server in chiusura. Arrivederci!', true);
    }

    server.close(() => {
        console.log('Server chiuso correttamente');
        process.exit(0);
    });

    setTimeout(() => clients.forEach((s) => s.destroy()), 2000).unref();
});

module.exports = { rispondi };

const EventEmitter = require('events');

class Carrello extends EventEmitter {
  constructor() {
    super();
    this.prodotti = [];
    this.totale = 0;
  }
  
  aggiungiProdotto(nome, prezzo, quantita = 1) {

    const prodotto = { nome, prezzo, quantita };
    this.prodotti.push(prodotto);
    
    this.totale += prezzo * quantita;
    
    this.emit('prodotto-aggiunto', prodotto);
    
    if (this.totale > 100) {
      this.emit('sconto-disponibile', this.totale);
    }
  }
  
  rimuoviProdotto(nome) {
    const index = this.prodotti.findIndex(p => p.nome === nome);
    
    if (index !== -1) {
      const prodottoRimosso = this.prodotti.splice(index, 1)[0];
      
      this.totale -= prodottoRimosso.prezzo * prodottoRimosso.quantita;
      this.emit('prodotto-rimosso', prodottoRimosso);
    }
  }
  
  svuota() {

    this.prodotti = [];
    this.totale = 0;
    
    this.emit('carrello-svuotato');
  }
  
  getTotale() {
    return this.totale;
  }
}

const carrello = new Carrello();

carrello.on('prodotto-aggiunto', (prodotto) => {
  console.log(`[+] Prodotto aggiunto: ${prodotto.nome} (x${prodotto.quantita}) - €${prodotto.prezzo} cad.`);
});

carrello.on('prodotto-aggiunto', () => {
  console.log(`    Totale aggiornato: €${carrello.getTotale()}`);
});

carrello.on('prodotto-rimosso', (prodotto) => {
  console.log(`[-] Prodotto rimosso: ${prodotto.nome}`);
  console.log(`    Totale aggiornato: €${carrello.getTotale()}`);
});

carrello.on('carrello-svuotato', () => {
  console.log(`[!] Il carrello è stato svuotato. Totale: €${carrello.getTotale()}`);
});

carrello.on('sconto-disponibile', (totale) => {
  console.log(`🎉 Complimenti! Hai superato i 100€ (Totale: €${totale}). Sconto del 10% disponibile al checkout!`);
});

console.log('--- INIZIO TEST CARRELLO ---\n');

carrello.aggiungiProdotto('Mouse', 25, 2); 
console.log('');

carrello.aggiungiProdotto('Laptop', 899, 1); 
console.log('');

carrello.rimuoviProdotto('Mouse'); 
console.log('');

carrello.svuota();

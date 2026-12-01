# Pieno

Trova il distributore più economico vicino a te, con i prezzi ufficiali che i gestori comunicano ogni giorno al Ministero delle Imprese e del Made in Italy.

**[Apri l'app](https://matteo-caridi.github.io/pieno/)**

## Cosa fa

- Mostra i distributori in un raggio di 5, 10 o 25 km, ordinati per prezzo, con la distanza e quanto spendi in più rispetto al più economico.
- Carburante (benzina, gasolio, GPL, metano) e modalità self o servito.
- Segnala i prezzi non aggiornati da più di due giorni, perché un prezzo vecchio non è un prezzo affidabile.
- Funziona con la posizione del dispositivo oppure cercando un comune.
- Segue il tema chiaro o scuro del sistema.

## Scelte progettuali

**Dati.** Il Ministero pubblica due CSV ogni mattina, l'anagrafica degli impianti e i prezzi in vigore alle 8. Il sito non permette richieste dal browser, quindi una GitHub Action li scarica ogni giorno, li unisce e pubblica un unico JSON insieme all'app (`tools/dataset`). Il parser legge le colonne dall'intestazione e riconosce sia il separatore attuale (`|`) sia quello usato fino a febbraio 2026 (`;`). Se gli impianti letti sono meno di mille, la build si ferma invece di pubblicare un dataset parziale.

**Prezzi in millesimi di euro.** I prezzi sono salvati come interi (1729 invece di 1,729): niente errori di arrotondamento nei confronti e nelle differenze.

**Ricerca locale.** La posizione non lascia il dispositivo. Il filtro per distanza passa prima da un riquadro di latitudine e longitudine, che scarta quasi tutti i ~20.000 impianti senza calcoli trigonometrici, poi applica la formula dell'emisenoverso solo ai candidati.

**Design system.** `@pieno/design-system` contiene token e componenti usati dall'app. I token sono su due livelli: primitivi (asfalto, segnaletica, verde autostrada, linea gialla) e semantici (prezzo, migliore, dato vecchio). Il tema scuro rimappa solo il livello semantico. Il prezzo è mostrato come sui cartelli dei distributori, con la terza cifra decimale in apice.

**Privacy.** Nessun cookie, nessun tracciamento, nessun servizio esterno: anche i caratteri sono serviti dal sito. I dettagli sono nella [pagina privacy](https://matteo-caridi.github.io/pieno/privacy).

**Accessibilità.** Controlli costruiti su elementi nativi (radio, button, form), focus sempre visibile, annunci dei risultati per i lettori di schermo, animazioni ridotte quando il sistema lo chiede.

## Sviluppo

```bash
npm ci
PIENO_CSV_DIR=./csv npm run dataset   # oppure senza variabile per scaricare i dati del giorno
npm start
npm run test:dataset
```

## Dati

Fonte: Osservatorio prezzi carburanti, Ministero delle Imprese e del Made in Italy. Licenza [IODL 2.0](https://www.dati.gov.it/iodl/2.0/).

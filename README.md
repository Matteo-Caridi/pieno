# Pieno

Trova il distributore più economico vicino a te, con i prezzi ufficiali che i gestori comunicano ogni giorno al Ministero delle Imprese e del Made in Italy.

**[Apri l'app](https://matteo-caridi.github.io/pieno/)** · **[Design system su Storybook](https://matteo-caridi.github.io/pieno/storybook/)**

## Cosa fa

- Mostra i distributori in un raggio di 5, 10 o 25 km, ordinati per prezzo, con la distanza e quanto spendi in più rispetto al più economico.
- Carburante (benzina, gasolio, GPL, metano) e modalità self o servito; il carburante scelto resta per la volta dopo.
- Mappa su richiesta: spostandola, la lista segue la zona inquadrata.
- Ogni distributore si apre con la data del prezzo e le indicazioni stradali nel navigatore del telefono.
- Segnala i prezzi fermi da più di una settimana e scarta quelli palesemente sbagliati.
- Si installa sul telefono come un'app e funziona anche senza rete, con gli ultimi prezzi scaricati.
- Segue il tema chiaro o scuro del sistema.

## Flusso principale

1. **Dove?** Un solo pulsante grande, “Usa la mia posizione”, con la ricerca per comune come alternativa sempre visibile. Se il permesso è negato, il messaggio spiega cosa fare e la ricerca per comune resta lì.
2. **Quanto costa?** Il più economico in una card in evidenza, poi l'elenco. Filtri e titolo restano fermi, scorre solo la lista: il confronto non si perde mai di vista.
3. **Come ci arrivo?** Un tocco sulla riga, poi “Indicazioni stradali” apre Mappe di Apple o Google Maps.

Ogni stato ha la sua schermata: caricamento, errore con “Riprova”, nessun risultato con la proposta di allargare il raggio, posizione negata o non disponibile, offline.

## Scelte progettuali

**Dati.** Il Ministero pubblica due CSV ogni mattina, l'anagrafica degli impianti e i prezzi in vigore alle 8. Il sito non permette richieste dal browser, quindi una GitHub Action li scarica due volte al giorno, li unisce e pubblica un unico JSON insieme all'app (`tools/dataset`). Il server del Ministero rifiuta spesso le connessioni dalle macchine cloud, perciò lo script interroga anche due archivi pubblici che copiano gli stessi file ogni giorno e tiene l'estrazione più recente; se nessuna fonte risponde, resta online l'ultimo dataset pubblicato con la sua data. Il parser legge le colonne dall'intestazione, riconosce sia il separatore attuale (`|`) sia quello usato fino a febbraio 2026 (`;`) e ricompone i nomi degli impianti che contengono il separatore stesso (circa un centinaio di righe al giorno). Se gli impianti letti sono meno di mille, la build si ferma invece di pubblicare un dataset parziale.

**Dati puliti prima di arrivare all'app.** Circa una riga su mille contiene un errore di battitura del gestore (benzina a 1,13 € quando la zona è a 1,90 €): senza filtro finirebbe in cima alla lista. La build scarta i prezzi fuori dal 70-150% della mediana nazionale e quelli non confermati da più di 30 giorni; l'app scarta anche quelli sotto l'85% della mediana della zona. Un prezzo fermo da più di una settimana resta visibile, con la sua data.

**Un file piccolo.** Il JSON è impacchettato in array posizionali, con prezzi in millesimi di euro e coordinate in centomillesimi di grado, tutti interi: 2,5 MB invece di 6,9 (circa 750 kB compressi), niente errori di arrotondamento nei confronti.

**Ricerca locale.** La posizione non lascia il dispositivo. Il filtro per distanza passa prima da un riquadro di latitudine e longitudine, che scarta quasi tutti i ~20.000 impianti senza calcoli trigonometrici, poi applica la formula dell'emisenoverso solo ai candidati.

**Design system.** `@pieno/design-system` contiene token e componenti usati dall'app, documentati in Storybook con il controllo di accessibilità attivo su ogni storia e un selettore per vedere ogni componente in tema chiaro e scuro. I token sono su due livelli: primitivi (asfalto, segnaletica, verde autostrada, linea gialla) e semantici (prezzo, migliore, dato vecchio). Il tema scuro rimappa solo il livello semantico e segue il sistema, a meno che la pagina non lo fissi con `data-theme`. Il prezzo è mostrato come sui cartelli dei distributori, con la terza cifra decimale in apice.

**Mappa su richiesta.** La mappa (MapLibre, tile di OpenFreeMap) è spenta finché l'utente non la attiva: solo allora libreria, foglio di stile e worker vengono scaricati e il servizio di tile riceve una richiesta. Sulla mappa hanno il prezzo solo i dieci distributori più economici, gli altri sono punti; scegliere un punto apre lo stesso distributore nella lista, e viceversa. Quando l'utente sposta o ingrandisce la mappa, la lista segue la zona inquadrata (le distanze restano misurate dal punto di partenza); i movimenti fatti dall'app, come l'inquadratura iniziale, non contano.

**Privacy.** Nessun cookie, nessun tracciamento, nessun servizio esterno finché non attivi la mappa: anche i caratteri sono serviti dal sito. Nel browser restano solo due preferenze, carburante e mappa. I dettagli sono nella [pagina privacy](https://matteo-caridi.github.io/pieno/privacy).

**Accessibilità.** Controlli costruiti su elementi nativi (radio, button, form), focus sempre visibile, annunci dei risultati per i lettori di schermo, animazioni ridotte quando il sistema lo chiede.

**Design e codice allineati.** I token sono file W3C Design Tokens in `/tokens`, importabili in Figma come variabili; il foglio di stile della libreria è generato da lì e un test blocca la build se i due divergono o se una coppia di colori scende sotto il contrasto WCAG. Le linee guida (principi, stati, accessibilità) sono nella pagina *Introduzione* di Storybook.

**App installabile.** Manifest con icone normali e adattive, schermo intero senza barra del browser, aree sicure di iPhone e Android rispettate, aree di tocco di almeno 44 px come chiedono le linee guida di Apple e Material. Un service worker conserva app e ultimi prezzi per l'uso offline.

## Qualità

| Controllo | Cosa verifica |
| --- | --- |
| `npm run test:dataset` | Lettura dei CSV, errori di battitura, prezzi vecchi |
| `npm run test:tokens` | Sincronia token/stile, riferimenti, contrasti WCAG in chiaro e scuro |
| `npm test` | Componenti del design system e logica di ricerca (Vitest) |
| `npm run e2e` | Percorsi completi su mobile e desktop, con axe in tema chiaro e scuro (Playwright) |
| `npm run test:visual` | Regressione visiva di ogni storia di Storybook, in chiaro e scuro |

Tutti girano in GitHub Actions prima di ogni pubblicazione.

## Sviluppo

```bash
npm ci
node tools/dataset/fetch.mjs csv      # scarica i CSV del giorno dalla fonte più aggiornata
PIENO_CSV_DIR=./csv npm run dataset
npm start
npm run tokens         # rigenera lo stile dai file dei token
npm run storybook      # componenti e token del design system
```

I test end-to-end usano un piccolo dataset di prova e non contattano servizi esterni: le richieste alla mappa sono intercettate. A ogni deploy girano prima della pubblicazione.

## Dati

Fonte: Osservatorio prezzi carburanti, Ministero delle Imprese e del Made in Italy. Licenza [IODL 2.0](https://www.dati.gov.it/iodl/2.0/).

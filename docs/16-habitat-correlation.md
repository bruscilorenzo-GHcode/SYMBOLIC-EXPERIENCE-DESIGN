# °Habitat correlation° — finestra separata

Nuova finestra SED (`/correlation`, IT/EN) che rende visibile la correlazione tra la creatura e
le condizioni spaziali che una persona può abitare in modo immersivo. Non modifica
`/creature`: si apre in una scheda separata dalla navigazione del sito ("Habitat window ↗") e
come luogo nella SystemBar.

## Riferimenti visivi

- **Le Corbusier** — Modulor (1,83 m / 2,26 m, sezione aurea), Unité d'Habitation (cella
  duplex, balconi), Cinque punti (pilotis, pianta libera, facciata libera, finestra a nastro,
  tetto-giardino).
- **Gilles Clément** — giardino in movimento, terzo paesaggio (margini non coltivati),
  giardino planetario. Il giardino cresce ai margini del layout man mano che il morphing
  avanza.

## Cosa mostra

- Quattro layout architettonici (Unité, pianta libera/pilotis, tetto-giardino, Modulor) con
  proporzioni ispirate al Modulor e correlazioni 0–1 calcolate dai parametri dell'organismo.
- Tre riferimenti di giardino di Clément, con correlazioni proprie.
- **Morphing creatura ↔ spazio**: uno slider manuale o un'animazione automatica interpolano la
  membrana dell'organismo verso il perimetro e le partizioni del layout; i tendini diventano
  setti, il giardino sboccia ai bordi, la figura del Modulor dà la scala umana.
- Lettura di correlazione, comfort/privacy/condivisione/energia, riferimenti attivi.

## Determinismo

`habitatCorrelation(parameters, mapping, impact)` in `packages/creature` è puro e testato:
stessi parametri → stesse correlazioni. Nessun dato reale viene misurato; tutto è reversibile.

## Dentro la finestra Living Creature

La correlazione habitat è integrata **dentro** `/creature` come pannello centrale (tab
“Habitat correlation”, predefinito), insieme a “Human functions” e “Città / mobilità”.
È sincronizzata in tempo reale con i parametri della creatura, la funzione vitale, la
condizione metaforica e il soundscape: layout e giardino sono scelti automaticamente come i
più correlati, il morphing creatura ↔ spazio avanza al ritmo del tempo (BPM) e il canvas
respira con lo stesso respiro della stanza. La lettura mostra `layout × giardino · morphing %`.
La route `/correlation` resta disponibile come versione a tutto schermo.

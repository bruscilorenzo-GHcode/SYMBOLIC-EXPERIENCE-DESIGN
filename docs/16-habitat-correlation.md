# Habitat — ambito della vitalità abitativa

La correlazione tra creatura e habitat non è una sezione separata: è una **visualizzazione
della Living Creature**, inserita **sotto** l'esperienza principale (`/creature`). Non esiste
una voce “Habitat” nel menu né una route dedicata: `/correlation` viene ricondotta alla
Living Creature.

## Cosa mostra

La banda Habitat rende evidente il rapporto: **la creatura è l'ambito** che contiene le
**dimensioni tradizionali** dell'abitare — nutrimento, riposo, cura/riproduzione, alleanza
sociale — e la loro vitalità respirata dall'organismo. All'interno della membrana si
dispongono le quattro stanze, attraversate dal layout di Le Corbusier e dai giardini di
Gilles Clément; particelle di vitalità fluiscono dal centro della creatura alle stanze.

- **Le Corbusier**: Unité d'Habitation, pianta libera/pilotis, tetto-giardino, Modulor
  (1,83 / 2,26 m, sezione aurea) — il layout con la correlazione più alta viene scelto
  automaticamente.
- **Gilles Clément**: giardino in movimento, terzo paesaggio, giardino planetario — il
  giardino cresce ai margini dell'ambito, scelto per correlazione.
- Lettura: quattro vitalità (percentuali), riferimenti attivi, morphing %.

## Sincronia

La banda usa gli stessi parametri della Living Creature: organismo, funzione vitale,
condizione metaforica, lettura EDM e soundscape. Il morphing avanza **al ritmo del tempo
(BPM)** e respira con la stanza; selezionando una funzione cambia il campo e la vitalità
della dimensione corrispondente. Nessun dato reale: correlazioni parametriche reversibili.

## Due scenari sonori: habitat/paesaggio e mobilità

Il tab della banda sceglie anche il carattere musicale:

- **Habitat / paesaggio** — ambienza indoor: droni stabili, cluster quasi assenti (0.06–0.4/s),
  stab basso, eventi legati e respiro lungo.
- **Città / mobilità** — risultato a **cluster**: raffiche di stab microtonali brevi
  (0.6–3.6 cluster/s, 3–8 colpi per cluster), stab alto, droni ridotti, hat più fitti,
  sidechain più marcato. È la differenza sostanziale rispetto alla dimensione indoor.

La commutazione tra i due tab riscrive la lettura (cluster/s × size, stab) e l'audio in tempo
reale; lo scenario entra nella stessa catena parametri → spazio → suono.

## Habitat distinti, MG Road e colori della creatura

- **Ogni dimensione ha il suo interno**: cucina (piano di lavoro, fuochi, isola, sgabelli, frigo),
  camera (letto, comodino, lampada, armadio, tappeto), stanza della cura (culla, poltrona,
  tappeto, mensola, giostrina), sala comune (divano, tavolo, libreria, tappeto, sospensione).
  Le stanze sono aperte dall'alto: gli arredi si vedono e si animano.
- **Colori dalla creatura**: stanza, arredi e veicoli usano la palette derivata da funzione,
  luminosità e simbiosi (`creaturePalette`); cambiando funzione cambiano i colori.
- **Frenesia dalla complessità** (`creatureComplexity`): oscillazione, flicker, numero di
  sgabelli, velocità e weaving del traffico, lampade e sospensioni si muovono di più quando
  l'organismo è più complesso.
- **Contesto stradale MG Road, Bengaluru**: la vista Città mostra una mappa di MG Road con
  Trinity Circle, Anil Kumble Circle, Brigade Road, metropolitana, veicoli tipici (bus, auto,
  car, scooter), pedoni e **l'umano al centro del traffico** con il suo angolo di attenzione.
  Doppio click sulla mappa o sulla banda apre la **vista 3D della strada** (90s gaming), con
  preset Umano/Mappa/Traffico; la vista habitat e la vista strada si alternano nell'overlay.

## Gesti disruptive in performance

Nella vista 3D dell'habitat gli organi sono **interattivi**: un click su Nutrizione, Riposo,
Rigenerazione o Alleanza genera un **evento disruptive**.

- Perturba l'organismo per ~2 secondi (irritabilità, polso, membrana e crescita su;
  rigenerazione giù) e l'intensità decade nel tempo: click ripetuti creano gesti sovrapposti.
- Il suono risponde subito con una raffica di **stab microtonali** e un colpo di rumore;
  il flusso del soundscape si altera espressivamente insieme ai visuali (jitter, flash, HUD).
- Il log nel HUD mostra gli eventi (`DISRUPT · Alleanza`, …); è un gesto di performance,
  reversibile e non distruttivo, pensato per alterare il flusso in tempo reale.

## Strada come strumento: glitch variabili e linee di suono

- **Anche la strada è suonabile**: un click su MG Road, sui veicoli o sugli edifici genera un
  evento disruptive (flash, jitter e log nel HUD).
- **Ogni glitch è diverso**: l'intensità (0.3–1), il numero di colpi (3–11), le altezze
  microtonali (cents casuali, non sulla griglia), le durate e i filtri sono randomizzati a
  ogni gesto; due disruption non sono mai uguali.
- **Linee con il mouse**: attiva *Traccia linee* e trascina tra due punti/oggetti; la linea
  resta sullo schermo e genera un **suono continuo microtonale** che deriva d'altezza in modo
  casuale finché non premi *Pulisci*. Più linee = più voci continue; chiudere l'overlay ferma
  tutti i suoni. La modalità disegno sospende l'orbita, così il gesto non muove la camera.

## Loop e morfosi organica

- **Loop on/off**: i gesti registrati (disruption su organi o strada, linee tracciate) vengono
  ripetuti automaticamente, uno ogni due battiti (con piccole pause organiche). Ogni replay è
  un nuovo glitch casuale; le linee vengono riattivate con nuova altezza. Serve a strategizzare
  l'interferenza con la vita organica che evolve da sola. *Pulisci* ferma tutto.
- **La creatura influenza l'habitat**: a ogni evento disruptive i veicoli di MG Road hanno forme
  fantasy-organiche (pod, teardrop, tendrili) e **mor fano l'uno nell'altro** (shrink, cambio
  forma, ritorno); anche gli organi dell'habitat cambiano texture/organismo con un gesto di
  shrink/grow, così l'idea di abitare muta con gli eventi.

## Forme chiuse = pattern; proliferazione

- **Se il disegno si chiude**, la linea diventa un **pattern ritmico principalmente percussivo**
  (kick, hat, snare/tom con filtri microtonali) su 16 passi generato dal seed della forma,
  sovrapposto al drumming base. Le forme
  chiuse sono disegnate come poligoni con etichetta `RITMO nn`; le linee aperte restano `SOLO nn`.
  *Pulisci* ferma pattern e toni; Loop li riattiva.
- **Click su organi o auto = proliferazione**: gli organi generano copie più piccole attorno a
  sé (fino a 6 per dimensione), le auto di MG Road si moltiplicano fino a +12; ognuna è ispirata
  alla creatura (palette, forme, timbro). Il click suona uno “spawn” microtonale e la disruption
  trasforma la musica insieme alla proliferazione.

## Abitare la creatura, abitare la strada

- **Inhabit (Abitare)**: vista predefinita in cui si è **dentro la creatura** — una membrana
  interna gigante (sfera BackSide traslucida), vene/ribs organiche e cellule sospese attorno al
  visitatore; gli organi delle dimensioni umane sono dentro il corpo. Camera dentro la membrana,
  respiro del corpo, luce organica. Preset: Inhabit / Outside / Inside / Focus.
- **Abitare la strada**: la strada è **multistrato**: veicoli organici a terra, pod a mezz'aria
  (2.4 m) e forme sospese (4.1 m), a velocità e direzioni diverse, che cambiano forma lentamente
  (morph continuo, palette della creatura). La camera Inhabit sta nel flusso, all'altezza degli
  occhi. Preset: Inhabit / Human / Map / Traffic.

## Drumming EDM-IDM

Anche a EDM massimo il kick non è un banale quattro quarti: pattern sincopati che cambiano per
battuta (`[0,3,8,11]`, `[0,6,10]`, `[0,4,11,14]`, …), ghost kick occasionali, hat alternate,
clap spostati, pause minimal. A EDM minimo il drumming è decostruito-glitch. I loop disegnati
sono percussivi e si sommano al groove.

## Habitat che suona, moduli per creatura, danza nello spazio nero

- **Elementi abitativi in movimento**: organi, cloni, membrana interna, kit di moduli e luci
  pulsano sul beat (BPM/energia), ruotano e si dilatano con la musica; non sono più statici.
- **Moduli propri per creatura** (`CREATURE_MODULES`): Blastomeri/Vescicole/Membrane (Embrione),
  Ife/Nodi/Rizomorfi (Micelio), Polipi/Calici/Scheletri (Corallo), Campane/Tentacoli/Pulsazioni
  (Medusa), Vene/Nodi/Flussi (Physarum), Uccelli/Correnti/Vortici (Stormo), Nastri/Gorghi/Rive
  (Fiume), Crosta/Simbianti/Margini (Lichene), Bacilli/Capsule/Flagelli (Batterio). Ogni kit ha
  geometrie dedicate attorno agli organi ed è elencato nel HUD.
- **Loop ritmici = spazio nero con la creatura che danza**: un disegno chiuso diventa una
  superficie nera; dentro appare una piccola figura-creatura animata (CSS) la cui velocità segue
  BPM, energia e stab. La sua danza accelera i pattern percussivi (ghost hit e flam extra) e la
  musica continua a mutare intorno a lei. Etichetta `RITMO nn · DANZA`.

## Loop chiusi solo ritmici, danza della creatura scelta

- **Forme chiuse = solo ritmo**: kick, hat, snare e rim/tick di rumore; nessun tono melodico.
  Le **melodie** restano esclusivamente le linee **aperte** (`SOLO nn`).
- **Dentro lo spazio nero danza la creatura selezionata**: Embrione (blastomeri), Micelio
  (ife ramificate), Corallo (polipi), Medusa (campana e tentacoli), Physarum (vena), Stormo
  (uccelli), Fiume (nastri), Lichen (crosta), Batterio (bacilli). Le parti si muovono con
  animazioni CSS rudimentali e la danza accelera con BPM/energia/stab i pattern percussivi.

## Collisioni, boarding e HOUSE MODE

- **Collisioni**: quando un organo dell'habitat o un'auto/forma mobile viene toccato da una
  linea o da una superficie chiusa disegnata, si trasforma in una **forma astratta** (icosaedro
  + anelli wireframe per gli organi; forma astratta per i veicoli), con suono di disruption.
- **Umano in strada**: il primo veicolo che passa vicino al punto dell'umano lo fa **salire a
  bordo**; la figura viene agganciata alla forma mobile e viaggia con lei (`BOARDING`).
- **HOUSE MODE**: se la superficie coperta dalle forme chiuse supera il **50% dello schermo**
  (campionamento a griglia), la musica diventa una **song HOUSE formale** costruita dagli stem
  **ASF Acid Jazz di SYNTAGMA** (Drums, Bass, Hammond, Rhodes copiati in `public/styles/AcidJazz`),
  a 124 BPM con arrangiamento a 16 battute (intro, groove, break, groove). Uscendo dallo stato o
  sotto il 50% si torna alla musica della creatura.

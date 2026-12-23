# Il Diario delle Avventure

Archivio delle avventure scritte: si importano i PDF, si leggono, si cerca una parola in tutti insieme e si tengono segnalibri e note del Master.

Indirizzo dell'app: https://herdomina-ita.github.io/saghe/

I PDF e le note stanno sul dispositivo di chi usa l'app e, se il proprietario accede con Google, nel suo spazio privato su Firebase: in questo repository non ci sono.
Le «avventure pronte» (cartella `pronte/`) sono cifrate: si aprono solo con la parola d'ordine del Master, che qui non è scritta.
I file vengono aggiornati da Claude a ogni modifica.

Lettura dei PDF: PDF.js (licenza Apache 2.0, in `lib/LICENSE_PDFJS`).
Riconoscimento del testo nelle scansioni: Tesseract.js (licenza Apache 2.0, in `ocr/`).

## Crediti
- Bestiario 5: testi dal System Reference Document 5.1 (versione italiana) di Wizards of the Coast LLC, https://media.wizards.com/2023/downloads/dnd/SRD_CC_v5.1_IT.pdf, licenza CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/legalcode), adattati. Bestiario 5.5: System Reference Document 5.2, CC BY 4.0.
- Lettura delle scansioni: Tesseract e i modelli tessdata_fast, licenza Apache 2.0.

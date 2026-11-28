"use strict";

// Das Compose-Skript wird in jedes (neu geöffnete) Nachrichtenfenster geladen.
// Es merkt sich die Cursorposition und fügt den Button dort ein.
messenger.composeScripts.register({
  js: [{ file: "compose/compose.js" }],
});

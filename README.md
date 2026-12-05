# CTA-Buttons für Thunderbird

Fügt frei konfigurierbare Call-to-Action-Buttons (mit oder ohne Icon) in E-Mails ein.

Verfügbar auf **Deutsch und Englisch**. Die Sprache richtet sich automatisch nach der Thunderbird-Oberfläche; für andere Sprachen wird Englisch verwendet. Oberfläche, Tooltips, Meldungen und die mitgelieferten Vorlagen sind übersetzt. Eigene Vorlagen und zuletzt gespeicherte Button-Texte bleiben beim Sprachwechsel erhalten.

- Button **„CTA-Button einfügen"** in der Symbolleiste des Nachrichtenfensters
- 27 Vorlagen (Einfarbig, Verlauf, Outline, Mit Icon, Vollbreite)
- Anpassbar: Text, Link, Icon, Farben, Verlauf, Rahmen (Breite, Stil, Seiten, Farbe), Radius, frei einstellbarer Schatten, Schrift, Abstände, Breite, Ausrichtung
- Eigene Vorlagen speichern und löschen
- Einfügen an der Cursorposition; E-Mail-taugliches HTML: ein einzelner Link mit Inline-Styles, keine Tabellen

Hinweis: Outlook zeigt keine abgerundeten Ecken, Verläufe und Schatten und kann das Padding verkleinern; der Button bleibt dort als
einfarbige, klickbare Fläche erhalten.

## English

Insert fully customizable call-to-action buttons (with or without an icon) into Thunderbird emails.

- Available in **English and German**, selected automatically from Thunderbird's interface language. Other languages fall back to English.
- “Insert CTA button” button in the message window toolbar
- 27 templates (Solid, Gradient, Outline, With Icon, Full Width), with live preview
- Customizable: text, link, icon, colors, gradient, border (width, style, sides, color), corner radius, fully adjustable shadow, font, spacing, width, alignment
- Save and delete your own templates. Saved template names and button text are preserved when switching languages.
- Insert at the cursor position; email-friendly HTML: a single link with inline styles, no tables. Plain-text messages receive text and a link.

Note: Outlook does not display rounded corners, gradients, or shadows and may reduce padding; the button remains a solid-color, clickable area.

## Installation / Entwicklung

Das installierbare Paket liegt unter `release/cta-buttons-1.3.0.xpi`. In Thunderbird unter **Add-ons und Themes → Zahnrad → Add-on aus Datei installieren** auswählen.

Install `release/cta-buttons-1.3.0.xpi` through Thunderbird's **Add-ons and Themes → gear menu → Install Add-on From File**.

Zum Entwickeln `src/manifest.json` als temporäres Add-on laden. Übersetzungen liegen in `src/_locales/de/messages.json` und `src/_locales/en/messages.json`; neue Sprachen können mit derselben Schlüsselstruktur ergänzt werden. Die Lokalisierung nutzt Thunderbirds [i18n-API](https://webextension-api.thunderbird.net/en/mv2/i18n.html).

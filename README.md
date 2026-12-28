# Medvetandefältet

En interaktiv resa i tolv steg där allt har samma grund: ett levande fält. Formerna finns först som möjligheter, och blir till materia där du riktar din uppmärksamhet.

**Så gör du:** håll fingret mot fältet för att börja, och sedan mot det du vill ge form. Tryck på pilen för att gå vidare. Tryck på **Gå djupare** för att läsa mer om det du ser.

Orden svarar när du har gett ett steg din uppmärksamhet. Efter sista steget får du se hur länge du gav fältet din uppmärksamhet, och **Ditt fält**: en bild med en ögla av ljus för varje steg, längst där du stannade längst. Den går att spara och dela.

Ljudet är gjort för att höras även i mobilens högtalare, men är bäst i hörlurar. På telefoner som lämnar ut sin lutning utan att fråga lutar vyn med handen, och det tickar till när en form sätter sig.

Varje steg har en djupare nivå med kort att svepa mellan: tanken bakom, röster, forskning, upplevelser och kritik. Under listan uppe till höger finns alla steg och alla kort samlade.

Länkar går att dela, till exempel `#gransen` eller `#gransen/3` för ett visst kort.

## Tolv svar

Vid sidan av resan finns en fråga: **Var finns medvetandet?** Den nås från startsidan, från slutet av resan och från översikten. Runt en människa står tolv stjärnor, en för varje svar. Rör vid en stjärna för att gå dit.

Alla svar berättas med samma medel: samma människa och samma ljus. Det enda som skiljer är var ljuset kommer ifrån. Håll fingret mot bilden så vecklar idén ut sig. Tryck på **Invändningen** så visar bilden vad kritikerna menar.

| Familj | Svar | Idén brukar kallas |
| --- | --- | --- |
| Ur materien | Hjärnan | Materialism |
| | Kvanterna | Orch OR (Penrose och Hameroff), med Tegmarks kritik |
| | Illusionen | Illusionism |
| I materien | Gnistan | Panpsykism |
| | Helheten | Integrerad information (IIT) |
| Utifrån | Själen | Dualism |
| | Mottagaren | Filterteorin: hjärnan som apparat |
| Före materien | Öarna | Det gemensamma djupet (James, Jung) |
| | Virveln | Analytisk idealism (Kastrup) |
| | Lyktan | Ett enda jag |
| | Skärmen | Gränssnittsteorin (Hoffman) |
| | Cirkeln | Det deltagande universum (Wheeler) |

Bilderna är liknelser, inte mätningar. Citat och siffror är kontrollerade mot sökutdrag ur källorna, inte mot hela texterna.

## Köra lokalt

```
npm install
npm run dev
```

## Publicera på GitHub Pages

1. Gå till **Settings → Pages** och välj **GitHub Actions** som källa.
2. Lägg koden på `main`. Sidan byggs och publiceras automatiskt.

GitHub Pages för ett privat repo kräver en betald GitHub-plan. Annars behöver repot vara publikt.

## Hur det är byggt

| Fil | Innehåll |
| --- | --- |
| `src/journey.js` | Stegen: texter, färger och kamera. `text2` är raden som kommer när steget fått uppmärksamhet. Börja här om du vill ändra något. |
| `src/depth.js` | Korten i den djupare nivån, med källor. Lägg till eller ändra kort här. |
| `src/light.js` | Ljuset i slutet av tunneln i steget Gränsen. |
| `src/awareness.js` | Medvetandevolymen, ett litet 3D-rutnät som minns var någon har tittat. |
| `src/particles.js` | Samma 120 000 partiklar spelar havet, fältlinjerna, möjligheterna och materien. |
| `src/matter.js` | Fast materia som bara syns där den är uppmärksammad. |
| `src/sea.js` | Fältytan, himlen och spegelbilden. |
| `src/slit.js` | Dubbelspaltsexperimentet, beräknat ur den verkliga vågen. |
| `src/answers/list.js` | De tolv svaren: texter, färger, kamera och ordning. |
| `src/answers/cards.js` | Svarens kort, med källor. |
| `src/answers/stage.js` | Scenen som svaren spelas på. Den lånar havet, himlen och partiklarna av resan. |
| `src/answers/*.js` | En fil per svar. Överst i varje fil står vad bilden visar, stängd, öppen och under invändningen. |
| `src/forms/` | Atom, kristall, lotus, DNA, jorden, öga, människa, galax och väv. |
| `src/audio.js` | Ljudet, helt syntetiserat: en djup grundton och en kör av dess övertoner. `CHOIR` bestämmer vilka övertoner och vilken klocka varje steg har. |
| `src/keepsake.js` | Ritar bilden Ditt fält. |
| `scripts/bake-figure.mjs` | Skulpterar den mediterande figuren (`npm run bake`). |

Upplösningen anpassas automatiskt så att det flyter på mobilen.

Jordens kartbilder kommer från NASA, via paketen three-globe och globe.gl (MIT). Typsnittet är Ysabeau (OFL).

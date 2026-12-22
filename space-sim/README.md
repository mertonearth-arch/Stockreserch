# Rymdsimulering

Vad bromsar den som vill bygga i rymden: raketen, fabriken eller pengarna?

Mappen är fristående. Inget i aktiebevakningen använder den, och den kan flyttas eller tas bort utan att något annat går sönder.

Interaktiv sida (privat tills den delas): https://claude.ai/artifact/9NpDc2XJbUAYMLotgAikXg

## Resultat

| Bygge | Raket och tillverkning | Tid | Andel av tiden som är uppskjutning |
|---|---|---|---|
| Ny ISS, 420 ton | Starship i dag, för hand | 15 år (12–19) | 1 % |
| Ny ISS, 420 ton | teleportör, för hand | 14 år (11–17) | 0 % |
| ISS med rymdfärjan | för hand, rymdpromenader | 18 år (15–24) | 55 % |
| Rymdhotell, 1 000 ton | Starship i dag, löpande band | 8,5 år (7–11) | 50 % |
| Månbas, 100 ton | Starship i dag, löpande band | 10 år (8–13) | 57 % |
| Solkraftverk, 5 900 ton | Starship i dag, löpande band | 371 år | 99 % |
| Solkraftverk, 5 900 ton | Starship som utlovat, löpande band | 13 år (12–15) | 67 % |

- Raketen var flaskhalsen för ISS. För handbyggd hårdvara i låg bana är den det inte längre.
- Den blir det igen över ungefär 1 000 ton massproducerad hårdvara, på vägen till månen och i höga banor.
- Pengarna ingår inte. En handbyggd ISS kostar runt 43 miljarder dollar i modellen. NASA fick 273 miljoner till nya stationer för 2026.

## Köra

```
node space-sim/model.test.js      # 18 kontroller, några sekunder
node space-sim/run.js             # alla simuleringar, ungefär 10 sekunder, skriver results.json
python3 space-sim/crosscheck.py   # oberoende kontroll av raketbanorna, kräver numpy och scipy
```

| Fil | Innehåll |
|---|---|
| `model.js` | All fysik och alla projektberäkningar. Används av testerna, `run.js` och sidan. |
| `page.html` | Källan till sidan. Läser in `model.js` från samma mapp. |
| `results.json` | Senaste körningen av `run.js`. |
| `crosscheck.py` | Flyger om de tre riktiga raketerna i SciPy utan gemensam kod. |

Tal i löpande text på sidan är inskrivna för hand. Ändras modellen måste de jämföras med `results.json`.

## Vad som är osäkert

Varje förinställning i `model.js` har ett fält `basis` som säger om talet är observerat eller gissat. De viktigaste gissningarna:

- **70 ton per år för handbyggd hårdvara.** ISS byggdes i 33 ton per år, men då låg färdiga delar och väntade på rymdfärjan. Slutsatsen om fler uppskjutningar håller från 23 till 210 ton per år. Om det är utvecklingen eller tillverkningen som tar längst tid beror däremot på den här siffran.
- **90 % tillförlitlighet för Starship i dag.**
- **Svetsrobotar.** Ren gissning. Den första robotsvetsen i öppen rymd planeras till mars 2027.

Kända brister:

- Raketmodellen är 9–13 % för optimistisk, bland annat för att den saknar bränslereserv.
- ISS-monteringen simuleras till 8,1–14,3 år med mitten på 9,6. Den tog 12,7.
- Räknat från beslutet 1984 tog ISS 27,5 år, och det ligger utanför modellens spann. Räknat från omritningen 1993 (18,4 år) ligger det innanför.
- Modellen räknar inte med att billiga raketer kan göra utvecklingen snabbare.

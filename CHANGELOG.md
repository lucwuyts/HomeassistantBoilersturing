# Changelog

## 2026.12.11
- Boilerregeling vereenvoudigd naar een lokale Shelly-cyclus vanaf 23:00 en een pauze op basis van `input_boolean.ems_kwartierpiek_voorspelling_actief`.
- Stroommetingen, kwartierberekeningen, maximum runtime, restart delay en stop-hold verwijderd uit de boilerregeling.
- Shelly telt cumulatieve relais-aan-tijd tot 120 minuten en bewaart de teller en `warm_enough` tussen Home Assistant-herstarts.
- Shelly gebruikt de lokale cyclus als Home Assistant 120 seconden geen controllerberichten stuurt.
- MQTT-publicatie behandelt geldige helperstates (`on`/`off`) en tijdelijk `unknown`/`unavailable`; de ongeldige `none` state is verwijderd.

## 2026.09.06
- Shelly offline/online WhatsApp CallMeBot alerts zijn vervangen door Pushover; de bestaande mailmelding bij offline blijft bestaan.
- Alerttimestamp ondersteunt tijdelijk zowel `sensor.boiler_shelly_last_seen` als `sensor.boiler_shelly_last_seen_2`, omdat Home Assistant bij een entity registry-conflict een `_2` suffix kan maken.

## 2026.08.28-02
- Shelly build-output wordt geminified om minder scriptgeheugen te gebruiken; de bronbestanden blijven leesbaar.
- `Switch.GetStatus` polling is vervangen door `Shelly.addStatusHandler`, zodat relaiswijzigingen eventgedreven verwerkt worden in plaats van via getimede RPC-queries.
- `Shelly.GetStatus` diagnosepolling is beperkt tot 1 keer per 5 minuten; de minuut-heartbeat blijft publiceren met cached diagnosewaarden zodat Home Assistant de Shelly nog kan bewaken.
- `Shelly.GetDeviceInfo` wordt niet meer elke heartbeat opgevraagd zodra de firmware-info bekend is.
- `heartbeatTask`, `safeCall` en `safeCallback` wrappers zijn verwijderd; foutafhandeling gebeurt nu direct op timer- en callbackgrenzen om de Shelly JavaScript-callstack minder diep te maken.

## v0.1.0
- Basisarchitectuur opgezet
- Quarter Detector toegevoegd
- Boilerparameters opgesplitst
- Eerste controllerlogica

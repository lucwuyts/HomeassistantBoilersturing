# Shelly Boiler State Machine

## States

| State | Betekenis |
| ----- | --------- |
| `BOOTING` | Script en Shelly-status worden geïnitialiseerd |
| `IDLE` | Relais staat uit |
| `HEATING` | Relais staat aan en de actieve aan-tijd loopt |
| `ERROR` | Script- of hardwarefout |

## Regeling

De Shelly gebruikt zijn lokale klok en tijdzone. Om 23:00 start een nieuwe cyclus en reset hij de cyclusteller en `warm_enough`.

- Voor de start van de eerste cyclus blijft het relais uit.
- Met Home Assistant online pauzeert `peak_prediction_active = true` het relais.
- Zodra de voorspelling uit staat, hervat de Shelly dezelfde cyclus.
- Na 7200 cumulatieve seconden met het relais werkelijk aan, zet de Shelly `warm_enough` en schakelt uit.
- `heating_seconds_this_cycle`, `heating_cycle_date` en `warm_enough` worden persistent bewaard.
- Na 120 seconden zonder controllerbericht negeert de Shelly de laatst ontvangen voorspelling en draait de lokale planning.
- Nieuwe Home Assistant-berichten nemen direct de regeling over met de actuele voorspelling.

## Statusvelden

| Veld | Betekenis |
| ---- | --------- |
| `relay` | Werkelijke relaisstatus |
| `runtime` | Aan-tijd sinds de huidige relaisstart, in seconden |
| `heating_seconds_this_cycle` | Totaal relais-aan-seconden in deze dagelijkse verwarmingscyclus |
| `heating_cycle_date` | Lokale datum waarop de cyclus om 23:00 begon |
| `warm_enough` | De 120 minuten aan-tijd zijn bereikt; blijft staan tot de volgende cyclus |
| `controller_online` | Er zijn binnen 120 seconden geldige controllerberichten ontvangen |
| `last_stop_reason` | Laatste stopreden |

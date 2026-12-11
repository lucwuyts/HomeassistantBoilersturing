# Boiler Controller - MQTT Protocol

Protocolversie: 1

## Topics

| Richting | Topic | Doel |
| -------- | ----- | ---- |
| Home Assistant naar Shelly | `boiler/v1/controller` | Piekvoorspellingsstatus |
| Shelly naar Home Assistant | `boiler/v1/status` | Relais-, cyclus- en diagnose-status |

## Controllerbericht

Home Assistant publiceert retained met QoS 1. De enige bedrijfsinstelling is de toestand van `input_boolean.ems_kwartierpiek_voorspelling_actief`.

```json
{
  "api": 1,
  "source": "EnergyManager",
  "timestamp": "2026-12-11T23:00:00+01:00",
  "boiler": {
    "config": {
      "peak_prediction_active": true
    }
  }
}
```

Als de waarde `true` is en Home Assistant communiceert, pauzeert de Shelly door het relais uit te schakelen. Bij `false` hervat de Shelly de verwarming als de lopende cyclus nog niet voldoende warm is.

Als de helper in Home Assistant `unknown` of `unavailable` is, publiceert het script `true` als fail-safe. De niet-bestaande state `none` wordt niet gebruikt.

Na 120 seconden zonder controllerbericht vervalt de laatst ontvangen voorspelling en neemt de lokale regeling over. De Shelly gebruikt zijn gesynchroniseerde lokale klok voor het startuur van 23:00.

## Statusbericht

Shelly publiceert niet-retained met QoS 1 naar `boiler/v1/status`. Belangrijke velden zijn:

- `boiler.status.relay`: fysieke relaisstatus;
- `boiler.status.heating_seconds_this_cycle`: cumulatieve relais-aan-tijd van de cyclus;
- `boiler.status.heating_cycle_date`: datum waarop de lopende cyclus om 23:00 begon;
- `boiler.status.warm_enough`: blijft waar nadat 7200 seconden relais-aan-tijd is bereikt;
- `boiler.status.controller_online`: of recente Home Assistant-controllerberichten binnenkomen;
- `boiler.status.last_stop_reason`: laatste lokale stopreden.

Shelly bewaart de cyclus-aan-tijd en `warm_enough` in `Script.storage`. De cyclusstatus wordt lokaal om 23:00 gereset voor de nieuwe cyclus; een Home Assistant-herstart verstuurt geen reset.

Een niet-retained `reset_statistics`-command mag gebruikt worden om alleen start- en totale runtime-statistieken te wissen. Het wist de actuele cyclusteller en `warm_enough` niet.

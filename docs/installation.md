# Boiler Controller - Installatie en Release

## Home Assistant

Plaats de YAML-bestanden uit `homeassistant/packages/boiler_controller/` onder de Home Assistant package-map:

| Bestand | Doel |
| ------- | ---- |
| `automations.yaml` | Publicatie van de piekvoorspelling en Shelly offline-meldingen |
| `scripts.yaml` | Retained MQTT-configuratie met de piekvoorspelling |
| `templates.yaml` | Shelly offline-status en laatste heartbeat |
| `mqtt_status.yaml` | Relais-, aan-tijd-, warmte- en diagnose-entiteiten |

De package gebruikt deze bronentity:

- `input_boolean.ems_kwartierpiek_voorspelling_actief`

Er zijn geen boilerverbruiks- of vermogenmeters, pieklimieten, instelbare starttijd, restart delay of stop-hold meer nodig.

## Regeling en communicatieverlies

De Shelly start elke lokale verwarmingscyclus om 23:00. De kwartierpiekvoorspelling zet het relais tijdelijk uit; als de boolean weer uit gaat, hervat hij de verwarming. Na 7200 cumulatieve relais-aan-seconden markeert de Shelly de boiler als voldoende warm.

Als langer dan 120 seconden geen controllerbericht aankomt, negeert de Shelly de laatst ontvangen voorspelling en gebruikt hij zijn lokale 23:00-planning. Zodra Home Assistant weer publiceert, geldt de actuele voorspelling opnieuw. De Shelly-klok moet gesynchroniseerd zijn en zijn lokale tijdzone moet juist ingesteld zijn.

Een Home Assistant-herstart wist de verwarmingscyclus niet. Aan-tijd en `warm_enough` staan in Shelly `Script.storage`. Aan-tijd wordt minstens elke minuut persistent opgeslagen.

## MQTT topics

| Topic | Richting | Retained |
| ----- | -------- | -------- |
| `boiler/v1/controller` | Home Assistant naar Shelly | ja voor configuratie |
| `boiler/v1/status` | Shelly naar Home Assistant | nee |

Home Assistant en Shelly moeten dezelfde MQTT broker gebruiken.

## Shelly build

Maak het script vanuit de projectmap:

```powershell
cd build
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

Upload `build/boiler_controller.js` als Shelly script en start het. De build combineert de leesbare bronbestanden in `shelly/src/`.

## Controle na installatie

- `sensor.shelly_boiler_script_version` toont de nieuwe buildversie.
- `binary_sensor.shelly_boiler_relay` volgt het fysieke relais.
- `binary_sensor.shelly_boiler_warm_enough` wordt aan na 120 minuten totale relais-aan-tijd.
- `sensor.shelly_boiler_heating_cycle_seconds` toont de actieve aan-tijd van de lopende cyclus.
- `binary_sensor.shelly_boiler_controller_online` volgt de controllerberichten van Home Assistant.
- `boiler/v1/controller` bevat `boiler.config.peak_prediction_active`.
- `boiler/v1/status` ontvangt elke minuut een heartbeat/statusbericht.

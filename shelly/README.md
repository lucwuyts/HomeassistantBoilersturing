# Shelly Boiler Controller Firmware

De Shelly Pro 1 Gen2 bestuurt de boiler lokaal. Om 23:00 lokale tijd start hij een cyclus. Home Assistant stuurt alleen de toestand van de kwartierpiekvoorspelling.

De Shelly pauzeert bij een actieve voorspelling, telt de tijd dat het relais echt aan is en stopt na 120 cumulatieve minuten. Bij 120 seconden zonder Home Assistant-berichten gebruikt de Shelly zijn lokale klok en planning. De cyclus-aan-tijd en `warm_enough` blijven bewaard via `Script.storage`.

## Build

Bronbestanden staan in `shelly/src/` en worden door `build/build.ps1` samengevoegd tot `build/boiler_controller.js`. Er worden geen imports, modules of externe libraries gebruikt.

## Modules

| Bestand | Functie |
| ------- | ------- |
| `10_firmware.js` | Firmwaregegevens |
| `20_constants.js` | Instellingen en stopredenen |
| `30_objects.js` | Configuratie, status en persistentieobjecten |
| `40_logging.js` | Logging |
| `50_helpers.js` | Tijd- en foutafhandeling |
| `60_persistence.js` | `Script.storage` opslag |
| `70_mqtt.js` | MQTT subscribe en statuspublicatie |
| `80_state.js` | Statusupdates |
| `90_relay.js` | Fysieke relaisaansturing |
| `105_boot_delay.js` | Korte veilige vertraging na scriptstart |
| `110_boiler.js` | Lokale planning en relaisbeslissing |
| `115_warm_detection.js` | 120 minuten actieve aan-tijd |
| `120_runtime.js` | Teller en controller-timeout |
| `125_watchdog.js` | Shelly netwerk- en scriptwatchdog |
| `140_main.js` | Entry point |

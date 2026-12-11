# Home Assistant Package - Boiler Controller

Home Assistant publiceert alleen de toestand van `input_boolean.ems_kwartierpiek_voorspelling_actief` naar `boiler/v1/controller`. De Shelly voert de planning, relais-aan-tijd en `warm_enough` lokaal uit.

Als de helper `unknown` of `unavailable` is, publiceert Home Assistant de voorspelling als actief zodat de Shelly de boiler pauzeert tot de helper een geldige toestand heeft.

De Shelly start zijn cyclus om 23:00 lokale tijd. De voorspelling pauzeert de verwarming; zodra de helper uit staat, hervat de verwarming. Na 120 cumulatieve minuten dat het relais echt aan staat, stopt de Shelly tot de volgende dagelijkse cyclus.

De actieve aan-tijd en `warm_enough` blijven bewaard op de Shelly bij een Home Assistant-herstart. Na 120 seconden zonder controllerbericht gebruikt de Shelly zijn lokale klok en start hij om 23:00 zelfstandig. Wanneer Home Assistant terugkeert, neemt de actuele piekvoorspelling de regeling weer over.

Er zijn geen boilerparameters of vermogenssensoren meer nodig in Home Assistant. De benodigde bronentity is:

- `input_boolean.ems_kwartierpiek_voorspelling_actief`

## Bestanden

| Bestand | Functie |
| ------- | ------- |
| `automations.yaml` | Periodieke en gebeurtenisgestuurde MQTT-publicatie plus Shelly offline-meldingen |
| `scripts.yaml` | Publiceert de piekvoorspelling naar Shelly |
| `templates.yaml` | Shelly offline-status en laatste heartbeat |
| `mqtt_status.yaml` | Relais-, runtime-, cyclus- en diagnose-entiteiten |

Zie [../../../docs/installation.md](../../../docs/installation.md) voor de installatie- en releaseprocedure.

# Home Assistant Boiler Controller

Deze controller stuurt een elektrische boiler aan via een Shelly Pro 1 Gen2.

## Regeling

- De Shelly start een dagelijkse verwarmingscyclus om 23:00 lokale tijd.
- `input_boolean.ems_kwartierpiek_voorspelling_actief` pauzeert de boiler zolang die aan staat. Zodra de helper uit gaat, hervat de verwarming.
- Alleen werkelijke relais-aan-tijd telt. Na 120 cumulatieve minuten wordt `warm_enough` gezet en blijft de boiler uit tot de volgende cyclus.
- De Shelly bewaart de cumulatieve aan-tijd en `warm_enough` in `Script.storage`. Een Home Assistant-herstart wist die status niet.
- Als de Shelly langer dan 120 seconden geen controllerbericht ontvangt, negeert hij de laatst bekende piekvoorspelling en volgt hij zijn lokale 23:00-cyclus tot 120 minuten aan-tijd is bereikt. Na terugkeer van Home Assistant neemt de voorspelling de regeling weer over.

Home Assistant publiceert alleen de piekvoorspellingsstatus. Er wordt geen netverbruik, boilervermogen of kwartierenergie meer naar de Shelly gestuurd.

Voor de zelfstandige start moet de Shelly-klok gesynchroniseerd zijn en de juiste lokale tijdzone hebben.

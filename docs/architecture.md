# Boiler Controller - Architectuur

## Doel

De Shelly Pro 1 Gen2 bestuurt de boiler lokaal. Home Assistant levert alleen de huidige kwartierpiekvoorspelling.

## Regels

1. Een nieuwe cyclus start elke dag om 23:00 in de lokale tijdzone van de Shelly.
2. Als `input_boolean.ems_kwartierpiek_voorspelling_actief` aan staat en Home Assistant communiceert, gaat het relais uit.
3. Als de helper uit gaat, mag de boiler verder verwarmen.
4. De Shelly telt alleen de tijd dat het relais echt aan is. Na 7200 seconden cumulatieve aan-tijd zet hij `warm_enough` en stopt.
5. De teller en `warm_enough` worden persistent opgeslagen. Een Home Assistant-herstart heeft geen invloed op deze toestand.
6. Na 120 seconden zonder Home Assistant-controllerbericht gebruikt de Shelly zijn lokale klok en negeert hij de laatst ontvangen voorspelling. Om 23:00 start hij zelfstandig; de volgende geldige HA-configuratie neemt de piekpauze weer over.

## Home Assistant

- Publiceert de toestand van `input_boolean.ems_kwartierpiek_voorspelling_actief` bij wijzigingen, bij opstart en elke 30 seconden.
- Stuurt geen vermogensmetingen of kwartierberekeningen voor de boiler.
- Schakelt het relais niet rechtstreeks.

## Shelly

- Houdt de lokale 23:00-cyclus bij.
- Schakelt het relais volgens de piekvoorspelling zolang Home Assistant online is.
- Neemt de lokale planning over wanneer controllerberichten wegvallen.
- Telt relais-aan-tijd, stopt bij 120 minuten en bewaart de toestand persistent.
- Publiceert status en diagnose via MQTT.

## Persistentie

`heating_seconds_this_cycle`, `heating_cycle_date` en `warm_enough` staan in `Script.storage`. De actieve aan-tijd wordt minstens elke minuut opgeslagen en bij iedere start, stop, reset van de cyclus of overgang naar voldoende warm. De `warm_enough` vlag wordt lokaal om 23:00 bij het begin van de nieuwe cyclus gewist.

## Klok

Voor de zelfstandige planning moet de Shelly-klok gesynchroniseerd zijn en zijn lokale tijdzone correct ingesteld.

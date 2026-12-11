# Decision Logic

## Invoer

Home Assistant publiceert alleen de toestand van `input_boolean.ems_kwartierpiek_voorspelling_actief` als `boiler.config.peak_prediction_active`.

## Lokale Shelly-regeling

```text
Nieuwe lokale verwarmingscyclus om 23:00?
    ja -> reset cyclus-aan-tijd en warm_enough

Nog geen cyclus gestart of warm_enough al waar?
    ja -> relais uit

Home Assistant online en piekvoorspelling actief?
    ja -> relais uit; aan-tijd blijft behouden

Anders:
    relais aan en werkelijke relais-aan-tijd optellen

Cumulatieve relais-aan-tijd >= 7200 seconden?
    ja -> warm_enough bewaren en relais uit
```

Na 120 seconden zonder controllerbericht geldt de laatst ontvangen voorspelling niet meer. De Shelly gebruikt dan de lokale planning. Zodra Home Assistant weer berichten stuurt, wordt de actuele voorspelling meteen toegepast.

Een Home Assistant-herstart wist geen Shelly-status. Teller en `warm_enough` zijn Shelly-persistent en worden niet door Home Assistant teruggezet.

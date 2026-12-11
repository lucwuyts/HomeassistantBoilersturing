/******************************************************************************
 * Boiler controller: local schedule, peak pause and heating time.
 ******************************************************************************/

function currentLocalDate()
{
    let now = new Date();
    if (now.getFullYear() < 2020)
    {
        return null;
    }
    return now;
}

function localDateKey(year, month, day)
{
    return "" + year + "-" +
        ("0" + month).slice(-2) + "-" +
        ("0" + day).slice(-2);
}

function daysInMonth(year, month)
{
    if (month === 2)
    {
        return (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0))
            ? 29
            : 28;
    }

    if (month === 4 || month === 6 || month === 9 || month === 11)
    {
        return 30;
    }

    return 31;
}

function previousLocalDateKey(now)
{
    let year = now.getFullYear();
    let month = now.getMonth() + 1;
    let day = now.getDate();

    if (day > 1)
    {
        day--;
    }
    else if (month > 1)
    {
        month--;
        day = daysInMonth(year, month);
    }
    else
    {
        year--;
        month = 12;
        day = 31;
    }

    return localDateKey(year, month, day);
}

function cycleDateKey()
{
    let now = currentLocalDate();
    if (now === null)
    {
        return "";
    }
    let today = localDateKey(
        now.getFullYear(),
        now.getMonth() + 1,
        now.getDate()
    );

    if (now.getHours() >= CONFIG.START_HOUR)
    {
        return today;
    }

    let previous = previousLocalDateKey(now);
    return boiler.status.heating_cycle_date === previous ? previous : "";
}

function ensureHeatingCycle()
{
    let now = currentLocalDate();
    if (now === null)
    {
        return false;
    }

    let key = cycleDateKey();
    if (now.getHours() >= CONFIG.START_HOUR &&
        key !== boiler.status.heating_cycle_date)
    {
        boiler.status.heating_cycle_date = key;
        boiler.status.heating_seconds_this_cycle = 0;
        boiler.status.warm_enough = false;
        boiler.status.warm_enough_since = "";
        savePersistentData();
        log(DEBUG.INFO, "[INFO] ", "New daily heating cycle: " + key);
        publishStatus();
    }

    return key !== "" && key === boiler.status.heating_cycle_date;
}

function evaluateController()
{
    if (boiler.status.boot_delay_active)
    {
        return;
    }

    if (!ensureHeatingCycle())
    {
        stopBoiler(STOP_REASON.BEFORE_START_TIME);
        return;
    }

    if (boiler.status.warm_enough)
    {
        stopBoiler(STOP_REASON.WARM_ENOUGH);
        return;
    }

    // When HA is online, the forecast pauses heating. During an HA outage,
    // use the local 23:00 schedule and ignore the stale forecast value.
    if (boiler.status.controller_online &&
        boiler.config.peak_prediction_active)
    {
        stopBoiler(STOP_REASON.PEAK_PREDICTION);
        return;
    }

    startBoiler();
}

function startBoiler()
{
    if (boiler.status.relay)
    {
        return;
    }

    boiler.status.runtime = 0;
    boiler.status.starts_today++;
    boiler.status.total_starts++;
    boiler.status.last_start = "" + monotonicMs;

    log(DEBUG.INFO, "[INFO] ", "Boiler started");
    savePersistentData();
    relayOn();
}

function stopBoiler(reason)
{
    if (!boiler.status.relay)
    {
        updateLastStopReason(reason);
        return;
    }

    updateLastStopReason(reason);
    log(DEBUG.INFO, "[INFO] ", "Boiler stopped (" + reason + ")");
    savePersistentData();
    relayOff();
}

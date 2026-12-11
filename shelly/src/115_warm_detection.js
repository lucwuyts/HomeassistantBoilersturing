/******************************************************************************
 * Boiler run-time target: 120 accumulated relay-on minutes per cycle.
 ******************************************************************************/

function markWarmEnough()
{
    boiler.status.warm_enough = true;
    boiler.status.warm_enough_since = "" + monotonicMs;
}

function checkWarmEnough()
{
    if (boiler.status.heating_seconds_this_cycle < CONFIG.TARGET_HEATING_SECONDS)
    {
        return false;
    }

    if (!boiler.status.warm_enough)
    {
        markWarmEnough();
        log(DEBUG.INFO, "[INFO] ", "120 relay-on minutes reached");
        savePersistentData();
    }

    stopBoiler(STOP_REASON.WARM_ENOUGH);
    return true;
}

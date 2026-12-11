/******************************************************************************
 * Runtime manager.
 ******************************************************************************/

let runtimeSaveSeconds = 0;

function systemTimerTask()
{
    advanceClock(CONFIG.RUNTIME_INTERVAL);
    checkDailyStatisticsReset();
    checkControllerWatchdog();
    updateBootDelay();

    if (boiler.status.relay)
    {
        boiler.status.runtime++;
        boiler.status.total_runtime++;
        boiler.status.heating_seconds_this_cycle++;
        runtimeSaveSeconds++;

        if (checkWarmEnough())
        {
            runtimeSaveSeconds = 0;
        }
        else if (runtimeSaveSeconds >= 60)
        {
            runtimeSaveSeconds = 0;
            savePersistentData();
        }
    }

    evaluateController();
}

function checkControllerWatchdog()
{
    if (boiler.status.last_controller_seen === 0 ||
        !boiler.status.controller_online)
    {
        return;
    }

    if ((monotonicMs - boiler.status.last_controller_seen) <= CONFIG.CONTROLLER_TIMEOUT)
    {
        return;
    }

    boiler.status.controller_online = false;
    boiler.status.watchdog = false;
    log(DEBUG.WARNING, "[WARNING] ", "Controller offline; using local schedule");
    publishStatus();
}

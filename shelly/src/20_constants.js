/******************************************************************************
 * Constants and enumerations.
 ******************************************************************************/

const CONFIG =
{
    HEARTBEAT_INTERVAL       : 60000,
    DIAGNOSTICS_INTERVAL     : 300000,
    CONTROLLER_TIMEOUT       : 120000,
    WATCHDOG_INTERVAL        : 60000,
    WATCHDOG_TIMEOUT         : 600000,
    WATCHDOG_MIN_UPTIME      : 300,
    WATCHDOG_REBOOT_GAP      : 3600000,
    BOOT_DELAY               : 30,
    SCRIPT_ERROR_REBOOT_LIMIT: 5,
    SCRIPT_ERROR_MAX_LENGTH  : 120,
    RELAY_ID                 : 0,
    START_HOUR               : 23,
    TARGET_HEATING_SECONDS   : 7200,
    DEBUG_LEVEL              : 2,
    RUNTIME_INTERVAL         : 1000
};

const STORAGE =
{
    KEY     : "statistics",
    VERSION : 2
};

const TOPIC =
{
    CONTROLLER : "boiler/v1/controller",
    STATUS     : "boiler/v1/status"
};

const DEBUG =
{
    ERROR   : 0,
    WARNING : 1,
    INFO    : 2,
    TRACE   : 3
};

const STATE =
{
    BOOTING : "BOOTING",
    IDLE    : "IDLE",
    HEATING : "HEATING",
    ERROR   : "ERROR"
};

const STOP_REASON =
{
    BEFORE_START_TIME : "Before 23:00 start",
    PEAK_PREDICTION   : "Quarter-hour peak forecast active",
    WARM_ENOUGH       : "120 relay-on minutes reached"
};

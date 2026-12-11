/******************************************************************************
 * Global controller and persistent objects.
 ******************************************************************************/

let boiler =
{
    config :
    {
        peak_prediction_active : false
    },
    status :
    {
        state                    : STATE.BOOTING,
        relay                    : false,
        runtime                  : 0,
        heating_seconds_this_cycle: 0,
        heating_cycle_date       : "",
        starts_today             : 0,
        starts_today_date        : "",
        total_starts             : 0,
        total_runtime            : 0,
        firmware_boots           : 0,
        watchdog                 : false,
        watchdog_reboots         : 0,
        watchdog_reason          : "",
        last_watchdog_reboot     : 0,
        script_error_count       : 0,
        last_script_error        : "",
        last_script_error_context: "",
        last_script_error_time   : "",
        watchdog_problem_since   : 0,
        uptime                   : 0,
        wifi_rssi                : 0,
        wifi_connected           : false,
        mqtt_connected           : false,
        ram_free                 : 0,
        firmware_version         : "",
        script_version           : FIRMWARE.VERSION,
        controller_online        : false,
        controller_timeout       : CONFIG.CONTROLLER_TIMEOUT / 1000,
        last_controller_update   : "",
        last_controller_seen     : 0,
        last_controller_age      : 0,
        last_mqtt_seen           : "",
        last_mqtt_seen_ms        : 0,
        controller_config_received: false,
        last_update              : "",
        last_start               : "",
        last_stop                : "",
        last_stop_reason         : "",
        warm_enough              : false,
        warm_enough_since        : "",
        boot_delay_active        : false,
        boot_delay_remaining     : 0
    }
};

let persistent =
{
    version                   : STORAGE.VERSION,
    firmware_boots            : 0,
    starts_today              : 0,
    starts_today_date         : "",
    total_starts              : 0,
    total_runtime             : 0,
    heating_seconds_this_cycle: 0,
    heating_cycle_date        : "",
    warm_enough               : false,
    warm_enough_since         : "",
    watchdog_reboots          : 0,
    watchdog_reason           : "",
    last_watchdog_reboot      : 0,
    script_error_count        : 0,
    last_script_error         : "",
    last_script_error_context: "",
    last_script_error_time    : ""
};

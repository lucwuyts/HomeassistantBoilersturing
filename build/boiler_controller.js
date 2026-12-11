const FIRMWARE =
{
NAME        : "Boiler Controller",
VERSION     : "2026.12.11-03",
API         : 1
};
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
function log(level, prefix, text)
{
if (level > CONFIG.DEBUG_LEVEL)
{
return;
}
print(prefix + text);
}
let monotonicMs = 0;
let wallClockSeconds = 0;
function advanceClock(ms)
{
monotonicMs += ms;
}
function dateKey()
{
if (wallClockSeconds > 0)
{
return "" + Math.floor(wallClockSeconds / 86400);
}
return "" + Math.floor(monotonicMs / 86400000);
}
let scriptErrorHandling = false;
function errorToText(error)
{
let text = "";
if (error && error.message)
{
text = "" + error.message;
}
else
{
text = "" + error;
}
if (text.length > CONFIG.SCRIPT_ERROR_MAX_LENGTH)
{
return text.substr(0, CONFIG.SCRIPT_ERROR_MAX_LENGTH);
}
return text;
}
function recordScriptError(context, error)
{
if (scriptErrorHandling)
{
log(DEBUG.ERROR, "[ERROR] ", "Nested script error in " + context + ": " + errorToText(error));
return;
}
scriptErrorHandling = true;
try
{
boiler.status.script_error_count++;
boiler.status.last_script_error = errorToText(error);
boiler.status.last_script_error_context = context;
boiler.status.last_script_error_time = "" + monotonicMs;
boiler.status.watchdog_reason = "script error: " + context;
log(DEBUG.ERROR, "[ERROR] ",
"Script error in " +
context +
": " +
boiler.status.last_script_error
);
savePersistentData();
try
{
publishStatus();
}
catch(publishError)
{
log(DEBUG.ERROR, "[ERROR] ",
"Status publish after script error failed: " +
errorToText(publishError)
);
}
if (boiler.status.script_error_count >=
CONFIG.SCRIPT_ERROR_REBOOT_LIMIT &&
canWatchdogReboot())
{
performWatchdogReboot("script error: " + context);
}
}
finally
{
scriptErrorHandling = false;
}
}
function copyPersistentToStatus()
{
boiler.status.firmware_boots = persistent.firmware_boots || 0;
boiler.status.starts_today = persistent.starts_today || 0;
boiler.status.starts_today_date = persistent.starts_today_date || "";
boiler.status.total_starts = persistent.total_starts || 0;
boiler.status.total_runtime = persistent.total_runtime || 0;
boiler.status.heating_seconds_this_cycle = persistent.heating_seconds_this_cycle || 0;
boiler.status.heating_cycle_date = persistent.heating_cycle_date || "";
boiler.status.warm_enough = persistent.warm_enough === true;
boiler.status.warm_enough_since = persistent.warm_enough_since || "";
boiler.status.watchdog_reboots = persistent.watchdog_reboots || 0;
boiler.status.watchdog_reason = persistent.watchdog_reason || "";
boiler.status.last_watchdog_reboot = persistent.last_watchdog_reboot || 0;
boiler.status.script_error_count = persistent.script_error_count || 0;
boiler.status.last_script_error = persistent.last_script_error || "";
boiler.status.last_script_error_context = persistent.last_script_error_context || "";
boiler.status.last_script_error_time = persistent.last_script_error_time || "";
}
function copyStatusToPersistent()
{
persistent.firmware_boots = boiler.status.firmware_boots;
persistent.starts_today = boiler.status.starts_today;
persistent.starts_today_date = boiler.status.starts_today_date;
persistent.total_starts = boiler.status.total_starts;
persistent.total_runtime = boiler.status.total_runtime;
persistent.heating_seconds_this_cycle = boiler.status.heating_seconds_this_cycle;
persistent.heating_cycle_date = boiler.status.heating_cycle_date;
persistent.warm_enough = boiler.status.warm_enough;
persistent.warm_enough_since = boiler.status.warm_enough_since;
persistent.watchdog_reboots = boiler.status.watchdog_reboots;
persistent.watchdog_reason = boiler.status.watchdog_reason;
persistent.last_watchdog_reboot = boiler.status.last_watchdog_reboot;
persistent.script_error_count = boiler.status.script_error_count;
persistent.last_script_error = boiler.status.last_script_error;
persistent.last_script_error_context = boiler.status.last_script_error_context;
persistent.last_script_error_time = boiler.status.last_script_error_time;
}
function savePersistentData()
{
copyStatusToPersistent();
persistent.version = STORAGE.VERSION;
Script.storage.setItem(STORAGE.KEY, JSON.stringify(persistent));
log(DEBUG.TRACE, "[TRACE] ", "Persistent data saved");
}
function resetStatistics()
{
boiler.status.starts_today = 0;
boiler.status.starts_today_date = dateKey();
boiler.status.total_starts = 0;
boiler.status.total_runtime = 0;
savePersistentData();
log(DEBUG.INFO, "[INFO] ", "Statistics reset");
}
function resetDailyStatistics()
{
boiler.status.starts_today = 0;
boiler.status.starts_today_date = dateKey();
savePersistentData();
log(DEBUG.INFO, "[INFO] ", "Daily start statistics reset");
}
function checkDailyStatisticsReset()
{
let today = dateKey();
if (today === "")
{
return;
}
if (boiler.status.starts_today_date === today)
{
return;
}
resetDailyStatistics();
publishStatus();
}
function createDefaultPersistentData()
{
return {
version: STORAGE.VERSION,
firmware_boots: 0,
starts_today: 0,
starts_today_date: "",
total_starts: 0,
total_runtime: 0,
heating_seconds_this_cycle: 0,
heating_cycle_date: "",
warm_enough: false,
warm_enough_since: "",
watchdog_reboots: 0,
watchdog_reason: "",
last_watchdog_reboot: 0,
script_error_count: 0,
last_script_error: "",
last_script_error_context: "",
last_script_error_time: ""
};
}
function loadPersistentData()
{
let json = Script.storage.getItem(STORAGE.KEY);
if (json === null)
{
persistent = createDefaultPersistentData();
savePersistentData();
return;
}
try
{
let stored = JSON.parse(json);
persistent = createDefaultPersistentData();
for (let key in persistent)
{
if (stored.hasOwnProperty(key))
{
persistent[key] = stored[key];
}
}
copyPersistentToStatus();
savePersistentData();
log(DEBUG.INFO, "[INFO] ", "Persistent data loaded");
}
catch(error)
{
log(DEBUG.WARNING, "[WARNING] ", "Persistent data corrupted; using defaults");
persistent = createDefaultPersistentData();
savePersistentData();
}
}
function processControllerCommand(command)
{
if (command.reset_statistics === true)
{
resetStatistics();
}
}
function markControllerOnline()
{
boiler.status.controller_online = true;
boiler.status.watchdog = true;
boiler.status.last_controller_update = "" + monotonicMs;
boiler.status.last_controller_seen = monotonicMs > 0 ? monotonicMs : 1;
}
function processControllerMessage(topic, message)
{
updateLastMqttSeen();
let data;
try
{
data = JSON.parse(message);
}
catch(error)
{
log(DEBUG.ERROR, "[ERROR] ", "Invalid controller JSON");
return;
}
if (!data.boiler)
{
log(DEBUG.ERROR, "[ERROR] ", "Missing boiler object");
return;
}
markControllerOnline();
if (data.boiler.command)
{
processControllerCommand(data.boiler.command);
}
if (!data.boiler.config)
{
publishStatus();
return;
}
boiler.config.peak_prediction_active =
typeof data.boiler.config.peak_prediction_active === "boolean"
? data.boiler.config.peak_prediction_active
: true;
boiler.status.controller_config_received = true;
evaluateController();
publishStatus();
}
function mqttInit()
{
log(DEBUG.INFO, "[INFO] ", "MQTT framework initialized");
MQTT.subscribe(TOPIC.CONTROLLER, function(topic, message)
{
try
{
processControllerMessage(topic, message);
}
catch(error)
{
recordScriptError("processControllerMessage", error);
}
});
log(DEBUG.INFO, "[INFO] ", "Subscribed to " + TOPIC.CONTROLLER);
}
function mqttPublish(topic, object)
{
MQTT.publish(topic, JSON.stringify(object), 1, false);
}
function publishStatus()
{
boiler.status.last_update = "" + monotonicMs;
let payload = {
api: FIRMWARE.API,
source: "Shelly",
firmware: FIRMWARE.VERSION,
timestamp: boiler.status.last_update,
boiler: boiler
};
mqttPublish(TOPIC.STATUS, payload);
}
function setState(newState)
{
if (boiler.status.state === newState)
{
return;
}
boiler.status.state = newState;
publishStatus();
log(DEBUG.INFO, "[INFO] ", "State -> " + newState);
}
function updateLastStopReason(reason)
{
if (reason === "")
{
return false;
}
if (!boiler.status.relay && boiler.status.last_stop_reason === reason)
{
return false;
}
boiler.status.last_stop_reason = reason;
boiler.status.last_stop = "" + monotonicMs;
return true;
}
let relayCommandInProgress = false;
let relayCommandTarget = null;
let relayPendingTarget = null;
function applyRelayState(on, source)
{
if (boiler.status.relay === on)
{
return false;
}
boiler.status.relay = on;
boiler.status.state = on ? STATE.HEATING : STATE.IDLE;
if (!on)
{
boiler.status.runtime = 0;
}
log(DEBUG.INFO, "[INFO] ", "Relay state synced " + (on ? "ON" : "OFF") + " (" + source + ")");
publishStatus();
return true;
}
function handleRelayStatus(status)
{
if (!status ||
status.component !== ("switch:" + CONFIG.RELAY_ID) ||
!status.delta ||
typeof status.delta.output !== "boolean")
{
return;
}
if (applyRelayState(status.delta.output, "status"))
{
evaluateController();
}
}
function readInitialRelayState()
{
let status = Shelly.getComponentStatus("switch", CONFIG.RELAY_ID);
if (!status || typeof status.output !== "boolean")
{
log(DEBUG.WARNING, "[WARNING] ", "Initial relay state unavailable");
return;
}
applyRelayState(status.output, "initial");
}
function relayInit()
{
try
{
readInitialRelayState();
Shelly.addStatusHandler(
function(status)
{
try
{
handleRelayStatus(status);
}
catch(error)
{
recordScriptError("relayStatusHandler", error);
}
}
);
log(DEBUG.INFO, "[INFO] ", "Relay status handler registered");
}
catch(error)
{
recordScriptError("Shelly.addStatusHandler relay", error);
}
}
function setRelay(on)
{
if (relayCommandInProgress)
{
if (relayCommandTarget === on || relayPendingTarget === on)
{
return;
}
relayPendingTarget = on;
log(DEBUG.INFO, "[INFO] ", "Relay switch " + (on ? "ON" : "OFF") + " queued");
return;
}
relayCommandInProgress = true;
relayCommandTarget = on;
try
{
Shelly.call(
"Switch.Set",
{
id : CONFIG.RELAY_ID,
on : on
},
function(result, error_code, error_message)
{
try
{
let pending = relayPendingTarget;
relayCommandInProgress = false;
relayCommandTarget = null;
relayPendingTarget = null;
if (error_code !== 0)
{
log(DEBUG.ERROR, "[ERROR] ", "Relay switch failed: " + error_message);
publishStatus();
}
else
{
applyRelayState(on, "controller");
log(DEBUG.INFO, "[INFO] ", "Relay switched " + (on ? "ON" : "OFF"));
}
if (pending !== null && pending !== boiler.status.relay)
{
setRelay(pending);
}
}
catch(error)
{
recordScriptError("Switch.Set", error);
}
}
);
}
catch(error)
{
relayCommandInProgress = false;
relayCommandTarget = null;
relayPendingTarget = null;
recordScriptError("Switch.Set call", error);
}
}
function relayOn()
{
if (boiler.status.relay ||
relayCommandTarget === true ||
relayPendingTarget === true)
{
return;
}
log(DEBUG.INFO, "[INFO] ", "Relay switch ON requested");
setRelay(true);
}
function relayOff()
{
if ((!boiler.status.relay && relayCommandTarget !== true) ||
relayCommandTarget === false ||
relayPendingTarget === false)
{
return;
}
log(DEBUG.INFO, "[INFO] ", "Relay switch OFF requested");
setRelay(false);
}
function forceRelayOff()
{
log(DEBUG.INFO, "[INFO] ", "Relay force OFF requested");
setRelay(false);
}
function startBootDelay()
{
boiler.status.boot_delay_active = true;
boiler.status.boot_delay_remaining = CONFIG.BOOT_DELAY;
log(DEBUG.INFO, "[INFO] ",
"Boot delay started (" +
boiler.status.boot_delay_remaining +
" s)"
);
}
function updateBootDelay()
{
if (!boiler.status.boot_delay_active)
{
return;
}
boiler.status.boot_delay_remaining--;
if (boiler.status.boot_delay_remaining > 0)
{
return;
}
boiler.status.boot_delay_active = false;
boiler.status.boot_delay_remaining = 0;
log(DEBUG.INFO, "[INFO] ", "Boot delay expired");
publishStatus();
evaluateController();
}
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
let deviceInfoLoaded = false;
let lastDiagnosticsSync = -CONFIG.DIAGNOSTICS_INTERVAL;
function updateLastMqttSeen()
{
boiler.status.last_mqtt_seen = "" + monotonicMs;
boiler.status.last_mqtt_seen_ms = monotonicMs;
}
function updateControllerAge()
{
if (boiler.status.last_controller_seen === 0)
{
boiler.status.last_controller_age = 0;
return;
}
boiler.status.last_controller_age = Math.round(
(monotonicMs - boiler.status.last_controller_seen) / 1000
);
}
function updateDiagnostics(status)
{
if (status.sys)
{
if (status.sys.uptime > 0)
{
monotonicMs = Math.round(status.sys.uptime * 1000);
}
if (status.sys.unixtime > 0)
{
wallClockSeconds = status.sys.unixtime;
}
boiler.status.uptime = status.sys.uptime || 0;
boiler.status.ram_free = status.sys.ram_free || 0;
}
if (status.wifi)
{
boiler.status.wifi_rssi = status.wifi.rssi || 0;
boiler.status.wifi_connected =
status.wifi.status === "got ip" ||
status.wifi.status === "connected";
}
if (status.mqtt)
{
boiler.status.mqtt_connected =
status.mqtt.connected === true;
if (boiler.status.mqtt_connected)
{
updateLastMqttSeen();
}
}
boiler.status.script_version = FIRMWARE.VERSION;
updateControllerAge();
}
function updateDeviceInfo(info)
{
boiler.status.firmware_version =
info.ver ||
info.fw_id ||
info.version ||
boiler.status.firmware_version;
boiler.status.script_version = FIRMWARE.VERSION;
deviceInfoLoaded = true;
}
function publishWatchdogStatus()
{
evaluateSoftwareWatchdog();
publishStatus();
}
function watchdogProblemReason()
{
if (!boiler.status.wifi_connected)
{
return "wifi disconnected";
}
if (!boiler.status.mqtt_connected)
{
return "mqtt disconnected";
}
return "";
}
function resetWatchdogProblem()
{
if (boiler.status.watchdog_problem_since === 0)
{
return;
}
boiler.status.watchdog_problem_since = 0;
boiler.status.watchdog_reason = "";
log(DEBUG.INFO, "[INFO] ", "Watchdog healthy");
}
function canWatchdogReboot()
{
let uptime = boiler.status.uptime;
if (uptime <= 0 && boiler.status.watchdog_problem_since > 0)
{
uptime = Math.round(
(monotonicMs - boiler.status.watchdog_problem_since) / 1000
);
}
if (uptime < CONFIG.WATCHDOG_MIN_UPTIME)
{
return false;
}
if (boiler.status.last_watchdog_reboot === 0)
{
return true;
}
if (monotonicMs < boiler.status.last_watchdog_reboot)
{
return true;
}
return (monotonicMs - boiler.status.last_watchdog_reboot) >
CONFIG.WATCHDOG_REBOOT_GAP;
}
function performWatchdogReboot(reason)
{
boiler.status.watchdog_reboots++;
boiler.status.watchdog_reason = reason;
boiler.status.last_watchdog_reboot = monotonicMs;
savePersistentData();
publishStatus();
log(DEBUG.ERROR, "[ERROR] ", "Watchdog reboot: " + reason);
Shelly.call("Shelly.Reboot");
}
function evaluateSoftwareWatchdog()
{
let reason = watchdogProblemReason();
handleWatchdogReason(reason);
}
function handleWatchdogReason(reason)
{
if (reason === "")
{
resetWatchdogProblem();
return;
}
if (boiler.status.watchdog_problem_since === 0)
{
boiler.status.watchdog_problem_since = monotonicMs;
boiler.status.watchdog_reason = reason;
log(DEBUG.WARNING, "[WARNING] ", "Watchdog problem: " + reason);
return;
}
boiler.status.watchdog_reason = reason;
if ((monotonicMs - boiler.status.watchdog_problem_since) <
CONFIG.WATCHDOG_TIMEOUT)
{
return;
}
if (!canWatchdogReboot())
{
log(DEBUG.WARNING, "[WARNING] ", "Watchdog reboot suppressed: " + reason);
return;
}
performWatchdogReboot(reason);
}
function watchdogTask()
{
if ((monotonicMs - lastDiagnosticsSync) < CONFIG.DIAGNOSTICS_INTERVAL)
{
updateControllerAge();
evaluateSoftwareWatchdog();
publishStatus();
return;
}
lastDiagnosticsSync = monotonicMs;
Shelly.call(
"Shelly.GetStatus",
{},
function(result, error_code, error_message)
{
try
{
if (error_code !== 0)
{
handleWatchdogReason(
"diagnostics failed: " + error_message
);
publishStatus();
return;
}
updateDiagnostics(result);
if (deviceInfoLoaded)
{
publishWatchdogStatus();
return;
}
Shelly.call(
"Shelly.GetDeviceInfo",
{},
function(info, info_error_code, info_error_message)
{
try
{
if (info_error_code === 0)
{
updateDeviceInfo(info);
}
else
{
log(DEBUG.WARNING, "[WARNING] ",
"Device info failed: " +
info_error_message
);
}
publishWatchdogStatus();
}
catch(error)
{
recordScriptError("Shelly.GetDeviceInfo", error);
}
}
);
}
catch(error)
{
recordScriptError("Shelly.GetStatus", error);
}
}
);
}
function main()
{
log(DEBUG.INFO, "[INFO] ", "========================================");
log(DEBUG.INFO, "[INFO] ", FIRMWARE.NAME);
log(DEBUG.INFO, "[INFO] ", "Version : " + FIRMWARE.VERSION);
log(DEBUG.INFO, "[INFO] ", "========================================");
loadPersistentData();
boiler.status.firmware_boots++;
savePersistentData();
relayInit();
forceRelayOff();
startBootDelay();
mqttInit();
checkDailyStatisticsReset();
publishStatus();
Timer.set(
CONFIG.WATCHDOG_INTERVAL,
true,
function()
{
try
{
watchdogTask();
}
catch(error)
{
recordScriptError("heartbeatTask", error);
}
}
);
Timer.set(
CONFIG.RUNTIME_INTERVAL,
true,
function()
{
try
{
systemTimerTask();
}
catch(error)
{
recordScriptError("systemTimerTask", error);
}
}
);
setState(STATE.IDLE);
log(DEBUG.INFO, "[INFO] ", "Startup completed");
}
try
{
main();
}
catch(error)
{
recordScriptError("main", error);
}
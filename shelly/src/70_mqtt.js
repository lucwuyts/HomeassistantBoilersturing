/******************************************************************************
 * MQTT controller: Home Assistant supplies only the forecast pause flag.
 ******************************************************************************/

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

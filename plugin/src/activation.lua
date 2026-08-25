-- SSPatch Pro - Network & Activation Client
-- Communicates with License Server via HTTPS REST API

local Activation = {}
local Utils = require("plugin.src.utils")
local Storage = require("plugin.src.storage")

-- Default API Server Endpoint (configurable per deployment)
Activation.API_BASE_URL = "http://localhost:3000/api/v1"
Activation.TIMEOUT_SECONDS = 6

-- Executes HTTPS requests using available MA3 networking or system cURL fallback
local function httpPost(endpoint, payloadTable)
    local url = Activation.API_BASE_URL .. endpoint
    
    -- Convert table to JSON string
    local jsonParts = {}
    for k, v in pairs(payloadTable) do
        if type(v) == "string" then
            table.insert(jsonParts, string.format('"%s":"%s"', k, v))
        elseif type(v) == "number" then
            table.insert(jsonParts, string.format('"%s":%s', k, tostring(v)))
        elseif type(v) == "boolean" then
            table.insert(jsonParts, string.format('"%s":%s', k, v and "true" or "false"))
        end
    end
    local postBody = "{" .. table.concat(jsonParts, ",") .. "}"
    
    -- Try executing safe command line cURL if system execution is supported in grandMA3
    local responseBody = nil
    
    -- Write payload to temporary file for safe execution
    local tempPayloadFile = "sspatch_req.json"
    local tempRespFile = "sspatch_res.json"
    
    local pf = io.open(tempPayloadFile, "w+")
    if pf then
        pf:write(postBody)
        pf:close()
    end
    
    -- Execute cURL with silent flag and timeout
    local cmd = string.format('curl -s -X POST -H "Content-Type: application/json" -d @%s "%s" -m %d -o "%s"',
        tempPayloadFile, url, Activation.TIMEOUT_SECONDS, tempRespFile)
    
    local ok = os.execute(cmd)
    
    -- Read response file
    local rf = io.open(tempRespFile, "r")
    if rf then
        responseBody = rf:read("*all")
        rf:close()
        os.remove(tempRespFile)
    end
    os.remove(tempPayloadFile)
    
    if responseBody and responseBody ~= "" then
        return Utils.jsonDecode(responseBody)
    end
    
    return {
        success = false,
        code = "SERVER_UNAVAILABLE",
        message = "Could not reach license server. Operating in offline mode."
    }
end

-- Activate a license key on this console
function Activation.activate(licenseKey)
    local deviceId = Utils.getDeviceId()
    local gmaVersion = (Version and type(Version) == "function" and Version()) or "2.3.2.0"
    
    local response = httpPost("/activate", {
        licenseKey = Utils.trim(licenseKey),
        deviceId = deviceId,
        deviceName = "grandMA3 Console",
        pluginVersion = "1.0.0",
        grandMA3Version = gmaVersion
    })
    
    if response and response.success then
        Storage.save(response.token or response.licenseToken or "", licenseKey, response.status or "ACTIVE")
        return {
            success = true,
            status = response.status or "ACTIVE",
            licenseType = response.licenseType or "ANNUAL",
            expiresAt = response.expiresAt,
            message = "Activation successful!"
        }
    else
        return {
            success = false,
            code = response and response.code or "ACTIVATION_FAILED",
            message = response and response.message or "Activation failed. Please check your key."
        }
    end
end

-- Activate a 7-day trial license
function Activation.requestTrial()
    local deviceId = Utils.getDeviceId()
    local gmaVersion = (Version and type(Version) == "function" and Version()) or "2.3.2.0"
    
    local response = httpPost("/activate-trial", {
        deviceId = deviceId,
        deviceName = "grandMA3 Console",
        pluginVersion = "1.0.0",
        grandMA3Version = gmaVersion
    })
    
    if response and response.success then
        Storage.save(response.token or "", response.licenseKey or "TRIAL", "ACTIVE")
        return {
            success = true,
            status = "ACTIVE",
            licenseType = "TRIAL",
            expiresAt = response.expiresAt,
            message = "Trial activated! Valid for 7 days."
        }
    else
        return {
            success = false,
            code = response and response.code or "TRIAL_FAILED",
            message = response and response.message or "Trial request failed."
        }
    end
end

-- Periodic online validation check
function Activation.validateOnline(token)
    local deviceId = Utils.getDeviceId()
    local response = httpPost("/validate", {
        licenseToken = token,
        deviceId = deviceId,
        pluginVersion = "1.0.0"
    })
    
    if response and response.valid then
        -- Update last sync timestamp
        local cache = Storage.load()
        Storage.save(cache.token, cache.licenseKey, response.status or "ACTIVE")
        return { valid = true, status = response.status or "ACTIVE" }
    elseif response and response.code == "SERVER_UNAVAILABLE" then
        -- Return offline grace flag
        return { valid = true, offline = true, message = response.message }
    else
        return {
            valid = false,
            code = response and response.code or "VALIDATION_FAILED",
            message = response and response.message or "License validation failed."
        }
    end
end

-- Deactivate this console/machine
function Activation.deactivate()
    local data = Storage.load()
    local deviceId = Utils.getDeviceId()
    
    if data.token then
        httpPost("/deactivate", {
            licenseToken = data.token,
            deviceId = deviceId
        })
    end
    
    Storage.clear()
    return {
        success = true,
        message = "Console successfully deactivated."
    }
end

return Activation

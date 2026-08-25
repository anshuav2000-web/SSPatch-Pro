-- SSPatch Pro - License Validation & Token Engine
-- Handles JWT token payload extraction, offline grace period, and expiration checks

local License = {}
local Utils = require("plugin.src.utils")
local Storage = require("plugin.src.storage")

License.PRODUCT_ID = "SSPATCH_PRO"
License.VERSION = "1.0.0"
License.OFFLINE_GRACE_PERIOD_SECONDS = 7 * 86400 -- 7 days grace period

-- Decodes and inspects the signed JWT payload without exposing sensitive verification keys
function License.parseToken(token)
    if not token or token == "" then return nil end
    local parts = Utils.split(token, "%.")
    if #parts < 2 then return nil end
    
    local payloadB64 = parts[2]
    -- Pad base64 if needed
    local remainder = #payloadB64 % 4
    if remainder > 0 then
        payloadB64 = payloadB64 .. string.rep("=", 4 - remainder)
    end
    
    local decodedJson = Utils.base64Decode(payloadB64)
    if not decodedJson then return nil end
    
    return Utils.jsonDecode(decodedJson)
end

-- Validates current local license state
function License.checkLocalStatus()
    local data = Storage.load()
    if not data.token or data.token == "" then
        return {
            valid = false,
            status = "NOT_ACTIVATED",
            message = "No license found on this console."
        }
    end
    
    local payload = License.parseToken(data.token)
    if not payload then
        return {
            valid = false,
            status = "INVALID_TOKEN",
            message = "Stored license token is corrupted."
        }
    end
    
    -- Check Product
    if payload.product and payload.product ~= License.PRODUCT_ID then
        return {
            valid = false,
            status = "PRODUCT_MISMATCH",
            message = "License belongs to another product (" .. tostring(payload.product) .. ")"
        }
    end
    
    local currentTime = os.time()
    
    -- Check Expiration timestamp (payload.exp or payload.expiresAt)
    local expTime = payload.exp
    if not expTime and payload.expiresAt then
        -- In ISO string or number format
        expTime = tonumber(payload.expiresAt)
    end
    
    if expTime and expTime > 0 and currentTime > expTime then
        return {
            valid = false,
            status = "EXPIRED",
            licenseType = payload.licenseType or "COMMERCIAL",
            expiresAt = expTime,
            message = "License expired on " .. os.date("%Y-%m-%d", expTime)
        }
    end
    
    -- Check Offline Grace Period since last server synchronization
    local lastSync = data.lastValidatedAt or currentTime
    local timeSinceSync = currentTime - lastSync
    local graceRemaining = License.OFFLINE_GRACE_PERIOD_SECONDS - timeSinceSync
    local isOfflineGrace = false
    
    if timeSinceSync > (24 * 3600) then
        isOfflineGrace = true
    end
    
    if graceRemaining <= 0 then
        return {
            valid = false,
            status = "GRACE_PERIOD_EXPIRED",
            message = "Offline grace period expired. Online verification required."
        }
    end
    
    return {
        valid = true,
        status = "ACTIVE",
        licenseType = payload.licenseType or "ANNUAL",
        expiresAt = expTime,
        graceRemaining = graceRemaining,
        isOfflineGrace = isOfflineGrace,
        customerName = payload.customerName,
        deviceId = payload.deviceId or Utils.getDeviceId(),
        token = data.token,
        licenseKey = data.licenseKey
    }
end

return License

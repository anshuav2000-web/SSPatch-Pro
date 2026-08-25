-- SSPatch Pro - Local Secure Storage & Global State
-- Stores signed license token and local cache across sessions

local Storage = {}
local Utils = require("plugin.src.utils")

local STORAGE_FILE = "sspatch_pro_license.json"
local USER_VAR_TOKEN = "SSPATCH_PRO_TOKEN"
local USER_VAR_LICENSE = "SSPATCH_PRO_KEY"
local USER_VAR_LAST_SYNC = "SSPATCH_PRO_LAST_SYNC"

-- In-memory session cache
Storage.cache = {
    token = nil,
    licenseKey = nil,
    lastValidatedAt = nil,
    offlineGraceExpiry = nil,
    status = "NOT_ACTIVATED"
}

-- Load stored license data from grandMA3 UserVars or local storage
function Storage.load()
    -- 1. Check grandMA3 UserVars
    if GetVar and type(GetVar) == "function" then
        local tok = GetVar(UserVars(), USER_VAR_TOKEN)
        local key = GetVar(UserVars(), USER_VAR_LICENSE)
        local sync = GetVar(UserVars(), USER_VAR_LAST_SYNC)
        
        if tok and tok ~= "" then
            Storage.cache.token = tok
            Storage.cache.licenseKey = key
            Storage.cache.lastValidatedAt = tonumber(sync) or os.time()
            return Storage.cache
        end
    end
    
    -- 2. Fallback to local file in GMA3 plugin directory
    local f = io.open(STORAGE_FILE, "r")
    if f then
        local content = f:read("*all")
        f:close()
        local data = Utils.jsonDecode(content)
        if data and data.token then
            Storage.cache.token = data.token
            Storage.cache.licenseKey = data.licenseKey
            Storage.cache.lastValidatedAt = data.lastValidatedAt or os.time()
            Storage.cache.status = data.status or "ACTIVE"
        end
    end
    
    return Storage.cache
end

-- Save license token and metadata
function Storage.save(token, licenseKey, status)
    Storage.cache.token = token
    Storage.cache.licenseKey = licenseKey
    Storage.cache.lastValidatedAt = os.time()
    Storage.cache.status = status or "ACTIVE"
    
    -- Save to UserVars
    if SetVar and type(SetVar) == "function" then
        SetVar(UserVars(), USER_VAR_TOKEN, token or "")
        SetVar(UserVars(), USER_VAR_LICENSE, licenseKey or "")
        SetVar(UserVars(), USER_VAR_LAST_SYNC, tostring(os.time()))
    end
    
    -- Save to file
    local f = io.open(STORAGE_FILE, "w+")
    if f then
        f:write(string.format('{"token":"%s","licenseKey":"%s","lastValidatedAt":%d,"status":"%s"}',
            token or "", licenseKey or "", os.time(), status or "ACTIVE"))
        f:close()
    end
end

-- Clear stored license (on deactivation)
function Storage.clear()
    Storage.cache = {
        token = nil,
        licenseKey = nil,
        lastValidatedAt = nil,
        status = "NOT_ACTIVATED"
    }
    
    if DelVar and type(DelVar) == "function" then
        DelVar(UserVars(), USER_VAR_TOKEN)
        DelVar(UserVars(), USER_VAR_LICENSE)
        DelVar(UserVars(), USER_VAR_LAST_SYNC)
    elseif SetVar and type(SetVar) == "function" then
        SetVar(UserVars(), USER_VAR_TOKEN, "")
        SetVar(UserVars(), USER_VAR_LICENSE, "")
    end
    
    local f = io.open(STORAGE_FILE, "w+")
    if f then
        f:write('{}')
        f:close()
    end
end

return Storage

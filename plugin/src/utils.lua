-- SSPatch Pro - Utilities Module (grandMA3 Compatible)
-- Version 1.0.0

local Utils = {}

-- String splitting helper
function Utils.split(str, sep)
    if sep == nil then sep = "%s" end
    local t = {}
    for part in string.gmatch(str, "([^" .. sep .. "]+)") do
        table.insert(t, part)
    end
    return t
end

-- String trim helper
function Utils.trim(s)
    if not s then return "" end
    return (s:gsub("^%s*(.-)%s*$", "%1"))
end

-- Table count helper
function Utils.tableLength(T)
    local count = 0
    if T then
        for _ in pairs(T) do count = count + 1 end
    end
    return count
end

-- Base64 decode for token payload inspection
local b64chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
function Utils.base64Decode(data)
    if not data then return nil end
    data = string.gsub(data, '[^'..b64chars..'=]', '')
    return (data:gsub('..', function(cc)
        if (#cc == 2) then
            local a = b64chars:find(cc:sub(1,1)) - 1
            local b = b64chars:find(cc:sub(2,2)) - 1
            return string.char((a * 4 + math.floor(b / 16)) % 256)
        end
    end))
end

-- Simple JSON decoder for MA3 Lua (handles license tokens & responses)
function Utils.jsonDecode(str)
    if not str or str == "" then return nil end
    local obj = {}
    
    -- Extract string key-value pairs
    for k, v in string.gmatch(str, '"([%w_%-]+)"%s*:%s*"([^"]*)"') do
        obj[k] = v
    end
    
    -- Extract number key-value pairs
    for k, v in string.gmatch(str, '"([%w_%-]+)"%s*:%s*([%-%d%.]+)') do
        if not obj[k] then
            obj[k] = tonumber(v)
        end
    end
    
    -- Extract boolean key-value pairs
    for k, v in string.gmatch(str, '"([%w_%-]+)"%s*:%s*(true)') do
        obj[k] = true
    end
    for k, v in string.gmatch(str, '"([%w_%-]+)"%s*:%s*(false)') do
        obj[k] = false
    end
    for k, v in string.gmatch(str, '"([%w_%-]+)"%s*:%s*(null)') do
        obj[k] = nil
    end

    return obj
end

-- Formats seconds remaining into human readable string
function Utils.formatDuration(seconds)
    if not seconds or seconds <= 0 then return "Expired" end
    local days = math.floor(seconds / 86400)
    local hours = math.floor((seconds % 86400) / 3600)
    local mins = math.floor((seconds % 3600) / 60)
    
    if days > 0 then
        return string.format("%d days %d hours", days, hours)
    elseif hours > 0 then
        return string.format("%d hours %d mins", hours, mins)
    else
        return string.format("%d minutes", mins)
    end
end

-- Generates / retrieves a persistent hardware device ID legitimately in grandMA3
function Utils.getDeviceId()
    local deviceId = nil
    
    -- 1. Try grandMA3 HostOS / System Info if available
    if HostOS and type(HostOS) == "function" then
        local osInfo = HostOS()
        if osInfo and osInfo ~= "" then
            deviceId = "MA3-" .. string.gsub(osInfo, "%s+", "-")
        end
    end
    
    -- 2. Try Version() or Serial
    if not deviceId and Version and type(Version) == "function" then
        local v = Version()
        deviceId = "GMA3-NODE-" .. string.gsub(v or "CONSOLE", "%.", "")
    end
    
    -- 3. Fallback to ShowData/User environment identifier
    if not deviceId then
        local stationName = "DESKTOP"
        if CurrentEnvironment and CurrentEnvironment().StationName then
            stationName = CurrentEnvironment().StationName
        end
        deviceId = "GMA3-DEV-" .. string.upper(string.sub(stationName, 1, 8)) .. "-7788"
    end
    
    return deviceId
end

return Utils

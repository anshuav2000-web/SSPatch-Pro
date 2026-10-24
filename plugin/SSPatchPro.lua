--[[
    SSPatch Pro — Advanced Fixture Patching Tool for grandMA3
    Version: 1.0.0
    Author: SSPatch Pro Licensing Systems
    Copyright (c) 2026 SSPatch Pro. All rights reserved.
]]

return function()
    -- =========================================================================
    -- 1. CONFIGURATION & CONSTANTS
    -- =========================================================================
    local PRODUCT_ID = "SSPATCH_PRO"
    local PLUGIN_VERSION = "1.0.0"
    local API_BASE_URL = "https://sspatch-pro-fxx1.onrender.com/api/v1"
    local OFFLINE_GRACE_SECONDS = 7 * 86400 -- 7 Days
    local USER_VAR_TOKEN = "SSPATCH_PRO_TOKEN"
    local USER_VAR_KEY = "SSPATCH_PRO_KEY"
    local USER_VAR_SYNC = "SSPATCH_PRO_LAST_SYNC"

    -- =========================================================================
    -- 2. UTILITY & HELPER FUNCTIONS
    -- =========================================================================
    local function logMsg(text)
        if Printf and type(Printf) == "function" then
            Printf("[SSPatch Pro] " .. tostring(text))
        else
            print("[SSPatch Pro] " .. tostring(text))
        end
    end

    local function trim(s)
        if not s then return "" end
        return (s:gsub("^%s*(.-)%s*$", "%1"))
    end

    local function split(str, sep)
        if sep == nil then sep = "%s" end
        local t = {}
        for part in string.gmatch(str, "([^" .. sep .. "]+)") do
            table.insert(t, part)
        end
        return t
    end

    local b64chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
    local function base64Decode(data)
        if not data or data == "" then return "" end
        -- Normalize base64url characters (- and _) to standard (+ and /)
        local s = string.gsub(data, "%-", "+")
        s = string.gsub(s, "_", "/")
        s = string.gsub(s, "[^" .. b64chars .. "=]", "")

        local result = {}
        local len = string.len(s)
        local i = 1
        while i <= len do
            local c1 = string.sub(s, i, i)
            local c2 = string.sub(s, i + 1, i + 1)
            local c3 = string.sub(s, i + 2, i + 2)
            local c4 = string.sub(s, i + 3, i + 3)
            i = i + 4

            local n1 = (c1 ~= "" and string.find(b64chars, c1, 1, true)) and (string.find(b64chars, c1, 1, true) - 1) or -1
            local n2 = (c2 ~= "" and string.find(b64chars, c2, 1, true)) and (string.find(b64chars, c2, 1, true) - 1) or -1
            local n3 = (c3 ~= "" and c3 ~= "=" and string.find(b64chars, c3, 1, true)) and (string.find(b64chars, c3, 1, true) - 1) or -1
            local n4 = (c4 ~= "" and c4 ~= "=" and string.find(b64chars, c4, 1, true)) and (string.find(b64chars, c4, 1, true) - 1) or -1

            if n1 >= 0 and n2 >= 0 then
                local byte1 = ((n1 * 4) + math.floor(n2 / 16)) % 256
                table.insert(result, string.char(byte1))
                if n3 >= 0 then
                    local byte2 = (((n2 % 16) * 16) + math.floor(n3 / 4)) % 256
                    table.insert(result, string.char(byte2))
                    if n4 >= 0 then
                        local byte3 = (((n3 % 4) * 64) + n4) % 256
                        table.insert(result, string.char(byte3))
                    end
                end
            end
        end
        return table.concat(result)
    end

    local function parseJson(str)
        if not str or str == "" then return {} end
        local obj = {}
        for k, v in string.gmatch(str, '"([%w_%-]+)"%s*:%s*"([^"]*)"') do
            obj[k] = v
        end
        for k, v in string.gmatch(str, '"([%w_%-]+)"%s*:%s*([%-%d%.]+)') do
            if not obj[k] then obj[k] = tonumber(v) end
        end
        for k, v in string.gmatch(str, '"([%w_%-]+)"%s*:%s*(true)') do
            obj[k] = true
        end
        for k, v in string.gmatch(str, '"([%w_%-]+)"%s*:%s*(false)') do
            obj[k] = false
        end
        return obj
    end

    local function formatSeconds(seconds)
        if not seconds or seconds <= 0 then return "Expired" end
        local days = math.floor(seconds / 86400)
        local hours = math.floor((seconds % 86400) / 3600)
        local mins = math.floor((seconds % 3600) / 60)
        if days > 0 then return string.format("%d days %d hrs", days, hours)
        elseif hours > 0 then return string.format("%d hrs %d mins", hours, mins)
        else return string.format("%d mins", mins) end
    end

    local function getDeviceId()
        local id = nil
        if HostOS and type(HostOS) == "function" then
            local h = HostOS()
            if h and h ~= "" then id = "GMA3-" .. string.gsub(h, "%s+", "-") end
        end
        if not id and Version and type(Version) == "function" then
            id = "GMA3-CONSOLE-" .. string.gsub(Version() or "DESKTOP", "%.", "")
        end
        return id or "GMA3-DESKTOP-NODE-8800"
    end

    -- =========================================================================
    -- 3. LOCAL STORAGE ENGINE
    -- =========================================================================
    local function loadStoredLicense()
        local tok, key, sync = nil, nil, nil
        if GetVar and type(GetVar) == "function" and UserVars then
            tok = GetVar(UserVars(), USER_VAR_TOKEN)
            key = GetVar(UserVars(), USER_VAR_KEY)
            sync = GetVar(UserVars(), USER_VAR_SYNC)
        end
        if not tok or tok == "" then
            local f = io.open("sspatch_pro_license.json", "r")
            if f then
                local content = f:read("*all")
                f:close()
                local d = parseJson(content)
                tok = d.token
                key = d.licenseKey
                sync = d.lastSync
            end
        end
        return {
            token = tok,
            licenseKey = key,
            lastSync = tonumber(sync) or os.time()
        }
    end

    local function saveLicense(token, key)
        if SetVar and type(SetVar) == "function" and UserVars then
            SetVar(UserVars(), USER_VAR_TOKEN, token or "")
            SetVar(UserVars(), USER_VAR_KEY, key or "")
            SetVar(UserVars(), USER_VAR_SYNC, tostring(os.time()))
        end
        local f = io.open("sspatch_pro_license.json", "w+")
        if f then
            f:write(string.format('{"token":"%s","licenseKey":"%s","lastSync":%d}', token or "", key or "", os.time()))
            f:close()
        end
    end

    local function clearLicense()
        if SetVar and type(SetVar) == "function" and UserVars then
            SetVar(UserVars(), USER_VAR_TOKEN, "")
            SetVar(UserVars(), USER_VAR_KEY, "")
            SetVar(UserVars(), USER_VAR_SYNC, "")
        end
        local f = io.open("sspatch_pro_license.json", "w+")
        if f then
            f:write('{}')
            f:close()
        end
    end

    -- =========================================================================
    -- 4. TOKEN & OFFLINE VERIFICATION
    -- =========================================================================
    local function parseTokenPayload(token)
        if not token or token == "" then return nil end
        local parts = split(token, "%.")
        if #parts < 2 then return nil end
        local p = parts[2]
        local rem = #p % 4
        if rem > 0 then p = p .. string.rep("=", 4 - rem) end
        local decoded = base64Decode(p)
        return decoded and parseJson(decoded) or nil
    end

    local function verifyLicenseLocal()
        local stored = loadStoredLicense()
        if not stored.token or stored.token == "" then
            return { valid = false, status = "NOT_ACTIVATED", message = "No license found on this console." }
        end
        local payload = parseTokenPayload(stored.token)
        if not payload then
            return { valid = false, status = "INVALID_TOKEN", message = "Stored license is corrupted." }
        end
        if payload.product and payload.product ~= PRODUCT_ID then
            return { valid = false, status = "PRODUCT_MISMATCH", message = "License belongs to another product." }
        end

        local now = os.time()
        local exp = payload.exp or payload.expiresAt
        if exp and tonumber(exp) and tonumber(exp) > 0 and now > tonumber(exp) then
            return { valid = false, status = "EXPIRED", message = "License expired on " .. os.date("%Y-%m-%d", tonumber(exp)) }
        end

        local timeSinceSync = now - (stored.lastSync or now)
        local graceLeft = OFFLINE_GRACE_SECONDS - timeSinceSync
        if graceLeft <= 0 then
            return { valid = false, status = "GRACE_EXPIRED", message = "Offline grace period expired. Online check required." }
        end

        return {
            valid = true,
            status = "ACTIVE",
            licenseType = payload.licenseType or "COMMERCIAL",
            customerName = payload.customerName or "Customer",
            expiresAt = tonumber(exp),
            graceLeft = graceLeft,
            isOffline = timeSinceSync > (24 * 3600),
            token = stored.token,
            key = stored.licenseKey,
            deviceId = payload.deviceId or getDeviceId()
        }
    end

    -- =========================================================================
    -- 5. API CLIENT (HTTPS / cURL)
    -- =========================================================================
    local function getTempDir()
        local t = os.getenv("TEMP") or os.getenv("TMP") or "/tmp"
        if GetPathType and type(GetPathType) == "function" then
            local p = GetPathType("temp")
            if p and p ~= "" then t = p end
        end
        if string.sub(t, -1) ~= "/" and string.sub(t, -1) ~= "\\" then
            t = t .. "/"
        end
        return t
    end

    local function apiCall(endpoint, data)
        local effectiveUrl = API_BASE_URL
        if GetVar and type(GetVar) == "function" and UserVars then
            local customUrl = GetVar(UserVars(), "SSPATCH_PRO_SERVER_URL")
            if customUrl and customUrl ~= "" then
                effectiveUrl = customUrl
            end
        end
        local url = effectiveUrl .. endpoint

        local jsonParts = {}
        for k, v in pairs(data) do
            if type(v) == "string" then
                local safeStr = string.gsub(v, '"', '\\"')
                table.insert(jsonParts, string.format('"%s":"%s"', k, safeStr))
            elseif type(v) == "number" then
                table.insert(jsonParts, string.format('"%s":%s', k, tostring(v)))
            elseif type(v) == "boolean" then
                table.insert(jsonParts, string.format('"%s":%s', k, v and "true" or "false"))
            end
        end
        local body = "{" .. table.concat(jsonParts, ",") .. "}"

        -- Method 1: Try io.popen with inline curl (captures response without needing disk write)
        if io and io.popen then
            local isWin = (HostOS and string.find(string.lower(HostOS() or ""), "win")) or (package and package.config and string.sub(package.config, 1, 1) == "\\")
            local popenCmd
            if isWin then
                popenCmd = string.format('curl -k -s -L --connect-timeout 8 -m 12 -X POST -H "Content-Type: application/json" -d "%s" "%s"', string.gsub(body, '"', '\\"'), url)
            else
                popenCmd = string.format("curl -k -s -L --connect-timeout 8 -m 12 -X POST -H 'Content-Type: application/json' -d '%s' '%s'", body, url)
            end

            local pcallOk, handle = pcall(io.popen, popenCmd, "r")
            if pcallOk and handle then
                local content = handle:read("*all")
                handle:close()
                if content and content ~= "" then
                    local parsed = parseJson(content)
                    if parsed and (parsed.success ~= nil or parsed.status ~= nil or parsed.message ~= nil or parsed.token ~= nil) then
                        return parsed
                    end
                end
            end
        end

        -- Method 2: Fallback to temporary files in writable temp directory
        local tempDir = getTempDir()
        local randId = tostring(math.random(10000, 99999))
        local tmpReq = tempDir .. "ssp_req_" .. randId .. ".json"
        local tmpRes = tempDir .. "ssp_res_" .. randId .. ".json"

        local f = io.open(tmpReq, "w+")
        if f then
            f:write(body)
            f:close()
        end

        local cmd = string.format('curl -k -s -L -X POST -H "Content-Type: application/json" -d @%s "%s" --connect-timeout 8 -m 12 -o "%s"', tmpReq, url, tmpRes)
        os.execute(cmd)

        local resp = nil
        local rf = io.open(tmpRes, "r")
        if rf then
            local c = rf:read("*all")
            rf:close()
            if c and c ~= "" then
                resp = parseJson(c)
            end
            os.remove(tmpRes)
        end
        os.remove(tmpReq)

        return resp or { success = false, code = "SERVER_OFFLINE", message = "Could not reach license server at: " .. effectiveUrl }
    end

    -- =========================================================================
    -- 6. CORE FIXTURE PATCHING WORKFLOW (ORIGINAL ALGORITHM PRESERVED)
    -- =========================================================================
    local function getSelectedFixtureIDs()
        local fids = {}
        local seen = {}

        if SelectionFirst and type(SelectionFirst) == "function" then
            local subIndex = SelectionFirst()
            while subIndex do
                local fixtureObj = nil
                if GetSubfixture and type(GetSubfixture) == "function" then
                    fixtureObj = GetSubfixture(subIndex)
                elseif SelectionComponent and type(SelectionComponent) == "function" then
                    fixtureObj = SelectionComponent(subIndex)
                end

                local fid = nil
                local cur = fixtureObj
                local depth = 0
                while cur and depth < 10 do
                    if cur.FID and tonumber(cur.FID) then
                        fid = tonumber(cur.FID)
                        break
                    elseif cur.Get and type(cur.Get) == "function" then
                        local v = cur:Get("FID") or cur:Get("Fixture") or cur:Get("id")
                        if v and tonumber(v) then fid = tonumber(v); break end
                    end
                    if cur.Parent and type(cur.Parent) == "function" then cur = cur:Parent() else break end
                    depth = depth + 1
                end

                if not fid and type(subIndex) == "number" then fid = subIndex end
                if fid and not seen[fid] then
                    seen[fid] = true
                    table.insert(fids, fid)
                end

                if SelectionNext and type(SelectionNext) == "function" then
                    subIndex = SelectionNext(subIndex)
                else
                    break
                end
            end
        end

        table.sort(fids, function(a, b) return a < b end)
        return fids
    end

    local function formatFIDRanges(fids)
        if #fids == 0 then return "" end
        local parts = {}
        local i = 1
        while i <= #fids do
            local s = fids[i]
            local e = s
            while (i + 1 <= #fids) and (fids[i + 1] == e + 1) do
                i = i + 1
                e = fids[i]
            end
            if s == e then table.insert(parts, tostring(s))
            elseif e == s + 1 then table.insert(parts, tostring(s) .. " + " .. tostring(e))
            else table.insert(parts, tostring(s) .. " Thru " .. tostring(e)) end
            i = i + 1
        end
        return table.concat(parts, " + ")
    end

    local function executePatchOperation(fids, universeStr, addressStr)
        local u = tonumber(universeStr)
        local a = tonumber(addressStr)

        if not u or u < 1 or u > 1024 then
            if MessageBox then MessageBox({ title = "SSPatch Pro — Error", message = "Invalid Universe (1-1024).", commands = {{value=1, name="OK"}} }) end
            return false
        end
        if not a or a < 1 or a > 512 then
            if MessageBox then MessageBox({ title = "SSPatch Pro — Error", message = "Invalid Address (1-512).", commands = {{value=1, name="OK"}} }) end
            return false
        end

        local fidString = formatFIDRanges(fids)
        local cmdStr = string.format('Patch Fixture %s "%d.%d"', fidString, u, a)
        logMsg("Executing: " .. cmdStr)

        if Cmd and type(Cmd) == "function" then
            Cmd(cmdStr)
        end

        if MessageBox then
            MessageBox({
                title = "SSPatch Pro — Patch Complete",
                message = string.format("Successfully patched %d fixture(s):\n%s\nTarget: Universe %d Address %d\nCommand: %s", #fids, fidString, u, a, cmdStr),
                commands = {{value=1, name="OK"}}
            })
        end
        return true
    end

    -- =========================================================================
    -- 7. NATIVE GRANDMA3 UI FLOWS
    -- =========================================================================
    local function openPatchDialog()
        local fids = getSelectedFixtureIDs()
        if #fids == 0 then
            if MessageBox then
                MessageBox({
                    title = "SSPatch Pro — Selection Warning",
                    message = "No fixtures selected in programmer.\nPlease select fixtures first, then run SSPatch Pro.",
                    commands = {{value = 1, name = "OK"}}
                })
            else
                logMsg("Error: No fixtures selected.")
            end
            return
        end

        if MessageBox then
            local res = MessageBox({
                title = "SSPatch Pro — Advanced Fixture Patcher",
                message = string.format("%d fixtures selected (%s)\nEnter target DMX Universe and Starting Address:", #fids, formatFIDRanges(fids)),
                commands = {
                    {value = 1, name = "Patch Fixtures"},
                    {value = 0, name = "Cancel"}
                },
                inputs = {
                    {name = "Universe (1-1024)", value = "1", whiteFilter = "0123456789"},
                    {name = "Address (1-512)", value = "1", whiteFilter = "0123456789"}
                }
            })

            if res.result == 1 and res.inputs then
                executePatchOperation(fids, res.inputs["Universe (1-1024)"], res.inputs["Address (1-512)"])
            end
        end
    end

    local function openActivationDialog(reason)
        if not MessageBox then return end
        local promptMsg = "Enter your license key (SSP-XXXX-XXXX-XXXX-XXXX) to unlock SSPatch Pro:"
        if reason and reason ~= "NOT_ACTIVATED" then
            promptMsg = reason .. "\n\nPlease activate a valid license or start a free 7-day trial:"
        end

        local res = MessageBox({
            title = "SSPatch Pro — License Required",
            message = promptMsg,
            commands = {
                {value = 1, name = "Activate Key"},
                {value = 2, name = "Start 7-Day Trial"},
                {value = 0, name = "Cancel"}
            },
            inputs = {
                {name = "License Key", value = "SSP-", whiteFilter = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-"}
            }
        })

        if res.result == 1 and res.inputs then
            local key = trim(res.inputs["License Key"])
            local gmaVer = (Version and Version()) or "2.3.2.0"
            local devId = getDeviceId()

            local resp = apiCall("/activate", {
                licenseKey = key,
                deviceId = devId,
                deviceName = "grandMA3 Console",
                pluginVersion = PLUGIN_VERSION,
                grandMA3Version = gmaVer
            })

            if resp.success then
                saveLicense(resp.token or resp.licenseToken or "", key)
                MessageBox({
                    title = "SSPatch Pro — Activated",
                    message = "SSPatch Pro successfully activated!\n\nLicense Type: " .. (resp.licenseType or "Annual") .. "\nExpires: " .. (resp.expiresAt or "Perpetual"),
                    commands = {{value=1, name="Continue to Patcher"}}
                })
                openPatchDialog()
            else
                MessageBox({
                    title = "SSPatch Pro — Activation Error",
                    message = resp.message or "Invalid or exhausted license key.",
                    commands = {{value=1, name="OK"}}
                })
            end
        elseif res.result == 2 then
            -- Trial activation
            local devId = getDeviceId()
            local resp = apiCall("/activate-trial", {
                deviceId = devId,
                deviceName = "grandMA3 Console",
                pluginVersion = PLUGIN_VERSION,
                grandMA3Version = (Version and Version()) or "2.3.2.0"
            })

            if resp.success then
                saveLicense(resp.token or "", resp.licenseKey or "TRIAL")
                MessageBox({
                    title = "SSPatch Pro — Trial Active",
                    message = "Free 7-day trial activated!\nEnjoy full access to SSPatch Pro.",
                    commands = {{value=1, name="Continue to Patcher"}}
                })
                openPatchDialog()
            else
                MessageBox({
                    title = "SSPatch Pro — Trial Error",
                    message = resp.message or "Could not activate trial on this device.",
                    commands = {{value=1, name="OK"}}
                })
            end
        end
    end

    local function openLicensedDashboard(info)
        if not MessageBox then return end
        local expStr = info.expiresAt and os.date("%d %b %Y", info.expiresAt) or "Perpetual"
        local graceText = info.isOffline and ("\n[!] Offline grace remaining: " .. formatSeconds(info.graceLeft)) or ""

        local res = MessageBox({
            title = "SSPatch Pro — Licensed",
            message = string.format("License Status: ACTIVE ✓\n\nType: %s\nExpires: %s\nDevice ID: %s%s",
                info.licenseType or "Annual", expStr, info.deviceId, graceText),
            commands = {
                {value = 1, name = "Start Patcher"},
                {value = 2, name = "License Details"},
                {value = 3, name = "Deactivate"},
                {value = 0, name = "Close"}
            }
        })

        if res.result == 1 then
            openPatchDialog()
        elseif res.result == 2 then
            MessageBox({
                title = "SSPatch Pro — License Information",
                message = string.format("Product: SSPatch Pro v%s\nStatus: ACTIVE ✓\nType: %s\nExpires: %s\nDevice: %s\nOwner: %s",
                    PLUGIN_VERSION, info.licenseType or "Commercial", expStr, info.deviceId, info.customerName or "Customer"),
                commands = {{value=1, name="OK"}}
            })
        elseif res.result == 3 then
            apiCall("/deactivate", { licenseToken = info.token, deviceId = info.deviceId })
            clearLicense()
            MessageBox({
                title = "SSPatch Pro — Deactivated",
                message = "License deactivated on this console.\nYou can now activate it on another device.",
                commands = {{value=1, name="OK"}}
            })
        end
    end

    -- =========================================================================
    -- 8. EXECUTION ENTRY POINT
    -- =========================================================================
    local check = verifyLicenseLocal()
    if not check.valid then
        openActivationDialog(check.message)
    else
        openLicensedDashboard(check)
    end
end

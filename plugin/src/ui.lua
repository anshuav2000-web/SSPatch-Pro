-- SSPatch Pro - Native grandMA3 UI Dialogs & Controls
-- Provides clean MessageBox/Input dialogs for operators

local UI = {}
local Utils = require("plugin.src.utils")

-- Shows Activation Dialog when no valid license is active
function UI.showActivationDialog(currentStatus, onActivate, onTrial)
    if not (MessageBox and type(MessageBox) == "function") then
        return nil
    end
    
    local msg = "A valid commercial license is required to use SSPatch Pro.\n\nEnter your 16-character license key (SSP-XXXX-XXXX-XXXX-XXXX) below:"
    if currentStatus and currentStatus ~= "NOT_ACTIVATED" then
        msg = string.format("Status: %s\n\nPlease enter a valid license key or activate a free 7-day trial:", currentStatus)
    end
    
    local result = MessageBox({
        title = "SSPatch Pro — License Required",
        message = msg,
        commands = {
            {value = 1, name = "Activate Key"},
            {value = 2, name = "Start 7-Day Trial"},
            {value = 0, name = "Cancel"}
        },
        inputs = {
            {name = "License Key", value = "SSP-", whiteFilter = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-"}
        }
    })
    
    if result.result == 1 then
        local key = result.inputs and result.inputs["License Key"]
        if onActivate then onActivate(key) end
    elseif result.result == 2 then
        if onTrial then onTrial() end
    end
    
    return result
end

-- Shows the Main Status & Launch Dashboard when activated
function UI.showLicensedDashboard(licenseInfo, onStartPatcher, onShowInfo, onDeactivate)
    if not (MessageBox and type(MessageBox) == "function") then
        return nil
    end
    
    local expText = "Perpetual"
    if licenseInfo.expiresAt then
        expText = os.date("%d %b %Y", licenseInfo.expiresAt)
    end
    
    local graceNote = ""
    if licenseInfo.isOfflineGrace then
        graceNote = string.format("\n(Offline mode: %s remaining)", Utils.formatDuration(licenseInfo.graceRemaining))
    end
    
    local msg = string.format(
        "License Status: ACTIVE ✓\n\nLicense Type: %s\nExpires: %s%s\nDevice ID: %s",
        licenseInfo.licenseType or "Commercial",
        expText,
        graceNote,
        licenseInfo.deviceId or "Activated"
    )
    
    local result = MessageBox({
        title = "SSPatch Pro — Advanced Fixture Patcher",
        message = msg,
        commands = {
            {value = 1, name = "Start Patcher"},
            {value = 2, name = "License Details"},
            {value = 3, name = "Deactivate"},
            {value = 0, name = "Close"}
        }
    })
    
    if result.result == 1 then
        if onStartPatcher then onStartPatcher() end
    elseif result.result == 2 then
        if onShowInfo then onShowInfo() end
    elseif result.result == 3 then
        if onDeactivate then onDeactivate() end
    end
    
    return result
end

-- Shows the Core Patch Prompt (Universe & Address inputs)
function UI.showPatchDialog(fids, onExecutePatch)
    if not (MessageBox and type(MessageBox) == "function") then
        return nil
    end
    
    local fidString = (fids and #fids > 0) and tostring(#fids) .. " fixtures selected" or "No selection"
    
    local result = MessageBox({
        title = "SSPatch Pro — Fixture Patching",
        message = string.format("Selected: %s\nEnter DMX Universe and Starting Address:", fidString),
        commands = {
            {value = 1, name = "Patch Fixtures"},
            {value = 0, name = "Cancel"}
        },
        inputs = {
            {name = "Universe (1-1024)", value = "1", whiteFilter = "0123456789"},
            {name = "Address (1-512)", value = "1", whiteFilter = "0123456789"}
        }
    })
    
    if result.result == 1 and result.inputs then
        local u = result.inputs["Universe (1-1024)"]
        local a = result.inputs["Address (1-512)"]
        if onExecutePatch then
            onExecutePatch(u, a)
        end
    end
    
    return result
end

-- Shows Full License Information Dialog
function UI.showLicenseInfo(info)
    if not (MessageBox and type(MessageBox) == "function") then
        return nil
    end
    
    local expText = info.expiresAt and os.date("%d %b %Y (%H:%M UTC)", info.expiresAt) or "Never (Perpetual)"
    
    local msg = string.format(
        "Product: SSPatch Pro\n" ..
        "Version: 1.0.0\n" ..
        "Status: ACTIVE ✓\n" ..
        "License Type: %s\n" ..
        "Owner: %s\n" ..
        "Expiration: %s\n" ..
        "Device: %s\n" ..
        "Offline Grace: %s",
        info.licenseType or "Commercial",
        info.customerName or "Registered Customer",
        expText,
        info.deviceId or "This Console",
        info.isOfflineGrace and Utils.formatDuration(info.graceRemaining) or "Fully Synchronized"
    )
    
    MessageBox({
        title = "SSPatch Pro — License Information",
        message = msg,
        commands = {{value = 1, name = "OK"}}
    })
end

-- Shows Simple Alert Message
function UI.showAlert(title, message)
    if MessageBox and type(MessageBox) == "function" then
        MessageBox({
            title = "SSPatch Pro — " .. title,
            message = message,
            commands = {{value = 1, name = "OK"}}
        })
    elseif Printf and type(Printf) == "function" then
        Printf("[SSPatch Pro] " .. title .. ": " .. message)
    else
        print("[SSPatch Pro] " .. title .. ": " .. message)
    end
end

return UI

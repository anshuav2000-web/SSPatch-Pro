-- SSPatch Pro — Main Entry Point for grandMA3
-- Version 1.0.0
-- Product: Advanced Fixture Patching Tool with Commercial License Protection

local Utils = require("plugin.src.utils")
local Storage = require("plugin.src.storage")
local License = require("plugin.src.license")
local Activation = require("plugin.src.activation")
local Patch = require("plugin.src.patch")
local UI = require("plugin.src.ui")

local function runPatcher()
    local fids = Patch.getSelectedFIDs()
    if #fids == 0 then
        UI.showAlert("Selection Warning", "No fixtures selected in programmer.\nPlease select fixtures, then run SSPatch Pro.")
        return
    end
    
    UI.showPatchDialog(fids, function(universe, address)
        local ok, msg = Patch.executePatch(universe, address, fids)
        if not ok then
            UI.showAlert("Patch Error", msg)
        end
    end)
end

local function handleActivationFlow(statusReason)
    UI.showActivationDialog(statusReason, function(licenseKey)
        if not licenseKey or licenseKey == "" or licenseKey == "SSP-" then
            UI.showAlert("Activation Error", "Please enter a complete 16-character license key.")
            return
        end
        
        local res = Activation.activate(licenseKey)
        if res.success then
            UI.showAlert("License Activated", "SSPatch Pro successfully activated!\n\n" .. res.message)
            runPatcher()
        else
            UI.showAlert("Activation Failed", res.message or "Invalid license key.")
        end
    end, function()
        -- 7-day trial request
        local res = Activation.requestTrial()
        if res.success then
            UI.showAlert("Trial Started", "Your 7-day trial of SSPatch Pro is now active!")
            runPatcher()
        else
            UI.showAlert("Trial Failed", res.message or "Could not activate trial.")
        end
    end)
end

local function main()
    -- Step 1: Check local license state
    local check = License.checkLocalStatus()
    
    if not check.valid then
        -- Show Activation UI
        handleActivationFlow(check.message)
        return
    end
    
    -- Step 2: License is valid locally.
    -- If running in background, attempt periodic sync asynchronously or display dashboard
    UI.showLicensedDashboard(check, 
        function() -- Start Patcher
            runPatcher()
        end,
        function() -- License Details
            UI.showLicenseInfo(check)
        end,
        function() -- Deactivate
            local deact = Activation.deactivate()
            UI.showAlert("Deactivated", deact.message)
        end
    )
end

-- Return the main execution function for grandMA3 UserPlugin
return main

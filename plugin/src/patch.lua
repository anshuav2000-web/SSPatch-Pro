-- SSPatch Pro - Core grandMA3 Fixture Patching Module
-- Preserves the original SSPatch workflow & hierarchy traversal

local Patch = {}

-- Safely prints to grandMA3 Command Line Feedback
local function logMessage(msg)
    if Printf and type(Printf) == "function" then
        Printf("[SSPatch Pro] " .. tostring(msg))
    else
        print("[SSPatch Pro] " .. tostring(msg))
    end
end

-- Extracts unique, sorted Fixture IDs from current selection
function Patch.getSelectedFIDs()
    local fids = {}
    local seenFIDs = {}
    
    -- Method 1: Check standard grandMA3 Selection iterator
    if SelectionFirst and type(SelectionFirst) == "function" then
        local subIndex = SelectionFirst()
        while subIndex do
            local fixtureObj = nil
            
            -- Locate fixture in object hierarchy
            if GetSubfixture and type(GetSubfixture) == "function" then
                fixtureObj = GetSubfixture(subIndex)
            elseif SelectionComponent and type(SelectionComponent) == "function" then
                fixtureObj = SelectionComponent(subIndex)
            end
            
            -- Traverse up hierarchy to find root Fixture containing FID
            local fid = nil
            local current = fixtureObj
            local depth = 0
            while current and depth < 10 do
                if current.FID and tonumber(current.FID) then
                    fid = tonumber(current.FID)
                    break
                elseif current.Get and type(current.Get) == "function" then
                    local val = current:Get("FID") or current:Get("Fixture") or current:Get("id")
                    if val and tonumber(val) then
                        fid = tonumber(val)
                        break
                    end
                end
                
                -- Ascend parent if available
                if current.Parent and type(current.Parent) == "function" then
                    current = current:Parent()
                else
                    break
                end
                depth = depth + 1
            end
            
            -- If still not found, try direct index extraction
            if not fid and type(subIndex) == "number" then
                fid = subIndex
            end
            
            -- Deduplicate
            if fid and not seenFIDs[fid] then
                seenFIDs[fid] = true
                table.insert(fids, fid)
            end
            
            if SelectionNext and type(SelectionNext) == "function" then
                subIndex = SelectionNext(subIndex)
            else
                break
            end
        end
    end
    
    -- Sort numerically in ascending order
    table.sort(fids, function(a, b) return a < b end)
    
    return fids
end

-- Compacts list of numbers into grandMA3 Thru syntax (e.g. 101 Thru 105 + 110)
function Patch.formatFIDString(fids)
    if #fids == 0 then return "" end
    
    local parts = {}
    local i = 1
    while i <= #fids do
        local rangeStart = fids[i]
        local rangeEnd = rangeStart
        
        while (i + 1 <= #fids) and (fids[i + 1] == rangeEnd + 1) do
            i = i + 1
            rangeEnd = fids[i]
        end
        
        if rangeStart == rangeEnd then
            table.insert(parts, tostring(rangeStart))
        elseif rangeEnd == rangeStart + 1 then
            table.insert(parts, tostring(rangeStart) .. " + " .. tostring(rangeEnd))
        else
            table.insert(parts, tostring(rangeStart) .. " Thru " .. tostring(rangeEnd))
        end
        
        i = i + 1
    end
    
    return table.concat(parts, " + ")
end

-- Executes the core patch operation
function Patch.executePatch(universeStr, addressStr, customFIDs)
    local fids = customFIDs or Patch.getSelectedFIDs()
    
    -- Step 1: Check whether fixtures are selected
    if not fids or #fids == 0 then
        if MessageBox and type(MessageBox) == "function" then
            MessageBox({
                title = "SSPatch Pro — Error",
                message = "No fixtures currently selected in Programmer.\nPlease select fixtures before patching.",
                commands = {{value = 1, name = "OK"}}
            })
        else
            logMessage("Error: No fixtures selected.")
        end
        return false, "No fixtures selected"
    end
    
    -- Validate Universe and Address numbers
    local u = tonumber(universeStr)
    local a = tonumber(addressStr)
    
    if not u or u < 1 or u > 1024 then
        if MessageBox and type(MessageBox) == "function" then
            MessageBox({
                title = "SSPatch Pro — Invalid Universe",
                message = "Please enter a valid DMX Universe (1 - 1024).",
                commands = {{value = 1, name = "OK"}}
            })
        end
        return false, "Invalid universe"
    end
    
    if not a or a < 1 or a > 512 then
        if MessageBox and type(MessageBox) == "function" then
            MessageBox({
                title = "SSPatch Pro — Invalid Address",
                message = "Please enter a valid DMX Address (1 - 512).",
                commands = {{value = 1, name = "OK"}}
            })
        end
        return false, "Invalid address"
    end
    
    -- Step 7: Build the fixture ID selection string
    local fidSelection = Patch.formatFIDString(fids)
    local dmxPatchTarget = string.format('"%d.%d"', u, a)
    
    -- Step 8: Execute native grandMA3 command
    local patchCmd = string.format('Patch Fixture %s %s', fidSelection, dmxPatchTarget)
    logMessage("Executing: " .. patchCmd)
    
    if Cmd and type(Cmd) == "function" then
        Cmd(patchCmd)
    else
        logMessage("[SIMULATED CMD] " .. patchCmd)
    end
    
    -- Step 9: Display success notification
    local summary = string.format("Successfully patched %d fixture(s) [%s] to DMX %d.%d",
        #fids, fidSelection, u, a)
    logMessage(summary)
    
    return true, summary, {
        fixtureCount = #fids,
        fidSelection = fidSelection,
        universe = u,
        address = a,
        command = patchCmd
    }
end

return Patch

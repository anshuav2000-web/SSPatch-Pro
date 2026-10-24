
local b64chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
local function base64Decode(data)
    if not data then return nil end
    data = string.gsub(data, "[^"..b64chars.."=]", "")
    return (data:gsub("..", function(cc)
        if (#cc == 2) then
            local a = b64chars:find(cc:sub(1,1)) - 1
            local b = b64chars:find(cc:sub(2,2)) - 1
            return string.char((a * 4 + math.floor(b / 16)) % 256)
        end
    end))
end

local token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJwcm9kdWN0IjoiU1NQQVRDSF9QUk8iLCJsaWNlbnNlSWQiOiJsaWMtMTAwMCIsImFjdGl2YXRpb25JZCI6ImFjdC0xNzg3NjkzMzM1OTIwLTU0MiIsImRldmljZUlkIjoiR01BMy1URVNUIiwibGljZW5zZVR5cGUiOiJBTk5VQUwiLCJjdXN0b21lck5hbWUiOiJTYXJhaCBDb25ub3IiLCJjdXN0b21lckVtYWlsIjoic2FyYWhAc2t5bmV0LWxpZ2h0aW5nLmNvbSIsImlzc3VlZEF0IjoiMjAyNi0wOC0yNVQyMToyODo1NS45MjJaIiwiZXhwaXJlc0F0IjoiMjAyNy0wOC0yNVQyMToxNzoyNy4zNjdaIiwidmVyc2lvbiI6IjEuMC4wIiwiaWF0IjoxNzg3NjkzMzM1LCJleHAiOjE4MTkyMjg2NDZ9.MDM_OpldffnbgerZpZcv0rkVWe5NY5SCZXVauM_XHHw"
local p = "eyJwcm9kdWN0IjoiU1NQQVRDSF9QUk8iLCJsaWNlbnNlSWQiOiJsaWMtMTAwMCIsImFjdGl2YXRpb25JZCI6ImFjdC0xNzg3NjkzMzM1OTIwLTU0MiIsImRldmljZUlkIjoiR01BMy1URVNUIiwibGljZW5zZVR5cGUiOiJBTk5VQUwiLCJjdXN0b21lck5hbWUiOiJTYXJhaCBDb25ub3IiLCJjdXN0b21lckVtYWlsIjoic2FyYWhAc2t5bmV0LWxpZ2h0aW5nLmNvbSIsImlzc3VlZEF0IjoiMjAyNi0wOC0yNVQyMToyODo1NS45MjJaIiwiZXhwaXJlc0F0IjoiMjAyNy0wOC0yNVQyMToxNzoyNy4zNjdaIiwidmVyc2lvbiI6IjEuMC4wIiwiaWF0IjoxNzg3NjkzMzM1LCJleHAiOjE4MTkyMjg2NDZ9"
print("Result:", base64Decode(p))

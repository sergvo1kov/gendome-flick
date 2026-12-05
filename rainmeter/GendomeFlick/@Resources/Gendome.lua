-- Gendome Flick widgets: reads the local API JSON and sets skin variables.
-- Text shown on screen lives in Variables.inc, so this file stays ASCII.

local function num(s, k)
  local v = s:match('"' .. k .. '":(-?[%d%.]+)')
  return v and tonumber(v) or nil
end

local function bool(s, k)
  local v = s:match('"' .. k .. '":(%a+)')
  if v == 'true' then return true elseif v == 'false' then return false end
  return nil
end

local function set(k, v) SKIN:Bang('!SetVariable', k, tostring(v)) end
local function var(k) return SKIN:GetVariable(k) end

local function fmtTime(m)
  if not m or m <= 0 then return '--' end
  m = math.floor(m + 0.5)
  if m >= 1440 then return string.format('%d %s', math.floor(m / 1440), var('TxtDay')) end
  return string.format('%d:%02d', math.floor(m / 60), m % 60)
end

local function fmtW(w)
  if not w then return '--' end
  w = math.floor(w + 0.5)
  local unit = ' ' .. var('UnitW')
  if w >= 1000 then return string.format('%.1f', w / 1000) .. ' ' .. var('UnitK') .. var('UnitW') end
  return tostring(w) .. unit
end

local function frac(v, max)
  if not v or v <= 0 then return 0 end
  return math.min(v / max, 0.999)
end

function Offline(reason)
  set('Soc', 0); set('SocText', '--'); set('SocFrac', 0)
  set('InText', '--'); set('InFrac', 0); set('OutText', '--'); set('OutFrac', 0)
  set('TimeText', '--'); set('TimeFrac', 0)
  set('SocColor', var('ColorOff')); set('ModeText', var(reason))
  set('TipText', var(reason))
end

function Update()
  local m = SKIN:GetMeasure('mJson')
  local s = m and m:GetStringValue() or ''
  if s == '' then Offline('TxtNoApp'); return 0 end
  if bool(s, 'loggedIn') == false then Offline('TxtNoLogin'); return 0 end
  local soc = num(s, 'soc')
  if not soc then Offline('TxtNoData'); return 0 end
  local online = bool(s, 'online')
  local mode = s:match('"mode":"(%a+)"') or 'idle'
  local maxW = tonumber(var('MaxPower')) or 3000

  local inW, outW, rem = num(s, 'inputW'), num(s, 'outputW'), num(s, 'remainingMin')
  set('Soc', soc); set('SocText', math.floor(soc + 0.5) .. ' %'); set('SocFrac', frac(soc, 100))
  set('InText', fmtW(inW)); set('InFrac', frac(inW, maxW))
  set('OutText', fmtW(outW)); set('OutFrac', frac(outW, maxW))
  set('TimeText', online and fmtTime(rem) or '--')
  set('TimeFrac', online and frac(rem, 24 * 60) or 0)

  local color
  if not online then color = var('ColorOff')
  elseif mode == 'charging' then color = var('ColorCharge')
  elseif soc <= 20 then color = var('ColorLow')
  elseif soc <= 50 then color = var('ColorMid')
  else color = var('ColorHigh') end
  set('SocColor', color)

  local modeText = not online and var('TxtOffline')
    or (mode == 'charging' and var('TxtCharging'))
    or (mode == 'discharging' and var('TxtDischarging'))
    or var('TxtIdle')
  set('ModeText', modeText)
  set('TipText', modeText)
  return soc
end

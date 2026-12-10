param([Parameter(Mandatory)][string]$Source, [Parameter(Mandatory)][string]$Destination)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$release = [IO.File]::ReadAllText((Resolve-Path -LiteralPath $Source).Path)
function Read-AssetTable([string]$Name) {
    $pattern = '(?m)const ' + [regex]::Escape($Name) + '=(\{[^\r\n]+?\});'
    $match = [regex]::Match($release, $pattern)
    if (!$match.Success) { throw "Missing V6.3.1 table: $Name" }
    ConvertFrom-Json $match.Groups[1].Value
}

$folder = [IO.Directory]::CreateDirectory($Destination).FullName
$catalog = [Collections.Generic.List[object]]::new()
function Write-Image([string]$Key, [string]$SourceUri, [string]$Use, [string]$Anchor) {
    $data = [regex]::Match($SourceUri, '^data:image/(?<ext>png|webp|jpeg|gif);base64,(?<body>[A-Za-z0-9+/=]+)$')
    if (!$data.Success) { throw "Invalid image: $Key" }
    $name = "$Key.$($data.Groups['ext'].Value)"
    $bytes = [Convert]::FromBase64String($data.Groups['body'].Value)
    [IO.File]::WriteAllBytes((Join-Path $folder $name), $bytes)
    $width = $null; $height = $null
    if ($name.EndsWith('.webp')) {
        $format = [Text.Encoding]::ASCII.GetString($bytes, 12, 4)
        switch ($format) {
            VP8X { $width = 1 + $bytes[24] + 256*$bytes[25] + 65536*$bytes[26]; $height = 1 + $bytes[27] + 256*$bytes[28] + 65536*$bytes[29] }
            'VP8 ' { $width = [BitConverter]::ToUInt16($bytes, 26) -band 16383; $height = [BitConverter]::ToUInt16($bytes, 28) -band 16383 }
            VP8L { $bits = [BitConverter]::ToUInt32($bytes, 21); $width = 1 + ($bits -band 16383); $height = 1 + (($bits -shr 14) -band 16383) }
        }
    } else {
        $stream = [IO.MemoryStream]::new($bytes)
        try {
            $img = [Drawing.Image]::FromStream($stream)
            try { $width = $img.Width; $height = $img.Height } finally { $img.Dispose() }
        } finally { $stream.Dispose() }
    }
    $catalog.Add([ordered]@{ file=$name; use=$Use; width=$width; height=$height; frames=1; anchor=$Anchor; issue='Requires visual verification'; redraw='Undetermined' })
    $name
}

$art = Read-AssetTable art60
$motion = Read-AssetTable motion65
$backgrounds = [ordered]@{}
$sceneNames = [ordered]@{ '基地'='base'; '廚房'='kitchen'; '吃飽'='living'; '環島'='ride'; '安靜'='sea'; '百日'='lake'; '古都'='marathon'; '北竿'='beigan' }
foreach ($key in $sceneNames.Keys) {
    $backgrounds[$key] = Write-Image $sceneNames[$key] $art.$key $key 'top-left'
}
$actions = [ordered]@{}
foreach ($action in @('walk','run','sit','eat','scooter')) {
    $roles = [Collections.Generic.List[object]]::new()
    for ($role = 0; $role -lt 2; $role++) {
        $frames = @($motion.$action[$role])
        $anchor = switch ($action) { 'sit' {'seat contact pending manual calibration'} 'scooter' {'vehicle seat pending manual calibration'} 'eat' {'seat contact pending manual calibration'} default {'foot contact'} }
        $names = for ($frame = 0; $frame -lt $frames.Count; $frame++) {
            Write-Image "$role-$action-$frame" $frames[$frame] "role $role / $action ($($frame+1)/$($frames.Count))" $anchor
        }
        $roles.Add(@($names))
    }
    $actions[$action] = $roles.ToArray()
}
$manifest = [ordered]@{backgrounds=$backgrounds; actions=$actions; catalog=$catalog.ToArray()}
[IO.File]::WriteAllText((Join-Path $folder 'manifest.json'), ($manifest | ConvertTo-Json -Depth 10), [Text.UTF8Encoding]::new($false))

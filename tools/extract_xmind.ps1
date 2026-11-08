param(
  [string]$Src = '',
  [string]$Out = ''
)
$root = Split-Path -Parent $PSScriptRoot
if(-not $Src){ $Src = Join-Path $root 'mindmaps' }
if(-not $Out){ $Out = Join-Path $root 'data\raw\catalog_raw.json' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$ErrorActionPreference = 'Stop'

function Get-TopicText($t) {
  if ($null -eq $t) { return '' }
  if ($t.title -is [string]) { return $t.title }
  if ($t.title) { return [string]$t.title }
  return ''
}

$rows = New-Object System.Collections.Generic.List[object]
$files = Get-ChildItem -LiteralPath $Src -Filter *.xmind -File | Sort-Object Name

foreach ($f in $files) {
  try {
    $zip = [System.IO.Compression.ZipFile]::OpenRead($f.FullName)
    $entry = $zip.Entries | Where-Object { $_.FullName -eq 'content.json' } | Select-Object -First 1
    if (-not $entry) { $zip.Dispose(); continue }
    $sr = New-Object System.IO.StreamReader($entry.Open(), [System.Text.Encoding]::UTF8)
    $json = $sr.ReadToEnd(); $sr.Close(); $zip.Dispose()
    $sheets = $json | ConvertFrom-Json

    foreach ($sheet in @($sheets)) {
      $root = $sheet.rootTopic
      if (-not $root) { continue }

      $script:nodeCount = 0
      $script:maxDepth = 0
      $script:noteCount = 0
      $script:textLen = 0
      $script:branchText = New-Object System.Collections.Generic.List[string]

      function Walk($t, $depth, $isFirst) {
        if ($null -eq $t) { return }
        $script:nodeCount++
        if ($depth -gt $script:maxDepth) { $script:maxDepth = $depth }
        $txt = Get-TopicText $t
        $script:textLen += $txt.Length
        if ($t.notes -and ($t.notes.plain -or ($t.notes.PSObject.Properties.Name -contains 'realHTML'))) {
          $n = if ($t.notes.plain) { $t.notes.plain } else { $t.notes.realHTML }
          if ($n -and "$n".Trim().Length -gt 0) { $script:noteCount++ ; $script:textLen += ("$n".Length) }
        }
        if ($isFirst) { $script:branchText.Add($txt) }
        $kids = @()
        if ($t.children -and $t.children.attached) { $kids = @($t.children.attached) }
        foreach ($k in $kids) { Walk $k ($depth + 1) $false }
      }

      $script:nodeCount = 0
      $script:maxDepth = 0
      $script:noteCount = 0
      $script:textLen = 0
      $script:branchText = New-Object System.Collections.Generic.List[string]
      Walk $root 0 $true
      $script:branchText.Clear()
      if ($root.children -and $root.children.attached) {
        foreach ($k in @($root.children.attached)) { $script:branchText.Add((Get-TopicText $k)) }
      }

      $rows.Add([pscustomobject]@{
        file      = $f.Name
        kb        = [math]::Round($f.Length / 1KB, 1)
        sheet     = [string]$sheet.title
        root      = (Get-TopicText $root)
        nodes     = $script:nodeCount
        depth     = $script:maxDepth
        notes     = $script:noteCount
        textLen   = $script:textLen
        branches  = @($script:branchText)
      })
    }
  } catch {
    $rows.Add([pscustomobject]@{ file = $f.Name; kb = [math]::Round($f.Length/1KB,1); sheet='ERROR'; root=$_.Exception.Message; nodes=0; depth=0; notes=0; textLen=0; branches=@() })
  }
}

$rows | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $Out -Encoding UTF8
"files=$($files.Count) sheets=$($rows.Count) -> $Out"
$rows | Sort-Object nodes -Descending | Select-Object -First 10 file,nodes,depth,notes,textLen | Format-Table -AutoSize | Out-String -Width 200

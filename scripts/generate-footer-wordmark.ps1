# Render the brand lettering as vectors so every device uses the same outlines.
Add-Type -AssemblyName System.Drawing
$wordmarkFamily = [System.Drawing.FontFamily]::new('Impact')
$wordmarkPath = [System.Drawing.Drawing2D.GraphicsPath]::new()
try {
  $wordmarkPath.AddString('WABI-SABI.CLICK', $wordmarkFamily, [int][System.Drawing.FontStyle]::Bold, 400, [System.Drawing.PointF]::new(0, 0), [System.Drawing.StringFormat]::GenericTypographic)
  $wordmarkBounds = $wordmarkPath.GetBounds()
  $wordmarkPoints = $wordmarkPath.PathPoints
  $wordmarkTypes = $wordmarkPath.PathTypes
  $wordmarkCommands = [System.Collections.Generic.List[string]]::new()
  function Format-WordmarkNumber([float]$number) { $number.ToString('0.###', [System.Globalization.CultureInfo]::InvariantCulture) }
  function Format-WordmarkPoint($point) { "$(Format-WordmarkNumber $point.X) $(Format-WordmarkNumber $point.Y)" }
  for ($pointIndex = 0; $pointIndex -lt $wordmarkPoints.Length; $pointIndex++) {
    $pointKind = $wordmarkTypes[$pointIndex] -band 7
    if ($pointKind -eq 0) { $wordmarkCommands.Add("M$(Format-WordmarkPoint $wordmarkPoints[$pointIndex])") }
    elseif ($pointKind -eq 1) { $wordmarkCommands.Add("L$(Format-WordmarkPoint $wordmarkPoints[$pointIndex])") }
    elseif ($pointKind -eq 3) {
      $wordmarkCommands.Add("C$(Format-WordmarkPoint $wordmarkPoints[$pointIndex]) $(Format-WordmarkPoint $wordmarkPoints[$pointIndex + 1]) $(Format-WordmarkPoint $wordmarkPoints[$pointIndex + 2])")
      $pointIndex += 2
    }
    if (($wordmarkTypes[$pointIndex] -band 128) -ne 0) { $wordmarkCommands.Add('Z') }
  }
  $wordmarkViewBox = "$(Format-WordmarkNumber $wordmarkBounds.X) $(Format-WordmarkNumber $wordmarkBounds.Y) $(Format-WordmarkNumber $wordmarkBounds.Width) $(Format-WordmarkNumber $wordmarkBounds.Height)"
  $wordmarkSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + $wordmarkViewBox + '" preserveAspectRatio="none"><path fill="#253b28" d="' + ($wordmarkCommands -join ' ') + '"/></svg>'
  $wordmarkDestination = Join-Path $PSScriptRoot '../public/images/landing/wabi-sabi-wordmark.svg'
  [System.IO.File]::WriteAllText($wordmarkDestination, $wordmarkSvg, [System.Text.UTF8Encoding]::new($false))
} finally {
  $wordmarkPath.Dispose()
  $wordmarkFamily.Dispose()
}

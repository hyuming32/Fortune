param(
    [Parameter(Mandatory=$true)][string]$Html,
    [Parameter(Mandatory=$true)][string]$Sdk,
    [Parameter(Mandatory=$true)][string]$Output
)
$ErrorActionPreference = 'Stop'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$sdk = (Resolve-Path -LiteralPath $Sdk).ProviderPath
$html = (Resolve-Path -LiteralPath $Html).ProviderPath
$output = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Output)
$null = New-Item -ItemType Directory -Path $output -Force
$references = @(
    (Join-Path $sdk 'lib\net462\Microsoft.Web.WebView2.Core.dll'),
    (Join-Path $sdk 'lib\net462\Microsoft.Web.WebView2.WinForms.dll')
)
$loader = Join-Path $sdk 'runtimes\win-x64\native\WebView2Loader.dll'
$test = Join-Path $PSScriptRoot '..\macos\self-test.js'
$target = Join-Path $output 'Metaphysics.exe'
$source = Join-Path $PSScriptRoot 'Program.cs'
& $compiler /nologo /target:winexe /platform:x64 "/out:$target" /optimize+ /utf8output /codepage:65001 `
    /reference:System.Windows.Forms.dll /reference:System.Drawing.dll `
    "/reference:$($references[0])" "/reference:$($references[1])" `
    "/resource:$test,Metaphysics.SelfTest" $source
if ($LASTEXITCODE -ne 0) { throw "C# compiler exited with code $LASTEXITCODE" }
Copy-Item -LiteralPath $references -Destination $output
Copy-Item -LiteralPath $loader -Destination $output
Copy-Item -LiteralPath $html -Destination (Join-Path $output 'metaphysics-offline.html')

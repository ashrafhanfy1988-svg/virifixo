param(
    [string]$ApkPath = (Join-Path $env:USERPROFILE "Downloads\virifixo-android-safety-test.apk"),
    [Parameter(Mandatory = $true)]
    [ValidatePattern("^[a-fA-F0-9]{64}$")]
    [string]$ExpectedApkSha256
)

$ErrorActionPreference = "Stop"
$originalPackage = "com.virifixo.mobile.apipreview"
$testPackage = "com.virifixo.mobile.safetytest"
$expectedSigner = "01efc3a7426f361c7c1e880d26beb98e22e77f627e4e7c05b792c0834c5823d1"
$expectedApkSha256 = $ExpectedApkSha256.ToLowerInvariant()

$sdk = Join-Path $env:LOCALAPPDATA "Android\Sdk"
$adb = Join-Path $sdk "platform-tools\adb.exe"
if (-not (Test-Path $adb)) { throw "ADB not found at $adb. Install Android platform-tools first." }
if (-not (Test-Path $ApkPath)) { throw "APK not found: $ApkPath. Save the downloaded APK to that path or pass -ApkPath." }
$actualApkSha256 = (Get-FileHash -Path $ApkPath -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actualApkSha256 -ne $expectedApkSha256) { throw "APK SHA-256 does not match the CI-verified artifact. No installation was attempted." }

$buildTools = Get-ChildItem (Join-Path $sdk "build-tools") -Directory |
    Sort-Object { try { [version]$_.Name } catch { [version]"0.0" } } -Descending |
    Select-Object -First 1
if (-not $buildTools) { throw "Android build-tools not found under $sdk." }

$aapt = Join-Path $buildTools.FullName "aapt.exe"
$apksigner = Join-Path $buildTools.FullName "apksigner.bat"
if (-not (Test-Path $aapt)) { throw "aapt.exe not found in $($buildTools.FullName)." }
if (-not (Test-Path $apksigner)) { throw "apksigner.bat not found in $($buildTools.FullName)." }

$badging = & $aapt dump badging $ApkPath
if ($LASTEXITCODE -ne 0) { throw "Could not inspect APK manifest." }
$badgingText = [string]::Join([Environment]::NewLine, $badging)
if ($badgingText -notmatch "package: name='$testPackage'") {
    throw "Wrong APK package. Expected $testPackage. No installation was attempted."
}
if ($badgingText -notmatch "application-label:'VIRIFIXO Safety Test'") {
    throw "Unexpected app label. No installation was attempted."
}

$signerReport = & $apksigner verify --print-certs $ApkPath 2>&1
if ($LASTEXITCODE -ne 0) { throw "APK signature verification failed. No installation was attempted." }
$signerText = [string]::Join([Environment]::NewLine, $signerReport)
$match = [regex]::Match($signerText, "SHA-256 digest:\s*([0-9A-Fa-f:]+)")
if (-not $match.Success) { throw "Could not read APK signer fingerprint. No installation was attempted." }
$actualSigner = ($match.Groups[1].Value -replace ":", "").ToLowerInvariant()
if ($actualSigner -ne $expectedSigner) {
    throw "APK signer does not match the verified CI certificate. No installation was attempted."
}

$deviceLines = & $adb devices
$connected = @($deviceLines | Select-String "^\S+\s+device$")
if ($connected.Count -ne 1) {
    throw "Expected exactly one authorized Android device. Check USB debugging and run adb devices. No installation was attempted."
}

$originalBefore = (& $adb shell pm path $originalPackage 2>$null) -join [Environment]::NewLine
$existingPackages = @(& $adb shell pm list packages | ForEach-Object { $_.Trim() } | Where-Object { $_ -match "^package:com\.virifixo\.mobile(\.|$)" -and $_ -ne "package:$testPackage" } | Sort-Object)
if ([string]::IsNullOrWhiteSpace($originalBefore)) {
    throw "The existing $originalPackage app was not found. Stop; this script is designed to preserve it."
}

Write-Host "Verified test package: $testPackage"
Write-Host "Verified app label: VIRIFIXO Safety Test"
Write-Host "Verified signer: $actualSigner"
Write-Host "Existing app found and will not be uninstalled: $originalPackage"

& $adb install -r $ApkPath
if ($LASTEXITCODE -ne 0) {
    throw "Test APK installation failed. The script did not uninstall or modify $originalPackage."
}

$originalAfter = (& $adb shell pm path $originalPackage 2>$null) -join [Environment]::NewLine
$testAfter = (& $adb shell pm path $testPackage 2>$null) -join [Environment]::NewLine
if ([string]::IsNullOrWhiteSpace($originalAfter)) {
    throw "Safety check failed: original package is no longer visible. Do not proceed."
}
if ([string]::IsNullOrWhiteSpace($testAfter)) {
    throw "Test package was not found after installation."
}
$afterPackages = @(& $adb shell pm list packages | ForEach-Object { $_.Trim() } | Where-Object { $_ -match "^package:com\.virifixo\.mobile(\.|$)" -and $_ -ne "package:$testPackage" } | Sort-Object)
if (Compare-Object -ReferenceObject $existingPackages -DifferenceObject $afterPackages) {
    throw "Safety check failed: an existing VIRIFIXO package list changed. Stop and do not uninstall anything."
}

& $adb shell monkey -p $testPackage -c android.intent.category.LAUNCHER 1
if ($LASTEXITCODE -ne 0) { throw "The test app did not launch successfully." }

Write-Host ""
Write-Host "SUCCESS: VIRIFIXO Safety Test was installed and launched alongside the existing app."
Write-Host "Existing app remains installed: $originalPackage"
Write-Host "Only remove the test package after testing, if desired:"
Write-Host "adb uninstall $testPackage"

# PowerShell 7. Local modes use the exact planner used by the browser.
[CmdletBinding(SupportsShouldProcess)]
param(
    [ValidateSet("Plan","ApplyLocal","GraphPreview")]
    [string] $Mode = "Plan",
    [string] $TestTenantId,
    [string] $TestDomain
)
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
function Invoke-LabDirectory([string] $Operation) {
    $output = & node (Join-Path $PSScriptRoot 'directory.cjs') $Operation
    if ($LASTEXITCODE -ne 0) { throw "Local directory failed." }
    return ($output -join [Environment]::NewLine | ConvertFrom-Json)
}
if ($Mode -eq 'Plan') { Invoke-LabDirectory 'plan'; return }
if ($Mode -eq 'ApplyLocal') {
    if ($PSCmdlet.ShouldProcess("Local fictional directory","Apply approved events")) {
        Invoke-LabDirectory 'apply'
    }
    return
}
# An opt-in read-only collision check for one synthetic hire in a personal test tenant.
if ($TestTenantId -notmatch '^[a-fA-F0-9]{8}-([a-fA-F0-9]{4}-){3}[a-fA-F0-9]{12}$' -or
    $TestDomain -notmatch '^[a-zA-Z0-9-]+\.onmicrosoft\.com$') {
    throw 'Supply the GUID and onmicrosoft.com domain of your own test tenant.'
}
$feed = Invoke-LabDirectory 'feed'
$joiners = @($feed | Where-Object { $_.type -eq 'Join' -and $_.approved -eq $true })
if (-not $PSCmdlet.ShouldProcess($TestTenantId,"Read lab name availability from Graph")) { return }
Import-Module Microsoft.Graph.Authentication
try {
    Connect-MgGraph -TenantId $TestTenantId -Scopes "User.ReadBasic.All" -ContextScope Process -NoWelcome
    if ((Get-MgContext).TenantId -ne $TestTenantId) { throw 'Tenant mismatch.' }
    foreach ($person in $joiners) {
        if ($person.id -notmatch '^U-[0-9]{4}$') { throw 'Invalid test ID.' }
        $alias = "lab-$($person.id.ToLowerInvariant())@$TestDomain"
        $filter = [uri]::EscapeDataString("userPrincipalName eq '$alias'")
        $uri = 'https://graph.microsoft.com/v1.0/users?$select=id&$top=1&$filter=' + $filter
        $response = Invoke-MgGraphRequest -Method GET -Uri $uri -OutputType PSObject
        [pscustomobject]@{ LabId=$person.id; AliasAlreadyPresent=(@($response.value).Count -gt 0) }
    }
} finally {
    Disconnect-MgGraph -ErrorAction SilentlyContinue | Out-Null
}

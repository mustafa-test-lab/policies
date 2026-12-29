# Optional, real directory write in an authorized personal Entra workforce lab.
# Only the approved fictional hire is eligible. No login, license or group is enabled.
#Requires -Version 7.2
[CmdletBinding(SupportsShouldProcess, ConfirmImpact="High")]
param(
    [Parameter(Mandatory)][guid] $TestTenantId,
    [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9-]+\.onmicrosoft\.com$')][string] $TestDomain
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$source = & node (Join-Path $PSScriptRoot 'directory.cjs') feed
if ($LASTEXITCODE -ne 0) { throw 'Local HR input unavailable.' }
$feed = $source -join [Environment]::NewLine | ConvertFrom-Json
$match = @($feed | Where-Object { $_.id -ceq 'U-5011' })
if ($match.Count -ne 1 -or $match[0].type -cne 'Join' -or $match[0].approved -isnot [bool] -or
    -not $match[0].approved -or $match[0].name -cne 'Theo Jones') {
    throw 'The approved fictional U-5011 join event is required.'
}
$alias = 'lab-u-5011'
$upn = "$alias@$TestDomain"
if (-not $PSCmdlet.ShouldProcess("$upn in tenant $TestTenantId",'Create one DISABLED test user')) { return }
Import-Module Microsoft.Graph.Authentication
try {
    Connect-MgGraph -TenantId ($TestTenantId.ToString()) -Scopes 'User.ReadBasic.All','User.Create' -ContextScope Process -NoWelcome
    if ((Get-MgContext).TenantId -ne $TestTenantId.ToString()) { throw 'Tenant mismatch.' }
    $filter = [uri]::EscapeDataString("userPrincipalName eq '$upn'")
    $uri = 'https://graph.microsoft.com/v1.0/users?$select=id&$top=1&$filter=' + $filter
    $result = Invoke-MgGraphRequest -Method GET -Uri $uri -OutputType PSObject
    if (@($result.value).Count -gt 0) {
        Write-Output 'No changes. The test UPN is already present.'
        return
    }
    $body = @{
        displayName = 'Lab Only - Theo Jones'
        accountEnabled = $false
        userPrincipalName = $upn
        mailNickname = $alias
        passwordProfile = @{
            forceChangePasswordNextSignIn = $true
            password = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(36)) + '!aA7'
        }
    }
    try {
        $null = Invoke-MgGraphRequest -Method POST -Uri 'https://graph.microsoft.com/v1.0/users' -ContentType 'application/json' -Body ($body | ConvertTo-Json -Depth 4 -Compress) -OutputType PSObject
        Write-Output 'Created a disabled synthetic test account. No password was exported.'
    } catch {
        throw 'Creation did not return success. Check your personal tenant, consent and test alias before retrying.'
    } finally {
        $body.passwordProfile.password = $null
    }
} finally {
    Disconnect-MgGraph -ErrorAction SilentlyContinue | Out-Null
}

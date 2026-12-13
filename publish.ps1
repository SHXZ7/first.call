$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

function Invoke-ProjectGit {
    param([string[]]$GitArguments)
    & git @GitArguments
    if ($LASTEXITCODE -ne 0) {
        throw "Git failed: git $($GitArguments -join ' ')"
    }
}

$repositoryUrl = 'https://github.com/SHXZ7/first.call.git'

Invoke-ProjectGit -GitArguments @('init', '-b', 'main')

$remoteNames = & git remote
if ($LASTEXITCODE -ne 0) { throw 'Could not read Git remotes.' }
if ($remoteNames -contains 'origin') {
    $existingOrigin = & git remote get-url origin
    if ($LASTEXITCODE -ne 0) { throw 'Could not read the origin URL.' }
    if ($existingOrigin.TrimEnd('/') -notin @($repositoryUrl, 'https://github.com/SHXZ7/first.call', 'git@github.com:SHXZ7/first.call.git')) {
        throw "The existing origin points elsewhere. Review it before publishing: $existingOrigin"
    }
} else {
    Invoke-ProjectGit -GitArguments @('remote', 'add', 'origin', $repositoryUrl)
}

Invoke-ProjectGit -GitArguments @('add', '--all')
$stagedPaths = & git ls-files --cached
if ($LASTEXITCODE -ne 0) { throw 'Could not inspect the staged files.' }

foreach ($stagedPath in $stagedPaths) {
    if ($stagedPath -match '(^|/)(node_modules|dist|\.vercel)/' -or
        ($stagedPath -match '(^|/)\.env($|\.)' -and $stagedPath -notmatch '(^|/)\.env\.example$')) {
        throw "Private or generated file is staged. Remove it from the index before publishing: $stagedPath"
    }
    if ($stagedPath -notmatch '\.(jpg|jpeg|png|gif|webp|ico|pdf)$') {
        $stagedContent = & git show ":$stagedPath"
        if ($LASTEXITCODE -ne 0) { throw "Could not inspect staged file: $stagedPath" }
        if (($stagedContent -join "`n") -match 'gsk_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|-----BEGIN (RSA |OPENSSH |EC )?PRIVATE KEY-----') {
            throw "Possible credential found. Review the staged file before publishing: $stagedPath"
        }
    }
}

& git diff --cached --quiet
if ($LASTEXITCODE -eq 1) {
    Invoke-ProjectGit -GitArguments @('commit', '-m', 'Build First Call app with mobile editor and scene helper')
} elseif ($LASTEXITCODE -ne 0) {
    throw 'Could not check staged changes.'
}

Invoke-ProjectGit -GitArguments @('branch', '-M', 'main')
Invoke-ProjectGit -GitArguments @('push', '-u', 'origin', 'main')
Write-Host "Published to $repositoryUrl"

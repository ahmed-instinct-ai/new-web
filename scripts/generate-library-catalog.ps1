param(
    [ValidatePattern('^\d{3}$')]
    [string]$Semester = '402'
)

$ErrorActionPreference = 'Stop'
$sourceFolder = "E:\website\app2\app\content\study-library\$Semester\lectures"
$projectFolder = Split-Path -Parent $PSScriptRoot
$semesterFolder = Join-Path $projectFolder "content/$Semester"
$outputFile = Join-Path $semesterFolder 'catalog.js'

$structureFile = Join-Path $semesterFolder 'library-structure.json'
$structure = if (Test-Path -LiteralPath $structureFile) {
    Get-Content -Raw -Encoding utf8 -LiteralPath $structureFile | ConvertFrom-Json
}

$subjectsById = @{}
foreach ($subject in $structure.subjects) {
    $subjectsById[$subject.id] = $subject
}

$branchesByLecture = @{}
$branchFile = Join-Path $semesterFolder 'lecture-branches.json'
if (Test-Path -LiteralPath $branchFile) {
    $branchesByLecture = Get-Content -Raw -Encoding utf8 -LiteralPath $branchFile | ConvertFrom-Json -AsHashtable
}

$catalog = foreach ($file in Get-ChildItem -LiteralPath $sourceFolder -Filter "*.json") {
    $lecture = Get-Content -Raw -Encoding utf8 -LiteralPath $file.FullName | ConvertFrom-Json
    if ($lecture.publicationStatus -ne 'published') { continue }
    if ($lecture.section -ne $Semester) { throw "Unexpected section in $($file.Name)" }

    $branch = $null
    $subject = $subjectsById[$lecture.subject.id]
    if ($subject.branches) {
        $branch = $branchesByLecture[$lecture.id]
        if ($branch -notin $subject.branches.id) {
            throw "Assign lecture $($lecture.id) to a branch defined in $structureFile using $branchFile."
        }
    }

    $entry = [ordered]@{
        id = $lecture.id
        title = $lecture.title
        subjectId = $lecture.subject.id
        subjectTitle = $lecture.subject.title
        branch = $branch
        order = $lecture.order
        file = $file.Name
        reviewStatus = $lecture.reviewStatus
    }
    if ($structure.showModules -ne $false) {
        $entry.module = $lecture.module | Select-Object id, title, order
    }
    $entry.subject = $lecture.subject | Select-Object id, title, order
    [pscustomobject]$entry
}

$catalogData = [ordered]@{ semester = $Semester }
if ($structure.subjects) {
    $catalogData.subjects = @($structure.subjects)
}
$catalogData.lectures = @($catalog | Sort-Object subjectId, order)
$json = ConvertTo-Json -InputObject $catalogData -Depth 7
$javascript = "window.libraryCatalog = $json;`n"
$utf8WithoutBom = New-Object System.Text.UTF8Encoding($false)

[void][System.IO.Directory]::CreateDirectory($semesterFolder)
[System.IO.File]::WriteAllText($outputFile, $javascript, $utf8WithoutBom)

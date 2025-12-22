# Conda 명령어 실행 안 되는 문제 해결 가이드

**문제:** Anaconda는 설치되어 있지만 터미널에서 `conda` 명령어가 실행되지 않음

---

## 🔍 원인

Windows에서 Anaconda 설치 시 "Add Anaconda to PATH" 옵션을 선택하지 않으면, 일반 터미널에서 `conda` 명령어를 사용할 수 없습니다.

---

## ✅ 해결 방법

### 방법 1: Anaconda Prompt 사용 (가장 간단) ⭐

**가장 빠르고 확실한 방법입니다.**

1. **시작 메뉴**에서 "Anaconda Prompt" 또는 "Anaconda PowerShell Prompt" 검색
2. Anaconda Prompt 실행
3. 이 터미널에서는 `conda` 명령어가 자동으로 사용 가능

**장점:**
- 추가 설정 불필요
- 즉시 사용 가능
- 환경 변수 문제 없음

**단점:**
- 일반 터미널에서는 여전히 사용 불가

---

### 방법 2: PATH 환경 변수 수동 추가 (영구적 해결)

#### 2.1 Anaconda 설치 경로 확인

**PowerShell에서 확인:**

```powershell
# 사용자 디렉토리 확인
Get-ChildItem -Path "$env:USERPROFILE" -Directory -Filter "*anaconda*" -ErrorAction SilentlyContinue
Get-ChildItem -Path "$env:USERPROFILE" -Directory -Filter "*miniconda*" -ErrorAction SilentlyContinue

# ProgramData 확인
Get-ChildItem -Path "C:\ProgramData" -Directory -Filter "*conda*" -ErrorAction SilentlyContinue

# C 드라이브 루트 확인
Get-ChildItem -Path "C:\" -Directory -Filter "*conda*" -ErrorAction SilentlyContinue
```

**일반적인 설치 경로:**
- `C:\Users\USERNAME\anaconda3`
- `C:\Users\USERNAME\miniconda3`
- `C:\ProgramData\anaconda3`

#### 2.2 PowerShell로 PATH 추가 (관리자 권한 권장)

```powershell
# 실제 Anaconda 경로로 변경 (예시)
$anacondaPath = "C:\Users\USERNAME\anaconda3"

# 추가할 경로
$pathsToAdd = @(
    "$anacondaPath",
    "$anacondaPath\Scripts",
    "$anacondaPath\Library\bin"
)

# 현재 사용자 PATH에 추가
$currentPath = [Environment]::GetEnvironmentVariable("Path", "User")
$newPath = $currentPath

foreach ($path in $pathsToAdd) {
    if ($currentPath -notlike "*$path*") {
        $newPath += ";$path"
        Write-Host "추가됨: $path"
    } else {
        Write-Host "이미 존재: $path"
    }
}

# 환경 변수 업데이트
[Environment]::SetEnvironmentVariable("Path", $newPath, "User")

Write-Host "환경 변수가 업데이트되었습니다. 터미널을 재시작하세요."
```

#### 2.3 GUI로 PATH 추가

1. **환경 변수 창 열기:**
   - `Win + R` 키 누르기
   - `sysdm.cpl` 입력 후 Enter
   - "고급" 탭 클릭
   - "환경 변수" 버튼 클릭

2. **Path 변수 편집:**
   - "사용자 변수" 섹션에서 "Path" 선택
   - "편집" 버튼 클릭
   - "새로 만들기" 버튼 클릭
   - 다음 경로들을 하나씩 추가:
     ```
     C:\Users\USERNAME\anaconda3
     C:\Users\USERNAME\anaconda3\Scripts
     C:\Users\USERNAME\anaconda3\Library\bin
     ```
   - "확인" 클릭

3. **터미널 재시작:**
   - 모든 터미널 창 닫기
   - 새 터미널 열기
   - `conda --version` 명령어로 확인

---

### 방법 3: Conda 초기화 스크립트 실행

이 방법은 Conda를 자동으로 초기화하여 PATH 문제를 해결합니다.

```powershell
# Anaconda 설치 경로로 이동 (실제 경로로 변경)
cd C:\Users\USERNAME\anaconda3

# PowerShell 초기화
.\Scripts\conda.exe init powershell

# CMD 초기화 (선택사항)
.\Scripts\conda.exe init cmd.exe
```

**초기화 후:**

**방법 1: 터미널 재시작 (권장)**
1. 현재 터미널 완전히 닫기
2. 새 터미널 열기
3. `conda --version` 명령어로 확인

**방법 2: 현재 세션에서 프로필 수동 로드**
```powershell
# PowerShell 프로필 수동 로드
. $PROFILE

# 또는 OneDrive 경로인 경우
. "$env:USERPROFILE\OneDrive\Documents\WindowsPowerShell\profile.ps1"

# 확인
conda --version
conda activate CareLink
```

**방법 3: Conda 초기화 스크립트 직접 실행**
```powershell
# Conda 초기화 스크립트 직접 실행 (현재 세션만)
& "d:\ProgramData\anaconda3\Scripts\conda.exe" "shell.powershell" "hook" | Out-String | Invoke-Expression

# 확인
conda activate CareLink
```

**초기화 내용:**
- PowerShell 프로필에 Conda 초기화 스크립트 추가
- 터미널 시작 시 자동으로 Conda 환경 활성화

---

### 방법 4: 임시로 PATH 추가 (현재 세션만)

현재 터미널 세션에서만 `conda` 명령어를 사용하고 싶은 경우:

```powershell
# Anaconda 경로를 현재 세션의 PATH에 추가
$anacondaPath = "C:\Users\USERNAME\anaconda3"
$env:Path += ";$anacondaPath\Scripts;$anacondaPath\Library\bin"

# 확인
conda --version
```

**주의:** 터미널을 닫으면 다시 사용할 수 없습니다.

---

## 🔍 확인 방법

### 설치 경로 확인

```powershell
# Anaconda 설치 위치 찾기
Get-ChildItem -Path "$env:USERPROFILE" -Recurse -Filter "conda.exe" -ErrorAction SilentlyContinue | Select-Object FullName

# 또는
Get-ChildItem -Path "C:\ProgramData" -Recurse -Filter "conda.exe" -ErrorAction SilentlyContinue | Select-Object FullName
```

### Conda 명령어 확인

```powershell
# Conda 버전 확인
conda --version

# Python 경로 확인
where python

# Conda 환경 목록
conda env list

# Conda 정보
conda info
```

### PATH 확인

```powershell
# 현재 PATH 확인
$env:Path -split ';' | Select-String -Pattern 'conda|anaconda' -CaseSensitive:$false

# 사용자 환경 변수 PATH 확인
[Environment]::GetEnvironmentVariable("Path", "User") -split ';' | Select-String -Pattern 'conda|anaconda' -CaseSensitive:$false
```

---

## 🚨 문제 해결 체크리스트

- [ ] Anaconda가 실제로 설치되어 있는지 확인
- [ ] Anaconda Prompt에서 `conda` 명령어가 작동하는지 확인
- [ ] Anaconda 설치 경로 확인
- [ ] PATH 환경 변수에 Anaconda 경로 추가
- [ ] 터미널 재시작
- [ ] `conda --version` 명령어로 확인

---

## 💡 권장 사항

### 개발 환경별 권장 방법

| 상황 | 권장 방법 |
|------|----------|
| 빠르게 테스트하고 싶을 때 | 방법 1: Anaconda Prompt 사용 |
| 일반 터미널에서도 사용하고 싶을 때 | 방법 2: PATH 환경 변수 추가 |
| 자동 초기화를 원할 때 | 방법 3: Conda 초기화 스크립트 |
| 일시적으로만 사용할 때 | 방법 4: 임시 PATH 추가 |

### 주의사항

1. **PATH 추가 시 주의:**
   - 잘못된 경로를 추가하면 다른 프로그램에 영향을 줄 수 있습니다
   - 실제 Anaconda 설치 경로를 정확히 확인하세요

2. **여러 Python 버전:**
   - 시스템에 여러 Python이 설치되어 있으면 PATH 순서가 중요합니다
   - Anaconda Python을 우선 사용하려면 Anaconda 경로를 앞에 배치하세요

3. **관리자 권한:**
   - 시스템 환경 변수를 수정하려면 관리자 권한이 필요합니다
   - 사용자 환경 변수는 관리자 권한 없이도 수정 가능합니다

---

## 📚 참고 자료

- [Anaconda 공식 문서 - Windows 설치](https://docs.anaconda.com/anaconda/install/windows/)
- [Conda 초기화 가이드](https://docs.conda.io/projects/conda/en/latest/user-guide/configuration/use-condarc.html)

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월


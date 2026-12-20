@echo off
setlocal
cd /d "%~dp0"

if "%DB_USERNAME%"=="" set "DB_USERNAME=root"
if "%DB_PASSWORD%"=="" (
    set /p "DB_PASSWORD=Enter MySQL password for %DB_USERNAME%: "
)

echo Starting Property Rental Backend on http://localhost:8080 ...
if exist "target\property-rental-backend-1.0.0.jar" (
    java -jar target\property-rental-backend-1.0.0.jar
) else (
    if exist "%USERPROFILE%\.m2\maven\apache-maven-3.9.9\bin\mvn.cmd" (
        call "%USERPROFILE%\.m2\maven\apache-maven-3.9.9\bin\mvn.cmd" spring-boot:run
    ) else (
        call mvn spring-boot:run
    )
)
pause

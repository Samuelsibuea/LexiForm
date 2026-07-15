# LexiForm Screenshot Generator
# Jalanin dari Windows PowerShell: cd G:\Project\lexiform\frontend && .\scripts\take-screenshots.ps1

$SHOTS = "G:\Project\lexiform\docs\screenshots"
$BASE = "http://localhost:3001"

# Pastiin folder ada
New-Item -ItemType Directory -Force -Path $SHOTS | Out-Null

# Install Playwright kalau belum
Write-Host "📦 Checking Playwright..." -ForegroundColor Cyan
npx playwright install chromium --with-deps 2>$null

$pages = @(
    @{ url = "/";                    file = "home-light.png";      wait = "h1, main" },
    @{ url = "/login";               file = "login.png";           wait = "form" },
    @{ url = "/register";            file = "register.png";        wait = "form" },
    @{ url = "/leaderboard";         file = "leaderboard.png";     wait = "body" },
    @{ url = "/flashcards";          file = "flashcards.png";      wait = "body" },
    @{ url = "/share/preview-token"; file = "share-invalid.png";   wait = "body" },
    @{ url = "/quiz/test-123";       file = "quiz-error-state.png"; wait = "body" },
    @{ url = "/profile";             file = "profile.png";         wait = "body" }
)

$script = @"
const { chromium } = require('playwright');
const pages = $($pages | ConvertTo-Json -Compress);
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  for (const p of pages) {
    try {
      const page = await browser.newPage();
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto('$BASE' + p.url, { waitUntil: 'networkidle', timeout: 15000 });
      await page.waitForTimeout(1500);
      await page.screenshot({ path: '$SHOTS\\\\' + p.file, fullPage: true });
      console.log('✓', p.file);
      await page.close();
    } catch(e) { console.log('✗', p.file, e.message.split('\n')[0]); }
  }
  await browser.close();
})();
"@

$tmpScript = [System.IO.Path]::GetTempFileName() + ".js"
$script | Out-File -FilePath $tmpScript -Encoding utf8

Write-Host "📸 Taking screenshots..." -ForegroundColor Cyan
node $tmpScript
Remove-Item $tmpScript

Write-Host "`n✅ Done! Screenshots saved to $SHOTS" -ForegroundColor Green

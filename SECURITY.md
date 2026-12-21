@model IEnumerable<BibleCollege.Models.CampusPostComment>
@{
    int postId = ViewBag.PostOrLessonId;
    bool isAdmin = User.IsInRole("Admin") || User.IsInRole("SuperAdmin");
}

<div class="card shadow-sm mt-4">
    <div class="card-header bg-dark text-white">
        <h5 class="mb-0">💬 Verified Community Comments (Locked After Posting)</h5>
    </div>

    <div class="card-body">
        @if (User.Identity.IsAuthenticated)
        {
            <form asp-controller="Comments" asp-action="PostComment" method="post" onsubmit="recordTypingTime()">
                @Html.AntiForgeryToken()
                <input type="hidden" name="postOrLessonId" value="@postId" />
                <input type="hidden" id="typingDurationInput" name="typingDurationSeconds" value="5" />

                <div class="mb-2 small text-muted">
                    Posting as verified social identity: <strong>@User.Identity.Name</strong>
                    <span class="text-danger ms-2">(Note: Once posted, comments cannot be edited or deleted by users.)</span>
                </div>

                <textarea id="commentBox" name="commentText" rows="3" class="form-control mb-2"
                          placeholder="Write your comment here..." onfocus="startTypingTimer()" required></textarea>

                <button type="submit" class="btn btn-primary btn-sm">🔒 Post Locked Comment</button>
            </form>
        }
        else
        {
            <div class="alert alert-info">
                <strong>Sign in with your Social Media account to comment:</strong><br />
                <a href="/Identity/Account/ExternalLogin?provider=Google" class="btn btn-outline-danger btn-sm mt-2 me-2">Continue with Google</a>
                <a href="/Identity/Account/ExternalLogin?provider=Facebook" class="btn btn-outline-primary btn-sm mt-2">Continue with Facebook</a>
            </div>
        }

        <hr />

        <!-- Display Comments -->
        @foreach (var c in Model)
        {
            // Hide hidden comments from non-admins
            if (c.IsHiddenByAdmin && !isAdmin) { continue; }

            <div class="border rounded p-3 mb-3 @(c.IsHiddenByAdmin ? "bg-light opacity-75 border-danger" : "bg-white")">
                <div class="d-flex justify-content-between align-items-start">
                    <div class="d-flex align-items-center gap-2">
                        <img src="@c.SocialProfilePictureUrl" style="width:42px;height:42px;border-radius:50%;object-fit:cover;" />
                        <div>
                            <!-- Real Name from Social Media Background -->
                            <strong>@c.VerifiedRealName</strong>
                            <span class="badge bg-secondary ms-1">@c.IdentityProvider</span>

                            <!-- Country & City from IP Address -->
                            <span class="badge bg-info text-dark ms-1">🌍 @c.CityName, @c.CountryName (@c.CountryCode)</span>

                            <!-- AI vs Human Badge -->
                            @if (c.IsSuspectedAiOrBot)
                            {
                                <span class="badge bg-warning text-dark ms-1" title="@c.DetectionReason">
                                    🤖 AI / Bot Flagged (@c.AiConfidenceScore%)
                                </span>
                            }
                            else
                            {
                                <span class="badge bg-success ms-1">👤 Human Verified</span>
                            }

                            <div class="small text-muted">
                                @c.CreatedAtUtc.ToString("yyyy-MM-dd HH:mm") UTC
                                @if (isAdmin)
                                {
                                    <span class="ms-2 text-danger">| IP: @c.IpAddress</span>
                                }
                            </div>
                        </div>
                    </div>

                    <!-- ONLY ADMIN / SUPER ADMIN CAN HIDE OR DELETE -->
                    @if (isAdmin)
                    {
                        <div class="btn-group btn-group-sm">
                            <form asp-controller="Comments" asp-action="ToggleHide" asp-route-id="@c.Id" method="post">
                                @Html.AntiForgeryToken()
                                <button type="submit" class="btn btn-outline-warning">
                                    @(c.IsHiddenByAdmin ? "👁️ Unhide" : "🙈 Hide")
                                </button>
                            </form>
                            <form asp-controller="Comments" asp-action="AdminDelete" asp-route-id="@c.Id" method="post"
                                  onsubmit="return confirm('Permanently delete this comment?');">
                                @Html.AntiForgeryToken()
                                <button type="submit" class="btn btn-outline-danger">🗑️ Delete</button>
                            </form>
                        </div>
                    }
                </div>

                <p class="mt-2 mb-0">@c.CommentText</p>
            </div>
        }
    </div>
</div>

<script>
    let typingStart = null;
    function startTypingTimer() {
        if (!typingStart) typingStart = Date.now();
    }
    function recordTypingTime() {
        if (typingStart) {
            const seconds = (Date.now() - typingStart) / 1000;
            document.getElementById("typingDurationInput").value = seconds.toFixed(2);
        }@model IEnumerable<BibleCollege.Models.CampusPostComment>
@{
    int postId = ViewBag.PostOrLessonId;
    bool isAdmin = User.IsInRole("Admin") || User.IsInRole("SuperAdmin");
}

<div class="card shadow-sm mt-4">
    <div class="card-header bg-dark text-white">
        <h5 class="mb-0">💬 Verified Community Comments (Locked After Posting)</h5>
    </div>

    <div class="card-body">
        @if (User.Identity.IsAuthenticated)
        {
            <form asp-controller="Comments" asp-action="PostComment" method="post" onsubmit="recordTypingTime()">
                @Html.AntiForgeryToken()
                <input type="hidden" name="postOrLessonId" value="@postId" />
                <input type="hidden" id="typingDurationInput" name="typingDurationSeconds" value="5" />

                <div class="mb-2 small text-muted">
                    Posting as verified social identity: <strong>@User.Identity.Name</strong>
                    <span class="text-danger ms-2">(Note: Once posted, comments cannot be edited or deleted by users.)</span>
                </div>

                <textarea id="commentBox" name="commentText" rows="3" class="form-control mb-2"
                          placeholder="Write your comment here..." onfocus="startTypingTimer()" required></textarea>

                <button type="submit" class="btn btn-primary btn-sm">🔒 Post Locked Comment</button>
            </form>
        }
        else
        {
            <div class="alert alert-info">
                <strong>Sign in with your Social Media account to comment:</strong><br />
                <a href="/Identity/Account/ExternalLogin?provider=Google" class="btn btn-outline-danger btn-sm mt-2 me-2">Continue with Google</a>
                <a href="/Identity/Account/ExternalLogin?provider=Facebook" class="btn btn-outline-primary btn-sm mt-2">Continue with Facebook</a>
            </div>
        }

        <hr />

        <!-- Display Comments -->
        @foreach (var c in Model)
        {
            // Hide hidden comments from non-admins
            if (c.IsHiddenByAdmin && !isAdmin) { continue; }

            <div class="border rounded p-3 mb-3 @(c.IsHiddenByAdmin ? "bg-light opacity-75 border-danger" : "bg-white")">
                <div class="d-flex justify-content-between align-items-start">
                    <div class="d-flex align-items-center gap-2">
                        <img src="@c.SocialProfilePictureUrl" style="width:42px;height:42px;border-radius:50%;object-fit:cover;" />
                        <div>
                            <!-- Real Name from Social Media Background -->
                            <strong>@c.VerifiedRealName</strong>
                            <span class="badge bg-secondary ms-1">@c.IdentityProvider</span>

                            <!-- Country & City from IP Address -->
                            <span class="badge bg-info text-dark ms-1">🌍 @c.CityName, @c.CountryName (@c.CountryCode)</span>

                            <!-- AI vs Human Badge -->
                            @if (c.IsSuspectedAiOrBot)
                            {
                                <span class="badge bg-warning text-dark ms-1" title="@c.DetectionReason">
                                    🤖 AI / Bot Flagged (@c.AiConfidenceScore%)
                                </span>
                            }
                            else
                            {
                                <span class="badge bg-success ms-1">👤 Human Verified</span>
                            }

                            <div class="small text-muted">
                                @c.CreatedAtUtc.ToString("yyyy-MM-dd HH:mm") UTC
                                @if (isAdmin)
                                {
                                    <span class="ms-2 text-danger">| IP: @c.IpAddress</span>
                                }
                            </div>
                        </div>
                    </div>

                    <!-- ONLY ADMIN / SUPER ADMIN CAN HIDE OR DELETE -->
                    @if (isAdmin)
                    {
                        <div class="btn-group btn-group-sm">
                            <form asp-controller="Comments" asp-action="ToggleHide" asp-route-id="@c.Id" method="post">
                                @Html.AntiForgeryToken()
                                <button type="submit" class="btn btn-outline-warning">
                                    @(c.IsHiddenByAdmin ? "👁️ Unhide" : "🙈 Hide")
                                </button>
                            </form>
                            <form asp-controller="Comments" asp-action="AdminDelete" asp-route-id="@c.Id" method="post"
                                  onsubmit="return confirm('Permanently delete this comment?');">
                                @Html.AntiForgeryToken()
                                <button type="submit" class="btn btn-outline-danger">🗑️ Delete</button>
                            </form>
                        </div>
                    }
                </div>

                <p class="mt-2 mb-0">@c.CommentText</p>
            </div>
        }
    </div>
</div>

<script>
    let typingStart = null;
    function startTypingTimer() {
        if (!typingStart) typingStart = Date.now();
    }
    function recordTypingTime() {
        if (typingStart) {
            const seconds = (Date.now() - typingStart) / 1000;
            document.getElementById("typingDurationInput").value = seconds.toFixed(2);
        }
    }
</script>
using System;
using System.ComponentModel.DataAnnotations;

namespace BibleCollege.Security.Models
{
    public class DeviceSecurityLock
    {
        [Key]
        public int Id { get; set; }

        [Required, MaxLength(45)]
        public string IpAddress { get; set; }

        [Required, MaxLength(64)]
        public string DeviceFingerprint { get; set; } // SHA256(IP + UserAgent)

        [MaxLength(255)]
        public string UserAgent { get; set; }

        [MaxLength(120)]
        public string AttemptedUsername { get; set; }

        public int StrikeCount { get; set; } = 0;

        public bool ThirdStrikeAlarmSent { get; set; } = false;

        // True when device is rejected from the entire website after 3rd strike
        public bool IsRejectedFromWebsite { get; set; } = false;

        // True if Super Admin or General Admin explicitly permanently blacklists the device
        public bool IsPermanentlyBlacklistedByAdmin { get; set; } = false;

        [MaxLength(200)]
        public string AttackType { get; set; } // e.g., "Brute-Force Login", "Virus Upload", "SQL/XSS Hack"

        public DateTime LastAttemptUtc { get; set; } = DateTime.UtcNow;

        [MaxLength(120)]
        public string LastActionByAdmin { get; set; } // Tracks which Super Admin or General Admin reset/blocked it
    }
}
using System.Linq;
using System.Threading.Tasks;
using BibleCollege.Data;
using BibleCollege.Security.Middleware;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace BibleCollege.Controllers
{
    [Route("Account")]
    public class AccountController : Controller
    {
        private readonly SignInManager<IdentityUser> _signInManager;
        private readonly UserManager<IdentityUser> _userManager;
        private readonly ApplicationDbContext _db;

        public AccountController(
            SignInManager<IdentityUser> signInManager,
            UserManager<IdentityUser> userManager,
            ApplicationDbContext db)
        {
            _signInManager = signInManager;
            _userManager = userManager;
            _db = db;
        }

        [AllowAnonymous]
        [HttpGet("SignIn")]
        public IActionResult SignIn() => View();

        [AllowAnonymous]
        [HttpPost("SignIn")]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> SignIn(string usernameOrEmail, string password, bool rememberMe)
        {
            string ip = GetClientIp();
            string ua = Request.Headers["User-Agent"].ToString();
            string fp = IntrusionShieldMiddleware.ComputeFingerprint(ip, ua);

            // Allow sign-in by either Username or Email
            var user = await _userManager.FindByNameAsync(usernameOrEmail)
                       ?? await _userManager.FindByEmailAsync(usernameOrEmail);

            if (user != null)
            {
                var result = await _signInManager.PasswordSignInAsync(user, password, rememberMe, lockoutOnFailure: false);
                if (result.Succeeded)
                {
                    // Reset minor strikes on clean login (if not rejected)
                    var existing = _db.DeviceSecurityLocks.FirstOrDefault(d => d.IpAddress == ip || d.DeviceFingerprint == fp);
                    if (existing != null && !existing.IsRejectedFromWebsite && !existing.IsPermanentlyBlacklistedByAdmin)
                    {
                        existing.StrikeCount = 0;
                        await _db.SaveChangesAsync();
                    }

                    if (await _userManager.IsInRoleAsync(user, "SuperAdmin") || await _userManager.IsInRoleAsync(user, "GeneralAdmin"))
                        return RedirectToAction("Index", "AdminSecurityControl");

                    if (await _userManager.IsInRoleAsync(user, "Teacher"))
                        return RedirectToAction("TeacherDashboard", "ElearningPortal");

                    return RedirectToAction("StudentDashboard", "ElearningPortal");
                }
            }

            // Failed Sign-In -> Trigger 3-Strike Security Engine
            await IntrusionShieldMiddleware.RecordAttackStrikeAsync(
                HttpContext, _db, ip, ua, fp, usernameOrEmail, "Failed Sign-In Attempt");

            if (HttpContext.Response.HasStarted)
                return new EmptyResult(); // 3rd-Strike Alarm or 403 Rejection page already rendered

            ModelState.AddModelError("", "Invalid username/email or password.");
            return View();
        }

        private string GetClientIp()
        {
            if (Request.Headers.ContainsKey("X-Forwarded-For"))
                return Request.Headers["X-Forwarded-For"].FirstOrDefault()?.Split(',')[0].Trim() ?? "127.0.0.1";
            return HttpContext.Connection.RemoteIpAddress?.ToString() ?? "127.0.0.1";
        }
    }
}
using System;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using BibleCollege.Data;
using BibleCollege.Security.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;

namespace BibleCollege.Security.Middleware
{
    public class IntrusionShieldMiddleware
    {
        private readonly RequestDelegate _next;

        private static readonly Regex HackPattern = new Regex(
            @"(\b(union\s+select|drop\s+table|insert\s+into|delete\s+from|xp_cmdshell|exec\s*\()\b|<script\b|javascript:|onerror=|onload=|\.\./\.\./)",
            RegexOptions.IgnoreCase | RegexOptions.Compiled);

        private static readonly string[] DangerousExtensions = { ".exe", ".bat", ".cmd", ".sh", ".php", ".js", ".vbs", ".ps1", ".scr" };

        public IntrusionShieldMiddleware(RequestDelegate next)
        {
            _next = next;
        }

        public async Task InvokeAsync(HttpContext context, ApplicationDbContext db)
        {
            string ip = context.Request.Headers.ContainsKey("X-Forwarded-For")
                ? context.Request.Headers["X-Forwarded-For"].FirstOrDefault()?.Split(',')[0].Trim() ?? "127.0.0.1"
                : context.Connection.RemoteIpAddress?.ToString() ?? "127.0.0.1";

            string ua = context.Request.Headers["User-Agent"].ToString();
            string fp = ComputeFingerprint(ip, ua);

            // Always allow authenticated SuperAdmin & GeneralAdmin access to the Security Control Panel
            if (context.Request.Path.StartsWithSegments("/Admin/DeviceSecurity") &&
                (context.User.IsInRole("SuperAdmin") || context.User.IsInRole("GeneralAdmin")))
            {
                await _next(context);
                return;
            }

            var record = await db.DeviceSecurityLocks
                .FirstOrDefaultAsync(d => d.IpAddress == ip || d.DeviceFingerprint == fp);

            // 1. REJECT DEVICE IF LOCKED AFTER 3RD TRY OR BLOCKED BY ADMIN
            if (record != null && (record.IsRejectedFromWebsite || record.IsPermanentlyBlacklistedByAdmin))
            {
                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                context.Response.ContentType = "text/html; charset=utf-8";
                await context.Response.WriteAsync(RenderRejectedDeviceHtml(ip, record.AttackType, record.IsPermanentlyBlacklistedByAdmin));
                return;
            }

            // 2. DETECT HACKING / INJECTION ATTEMPTS IN URL OR QUERY
            string requestTarget = $"{context.Request.Path} {context.Request.QueryString}";
            if (HackPattern.IsMatch(requestTarget))
            {
                await RecordAttackStrikeAsync(context, db, ip, ua, fp, context.User?.Identity?.Name, "Hacking / Code Injection Attempt");
                return;
            }

            // 3. DETECT VIRUS / EXECUTABLE MALWARE IN FILE UPLOADS
            if (context.Request.HasFormContentType && context.Request.Form.Files.Count > 0)
            {
                foreach (var file in context.Request.Form.Files)
                {
                    string ext = Path.GetExtension(file.FileName).ToLowerInvariant();
                    if (DangerousExtensions.Contains(ext) || await ContainsVirusSignatureAsync(file))
                    {
                        await RecordAttackStrikeAsync(context, db, ip, ua, fp, context.User?.Identity?.Name, $"Virus / Malware Upload Blocked ({file.FileName})");
                        return;
                    }
                }
            }

            await _next(context);
        }

        public static async Task RecordAttackStrikeAsync(
            HttpContext context,
            ApplicationDbContext db,
            string ip,
            string ua,
            string fp,
            string username,
            string attackType)
        {
            var record = await db.DeviceSecurityLocks
                .FirstOrDefaultAsync(d => d.IpAddress == ip || d.DeviceFingerprint == fp);

            if (record == null)
            {
                record = new DeviceSecurityLock
                {
                    IpAddress = ip,
                    DeviceFingerprint = fp,
                    UserAgent = ua.Length > 250 ? ua.Substring(0, 250) : ua,
                    AttemptedUsername = username ?? "Guest",
                    StrikeCount = 1,
                    AttackType = attackType,
                    LastAttemptUtc = DateTime.UtcNow
                };
                db.DeviceSecurityLocks.Add(record);
            }
            else
            {
                record.StrikeCount += 1;
                record.AttackType = attackType;
                record.AttemptedUsername = username ?? record.AttemptedUsername;
                record.LastAttemptUtc = DateTime.UtcNow;
            }

            // 3RD TRY: SEND ALARM TO ATTACKER'S DEVICE
            if (record.StrikeCount == 3)
            {
                record.ThirdStrikeAlarmSent = true;
                await db.SaveChangesAsync();

                context.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                context.Response.ContentType = "text/html; charset=utf-8";
                await context.Response.WriteAsync(RenderThirdTryAlarmHtml(ip, attackType));
                return;
            }

            // AFTER 3RD TRY (4TH+ ATTEMPT): DETERMINE IP & REJECT DEVICE FROM WEBSITE
            if (record.StrikeCount >= 4)
            {
                record.IsRejectedFromWebsite = true;
                await db.SaveChangesAsync();

                context.Response.StatusCode = StatusCodes.Status403Forbidden;
                context.Response.ContentType = "text/html; charset=utf-8";
                await context.Response.WriteAsync(RenderRejectedDeviceHtml(ip, attackType, false));
                return;
            }

            await db.SaveChangesAsync();
        }

        private static async Task<bool> ContainsVirusSignatureAsync(IFormFile file)
        {
            using var ms = new MemoryStream();
            await file.CopyToAsync(ms);
            byte[] bytes = ms.ToArray();

            // Check Windows MZ executable header (4D 5A) or ELF Linux binary header (7F 45 4C 46)
            if (bytes.Length >= 2 && bytes[0] == 0x4D && bytes[1] == 0x5A) return true;
            if (bytes.Length >= 4 && bytes[0] == 0x7F && bytes[1] == 0x45 && bytes[2] == 0x4C && bytes[3] == 0x46) return true;

            // Check EICAR test virus string & embedded PHP/JS web shells
            string preview = Encoding.UTF8.GetString(bytes.Take(8192).ToArray());
            return preview.Contains("X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR") ||
                   preview.Contains("<?php", StringComparison.OrdinalIgnoreCase) ||
                   preview.Contains("<script", StringComparison.OrdinalIgnoreCase);
        }

        public static string ComputeFingerprint(string ip, string ua)
        {
            using var sha = SHA256.Create();
            return Convert.ToHexString(sha.ComputeHash(Encoding.UTF8.GetBytes($"{ip}|{ua}")));
        }

        private static string RenderThirdTryAlarmHtml(string ip, string reason) => $@"
<!DOCTYPE html>
<html>
<head><title>🚨 SECURITY ALARM — 3RD ATTEMPT DETECTED</title></head>
<body style='background:#1f0000;color:#fff;font-family:sans-serif;text-align:center;padding:50px;'>
  <div style='max-width:600px;margin:auto;border:3px solid #ff2e2e;padding:30px;border-radius:12px;background:#330000;'>
    <h1 style='color:#ff4d4d;'>🚨 SECURITY ALARM (3RD ATTEMPT)</h1>
    <p style='font-size:18px;'>Unauthorized activity or virus/hacking attempt detected from your device.</p>
    <p><strong>Captured IP Address:</strong> <span style='color:#ffd700;'>{ip}</span></p>
    <p><strong>Detected Threat:</strong> {reason}</p>
    <hr style='border-color:#ff4d4d;' />
    <p style='color:#ffcccc;font-weight:bold;'>
      FINAL WARNING: If you attempt one more unauthorized action, your IP address and device will be immediately rejected from this website until a Super Admin or General Admin resets your device.
    </p>
  </div>
  <script>
    try {{
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(640, ctx.currentTime);
      osc.connect(ctx.destination);
      osc.start();
      setTimeout(() => osc.stop(), 1000);
    }} catch (e) {{}}
  </script>
</body>
</html>";

        private static string RenderRejectedDeviceHtml(string ip, string reason, bool permanentAdminBan) => $@"
<!DOCTYPE html>
<html>
<head><title>⛔ ACCESS REJECTED — DEVICE BLOCKED</title></head>
<body style='background:#0b0b0b;color:#fff;font-family:sans-serif;text-align:center;padding:50px;'>
  <div style='max-width:600px;margin:auto;border:3px solid #dc3545;padding:30px;border-radius:12px;background:#1a1a1a;'>
    <h1 style='color:#dc3545;'>⛔ DEVICE REJECTED FROM WEBSITE</h1>
    <p style='font-size:17px;'>Your IP address (<strong>{ip}</strong>) has been blocked from accessing Issachar Bible College.</p>
    <p><strong>Security Log:</strong> {reason}</p>
    <p style='color:#cccccc;'>
      {(permanentAdminBan
        ? "This device has been permanently blocked by Administration."
        : "Your device cannot access any page on this website until the Super Admin or General Admin reviews and resets your device.")}
    </p>
  </div>
</body>
</html>";
    }
}
using System.Linq;
using System.Threading.Tasks;
using BibleCollege.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BibleCollege.Controllers
{
    [Authorize(Roles = "SuperAdmin,GeneralAdmin")]
    [Route("Admin/DeviceSecurity")]
    public class AdminSecurityControlController : Controller
    {
        private readonly ApplicationDbContext _db;

        public AdminSecurityControlController(ApplicationDbContext db)
        {
            _db = db;
        }

        [HttpGet("")]
        public async Task<IActionResult> Index()
        {
            var devices = await _db.DeviceSecurityLocks
                .OrderByDescending(d => d.IsRejectedFromWebsite || d.IsPermanentlyBlacklistedByAdmin)
                .ThenByDescending(d => d.LastAttemptUtc)
                .ToListAsync();

            return View(devices);
        }

        // RESET DEVICE: Clears strikes and allows the device to use the website again
        [HttpPost("ResetDevice/{id}")]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> ResetDevice(int id)
        {
            var device = await _db.DeviceSecurityLocks.FindAsync(id);
            if (device != null)
            {
                device.StrikeCount = 0;
                device.ThirdStrikeAlarmSent = false;
                device.IsRejectedFromWebsite = false;
                device.IsPermanentlyBlacklistedByAdmin = false;
                device.LastActionByAdmin = $"Reset by {User.Identity?.Name}";
                await _db.SaveChangesAsync();
            }
            return RedirectToAction(nameof(Index));
        }

        // BLOCK DEVICE: Explicitly blocks the device IP from the entire website
        [HttpPost("BlockDevice/{id}")]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> BlockDevice(int id)
        {
            var device = await _db.DeviceSecurityLocks.FindAsync(id);
            if (device != null)
            {
                device.IsRejectedFromWebsite = true;
                device.IsPermanentlyBlacklistedByAdmin = true;
                device.LastActionByAdmin = $"Blocked by {User.Identity?.Name}";
                await _db.SaveChangesAsync();
            }
            return RedirectToAction(nameof(Index));
        }
    }
}
using System.Linq;
using System.Threading.Tasks;
using BibleCollege.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace BibleCollege.Controllers
{
    [Authorize(Roles = "SuperAdmin,GeneralAdmin")]
    [Route("Admin/DeviceSecurity")]
    public class AdminSecurityControlController : Controller
    {
        private readonly ApplicationDbContext _db;

        public AdminSecurityControlController(ApplicationDbContext db)
        {
            _db = db;
        }

        [HttpGet("")]
        public async Task<IActionResult> Index()
        {
            var devices = await _db.DeviceSecurityLocks
                .OrderByDescending(d => d.IsRejectedFromWebsite || d.IsPermanentlyBlacklistedByAdmin)
                .ThenByDescending(d => d.LastAttemptUtc)
                .ToListAsync();

            return View(devices);
        }

        // RESET DEVICE: Clears strikes and allows the device to use the website again
        [HttpPost("ResetDevice/{id}")]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> ResetDevice(int id)
        {
            var device = await _db.DeviceSecurityLocks.FindAsync(id);
            if (device != null)
            {
                device.StrikeCount = 0;
                device.ThirdStrikeAlarmSent = false;
                device.IsRejectedFromWebsite = false;
                device.IsPermanentlyBlacklistedByAdmin = false;
                device.LastActionByAdmin = $"Reset by {User.Identity?.Name}";
                await _db.SaveChangesAsync();
            }
            return RedirectToAction(nameof(Index));
        }

        // BLOCK DEVICE: Explicitly blocks the device IP from the entire website
        [HttpPost("BlockDevice/{id}")]
        [ValidateAntiForgeryToken]
        public async Task<IActionResult> BlockDevice(int id)
        {
            var device = await _db.DeviceSecurityLocks.FindAsync(id);
            if (device != null)
            {
                device.IsRejectedFromWebsite = true;
                device.IsPermanentlyBlacklistedByAdmin = true;
                device.LastActionByAdmin = $"Blocked by {User.Identity?.Name}";
                await _db.SaveChangesAsync();
            }
            return RedirectToAction(nameof(Index));
        }
    }
}

    }
</script>

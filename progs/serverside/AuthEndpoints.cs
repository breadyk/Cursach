using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this WebApplication app, DBManager db)
    {
        AuthOptions ao = new();

        app.MapGet("/current_user", [Authorize](HttpContext context) =>
        {
            if (context.User.Identity == null)
                return Results.BadRequest("No username");
            return Results.Ok(context.User.Identity.Name);
        });

        app.MapPost("/login", async ([FromBody] Auth auth, HttpContext context) =>
        {
            bool result = await ao.LogIn(auth.login, auth.password, context, db);
            if (!result)
                return Results.Unauthorized();
            return Results.Ok();
        });

        app.MapPost("/signup", ([FromBody] Auth auth) =>
        {
            if (db.UserExists(auth.login))
                return Results.BadRequest(new { error = "Пользователь с таким логином уже существует" });

            if (db.AddUser(auth.login, auth.password))
                return Results.Ok("User " + auth.login + " registered successfully!");
            return Results.Problem("Failed to register user " + auth.login);
        });

        app.MapPost("/update_password", ([FromBody] Auth auth, HttpContext context) =>
        {
            return ao.UpdatePassword(auth.login, auth.password, auth.newPassword, context, db).Result;
        });

        app.MapGet("/get_user_logs", (string login) =>
        {
            var jsonResponse = db.GetUserLogs(login);
            if (jsonResponse == null)
                return Results.Problem("Unable to get user logs");
            return Results.Json(jsonResponse);
        });

        app.MapDelete("/delete_all_logs", () =>
        {
            db.EraseLogs();
            return Results.Ok();
        });

        app.MapPost("/logout", async (HttpContext context) =>
        {
            await context.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);
            return Results.Ok();
        });
    }
}

public class AuthOptions
{
    public async Task<bool> LogIn(string login, string password, HttpContext context, DBManager db)
    {
        if (!db.CheckUser(login, password))
            return false;

        var claims = new List<Claim> { new Claim(ClaimTypes.Name, login) };
        var claimsIdentity = new ClaimsIdentity(claims, "Cookies");

        await context.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(claimsIdentity));

        return true;
    }

    public async Task<IResult> UpdatePassword(string login, string password, string newPassword, HttpContext context, DBManager db)
    {
        if (db.UpdatePassword(login, password, newPassword))
        {
            var claims = new List<Claim> { new Claim(ClaimTypes.Name, login) };
            var claimsIdentity = new ClaimsIdentity(claims, "Cookies");

            await context.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme,
                new ClaimsPrincipal(claimsIdentity));

            return Results.Ok("Password updated successfully!");
        }
        return Results.BadRequest($"Failed to change password for {login}");
    }
}

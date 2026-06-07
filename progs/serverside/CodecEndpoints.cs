using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Text.RegularExpressions;

public static class CodecEndpoints
{
    private const int MAX_TEXT_LENGTH = 20000;

    public static void MapCodecEndpoints(this WebApplication app)
    {
        app.MapPost("/encode", [Authorize] ([FromBody] EncodeRequest request) =>
        {
            return EncodeHandler(request);
        });

        app.MapPost("/decode", [Authorize] ([FromBody] DecodeRequest request) =>
        {
            return DecodeHandler(request);
        });
    }

    private static IResult EncodeHandler(EncodeRequest request)
    {
        if (string.IsNullOrEmpty(request.Text))
            return Results.BadRequest(new { error = "Text cannot be empty." });

        request.Text = PreprocessText(request.Text);

        if (request.Text.Length > MAX_TEXT_LENGTH)
            return Results.BadRequest(new { error = $"Text exceeds maximum length of {MAX_TEXT_LENGTH} characters." });

        if (!ValidateText(request.Text))
            return Results.BadRequest(new { error = "Text contains invalid characters. Allowed: Latin, Cyrillic, digits, basic and special symbols." });

        string method = request.Method.ToLowerInvariant();
        if (method != "shannon" && method != "huffman")
            return Results.BadRequest(new { error = "Invalid method. Use 'shannon' or 'huffman'." });

        try
        {
            var result = Codec.Encode(request.Text, method, request.Hamming);
            return Results.Json(result);
        }
        catch (Exception ex)
        {
            return Results.Problem($"Encoding failed: {ex.Message}");
        }
    }

    private static IResult DecodeHandler(DecodeRequest request)
    {
        if (string.IsNullOrEmpty(request.EncodedText))
            return Results.BadRequest(new { error = "Encoded text cannot be empty." });

        if (request.PrefixCodes == null || request.PrefixCodes.Count == 0)
            return Results.BadRequest(new { error = "Prefix codes cannot be empty." });

        if (!Regex.IsMatch(request.EncodedText, "^[01]+$"))
            return Results.BadRequest(new { error = "Encoded text must be a binary string (only 0 and 1)." });

        try
        {
            string decoded = Codec.Decode(request.EncodedText, request.PrefixCodes, request.HammingApplied, request.HammingPad);
            return Results.Json(new DecodeResponse { DecodedText = decoded });
        }
        catch (Exception ex)
        {
            return Results.Problem($"Decoding failed: {ex.Message}");
        }
    }

    private static string PreprocessText(string text)
    {
        text = text.Replace("\r\n", " ").Replace("\n", " ").Replace("\r", " ");
        text = Regex.Replace(text, @"\p{P}", " ");
        return text;
    }

    private static bool ValidateText(string text)
    {
        foreach (char c in text)
        {
            if (char.IsControl(c) && c != '\n' && c != '\r')
                return false;
            if (char.IsSurrogate(c))
                return false;
        }
        return true;
    }
}

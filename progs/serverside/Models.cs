using System.Text.Json.Serialization;

struct Auth
{
    public string login { get; set; }
    public string password { get; set; }
    public string newPassword { get; set; }
}

public class EncodeRequest
{
    [JsonPropertyName("text")]
    public string Text { get; set; } = "";

    [JsonPropertyName("method")]
    public string Method { get; set; } = "";

    [JsonPropertyName("hamming")]
    public bool Hamming { get; set; }
}

public class EncodeResponse
{
    [JsonPropertyName("encodedText")]
    public string EncodedText { get; set; } = "";

    [JsonPropertyName("prefixCodes")]
    public Dictionary<string, string> PrefixCodes { get; set; } = new();

    [JsonPropertyName("hammingPad")]
    public int HammingPad { get; set; }

    [JsonPropertyName("stats")]
    public EncodingStats Stats { get; set; } = new();
}

public class DecodeRequest
{
    [JsonPropertyName("encodedText")]
    public string EncodedText { get; set; } = "";

    [JsonPropertyName("prefixCodes")]
    public Dictionary<string, string> PrefixCodes { get; set; } = new();

    [JsonPropertyName("hammingApplied")]
    public bool HammingApplied { get; set; }

    [JsonPropertyName("hammingPad")]
    public int HammingPad { get; set; }
}

public class DecodeResponse
{
    [JsonPropertyName("decodedText")]
    public string DecodedText { get; set; } = "";
}

public class EncodingStats
{
    [JsonPropertyName("entropy")]
    public double Entropy { get; set; }

    [JsonPropertyName("maxEntropy")]
    public double MaxEntropy { get; set; }

    [JsonPropertyName("avgCodeLength")]
    public double AvgCodeLength { get; set; }

    [JsonPropertyName("alphabetRedundancy")]
    public double AlphabetRedundancy { get; set; }

    [JsonPropertyName("codeRedundancy")]
    public double CodeRedundancy { get; set; }

    [JsonPropertyName("efficiency")]
    public double Efficiency { get; set; }

    [JsonPropertyName("compressionRatio")]
    public double CompressionRatio { get; set; }

    [JsonPropertyName("kraftInequality")]
    public double KraftInequality { get; set; }

    [JsonPropertyName("isPrefixCode")]
    public bool IsPrefixCode { get; set; }
}

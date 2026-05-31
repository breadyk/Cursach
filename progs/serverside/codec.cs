using System.Text;

public static class Codec
{
    private class Symbol
    {
        public char Char;
        public int Count;
        public double Prob;
    }

    private class Node
    {
        public char Char;
        public int Freq;
        public Node? Left;
        public Node? Right;
    }

    public static EncodeResponse Encode(string text, string method, bool useHamming)
    {
        var symbols = text
            .GroupBy(c => c)
            .Select(g => new Symbol { Char = g.Key, Count = g.Count() })
            .OrderByDescending(s => s.Count)
            .ToList();

        int total = symbols.Sum(s => s.Count);
        foreach (var s in symbols)
            s.Prob = (double)s.Count / total;

        Dictionary<char, string> codes;
        if (method == "shannon")
            codes = BuildShannonFanoCodes(symbols);
        else if (method == "huffman")
            codes = BuildHuffmanCodes(symbols);
        else
            throw new ArgumentException("Invalid method. Use 'shannon' or 'huffman'.");

        string binary = EncodeToBinary(text, codes);

        int hammingPad = 0;
        if (useHamming)
            (hammingPad, binary) = HammingEncode(binary);

        var stats = CalculateStats(symbols, codes);

        var prefixCodes = new Dictionary<string, string>();
        foreach (var kv in codes)
            prefixCodes[kv.Key.ToString()] = kv.Value;

        return new EncodeResponse
        {
            EncodedText = binary,
            PrefixCodes = prefixCodes,
            HammingPad = hammingPad,
            Stats = stats
        };
    }

    public static string Decode(string encodedText, Dictionary<string, string> prefixCodes, bool hammingApplied, int hammingPad)
    {
        var codes = new Dictionary<char, string>();
        foreach (var kv in prefixCodes)
        {
            if (kv.Key.Length > 0)
                codes[kv.Key[0]] = kv.Value;
        }

        string binary = encodedText;

        if (hammingApplied)
            binary = HammingDecode(binary, hammingPad);

        return DecodeFromBinary(binary, codes);
    }

    private static Dictionary<char, string> BuildShannonFanoCodes(List<Symbol> symbols)
    {
        Dictionary<char, string> codes = new();
        GenerateSF(symbols, codes, "");
        return codes;
    }

    private static void GenerateSF(List<Symbol> list, Dictionary<char, string> codes, string prefix)
    {
        if (list.Count == 1)
        {
            codes[list[0].Char] = string.IsNullOrEmpty(prefix) ? "0" : prefix;
            return;
        }

        int split = FindSplit(list);

        GenerateSF(list.Take(split).ToList(), codes, prefix + "0");
        GenerateSF(list.Skip(split).ToList(), codes, prefix + "1");
    }

    private static int FindSplit(List<Symbol> list)
    {
        int total = list.Sum(s => s.Count);
        int sum = 0;

        for (int i = 0; i < list.Count; i++)
        {
            sum += list[i].Count;
            if (sum >= total / 2)
                return i + 1;
        }

        return 1;
    }

    private static Dictionary<char, string> BuildHuffmanCodes(List<Symbol> symbols)
    {
        var nodes = symbols
            .Select(s => new Node { Char = s.Char, Freq = s.Count })
            .ToList();

        while (nodes.Count > 1)
        {
            nodes = nodes.OrderBy(n => n.Freq).ToList();

            Node left = nodes[0];
            Node right = nodes[1];

            Node parent = new Node
            {
                Freq = left.Freq + right.Freq,
                Left = left,
                Right = right
            };

            nodes.Remove(left);
            nodes.Remove(right);
            nodes.Add(parent);
        }

        Dictionary<char, string> codes = new();
        BuildCodes(nodes[0], "", codes);
        return codes;
    }

    private static void BuildCodes(Node node, string code, Dictionary<char, string> codes)
    {
        if (node.Left == null && node.Right == null)
        {
            codes[node.Char] = string.IsNullOrEmpty(code) ? "0" : code;
            return;
        }

        if (node.Left != null)
            BuildCodes(node.Left, code + "0", codes);
        if (node.Right != null)
            BuildCodes(node.Right, code + "1", codes);
    }

    private static string EncodeToBinary(string text, Dictionary<char, string> codes)
    {
        StringBuilder sb = new();
        foreach (char c in text)
            sb.Append(codes[c]);
        return sb.ToString();
    }

    private static string DecodeFromBinary(string binary, Dictionary<char, string> codes)
    {
        var decodeMap = new Dictionary<string, char>();
        foreach (var kv in codes)
            decodeMap[kv.Value] = kv.Key;

        StringBuilder result = new();
        StringBuilder buffer = new();

        foreach (char bit in binary)
        {
            buffer.Append(bit);
            if (decodeMap.TryGetValue(buffer.ToString(), out char ch))
            {
                result.Append(ch);
                buffer.Clear();
            }
        }

        return result.ToString();
    }

    private static (int pad, string result) HammingEncode(string binary)
    {
        int pad = (4 - binary.Length % 4) % 4;
        binary = binary.PadRight(binary.Length + pad, '0');

        StringBuilder result = new();
        for (int i = 0; i < binary.Length; i += 4)
        {
            int d1 = binary[i] - '0';
            int d2 = binary[i + 1] - '0';
            int d3 = binary[i + 2] - '0';
            int d4 = binary[i + 3] - '0';

            int p1 = d1 ^ d2 ^ d4;
            int p2 = d1 ^ d3 ^ d4;
            int p3 = d2 ^ d3 ^ d4;

            result.Append(p1).Append(p2).Append(d1).Append(p3).Append(d2).Append(d3).Append(d4);
        }

        return (pad, result.ToString());
    }

    private static string HammingDecode(string hamming, int pad)
    {
        StringBuilder result = new();
        for (int i = 0; i < hamming.Length; i += 7)
        {
            int p1 = hamming[i] - '0';
            int p2 = hamming[i + 1] - '0';
            int d1 = hamming[i + 2] - '0';
            int p3 = hamming[i + 3] - '0';
            int d2 = hamming[i + 4] - '0';
            int d3 = hamming[i + 5] - '0';
            int d4 = hamming[i + 6] - '0';

            int s1 = p1 ^ d1 ^ d2 ^ d4;
            int s2 = p2 ^ d1 ^ d3 ^ d4;
            int s3 = p3 ^ d2 ^ d3 ^ d4;

            int errorPos = s1 * 1 + s2 * 2 + s3 * 4;

            if (errorPos > 0)
            {
                switch (errorPos)
                {
                    case 1: p1 ^= 1; break;
                    case 2: p2 ^= 1; break;
                    case 3: d1 ^= 1; break;
                    case 4: p3 ^= 1; break;
                    case 5: d2 ^= 1; break;
                    case 6: d3 ^= 1; break;
                    case 7: d4 ^= 1; break;
                }
            }

            result.Append(d1).Append(d2).Append(d3).Append(d4);
        }

        string decoded = result.ToString();
        if (pad > 0)
            decoded = decoded.Substring(0, decoded.Length - pad);

        return decoded;
    }

    private static EncodingStats CalculateStats(List<Symbol> symbols, Dictionary<char, string> codes)
    {
        double entropy = 0;
        double avgLen = 0;
        double kraft = 0;

        foreach (var s in symbols)
        {
            entropy -= s.Prob * Math.Log(s.Prob, 2);

            int length = codes[s.Char].Length;
            avgLen += s.Prob * length;

            kraft += Math.Pow(2, -length);
        }

        int alphabetSize = symbols.Count;
        double hMax = Math.Log(alphabetSize, 2);

        double alphabetRedundancy = 1 - (entropy / hMax);
        double codeRedundancy = avgLen - entropy;
        double efficiency = entropy / avgLen;
        double compression = 8.0 / avgLen;

        return new EncodingStats
        {
            Entropy = Math.Round(entropy, 4),
            MaxEntropy = Math.Round(hMax, 4),
            AvgCodeLength = Math.Round(avgLen, 4),
            AlphabetRedundancy = Math.Round(alphabetRedundancy * 100, 2),
            CodeRedundancy = Math.Round(codeRedundancy, 4),
            Efficiency = Math.Round(efficiency * 100, 2),
            CompressionRatio = Math.Round(compression, 4),
            KraftInequality = Math.Round(kraft, 4),
            IsPrefixCode = kraft <= 1
        };
    }
}

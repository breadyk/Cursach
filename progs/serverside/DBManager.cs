using System.Security.Cryptography;
using System.Text;
using Microsoft.Data.Sqlite;

public class DBManager
{
    private SqliteConnection? connection = null;

    private string HashPassword(string password)
    {
        using (var algorithm = SHA256.Create())
        {
            var bytes_hash = algorithm.ComputeHash(Encoding.Unicode.GetBytes(password));
            return Encoding.Unicode.GetString(bytes_hash);
        }
    }

    public bool ConnectToDB(string path)
    {
        Console.WriteLine("Connecting to DB...");
        try
        {
            connection = new SqliteConnection("Data Source = " + path);
            connection.Open();

            if (connection.State != System.Data.ConnectionState.Open)
            {
                Console.WriteLine("Failed to connect");
                return false;
            }
        }
        catch (Exception exp)
        {
            Console.WriteLine(exp.Message);
            return false;
        }
        Console.WriteLine("Done!");
        return true;
    }

    public void Disconnect()
    {
        if (null == connection) return;
        Console.WriteLine("Disconnecting from DB...");
        if (connection.State != System.Data.ConnectionState.Open) return;
        connection.Close();
        Console.WriteLine("Disconnected.");
    }

    public bool AddLog(string login, string action)
    {
        string REQUEST = $"INSERT INTO logs (login, action) VALUES ('{login}', '{action}')";
        return validateResponse(REQUEST);
    }

    public bool EraseLogs()
    {
        return validateResponse("DELETE FROM logs");
    }

    public Dictionary<string, string> GetUserLogs(string login)
    {
        string REQUEST = $"SELECT ID, Action FROM logs WHERE Login = '{login}'";
        var logs2 = new Dictionary<string, string>();
        using (var command = new SqliteCommand(REQUEST, connection))
        {
            try
            {
                using (var reader = command.ExecuteReader())
                {
                    while (reader.Read())
                    {
                        int id = reader.GetInt32(0);
                        string action = reader.GetString(1);
                        logs2.Add($"{id}", action);
                    }
                }
            }
            catch (Exception exp)
            {
                Console.WriteLine(exp.Message);
            }
        }

        return logs2;
    }

    public bool UpdatePassword(string login, string password, string newPassword)
    {
        if (CheckUser(login, password))
        {
            string REQUEST = $"UPDATE users SET Password = '{HashPassword(newPassword)}' WHERE Login = '{login}'";
            return validateResponse(REQUEST);
        }
        return false;
    }

    public bool AddUser(string login, string password)
    {
        if (null == connection) return false;
        if (connection.State != System.Data.ConnectionState.Open) return false;

        string REQUEST = $"INSERT INTO users (Login, Password) VALUES ('{login}', '{HashPassword(password)}')";
        return validateResponse(REQUEST);
    }

    public bool UserExists(string login)
    {
        if (null == connection || connection.State != System.Data.ConnectionState.Open)
            return false;

        string REQUEST = $"SELECT Login FROM users WHERE Login='{login}'";
        using (var command = new SqliteCommand(REQUEST, connection))
        {
            try
            {
                using (var reader = command.ExecuteReader())
                {
                    return reader.HasRows;
                }
            }
            catch (Exception exp)
            {
                Console.WriteLine(exp.Message);
                return false;
            }
        }
    }

    public bool CheckUser(string login, string password)
    {
        if (null == connection) return false;

        if (connection.State != System.Data.ConnectionState.Open) return false;
        string REQUEST = $"SELECT Login, Password FROM users WHERE Login='{login}' AND Password = '{HashPassword(password)}'";
        var command = new SqliteCommand(REQUEST, connection);
        try
        {
            var reader = command.ExecuteReader();

            if (reader.HasRows) return true;
            else return false;
        }
        catch (Exception exp)
        {
            Console.WriteLine(exp.Message);
            return false;
        }
    }

    public bool validateResponse(string REQUEST)
    {
        var command = new SqliteCommand(REQUEST, connection);
        int result = 0;
        try
        {
            result = command.ExecuteNonQuery();
        }
        catch (Exception exp)
        {
            Console.WriteLine(exp.Message);
            return false;
        }

        if (1 == result) return true;
        else return false;
    }
}

require("dotenv").config();
const http = require("http");
const express = require("express");
const app = (module.exports.app = express());

const server = http.createServer(app);
const io = require("socket.io")(server, {
  cors: {
    origin: "*",
  },
});

const config = require("./config").config;
const sql = require("mssql");

app.use(express.static("public"));
app.set("view engine", "ejs");

const port = process.env.PORT;
const interval = process.env.INTERVAL;

let pool; // Pool koneksi database

// Buat koneksi pool saat aplikasi dimulai
sql
  .connect(config)
  .then((p) => {
    pool = p;
    console.log("Database connected successfully!");
  })
  .catch((err) => {
    console.error("Database connection failed:", err);
  });

app.get("/", function (req, res) {
  res.sendStatus(200);
});

app.get("/sparepart", function (req, res) {
  res.render("sparepart", {
    data: {
      type: "SPAREPART",
    },
  });
});
//CC
app.get("/jumlah-cc", async (req, res) => {
  console.log("Endpoint /jumlah-cc dipanggil");
  if (!pool) {
    console.error("Database connection not established yet.");
    return res.status(500).send("Database connection not established yet.");
  }

  try {
    const result = await pool.request().query(`SELECT COUNT(*) AS Jumlah_CC
        FROM [DB_SAMANTA].[dbo].[TM_SPARE_PARTS]
        WHERE CHR_COMPONENT = 'CC';
      `);

    console.log("Query berhasil dijalankan:", result.recordset[0]);
    res.json(result.recordset[0]);
  } catch (err) {
    console.error("Error executing query:", err);
    res.status(500).send("Error executing query.");
  }
});
//CD
app.get("/jumlah-cd", async (req, res) => {
  console.log("Endpoint /jumlah-cd dipanggil");
  if (!pool) {
    console.error("Database connection not established yet.");
    return res.status(500).send("Database connection not established yet.");
  }

  try {
    const result = await pool.request().query(`SELECT COUNT(*) AS Jumlah_CD
        FROM [DB_SAMANTA].[dbo].[TM_SPARE_PARTS]
        WHERE CHR_COMPONENT = 'CD';
      `);

    console.log("Query berhasil dijalankan:", result.recordset[0]);
    res.json(result.recordset[0]);
  } catch (err) {
    console.error("Error executing query:", err);
    res.status(500).send("Error executing query.");
  }
});
//HVD
app.get("/jumlah-hv", async (req, res) => {
  console.log("Endpoint /jumlah-hv dipanggil");
  if (!pool) {
    console.error("Database connection not established yet.");
    return res.status(500).send("Database connection not established yet.");
  }

  try {
    const result = await pool.request().query(`SELECT COUNT(*) AS Jumlah_HVD
        FROM [DB_SAMANTA].[dbo].[TM_SPARE_PARTS]
        WHERE CHR_COMPONENT = 'HVD';
      `);

    console.log("Query berhasil dijalankan:", result.recordset[0]);
    res.json(result.recordset[0]);
  } catch (err) {
    console.error("Error executing query:", err);
    res.status(500).send("Error executing query.");
  }
});
//IM
app.get("/jumlah-im", async (req, res) => {
  console.log("Endpoint /jumlah-im dipanggil");
  if (!pool) {
    console.error("Database connection not established yet.");
    return res.status(500).send("Database connection not established yet.");
  }

  try {
    const result = await pool.request().query(`SELECT COUNT(*) AS Jumlah_IM
        FROM [DB_SAMANTA].[dbo].[TM_SPARE_PARTS]
        WHERE CHR_COMPONENT = 'IM';
      `);

    console.log("Query berhasil dijalankan:", result.recordset[0]);
    res.json(result.recordset[0]);
  } catch (err) {
    console.error("Error executing query:", err);
    res.status(500).send("Error executing query.");
  }
});
// Endpoint untuk menghitung stok berdasarkan kategori
app.get("/stock-summary", async (req, res) => {
  console.log("Endpoint /stock-summary dipanggil");
  if (!pool) {
    console.error("Database connection not established yet.");
    return res.status(500).send("Database connection not established yet.");
  }

  try {
    const result = await pool.request().query(`
        SELECT 
            CHR_COMPONENT,
            SUM(CASE WHEN INT_QTY = 0 THEN 1 ELSE 0 END) AS ZeroStockCount,
            SUM(CASE WHEN INT_QTY < INT_QTY_MIN THEN 1 ELSE 0 END) AS MinusStockCount,
            SUM(CASE WHEN INT_QTY >= INT_QTY_MIN AND INT_QTY <= INT_QTY_MAX THEN 1 ELSE 0 END) AS NormalStockCount,
            SUM(CASE WHEN INT_QTY > INT_QTY_MAX THEN 1 ELSE 0 END) AS OverStockCount
        FROM 
            [DB_SAMANTA].[dbo].[TM_SPARE_PARTS] t2
        INNER JOIN 
            [DB_SAMANTA].[dbo].[TT_SPARE_PARTS_SLOC] t1 
            ON t1.CHR_PART_NO = t2.CHR_PART_NO
        WHERE 
            CHR_COMPONENT IN ('CC', 'CD', 'HVD', 'IM')
        GROUP BY 
            CHR_COMPONENT;
      `);

    console.log("Query berhasil dijalankan:", result.recordset);
    res.json(result.recordset); // Kirim hasil query ke client
  } catch (err) {
    console.error("Error executing query:", err);
    res.status(500).send("Error executing query.");
  }
});

app.get("/detail-all-:type", async (req, res) => {
  const { type } = req.params;
  const typeLower = type.toLowerCase();

  if (!["minus", "zero", "normal", "over"].includes(typeLower)) {
    return res.status(400).json({ error: "Invalid parameter" });
  }

  if (!pool) {
    return res.status(500).send("Database connection not established yet.");
  }

  try {
    // Panggil stored procedure untuk semua komponen
    const result = await pool.request().execute("DB_SAMANTA.dbo.get_sparepart");

    // Debugging
    console.log("Type received from URL:", type);
    console.log("Query Result:", result.recordset);

    // Filter hasil SP sesuai status stok
    const filtered = filterByType(result.recordset, typeLower);

    // Kirim data yang dibutuhkan saja ke frontend
    res.json(
      filtered.map((item) => ({
        part_number: item.CHR_PART_NO,
        part_name: item.CHR_SPARE_PART_NAME,
        min_qty: item.INT_QTY_MIN,
        max_qty: item.INT_QTY_MAX,
        qty: item.INT_QTY,
      }))
    );
  } catch (err) {
    console.error(`Error executing /detail-all-${type} query:`, err);
    res.status(500).send("Error executing detail query.");
  }
});

let originalData = []; // Data asli untuk filter

setInterval(async function () {
  if (!pool) {
    console.error("Database connection not established yet.");
    return;
  }

  try {
    const components = ["CC", "CD", "HVD", "IM"];
    const totals = {};

    // Loop untuk memanggil stored procedure untuk setiap komponen
    for (const component of components) {
      const result = await pool
        .request()
        .input("CHR_COMPONENT", sql.NVarChar, component) // Input parameter untuk stored procedure
        .execute("DB_SAMANTA.dbo.get_sparepart"); // Panggil stored procedure

      // Proses hasil query
      const totalData = result.recordset.reduce(
        (acc, row) => {
          acc.use += row.INT_QTY_USE || 0;
          acc.min += row.INT_QTY_MIN || 0;
          acc.max += row.INT_QTY_MAX || 0;
          acc.actual += row.INT_QTY || 0;

          // Tentukan status stok
          if (row.INT_QTY === 0) {
            acc.zeroStock += 1; // Stok = 0
          } else if (row.INT_QTY < row.INT_QTY_MIN) {
            acc.minusStock += 1; // Stok < Min
          } else if (
            row.INT_QTY >= row.INT_QTY_MIN &&
            row.INT_QTY <= row.INT_QTY_MAX
          ) {
            acc.normalStock += 1; // Stok dalam range Min-Max
          } else if (row.INT_QTY > row.INT_QTY_MAX) {
            acc.overStock += 1; // Stok > Max
          }

          return acc;
        },
        {
          use: 0,
          min: 0,
          max: 0,
          actual: 0,
          zeroStock: 0,
          minusStock: 0,
          normalStock: 0,
          overStock: 0,
        }
      );

      totals[component] = totalData;
    }

    // Kirim data total ke client
    io.emit("data_sparepart_totals", totals);
  } catch (err) {
    console.error("Error fetching sparepart data:", err);
  }
}, interval || 5000); // Tambahkan nilai default untuk interval

// Helper untuk filter hasil SP sesuai status stok
function filterByType(data, type) {
  switch (type) {
    case "minus":
      return data.filter((row) => row.Stock_Status === "Minus Stock");
    case "zero":
      return data.filter((row) => row.Stock_Status === "Zero Stock");
    case "normal":
      return data.filter((row) => row.Stock_Status === "Normal Stock");
    case "over":
      return data.filter((row) => row.Stock_Status === "Over Stock");
    default:
      return [];
  }
}

// Endpoint dinamis: /detail-cc-minus, /detail-cd-zero, dst (pakai SP)
app.get("/detail-:component-:type", async (req, res) => {
  const { component, type } = req.params;
  const componentMap = { cc: "CC", cd: "CD", hvd: "HVD", im: "IM" };
  const comp = componentMap[component.toLowerCase()];
  const typeLower = type.toLowerCase();

  if (!comp || !["minus", "zero", "normal", "over"].includes(typeLower)) {
    return res.status(400).json({ error: "Invalid parameter" });
  }

  if (!pool) {
    return res.status(500).send("Database connection not established yet.");
  }

  try {
    const result = await pool
      .request()
      .input("CHR_COMPONENT", sql.NVarChar, comp)
      .execute("DB_SAMANTA.dbo.get_sparepart");

    // Filter hasil SP sesuai status stok
    const filtered = filterByType(result.recordset, typeLower);

    // Kirim data yang dibutuhkan saja ke frontend
    res.json(
      filtered.map((item) => ({
        part_number: item.CHR_PART_NO,
        part_name: item.CHR_SPARE_PART_NAME,
        min_qty: item.INT_QTY_MIN,
        max_qty: item.INT_QTY_MAX,
        qty: item.INT_QTY,
      }))
    );
  } catch (err) {
    console.error("Error executing detail query (SP):", err);
    res.status(500).send("Error executing detail query.");
  }
});

// ...existing code...

io.on("connection", function (socket) {
  console.log("Client connected");

  // Tangani permintaan filter dari client
  socket.on("filterData", (partcode) => {
    if (typeof partcode !== "string") {
      console.error("Invalid partcode received:", partcode);
      return;
    }

    if (partcode) {
      // Filter data berdasarkan kode alat
      const filteredData = originalData.filter((item) =>
        item.CHR_PART_NO.toUpperCase().includes(partcode.toUpperCase())
      );
      socket.emit("data_sparepart_cc", filteredData);
    } else {
      // Kirim data lengkap jika tidak ada filter
      socket.emit("data_sparepart_cc", originalData);
    }
  });

  // Jika ada client yang terputus
  socket.on("disconnect", () => {
    console.log("Client disconnected");
  });
});

server.listen(port, function () {
  console.log("Server running on port:", port);
});

server.on("error", (err) => {
  console.error("Server error:", err);
});

sql.on("error", (err) => {
  console.error("SQL error:", err);
});

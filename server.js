const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

// ================= MIDDLEWARE =================
app.use(cors());
app.use(express.json());

// ================= DATABASE CONNECTION (POOL) =================
const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "", // Add your MySQL password if any
  database: "exam_system",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

console.log("Connected to MySQL (Pool)");

// ================= CREATE EXAM =================
app.post("/create-exam", (req, res) => {
  const { examName, subjects } = req.body;

  if (!examName || !subjects || subjects.length === 0) {
    return res.status(400).json({ message: "Invalid input data" });
  }

  const examQuery = "INSERT INTO exams (exam_name) VALUES (?)";

  db.query(examQuery, [examName], (err, result) => {
    if (err) {
      console.error("Error inserting exam:", err);
      return res.status(500).json({ error: err.message });
    }

    const examId = result.insertId;

    const subjectQuery =
      "INSERT INTO exam_subjects (exam_id, subject, marks) VALUES ?";

    const subjectValues = subjects.map((sub) => [
      examId,
      sub.subject,
      sub.marks,
    ]);

    db.query(subjectQuery, [subjectValues], (err) => {
      if (err) {
        console.error("Error inserting subjects:", err);
        return res.status(500).json({ error: err.message });
      }

      res.json({ message: "Exam created successfully!" });
    });
  });
});

// ================= GET ALL EXAMS =================
app.get("/get-exams", (req, res) => {
  const query = `
    SELECT 
      e.id AS exam_id,
      e.exam_name,
      s.subject,
      s.marks
    FROM exams e
    LEFT JOIN exam_subjects s
    ON e.id = s.exam_id
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error("Error fetching exams:", err);
      return res.status(500).json({ error: err.message });
    }

    const exams = {};

    results.forEach((row) => {
      if (!exams[row.exam_id]) {
        exams[row.exam_id] = {
          id: row.exam_id,
          examName: row.exam_name,
          subjects: [],
        };
      }

      if (row.subject) {
        exams[row.exam_id].subjects.push({
          subject: row.subject,
          marks: row.marks,
        });
      }
    });

    res.json(Object.values(exams));
  });
});

// ================= DELETE EXAM =================
app.delete("/delete-exam/:id", (req, res) => {
  const examId = req.params.id;

  db.query(
    "DELETE FROM exam_subjects WHERE exam_id = ?",
    [examId],
    (err) => {
      if (err) {
        console.error("Error deleting subjects:", err);
        return res.status(500).json({ error: err.message });
      }

      db.query("DELETE FROM exams WHERE id = ?", [examId], (err) => {
        if (err) {
          console.error("Error deleting exam:", err);
          return res.status(500).json({ error: err.message });
        }

        res.json({ message: "Exam deleted successfully!" });
      });
    }
  );
});

// ================= UPDATE EXAM =================
app.put("/update-exam/:id", (req, res) => {
  const examId = req.params.id;
  const { examName, subjects } = req.body;

  if (!examName || !subjects || subjects.length === 0) {
    return res.status(400).json({ message: "Invalid update data" });
  }

  db.query(
    "UPDATE exams SET exam_name = ? WHERE id = ?",
    [examName, examId],
    (err) => {
      if (err) {
        console.error("Error updating exam:", err);
        return res.status(500).json({ error: err.message });
      }

      db.query(
        "DELETE FROM exam_subjects WHERE exam_id = ?",
        [examId],
        (err) => {
          if (err) {
            console.error("Error deleting old subjects:", err);
            return res.status(500).json({ error: err.message });
          }

          const subjectQuery =
            "INSERT INTO exam_subjects (exam_id, subject, marks) VALUES ?";

          const subjectValues = subjects.map((sub) => [
            examId,
            sub.subject,
            sub.marks,
          ]);

          db.query(subjectQuery, [subjectValues], (err) => {
            if (err) {
              console.error("Error inserting updated subjects:", err);
              return res.status(500).json({ error: err.message });
            }

            res.json({ message: "Exam updated successfully!" });
          });
        }
      );
    }
  );
});

// ================= SERVER START =================
const PORT = 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

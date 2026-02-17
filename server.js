const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

// ================= DATABASE CONNECTION =================

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "", // your MySQL password
  database: "exam_system",
});

db.connect((err) => {
  if (err) {
    console.error("Database connection failed:", err);
  } else {
    console.log("Connected to MySQL");
  }
});

// ================= CREATE EXAM =================

app.post("/create-exam", (req, res) => {
  const { examName, subjects } = req.body;

  if (!examName || !subjects || subjects.length === 0) {
    return res.status(400).json({ message: "Invalid input data" });
  }

  const examQuery = "INSERT INTO exams (exam_name) VALUES (?)";

  db.query(examQuery, [examName], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ message: "Error creating exam" });
    }

    const examId = result.insertId;

    const subjectQuery =
      "INSERT INTO exam_subjects (exam_id, subject, marks) VALUES (?, ?, ?)";

    subjects.forEach((sub) => {
      db.query(subjectQuery, [examId, sub.subject, sub.marks], (err) => {
        if (err) console.error("Error inserting subject:", err);
      });
    });

    res.json({ message: "Exam created successfully!" });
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
      console.error(err);
      return res.status(500).json({ message: "Error fetching exams" });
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

  // First delete subjects
  db.query(
    "DELETE FROM exam_subjects WHERE exam_id = ?",
    [examId],
    (err) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Error deleting subjects" });
      }

      // Then delete exam
      db.query("DELETE FROM exams WHERE id = ?", [examId], (err) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ message: "Error deleting exam" });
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

  // Update exam name
  db.query(
    "UPDATE exams SET exam_name = ? WHERE id = ?",
    [examName, examId],
    (err) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "Error updating exam" });
      }

      // Delete old subjects
      db.query(
        "DELETE FROM exam_subjects WHERE exam_id = ?",
        [examId],
        (err) => {
          if (err) {
            console.error(err);
            return res.status(500).json({ message: "Error updating subjects" });
          }

          // Insert updated subjects
          const subjectQuery =
            "INSERT INTO exam_subjects (exam_id, subject, marks) VALUES (?, ?, ?)";

          subjects.forEach((sub) => {
            db.query(subjectQuery, [examId, sub.subject, sub.marks]);
          });

          res.json({ message: "Exam updated successfully!" });
        }
      );
    }
  );
});


// ================= SERVER START =================

app.listen(5000, () => {
  console.log("Server running on port 5000");
});


const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const OpenAI = require("openai");

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// OpenAI configuration
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    })
  : null;

// Middleware
app.use(cors());
app.use(express.json({ limit: "2mb" }));

// Store uploaded PDF in memory
let uploadedDocument = null;

// PDF upload configuration
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === "application/pdf" &&
      file.originalname.toLowerCase().endsWith(".pdf")
    ) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed."));
    }
  }
});

// --------------------------------
// 1. HEALTH CHECK
// --------------------------------

app.get("/", (req, res) => {
  res.send("AI Study Assistant Backend is running!");
});

// --------------------------------
// 2. PDF UPLOAD API
// --------------------------------

app.post("/upload", upload.single("pdf"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a PDF file."
      });
    }

    // Verify PDF signature
    if (req.file.buffer.toString("ascii", 0, 5) !== "%PDF-") {
      return res.status(400).json({
        success: false,
        message: "Invalid PDF file."
      });
    }

    // Extract PDF text
    const pdfData = await pdfParse(req.file.buffer);

    const extractedText = pdfData.text.trim();

    if (!extractedText) {
      return res.status(422).json({
        success: false,
        message: "No readable text found. Scanned PDFs require OCR."
      });
    }

    // Save extracted document
    uploadedDocument = {
      name: req.file.originalname,
      text: extractedText,
      pages: pdfData.numpages
    };

    console.log("PDF uploaded:", uploadedDocument.name);
    console.log("Pages:", uploadedDocument.pages);
    console.log("Characters:", extractedText.length);

    res.json({
      success: true,
      message: "PDF uploaded successfully!",
      fileName: uploadedDocument.name,
      pages: uploadedDocument.pages,
      characters: extractedText.length
    });

  } catch (error) {
    console.error("PDF upload error:", error.message);

    res.status(500).json({
      success: false,
      message: "Failed to process PDF."
    });
  }
});

// --------------------------------
// 3. AI QUESTION ANSWERING API
// --------------------------------

app.post("/ask", async (req, res) => {
  try {
    const question = req.body.question?.trim();

    if (!question) {
      return res.status(400).json({
        success: false,
        message: "Please enter a question."
      });
    }

    if (!uploadedDocument) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF first."
      });
    }

    if (!openai) {
      return res.status(500).json({
        success: false,
        message: "OpenAI API key is missing. Check your .env file."
      });
    }

    console.log("Question received:", question);

    // Limit document context
    const documentContext = uploadedDocument.text.slice(0, 40000);

    // Generate AI response
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",

      messages: [
        {
          role: "system",
          content: `
You are an AI Study Assistant.

Answer questions using the uploaded study material.

Instructions:
1. Give accurate and clear answers.
2. Explain technical concepts step by step.
3. Use headings and bullet points where appropriate.
4. Prioritize the uploaded PDF.
5. If the answer is not available in the PDF,
   clearly mention that.
6. Do not invent information.

UPLOADED STUDY MATERIAL:

${documentContext}
`
        },
        {
          role: "user",
          content: question
        }
      ]
    });

    const aiAnswer =
      completion.choices[0]?.message?.content ||
      "No answer generated.";

    console.log("AI response generated successfully.");

    res.json({
      success: true,
      answer: aiAnswer
    });

  } catch (error) {
    console.error("AI error:", error.message);

    res.status(500).json({
      success: false,
      message: "AI could not generate an answer.",
      error: error.message
    });
  }
});

// --------------------------------
// 4. ERROR HANDLING
// --------------------------------

app.use((err, req, res, next) => {
  console.error("Server error:", err.message);

  res.status(err instanceof multer.MulterError ? 400 : 500).json({
    success: false,
    message: err.message || "Internal server error."
  });
});

// --------------------------------
// 5. START SERVER
// --------------------------------

app.listen(PORT, () => {
  console.log("--------------------------------");
  console.log("AI STUDY ASSISTANT BACKEND");
  console.log("--------------------------------");
  console.log(`Server running on http://localhost:${PORT}`);
  console.log("PDF Upload API: POST /upload");
  console.log("AI Question API: POST /ask");
  console.log("--------------------------------");
});

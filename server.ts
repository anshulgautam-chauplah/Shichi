import express from "express";
import cors from "cors";
import path from "path";
import { createServer as createViteServer } from "vite";
import muhammara from "muhammara";
import fs from "fs";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: "50mb" }));
  app.use(express.raw({ type: "application/pdf", limit: "50mb" }));
  app.use(express.static(path.join(process.cwd(), "public")));

  // API Route for secure, corruption-free PDF download
  app.get("/api/download-pdf", (req, res) => {
    const filePath = path.join(process.cwd(), "public", "A_Message_For_her_protected.pdf");
    if (fs.existsSync(filePath)) {
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", 'attachment; filename="A_Message_For_her_protected.pdf"');
      res.sendFile(filePath);
    } else {
      res.status(404).json({ error: "PDF file not found in public directory" });
    }
  });

  // API Route for PDF Encryption
  app.post("/api/encrypt-pdf", async (req, res) => {
    try {
      const { pdfBase64, password } = req.body;
      if (!pdfBase64 || !password) {
        return res.status(400).json({ error: "Missing PDF or password" });
      }

      const inputBuffer = Buffer.from(pdfBase64, "base64");
      
      // Temporary files for processing
      const inputPath = path.join("/tmp", `input-${Date.now()}.pdf`);
      const outputPath = path.join("/tmp", `output-${Date.now()}.pdf`);
      
      fs.writeFileSync(inputPath, inputBuffer);

      try {
        // muhammara encryption
        // @ts-ignore - Fixing types for muhammara options
        muhammara.recrypt(inputPath, outputPath, {
          userPassword: password,
          ownerPassword: password,
          // Use numerical values or simpler structure if types are tricky
          // User permissions are often a number bitmask
          userPermissions: -3904 // This is dynamic usually, let's just omit for default full access with password
        });

        const outputBuffer = fs.readFileSync(outputPath);
        res.json({ encryptedBase64: outputBuffer.toString("base64") });
      } catch (encryptError) {
        console.error("Encryption error:", encryptError);
        res.status(500).json({ error: "Failed to encrypt PDF" });
      } finally {
        // Cleanup
        if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
        if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
      }
    } catch (error) {
      console.error("Server error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

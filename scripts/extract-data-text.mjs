import fs from "fs";
import path from "path";
import { PDFParse } from "pdf-parse";

const root = process.cwd();
const pdfPath = path.join(root, "data.pdf");
const outPath = path.join(root, "parsed-data.txt");

const parser = new PDFParse({ data: fs.readFileSync(pdfPath) });

try {
  const result = await parser.getText();
  const text = result.text ?? "";
  fs.writeFileSync(outPath, text, "utf8");
  console.log("Extracted parsed-data.txt from data.pdf");
  console.log("Chars:", text.length);
  console.log("Pages:", result.numpages ?? result.total ?? "unknown");
} finally {
  await parser.destroy();
}

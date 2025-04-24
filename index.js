// express-pdf-generator.js
const express = require('express');
const PDFDocument = require('pdfkit');
const { JSDOM } = require('jsdom');
const fs = require('fs');

const app = express();
const port = 3001;

// Middleware to parse JSON bodies
app.use(express.json());

// Function to convert HTML to PDF
async function htmlToPdf(html) {
  // Create a new PDF document
  const doc = new PDFDocument({
    margin: 20,
    size: 'A4'
  });
  
  try {
    // Use jsdom to parse HTML
    const dom = new JSDOM(html);
    const document = dom.window.document;
    
    // Get content from the parsed HTML
    const title = document.querySelector('title')?.textContent || 'Document';
    const content = document.querySelector('body')?.textContent || '';
    
    // Create a buffer to store the PDF
    const buffers = [];
    doc.on('data', buffers.push.bind(buffers));
    
    // Add content to the PDF
    doc.fontSize(24).text(title, { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(content, { align: 'left' });
    
    // Finalize the PDF
    doc.end();
    
    // Return a promise that resolves with the buffer
    return new Promise((resolve) => {
      doc.on('end', () => {
        resolve(Buffer.concat(buffers));
      });
    });
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw error;
  }
}

// POST endpoint to generate PDF from provided HTML
app.post('/generate-pdf', async (req, res) => {
  try {
    const { html } = req.body;

    if (!html) {
      return res.status(400).json({ error: 'HTML content is required' });
    }

    // Generate PDF using PDFKit and jsdom
    const buffer = await htmlToPdf(html);

    // Return the PDF as a response
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="document.pdf"',
      'Content-Length': buffer.length,
    });
    
    res.send(buffer);
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
});

// GET endpoint with static HTML for testing
app.get('/test-pdf', async (req, res) => {
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Test PDF</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        h1 { color: #2c3e50; }
        .content { margin-top: 20px; line-height: 1.6; }
      </style>
    </head>
    <body>
      <h1>Hello PDF World!</h1>
      <div class="content">
        <p>This is a sample PDF generated with HTML content.</p>
        <p>Current date: ${new Date().toLocaleDateString()}</p>
      </div>
    </body>
    </html>
  `;

  try {
    const buffer = await htmlToPdf(html);
    
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="test.pdf"',
      'Content-Length': buffer.length,
    });
    
    res.send(buffer);
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ error: 'Failed to generate sample PDF' });
  }
});

app.get('/', (req, res) => {
  res.send('Hello World');
});

// Start the server
app.listen(port, () => {
  console.log(`PDF generator server running at http://localhost:${port}`);
  console.log(`Test endpoint available at http://localhost:${port}/test-pdf`);
});
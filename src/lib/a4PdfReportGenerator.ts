import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export interface A4ReportOptions {
  companyName?: string;
  reportTitle: string;
  reportSubtitle?: string;
  filterPeriodText?: string;
  filterDetailsText?: string;
  bodyHtml: string;
  fileName: string;
}

/**
 * Helper to wait for all images in an iframe document to finish loading
 */
function waitForImages(doc: Document): Promise<void> {
  const imgs = Array.from(doc.querySelectorAll('img'));
  const promises = imgs.map((img) => {
    if (img.complete) return Promise.resolve();
    return new Promise<void>((resolve) => {
      img.onload = () => resolve();
      img.onerror = () => resolve();
    });
  });
  return Promise.all(promises).then(() => {});
}

/**
 * Generates a corporate-grade, multi-page A4 Portrait PDF report with professional print margins,
 * consistent header/footer on every page ("Halaman X dari Y"), and smart row-boundary page breaks.
 */
export async function generateA4PdfReport(options: A4ReportOptions): Promise<void> {
  const {
    companyName = 'BOS BEVERAGE CORPORATION',
    reportTitle,
    reportSubtitle = 'Sistem Operasi Ritel & Laporan Analitik UMKM',
    filterPeriodText = '',
    filterDetailsText = '',
    bodyHtml,
    fileName
  } = options;

  // Create temporary hidden iframe
  const iframe = document.createElement('iframe');
  iframe.style.position = 'absolute';
  iframe.style.top = '-9999px';
  iframe.style.left = '-9999px';
  iframe.style.width = '794px'; // Standard A4 pixel width at ~96 DPI
  iframe.style.height = '1123px';
  iframe.style.border = 'none';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document || iframe.contentDocument;
  if (!doc) {
    if (document.body.contains(iframe)) document.body.removeChild(iframe);
    throw new Error('Gagal mengoperasikan iframe PDF generator');
  }

  // Full HTML wrapper for standard A4 printable layout
  const fullHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${reportTitle}</title>
      <style>
        * {
          box-sizing: border-box;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        body {
          margin: 0;
          padding: 0;
          background: #ffffff;
          color: #0f172a;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          line-height: 1.45;
          width: 794px;
        }
        #pdf-container {
          width: 680px; /* 180mm printable area at ~96 DPI */
          margin: 0 auto;
          padding: 10px 0;
        }
        /* Table styles for corporate financial documents */
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
          font-size: 10px;
        }
        thead {
          display: table-header-group;
        }
        tr {
          page-break-inside: avoid;
          break-inside: avoid;
        }
        th {
          background-color: #f8fafc;
          color: #334155;
          font-weight: 800;
          text-transform: uppercase;
          font-size: 8.5px;
          letter-spacing: 0.5px;
          padding: 8px 10px;
          border-bottom: 2px solid #cbd5e1;
          border-top: 1px solid #e2e8f0;
        }
        td {
          padding: 8px 10px;
          border-bottom: 1px solid #e2e8f0;
          color: #1e293b;
        }
        .pdf-card {
          page-break-inside: avoid;
          break-inside: avoid;
        }
        .pdf-section {
          page-break-inside: avoid;
          break-inside: avoid;
        }
        .pdf-signature {
          page-break-inside: avoid;
          break-inside: avoid;
        }
        .font-mono {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
        }
      </style>
    </head>
    <body>
      <div id="pdf-container">
        
        <!-- Header Document Banner -->
        <div style="border-bottom: 2.5px solid #0f172a; padding-bottom: 16px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <h1 style="margin: 0; font-size: 18px; font-weight: 900; text-transform: uppercase; color: #0f172a; letter-spacing: -0.3px; line-height: 1.2;">
              ${companyName}
            </h1>
            <p style="margin: 4px 0 0; font-size: 9.5px; color: #475569; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">
              ${reportSubtitle}
            </p>
          </div>
          <div style="text-align: right;">
            <h2 style="margin: 0; font-size: 13px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px;">
              ${reportTitle}
            </h2>
            ${filterPeriodText ? `
              <p style="margin: 4px 0 0; font-size: 9px; font-weight: 700; color: #64748b; font-family: monospace;">
                ${filterPeriodText}
              </p>
            ` : ''}
          </div>
        </div>

        <!-- Filter Details info box if present -->
        ${filterDetailsText ? `
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; padding: 10px 14px; border-radius: 8px; margin-bottom: 20px; font-size: 9px; color: #334155; line-height: 1.4;">
            <strong style="color: #0f172a; font-weight: 800; text-transform: uppercase; font-size: 8px; display: block; margin-bottom: 2px; letter-spacing: 0.5px;">Kriteria Penyaringan (Active Filters):</strong>
            ${filterDetailsText}
          </div>
        ` : ''}

        <!-- Main Body Content -->
        <div id="pdf-body-content">
          ${bodyHtml}
        </div>

      </div>
    </body>
    </html>
  `;

  doc.open();
  doc.write(fullHtml);
  doc.close();

  try {
    await waitForImages(doc);

    const captureElement = doc.getElementById('pdf-container') || doc.body;

    // Capture HD canvas
    const canvas = await html2canvas(captureElement, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
    });

    // Dimensions for A4 portrait PDF in mm
    const pdfWidthMm = 210;
    const pdfHeightMm = 297;

    // Margins
    const marginLeftMm = 15;
    const marginRightMm = 15;
    const marginTopMm = 22; // Content top margin (below header line)
    const marginBottomMm = 20; // Content bottom margin (above footer line)

    const printableWidthMm = pdfWidthMm - marginLeftMm - marginRightMm; // 180mm
    const printableHeightMm = pdfHeightMm - marginTopMm - marginBottomMm; // 255mm

    // Scale conversion: canvas px -> mm
    const pxPerMm = canvas.width / printableWidthMm;
    const printableHeightPx = printableHeightMm * pxPerMm;

    // Find all breakable element boundaries (table rows, cards, signatures, sections)
    const elements = Array.from(captureElement.querySelectorAll('tr, .pdf-card, .pdf-section, .pdf-signature, h3, h4'));
    const containerTop = captureElement.getBoundingClientRect().top;

    const breakpoints = elements.map((el) => {
      const rect = el.getBoundingClientRect();
      const top = rect.top - containerTop;
      const bottom = rect.bottom - containerTop;
      return {
        topPx: top * 2, // multiplied by scale=2
        bottomPx: bottom * 2,
        heightPx: rect.height * 2
      };
    });

    // Calculate smart page breaks so elements are not split horizontally
    const totalCanvasHeight = canvas.height;
    let currentY = 0;
    const pageSlices: { startY: number; endY: number }[] = [];

    while (currentY < totalCanvasHeight) {
      let targetEndY = currentY + printableHeightPx;

      if (targetEndY >= totalCanvasHeight) {
        pageSlices.push({ startY: currentY, endY: totalCanvasHeight });
        break;
      }

      // Check if any element spans across targetEndY
      let bestBreakY = targetEndY;
      for (const bp of breakpoints) {
        if (bp.topPx > currentY && bp.topPx < targetEndY && bp.bottomPx > targetEndY) {
          // Break right above this element
          bestBreakY = Math.min(bestBreakY, bp.topPx);
        }
      }

      // Fallback if an element is taller than a page or no breakpoint found
      if (bestBreakY <= currentY) {
        bestBreakY = targetEndY;
      }

      pageSlices.push({ startY: currentY, endY: bestBreakY });
      currentY = bestBreakY;
    }

    const totalPages = pageSlices.length;

    // Initialize jsPDF
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    for (let i = 0; i < totalPages; i++) {
      if (i > 0) {
        pdf.addPage('a4', 'portrait');
      }

      const sliceStartY = pageSlices[i].startY;
      const sliceEndY = pageSlices[i].endY;
      const sliceHeightPx = sliceEndY - sliceStartY;
      const sliceHeightMm = sliceHeightPx / pxPerMm;

      // Crop slice onto sub-canvas
      const sliceCanvas = document.createElement('canvas');
      sliceCanvas.width = canvas.width;
      sliceCanvas.height = sliceHeightPx;
      const sliceCtx = sliceCanvas.getContext('2d');

      if (sliceCtx) {
        sliceCtx.fillStyle = '#ffffff';
        sliceCtx.fillRect(0, 0, sliceCanvas.width, sliceHeightPx);
        sliceCtx.drawImage(
          canvas,
          0,
          sliceStartY,
          canvas.width,
          sliceHeightPx,
          0,
          0,
          canvas.width,
          sliceHeightPx
        );
      }

      const sliceImgData = sliceCanvas.toDataURL('image/png');

      // Place content image inside printable area
      pdf.addImage(
        sliceImgData,
        'PNG',
        marginLeftMm,
        marginTopMm,
        printableWidthMm,
        sliceHeightMm
      );

      // --- RUNNING HEADER ON EVERY PAGE ---
      pdf.setDrawColor(203, 213, 225); // #cbd5e1 line
      pdf.setLineWidth(0.3);
      pdf.line(15, 18, 195, 18);

      pdf.setFontSize(8);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42); // #0f172a
      pdf.text(companyName.toUpperCase(), 15, 13);

      pdf.setFontSize(7);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(71, 85, 105); // #475569
      pdf.text(reportTitle.toUpperCase(), 15, 16.5);

      if (filterPeriodText) {
        pdf.text(filterPeriodText, 195, 16.5, { align: 'right' });
      }

      // --- RUNNING FOOTER ON EVERY PAGE ---
      pdf.line(15, 280, 195, 280);

      pdf.setFontSize(7);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 116, 139); // #64748b
      pdf.text('Dokumen Resmi • BOS MSME Operating System & Financial Intelligence', 15, 285);

      pdf.setFontSize(7);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      pdf.text(`Halaman ${i + 1} dari ${totalPages}`, 195, 285, { align: 'right' });
    }

    pdf.save(fileName);
  } finally {
    if (document.body.contains(iframe)) {
      document.body.removeChild(iframe);
    }
  }
}

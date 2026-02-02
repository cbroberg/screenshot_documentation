import { jsPDF } from 'jspdf';
import JSZip from 'jszip';

interface Screenshot {
  id: string;
  file?: File;
  fileName: string;
  preview: string;
  note: string;
}

export async function exportToPDF(screenshots: Screenshot[]) {
  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - 2 * margin;
  
  let isFirstPage = true;

  for (const screenshot of screenshots) {
    if (!isFirstPage) {
      pdf.addPage();
    }
    isFirstPage = false;

    let yPosition = margin;

    // Add title
    pdf.setFontSize(16);
    pdf.text(screenshot.fileName, margin, yPosition);
    yPosition += 10;

    // Add image
    try {
      const imgWidth = 80;
      const imgHeight = imgWidth * (19.5 / 9); // iPhone aspect ratio
      
      pdf.addImage(
        screenshot.preview,
        'PNG',
        margin,
        yPosition,
        imgWidth,
        imgHeight
      );
      yPosition += imgHeight + 10;
    } catch (error) {
      console.error('Error adding image to PDF:', error);
    }

    // Add note
    if (screenshot.note) {
      pdf.setFontSize(12);
      pdf.text('Noter:', margin, yPosition);
      yPosition += 7;
      
      pdf.setFontSize(10);
      const lines = pdf.splitTextToSize(screenshot.note, contentWidth);
      
      for (const line of lines) {
        if (yPosition > pageHeight - margin) {
          pdf.addPage();
          yPosition = margin;
        }
        pdf.text(line, margin, yPosition);
        yPosition += 5;
      }
    }
  }

  pdf.save('screenshot-dokumentation.pdf');
}

export async function exportToZip(screenshots: Screenshot[], imagePath: string) {
  const zip = new JSZip();
  
  // Ensure imagePath ends with /
  let cleanPath = imagePath.trim();
  if (cleanPath && !cleanPath.endsWith('/')) {
    cleanPath += '/';
  }
  
  // Create markdown content
  let markdownContent = '# Screenshot Dokumentation\n\n';
  markdownContent += `*Genereret: ${new Date().toLocaleDateString('da-DK')}*\n\n`;
  markdownContent += '---\n\n';

  // Add images folder
  const imagesFolder = zip.folder('images');
  
  for (let i = 0; i < screenshots.length; i++) {
    const screenshot = screenshots[i];
    const fileName = `screenshot-${i + 1}.png`;
    
    // Add to markdown
    markdownContent += `## Screenshot ${i + 1}\n\n`;
    markdownContent += `![${screenshot.fileName}](${cleanPath}${fileName})\n\n`;
    
    if (screenshot.note) {
      markdownContent += `**Noter:**\n\n${screenshot.note}\n\n`;
    }
    
    markdownContent += '---\n\n';
    
    // Add image to zip
    const response = await fetch(screenshot.preview);
    const blob = await response.blob();
    imagesFolder?.file(fileName, blob);
  }
  
  // Add markdown file
  zip.file('dokumentation.md', markdownContent);
  
  // Generate and download
  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'screenshot-dokumentation.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportToMarkdown(screenshots: Screenshot[], imagePath: string, imageWidth: number = 400) {
  // Filter to only include screenshots with actual notes
  const screenshotsWithNotes = screenshots.filter(s => s.note && s.note.trim() !== '');

  if (screenshotsWithNotes.length === 0) {
    alert('Ingen screenshots med udfyldte noter at eksportere.');
    return;
  }

  // Ensure imagePath ends with /
  let cleanPath = imagePath.trim();
  if (cleanPath && !cleanPath.endsWith('/')) {
    cleanPath += '/';
  }

  // Create markdown content
  let markdownContent = '# Screenshot Dokumentation\n\n';
  markdownContent += `*Genereret: ${new Date().toLocaleDateString('da-DK')}*\n\n`;
  markdownContent += '---\n\n';

  for (let i = 0; i < screenshotsWithNotes.length; i++) {
    const screenshot = screenshotsWithNotes[i];

    // Add to markdown with table format (image left, notes right)
    markdownContent += `## Screenshot ${i + 1}\n\n`;
    markdownContent += '| Billede | Noter |\n';
    markdownContent += '|---------|-------|\n';
    markdownContent += `| <img src="${cleanPath}${screenshot.fileName}" alt="${screenshot.fileName}" width="${imageWidth}" style="vertical-align: top;"> | <div style="vertical-align: top;">${screenshot.note}</div> |\n\n`;
    markdownContent += '---\n\n';
  }

  // Download markdown file
  const blob = new Blob([markdownContent], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'dokumentation.md';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
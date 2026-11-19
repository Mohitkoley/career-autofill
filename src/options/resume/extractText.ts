import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

const MAX_FILE_BYTES = 20 * 1024 * 1024;

function extensionOf(name: string): string {
  const match = /\.([a-z0-9]+)$/i.exec(name);
  return match ? match[1].toLowerCase() : '';
}

function ensureText(text: string, type: string): string {
  const clean = text.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').trim();
  if (clean.length < 20) {
    throw new Error(
      `We could not read enough text from this ${type}. If it is a scanned image, upload a text-based PDF, DOCX, or TXT file.`,
    );
  }
  return clean;
}

async function extractPdf(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
  const data = new Uint8Array(await file.arrayBuffer());
  const document = await pdfjs.getDocument({
    data,
    useSystemFonts: true,
  }).promise;

  const pages: string[] = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    const lines: Array<{ y: number; parts: Array<{ x: number; text: string }> }> = [];

    for (const raw of content.items) {
      if (!('str' in raw)) continue;
      const item = raw as { str: string; transform: number[] };
      if (!item.str.trim()) continue;
      const x = item.transform[4] ?? 0;
      const y = item.transform[5] ?? 0;
      let line = lines.find((entry) => Math.abs(entry.y - y) < 3);
      if (!line) {
        line = { y, parts: [] };
        lines.push(line);
      }
      line.parts.push({ x, text: item.str });
    }

    const pageText = lines
      .sort((left, right) => right.y - left.y)
      .map((line) =>
        line.parts
          .sort((left, right) => left.x - right.x)
          .map((part) => part.text)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim(),
      )
      .filter(Boolean)
      .join('\n');
    if (pageText) pages.push(pageText);
  }

  return ensureText(pages.join('\n\n'), 'PDF');
}

function docxParagraphText(paragraph: Element, namespace: string): string {
  let result = '';
  const walk = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      if (node.parentNode instanceof Element && node.parentNode.namespaceURI === namespace) {
        result += node.nodeValue ?? '';
      }
      return;
    }
    if (!(node instanceof Element)) return;
    if (node.namespaceURI === namespace && node.localName === 't') {
      result += node.textContent ?? '';
      return;
    }
    if (node.namespaceURI === namespace && (node.localName === 'tab' || node.localName === 'br')) {
      result += node.localName === 'tab' ? ' ' : '\n';
      return;
    }
    for (const child of Array.from(node.childNodes)) walk(child);
  };
  walk(paragraph);
  return result.replace(/\s+/g, ' ').trim();
}

async function extractDocx(file: File): Promise<string> {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const documentFile = zip.file('word/document.xml');
  if (!documentFile) {
    throw new Error('This file does not contain a readable Word document. Save it as DOCX or PDF and try again.');
  }

  const xml = await documentFile.async('string');
  const parser = new DOMParser();
  const parsed = parser.parseFromString(xml, 'application/xml');
  if (parsed.getElementsByTagName('parsererror').length > 0) {
    throw new Error('This Word document could not be read. Save it as a fresh DOCX or PDF and try again.');
  }

  const namespace = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const paragraphs = Array.from(parsed.getElementsByTagNameNS(namespace, 'p'));
  const lines = paragraphs
    .map((paragraph) => docxParagraphText(paragraph, namespace))
    .filter(Boolean);
  return ensureText(lines.join('\n'), 'DOCX');
}

export async function extractResumeText(file: File): Promise<string> {
  if (file.size === 0) throw new Error('That file is empty.');
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('That file is larger than 20 MB. Upload a smaller PDF, DOCX, or TXT file.');
  }

  const extension = extensionOf(file.name);
  if (extension === 'pdf' || file.type === 'application/pdf') {
    return extractPdf(file);
  }
  if (
    extension === 'docx' ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return extractDocx(file);
  }
  if (extension === 'doc' || file.type === 'application/msword') {
    throw new Error(
      'Legacy .doc files cannot be read in the browser. Save the document as PDF or DOCX and upload it again.',
    );
  }
  if (extension === 'txt' || extension === 'md' || file.type.startsWith('text/')) {
    return ensureText(await file.text(), 'text file');
  }
  throw new Error('Unsupported file type. Upload a PDF, DOCX, or TXT résumé.');
}

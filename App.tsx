
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { generatePdf } from './services/pdfGenerator';
import { Spinner } from './components/Spinner';
import { FileIcon, SettingsIcon, EyeIcon, DownloadIcon, MagicIcon, PaletteIcon, TypefaceIcon, PhoneIcon, EmailIcon, WebsiteIcon, PageA4Icon, PageA5Icon, BorderIcon, ChevronDownIcon, ItalicIcon, SparklesIcon, UploadIcon, PdfIcon, PngIcon, JpegIcon, HtmlIcon, TxtIcon, DocxIcon, SvgIcon, CsvIcon, XlsxIcon, MdIcon, PdfaIcon } from './components/Icons';
import { GoogleGenAI, Type } from "@google/genai";

declare const html2canvas: any;
declare const domToSvg: any;
declare const XLSX: any;

export interface HeaderData {
  companyName: string;
  slogan?: string;
  addressLine?: string;
  phone?: string;
  email?: string;
  website?: string;
  date?: string;
  referenceNumber?: string;
  attachmentInfo?: string;
}

export type DesignTemplate = 'metropolis' | 'classic' | 'cascade' | 'folio' | 'official';
export type DocumentFont = 'Vazirmatn' | 'Sahel' | 'Estedad' | 'Tanha' | 'Lalezar' | 'Lato' | 'Lora' | 'Roboto' | 'Montserrat' | 'Arial' | 'Times New Roman' | 'IRANSans';
export type PageSize = 'a4' | 'a5';
export type DocumentLanguage = 'fa' | 'en';

export interface PageMargins {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface FontStyle {
  fontFamily: DocumentFont;
  fontWeight: number;
  fontSize: number;
  isItalic: boolean;
}

export interface TypographyStyles {
  title: FontStyle;
  body: FontStyle;
  bodyHeading: FontStyle;
  headerCompany: FontStyle;
  headerMeta: FontStyle;
  signature: FontStyle;
  footer: FontStyle;
}

interface AiAnalysisResult {
  tone: string;
  suggestions: string[];
  improvedText: string;
}

const isRtlChar = (char: string) => /[\u0590-\u05FF\u0600-\u06FF]/.test(char);
const isLtrChar = (char: string) => /[a-zA-Z]/.test(char);

const getTextDirection = (text: string): 'rtl' | 'ltr' => {
    if (typeof text !== 'string') return 'rtl';
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (isRtlChar(char)) return 'rtl';
        if (isLtrChar(char)) return 'ltr';
    }
    return 'rtl'; // Default for neutral or empty
};

const faHeaderSample = 'شرکت پیشرو صنعت | Pishro Sanat Co. | تهران، خیابان آزادی، پلاک ۱۲۳ | info@example.com | +98 21 88776655\nتاریخ: ۱۴۰۳/۰۵/۱۵\nشماره: PSC-2024-0806\nپیوست: ندارد';
const enHeaderSample = 'Pishro Sanat Co. | Innovative Industry Solutions | 123 Azadi St., Tehran, Iran | info@example.com | +98 21 88776655\nDate: 2024/08/06\nReference Number: PSC-2024-0806\nAttachment: None';


const App: React.FC = () => {
  const [text, setText] = useState<string>(`گواهی اشتغال به کار

به نام خدا

This is an English paragraph to demonstrate LTR text alignment. It should be aligned to the left.
- This is an English list item.
- Another LTR list item.
- List item with a reference code: Ref-ABC-XYZ

بدینوسیله گواهی می‌شود که آقای/خانم نمونه، کارمند این شرکت بوده و در سمت خود به خوبی انجام وظیفه نموده‌اند.

اطلاعات فردی
- نام و نام خانوادگی: شخص نمونه
- نام پدر: نام نمونه
- شماره ملی: ۱۲۳۴۵۶۷۸۹۰
- سمت: کارشناس ارشد نرم‌افزار
- مدت اشتغال: از ۱۴۰۱ تا کنون

مسئولیت‌ها و وظایف
ایشان طی مدت همکاری مسئولیت‌های متعددی بر عهده داشته‌اند که مهم‌ترین آن‌ها عبارت‌اند از:
- توسعه و نگهداری سیستم‌های نرم‌افزاری شرکت
- همکاری با تیم‌های دیگر برای ارائه راهکارهای نوآورانه
- رعایت کامل استانداردهای کدنویسی و اصول حرفه‌ای
- ارائه گزارش‌های دوره‌ای به مدیریت فنی

An English sentence mid-document. Email: contact@example.com

تاییدیه
ایشان فردی متخصص، متعهد و خلاق بوده و همکاری با ایشان تجربه‌ای مثبت برای تیم ما بوده است. این گواهی بنا به درخواست نامبرده جهت ارائه به مراجع ذی‌ربط صادر می‌گردد.

با احترام
مدیریت شرکت پیشرو صنعت
CEO, Pishro Sanat Co.`);
  const [fileName, setFileName] = useState<string>('سند-نمونه-شرکت-پیشرو');
  const [structuredHeader, setStructuredHeader] = useState<HeaderData | null>(null);
  const [aiHeaderInput, setAiHeaderInput] = useState<string>(faHeaderSample);
  
  // Settings State
  const [template, setTemplate] = useState<DesignTemplate>('official');
  const [accentColor, setAccentColor] = useState<string>('#4338ca');
  const [logo, setLogo] = useState<string | null>(null);
  const [lineHeight, setLineHeight] = useState<number>(1.6);
  const [margins, setMargins] = useState<PageMargins>({ top: 22, bottom: 18, left: 18, right: 18 });
  const [pageSize, setPageSize] = useState<PageSize>('a4');
  const [pageBorder, setPageBorder] = useState<boolean>(false);
  const [footerText, setFooterText] = useState<string>('شماره ثبت: ۱۲۳-۴۵۶ | شناسه ملی: ۹۸۷-۶۵۴ | آدرس دفتر مرکزی: تهران، ایران | Central Office: Tehran, Iran');
  const [embedFonts, setEmbedFonts] = useState<boolean>(true);
  const [documentLanguage, setDocumentLanguage] = useState<DocumentLanguage>('fa');


  const [typography, setTypography] = useState<TypographyStyles>({
    title: { fontFamily: 'Estedad', fontWeight: 700, fontSize: 14, isItalic: false },
    body: { fontFamily: 'Vazirmatn', fontWeight: 400, fontSize: 11, isItalic: false },
    bodyHeading: { fontFamily: 'Vazirmatn', fontWeight: 700, fontSize: 12, isItalic: false },
    headerCompany: { fontFamily: 'Estedad', fontWeight: 700, fontSize: 18, isItalic: false },
    headerMeta: { fontFamily: 'Vazirmatn', fontWeight: 400, fontSize: 9, isItalic: false },
    signature: { fontFamily: 'Vazirmatn', fontWeight: 600, fontSize: 11, isItalic: false },
    footer: { fontFamily: 'Vazirmatn', fontWeight: 400, fontSize: 8, isItalic: false },
  });

  const [isGeneratingHeader, setIsGeneratingHeader] = useState<boolean>(false);
  const [exportingFormat, setExportingFormat] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<AiAnalysisResult | null>(null);
  const [openSections, setOpenSections] = useState<string[]>(['تنظیمات کلی سند', 'سربرگ و پاصفحه', 'تایپوگرافی و فونت‌ها']);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);


  const previewRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    document.documentElement.style.setProperty('--accent-color', accentColor);
    if (!structuredHeader) {
      handleGenerateHeader();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accentColor]);

   useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLanguageChange = (lang: DocumentLanguage) => {
    setDocumentLanguage(lang);
    setAiHeaderInput(lang === 'fa' ? faHeaderSample : enHeaderSample);
  };

  const handleGenerateHeader = async () => {
    if (!aiHeaderInput.trim()) return;
    setIsGeneratingHeader(true);
    setError(null);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          companyName: { type: Type.STRING },
          slogan: { type: Type.STRING, description: 'Slogan or tagline, if present.' },
          addressLine: { type: Type.STRING },
          phone: { type: Type.STRING },
          email: { type: Type.STRING },
          website: { type: Type.STRING },
          date: { type: Type.STRING, description: 'The document date, e.g., ۱۴۰۴/۰۶/۲۵' },
          referenceNumber: { type: Type.STRING, description: 'The reference number, e.g., GC-2025-0916' },
          attachmentInfo: { type: Type.STRING, description: 'Attachment info, e.g., ندارد' },
        },
        required: ["companyName"],
      };
      const prompt = `You are a smart assistant for extracting structured information for a professional letterhead. Convert the raw text below into a structured JSON object.
- 'companyName': The main company name.
- 'slogan': The slogan or short description.
- 'addressLine': Full address.
- 'phone': Phone number.
- 'email': Email address.
- 'website': Website address.
- 'date': The document date.
- 'referenceNumber': The reference number or code.
- 'attachmentInfo': Information about attachments ('پیوست' or 'Attachment').

Raw Text:
---
${aiHeaderInput}
---
Generate the JSON object based on the provided schema. If a field is not present in the raw text, omit it from the output. Extract each piece of information into its corresponding field. For example, from "تاریخ: ۱۴۰۴/۰۶/۲۵ | شماره: GC-2025-0916", extract "۱۴۰۴/۰۶/۲۵" for 'date' and "GC-2025-0916" for 'referenceNumber'.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: "application/json", responseSchema },
      });
      setStructuredHeader(JSON.parse(response.text));
    } catch (e) {
      console.error(e);
      setError('خطا در طراحی هوشمند سربرگ.');
    } finally {
      setIsGeneratingHeader(false);
    }
  };

  const handleAnalyzeAndSuggest = async () => {
    if (!text.trim()) return;
    setIsAnalyzing(true);
    setAiError(null);
    setAiAnalysisResult(null);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          tone: { type: Type.STRING, description: 'The detected tone of the text.' },
          suggestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'An array of actionable suggestions for improvement.'
          },
          improvedText: { type: Type.STRING, description: 'The full, revised version of the text.' }
        },
        required: ["tone", "suggestions", "improvedText"]
      };

      const languageName = documentLanguage === 'fa' ? 'Persian' : 'English';
      const prompt = `You are a professional communication assistant specializing in formal and business correspondence. Your task is to analyze the following text, identify its tone, provide suggestions for improvement, and offer a revised version.

The user's text is in ${languageName}. Please provide your entire response in ${languageName}.

Analyze the following text:
---
${text}
---

Based on your analysis, provide a JSON object with the following structure:
- "tone": A short string describing the detected tone (e.g., "Formal and Professional", "Friendly", "Commercial").
- "suggestions": An array of 3 to 5 short, actionable strings suggesting improvements for clarity, impact, or professionalism.
- "improvedText": The complete, revised version of the original text incorporating your improvements.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: { responseMimeType: 'application/json', responseSchema },
      });
      setAiAnalysisResult(JSON.parse(response.text));
    } catch (e) {
      console.error(e);
      setAiError('خطا در تحلیل هوشمند متن.');
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  const processLogoFile = (file: File | undefined | null) => {
    if (file && (file.type === "image/png" || file.type === "image/jpeg")) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogo(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
        // You might want to show an error to the user here
        console.warn("Invalid file type. Please upload a PNG or JPEG.");
    }
  };

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    processLogoFile(event.target.files?.[0]);
  };
  
  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingOver(true);
  };
  
  const handleDragLeave = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingOver(false);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingOver(false);
    processLogoFile(event.dataTransfer.files?.[0]);
  };

  const handleGeneratePdf = useCallback(async () => {
    if (!text.trim()) {
      setError('لطفاً محتوای نامه را وارد کنید.');
      return;
    }
    setExportingFormat('pdf');
    setError(null);
    try {
      await generatePdf(text, fileName || 'document', {
        template, accentColor, logo, typography, lineHeight,
        headerData: structuredHeader, margins, footerText, pageSize, pageBorder,
        embedFonts, documentLanguage
      });
    } catch (e) {
      console.error(e);
      setError('خطایی در هنگام ساخت پی‌دی‌اف رخ داد.');
    } finally {
      setExportingFormat(null);
    }
  }, [text, fileName, template, accentColor, logo, typography, lineHeight, structuredHeader, margins, footerText, pageSize, pageBorder, embedFonts, documentLanguage]);

  const handleGeneratePng = useCallback(async () => {
    if (!previewRef.current) {
      setError('عنصر پیش‌نمایش نامعتبر است.');
      return;
    }
    setExportingFormat('png');
    setError(null);
    try {
      const canvas = await html2canvas(previewRef.current, { 
        useCORS: true, 
        backgroundColor: '#FFFFFF', 
        scale: 4,
        dpi: 300,
        removeContainer: true,
      });
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `${(fileName || 'document').trim()}.png`;
      link.click();
    } catch (e) {
      console.error(e);
      setError('خطایی در هنگام ساخت تصویر PNG رخ داد.');
    } finally {
      setExportingFormat(null);
    }
  }, [fileName]);

  const handleGenerateJpeg = useCallback(async () => {
    if (!previewRef.current) {
      setError('عنصر پیش‌نمایش نامعتبر است.');
      return;
    }
    setExportingFormat('jpeg');
    setError(null);
    try {
        const canvas = await html2canvas(previewRef.current, {
            useCORS: true,
            backgroundColor: '#FFFFFF',
            scale: 4,
            dpi: 300,
            removeContainer: true,
        });
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/jpeg', 0.92);
        link.download = `${(fileName || 'document').trim()}.jpeg`;
        link.click();
    } catch (e) {
        console.error("Error generating JPEG:", e);
        setError('خطایی در هنگام ساخت تصویر JPEG رخ داد.');
    } finally {
        setExportingFormat(null);
    }
  }, [fileName]);

  const handleGenerateTxt = useCallback(() => {
    setExportingFormat('txt');
    setError(null);
    try {
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${(fileName || 'document').trim()}.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
    } catch (e) {
        console.error("Error generating TXT:", e);
        setError('خطایی در هنگام ساخت فایل TXT رخ داد.');
    } finally {
        setExportingFormat(null);
    }
  }, [text, fileName]);
  
  const handleGenerateHtml = useCallback(() => {
    if (!previewRef.current) return;
    setExportingFormat('html');
    setError(null);
    try {
        const fontLinks = `
            <link rel="preconnect" href="https://fonts.googleapis.com">
            <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
            <link href="https://fonts.googleapis.com/css2?family=Lalezar&family=Tanha:wght@400;700&display=swap" rel="stylesheet">
            <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;700&display=swap" rel="stylesheet">
            <link href="https://cdn.jsdelivr.net/gh/rastikerdar/sahel-font@v3.0.0-beta.2/dist/font-face.css" rel="stylesheet">
            <link href="https://cdn.jsdelivr.net/gh/rastikerdar/estedad-font@v2.0.2/dist/font-face.css" rel="stylesheet">
            <link href="https://font-face.ir/css/IRANSans.css" rel="stylesheet">
            <link href="https://fonts.googleapis.com/css2?family=Lato:wght@400;700&family=Lora:wght@400;700&family=Roboto:wght@400;700&family=Montserrat:wght@400;700&display=swap" rel="stylesheet">
        `;
        const styles = `
            <style>
                :root { --accent-color: ${accentColor}; }
                body {
                    font-family: 'Vazirmatn', sans-serif;
                    background-color: #f1f5f9;
                    display: flex;
                    justify-content: center;
                    align-items: flex-start;
                    padding: 2rem;
                    margin: 0;
                }
            </style>
        `;

        const content = previewRef.current.outerHTML;
        const htmlString = `
            <!DOCTYPE html>
            <html lang="${documentLanguage}" dir="${documentLanguage === 'fa' ? 'rtl' : 'ltr'}">
            <head>
                <meta charset="UTF-8" />
                <title>${fileName}</title>
                <script src="https://cdn.tailwindcss.com"></script>
                ${fontLinks}
                ${styles}
            </head>
            <body>
                ${content}
            </body>
            </html>
        `;
        const blob = new Blob([htmlString], { type: 'text/html;charset=utf-8' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${(fileName || 'document').trim()}.html`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
    } catch (e) {
        console.error("Error generating HTML:", e);
        setError('خطایی در هنگام ساخت فایل HTML رخ داد.');
    } finally {
        setExportingFormat(null);
    }
  }, [fileName, accentColor, documentLanguage]);

  const handleGenerateSvg = useCallback(async () => {
    if (!previewRef.current) {
      setError('عنصر پیش‌نمایش نامعتبر است.');
      return;
    }
    setExportingFormat('svg');
    setError(null);
    try {
      const svgDocument = domToSvg(previewRef.current);
      const svgString = new XMLSerializer().serializeToString(svgDocument);
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${(fileName || 'document').trim()}.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    } catch (e) {
      console.error("Error generating SVG:", e);
      setError('خطایی در هنگام ساخت فایل SVG رخ داد.');
    } finally {
      setExportingFormat(null);
    }
  }, [fileName]);

  const handleGenerateDocx = useCallback(async () => {
    if (!previewRef.current) return;
    setExportingFormat('docx');
    setError(null);
    try {
        const htmlContent = previewRef.current.outerHTML;
        
        const fileBuffer = await (window as any).htmlToDocx(htmlContent, null, {
            orientation: 'portrait',
            margins: { // 1mm = 56.7 twips (dxa)
                top: Math.round(margins.top * 56.7),
                bottom: Math.round(margins.bottom * 56.7),
                left: Math.round(margins.left * 56.7),
                right: Math.round(margins.right * 56.7),
            },
        });

        // Fix: The `htmlToDocx` function returns a Blob. The result, inferred as `unknown`,
        // should be cast to Blob and used directly, not wrapped in a new Blob.
        const blob = fileBuffer as Blob;
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${(fileName || 'document').trim()}.docx`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
    } catch (e) {
        console.error("Error generating DOCX:", e);
        setError('خطایی در هنگام ساخت فایل DOCX رخ داد. ممکن است استایل‌ها به طور کامل منتقل نشوند.');
    } finally {
        setExportingFormat(null);
    }
  }, [fileName, margins]);
  
  const handleGeneratePdfA = useCallback(async () => {
    if (!text.trim()) {
      setError('لطفاً محتوای نامه را وارد کنید.');
      return;
    }
    setExportingFormat('pdfa');
    setError(null);
    try {
      await generatePdf(text, fileName || 'document', {
        template, accentColor, logo, typography, lineHeight,
        headerData: structuredHeader, margins, footerText, pageSize, pageBorder,
        embedFonts: true, 
        documentLanguage
      }, true); 
    } catch (e) {
      console.error(e);
      setError('خطایی در هنگام ساخت پی‌دی‌اف رخ داد.');
    } finally {
      setExportingFormat(null);
    }
  }, [text, fileName, template, accentColor, logo, typography, lineHeight, structuredHeader, margins, footerText, pageSize, pageBorder, documentLanguage]);

  const handleGenerateMd = useCallback(() => {
    setExportingFormat('md');
    setError(null);
    try {
        const lines = text.split('\n');
        const title = lines[0] || '';
        
        const signatureBlockSeparator = documentLanguage === 'fa' ? 'با احترام' : 'Sincerely';
        const signatureStartIndex = lines.findIndex(line => line.trim().startsWith(signatureBlockSeparator));
        
        const bodyLines = signatureStartIndex !== -1 
            ? lines.slice(1, signatureStartIndex) 
            : lines.slice(1);
        const signatureLines = signatureStartIndex !== -1 
            ? lines.slice(signatureStartIndex) 
            : [];

        let markdown = `# ${title}\n\n`;

        bodyLines.forEach(line => {
            const trimmedLine = line.trim();
            if (trimmedLine === '') {
                markdown += '\n';
                return;
            }
            const isListItem = trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ');
            
            // A better heuristic for headings: short, no punctuation at the end (except ':'), and not a list item.
            const potentialHeading = !isListItem && trimmedLine.length < 50 && !/[.,;!?]$/.test(trimmedLine);
            const isHeading = potentialHeading || trimmedLine.endsWith(':');

            if (isHeading) {
                markdown += `## ${trimmedLine.replace(/:$/, '')}\n\n`;
            } else if (isListItem) {
                markdown += `${line}\n`;
            } else {
                markdown += `${line}\n\n`;
            }
        });
        
        if (signatureLines.length > 0) {
            markdown += '---\n\n';
            signatureLines.forEach(line => {
                if (line.trim()) {
                    markdown += `_${line.trim()}_\n\n`; // Italicize signature lines
                }
            });
        }
        
        const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${(fileName || 'document').trim()}.md`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);

    } catch (e) {
        console.error("Error generating Markdown:", e);
        setError('خطایی در هنگام ساخت فایل Markdown رخ داد.');
    } finally {
        setExportingFormat(null);
    }
  }, [text, fileName, documentLanguage]);

  const handleGenerateCsv = useCallback(() => {
    setExportingFormat('csv');
    setError(null);
    try {
        let csvContent = "\uFEFF"; // BOM for UTF-8
        csvContent += '"key","value"\n';

        if(structuredHeader) {
            for (const [key, value] of Object.entries(structuredHeader)) {
                const escapedValue = String(value).replace(/"/g, '""');
                csvContent += `"${key}","${escapedValue}"\n`;
            }
        }
        
        const escapedBody = text.replace(/"/g, '""');
        csvContent += `"body","${escapedBody}"\n`;

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${(fileName || 'document').trim()}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
    } catch(e) {
        console.error("Error generating CSV:", e);
        setError('خطایی در هنگام ساخت فایل CSV رخ داد.');
    } finally {
        setExportingFormat(null);
    }
  }, [structuredHeader, text, fileName]);

  const handleGenerateXlsx = useCallback(() => {
    if (typeof XLSX === 'undefined') {
        setError('کتابخانه XLSX بارگذاری نشده است.');
        return;
    }
    setExportingFormat('xlsx');
    setError(null);
    try {
        const data: (string | undefined)[][] = [["Key", "Value"]];
        if (structuredHeader) {
            Object.entries(structuredHeader).forEach(([key, value]) => {
                data.push([key, value]);
            });
        }
        data.push(["body", text]);

        const worksheet = XLSX.utils.aoa_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Document Data");
        XLSX.writeFile(workbook, `${(fileName || 'document').trim()}.xlsx`);
    } catch(e) {
        console.error("Error generating XLSX:", e);
        setError('خطایی در هنگام ساخت فایل XLSX رخ داد.');
    } finally {
        setExportingFormat(null);
    }
  }, [structuredHeader, text, fileName]);
  
  const handleMarginChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setMargins(prev => ({ ...prev, [name]: Number(value) }));
  };

  const isActionDisabled = isGeneratingHeader || exportingFormat !== null || isAnalyzing;

  const fontFamilies: Record<DocumentFont, string> = {
    Vazirmatn: "'Vazirmatn', sans-serif",
    Sahel: "'Sahel', sans-serif",
    Estedad: "'Estedad', sans-serif",
    Tanha: "'Tanha', sans-serif",
    Lalezar: "'Lalezar', cursive",
    IRANSans: "'IRANSans', sans-serif",
    Lato: "'Lato', sans-serif",
    Lora: "'Lora', serif",
    Roboto: "'Roboto', sans-serif",
    Montserrat: "'Montserrat', sans-serif",
    Arial: "Arial, sans-serif",
    "Times New Roman": "'Times New Roman', serif",
  };

  const fontWeights: { [key: string]: number } = {
    'خیلی نازک (Thin)': 100,
    'نازک (Light)': 300,
    'معمولی (Regular)': 400,
    'متوسط (Medium)': 500,
    'نیمه-ضخیم (SemiBold)': 600,
    'ضخیم (Bold)': 700,
    'بسیار ضخیم (Black)': 900,
  };

  const templateNames: Record<DesignTemplate, string> = {
    official: 'رسمی',
    metropolis: 'مدرن',
    classic: 'کلاسیک',
    cascade: 'شرکتی',
    folio: 'مینیمال',
  };
  
  const getStyleFromSettings = (style: FontStyle) => ({
      fontFamily: fontFamilies[style.fontFamily],
      fontWeight: style.fontWeight,
      fontSize: `${style.fontSize}pt`,
      fontStyle: style.isItalic ? 'italic' : 'normal',
  });

  const textLines = text.split('\n');
  const documentTitle = textLines[0] || '';
  
  const signatureBlockSeparator = documentLanguage === 'fa' ? 'با احترام' : 'Sincerely';
  const signatureStartIndex = textLines.findIndex(line => line.trim().startsWith(signatureBlockSeparator));

  const bodyLines = signatureStartIndex !== -1 
    ? textLines.slice(1, signatureStartIndex) 
    : textLines.slice(1);
  const signatureLines = signatureStartIndex !== -1 
    ? textLines.slice(signatureStartIndex) 
    : [];
  const documentBody = bodyLines.join('\n');

  const pageAspectRatio: Record<PageSize, string> = {
    a4: 'aspect-[1/1.414]',
    a5: 'aspect-[1/1.414]',
  };
  
  const getPreviewPadding = () => {
    let top = margins.top;
    let bottom = margins.bottom;

    if (template === 'metropolis') top += 10;
    if (template === 'cascade') {
      if(documentLanguage === 'fa') margins.right += 10;
      else margins.left += 10;
    }
    if (footerText) bottom += 10;
    
    return { 
        paddingTop: `${top}mm`, 
        paddingRight: `${margins.right}mm`, 
        paddingLeft: `${margins.left}mm`, 
        paddingBottom: `${bottom}mm` 
    };
  };

  const toggleSection = (title: string) => {
    setOpenSections(prev => 
        prev.includes(title) ? prev.filter(t => t !== title) : [...prev, title]
    );
  };
  
  const SettingsSection: React.FC<{title: string, icon: React.ReactNode, children: React.ReactNode}> = ({title, icon, children}) => {
    const isOpen = openSections.includes(title);
    return (
        <div className="border-b border-slate-200/80 last:border-b-0">
            <button onClick={() => toggleSection(title)} className="w-full flex justify-between items-center py-3 text-right focus:outline-none">
                <h3 className="text-sm font-semibold text-slate-700 flex items-center uppercase tracking-wider">{icon}<span className='mr-2'>{title}</span></h3>
                <ChevronDownIcon className={`w-5 h-5 text-slate-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            <div className={`overflow-hidden transition-all duration-500 ease-in-out ${isOpen ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'}`}>
                <div className="pt-2 pb-5 space-y-4">
                    {children}
                </div>
            </div>
        </div>
    )
  }

  const inputStyles = "w-full px-3 py-2 bg-white/50 border border-slate-300/70 rounded-lg text-sm focus:ring-2 focus:ring-[var(--accent-color)] focus:border-[var(--accent-color)] outline-none transition shadow-sm";
  const buttonStyles = `flex items-center justify-center gap-2 px-3 py-2 text-sm rounded-md border-2 transition`;
  const activeBtnStyles = `border-[var(--accent-color)] bg-[var(--accent-color)]/10 text-[var(--accent-color)] font-semibold`;
  const inactiveBtnStyles = `border-slate-300 hover:border-slate-400 bg-white/50`;
  
  const FontEditor: React.FC<{ title: string, value: FontStyle, onChange: (value: FontStyle) => void }> = ({ title, value, onChange }) => {
    return (
        <div className="p-3 bg-slate-50/70 rounded-lg border border-slate-200/80">
            <p className="text-xs font-bold text-slate-600 mb-3">{title}</p>
            <div className="space-y-3">
                <select value={value.fontFamily} onChange={e => onChange({...value, fontFamily: e.target.value as DocumentFont})} className={inputStyles}>
                    <optgroup label="فارسی">
                      <option value="IRANSans">ایران‌سنس</option>
                      <option value="Vazirmatn">وزیرمتن</option>
                      <option value="Sahel">ساحل</option>
                      <option value="Estedad">استعداد</option>
                      <option value="Tanha">تنها</option>
                      <option value="Lalezar">لاله‌زار</option>
                    </optgroup>
                    <optgroup label="انگلیسی">
                       <option value="Arial">Arial</option>
                       <option value="Times New Roman">Times New Roman</option>
                       <option value="Lato">Lato</option>
                       <option value="Lora">Lora</option>
                       <option value="Roboto">Roboto</option>
                       <option value="Montserrat">Montserrat</option>
                    </optgroup>
                </select>
                <select value={value.fontWeight} onChange={e => onChange({...value, fontWeight: Number(e.target.value)})} className={inputStyles}>
                    {Object.entries(fontWeights).map(([name, weight]) => (
                        <option key={name} value={weight}>{name}</option>
                    ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                    <input type="number" value={value.fontSize} onChange={e => onChange({...value, fontSize: Number(e.target.value)})} className={inputStyles} placeholder="سایز (pt)" />
                    <button onClick={() => onChange({...value, isItalic: !value.isItalic})} className={`${buttonStyles} ${value.isItalic ? activeBtnStyles : inactiveBtnStyles}`}>
                        <ItalicIcon className="w-5 h-5" /> ایتالیک
                    </button>
                </div>
            </div>
        </div>
    );
};

  const renderHeader = () => {
    if (!structuredHeader) return null;
    
    const metaInfo = (
        <dl className={`grid grid-cols-[max-content_1fr] gap-x-3 gap-y-1 ${documentLanguage === 'fa' ? 'text-right' : 'text-left'}`}>
            {structuredHeader.date && <>
                <dt className="font-bold text-slate-600">{documentLanguage === 'fa' ? 'تاریخ:' : 'Date:'}</dt>
                <dd dir={getTextDirection(structuredHeader.date)}>{structuredHeader.date}</dd>
            </>}
            {structuredHeader.referenceNumber && <>
                <dt className="font-bold text-slate-600">{documentLanguage === 'fa' ? 'شماره:' : 'Ref:'}</dt>
                <dd dir={getTextDirection(structuredHeader.referenceNumber)}>{structuredHeader.referenceNumber}</dd>
            </>}
            {structuredHeader.attachmentInfo && <>
                <dt className="font-bold text-slate-600">{documentLanguage === 'fa' ? 'پیوست:' : 'Attachment:'}</dt>
                <dd dir={getTextDirection(structuredHeader.attachmentInfo)}>{structuredHeader.attachmentInfo}</dd>
            </>}
        </dl>
    );

    switch(template) {
        case 'official':
            return (
                <div className='flex justify-between items-start pb-4 border-b' style={{borderColor: accentColor}}>
                   <div className='flex items-start gap-4'>
                       {logo && <img src={logo} alt="company logo" className="max-h-16 w-16 object-contain"/>}
                       <div className={documentLanguage === 'fa' ? 'text-right' : 'text-left'}>
                          <h2 dir={getTextDirection(structuredHeader.companyName)} style={{color: accentColor, ...getStyleFromSettings(typography.headerCompany)}}>{structuredHeader.companyName}</h2>
                          {structuredHeader.addressLine && <p dir={getTextDirection(structuredHeader.addressLine)} className="text-slate-700 mt-2 max-w-xs" style={getStyleFromSettings(typography.headerMeta)}>{structuredHeader.addressLine}</p>}
                          <div className='mt-3 space-y-1.5' style={getStyleFromSettings(typography.headerMeta)}>
                            {structuredHeader.phone && <p className="flex items-center gap-x-2 text-slate-900" dir="ltr"><PhoneIcon className="w-4 h-4 text-slate-500"/><span>{structuredHeader.phone}</span></p>}
                            {structuredHeader.email && <p className="flex items-center gap-x-2 text-slate-900" dir="ltr"><EmailIcon className="w-4 h-4 text-slate-500"/><span>{structuredHeader.email}</span></p>}
                          </div>
                       </div>
                   </div>
                   <div className='text-sm text-slate-800 flex-shrink-0' style={getStyleFromSettings(typography.headerMeta)}>
                      {metaInfo}
                   </div>
               </div>
            )
        case 'metropolis':
            return (
                <div className='relative pt-10 pb-4 mb-4'>
                    <div className="absolute top-0 left-0 right-0 h-10" style={{backgroundColor: accentColor}}></div>
                    <div className='flex justify-between items-center'>
                        <div className='flex items-center gap-4'>
                            {logo && <img src={logo} alt="company logo" className="h-20 w-20 object-contain bg-white p-1 rounded-md shadow-lg -mt-10"/>}
                            <div>
                                <h2 dir={getTextDirection(structuredHeader.companyName)} className="text-slate-800" style={getStyleFromSettings(typography.headerCompany)}>{structuredHeader.companyName}</h2>
                                {structuredHeader.slogan && <p dir={getTextDirection(structuredHeader.slogan)} className="text-slate-600" style={getStyleFromSettings(typography.headerMeta)}>{structuredHeader.slogan}</p>}
                            </div>
                        </div>
                        <div className='text-sm text-slate-800 flex-shrink-0' style={getStyleFromSettings(typography.headerMeta)}>
                            {metaInfo}
                        </div>
                    </div>
                </div>
            )
        case 'classic':
             return (
                <div className="text-center pb-4 mb-4">
                    {logo && <img src={logo} alt="company logo" className="max-h-20 mx-auto mb-3 object-contain"/>}
                    <h2 dir={getTextDirection(structuredHeader.companyName)} className="text-slate-800" style={getStyleFromSettings(typography.headerCompany)}>{structuredHeader.companyName}</h2>
                    <div className="flex justify-center items-center gap-x-4 my-2 text-slate-600" style={getStyleFromSettings(typography.headerMeta)}>
                       {structuredHeader.phone && <p dir="ltr">{structuredHeader.phone}</p>}
                       {structuredHeader.email && <p dir="ltr">{structuredHeader.email}</p>}
                       {structuredHeader.website && <p dir="ltr">{structuredHeader.website}</p>}
                    </div>
                    <div className="w-48 h-px bg-slate-300 mx-auto my-3"></div>
                    <div className='inline-block text-sm text-slate-800' style={getStyleFromSettings(typography.headerMeta)}>
                        {metaInfo}
                    </div>
                </div>
             )
        case 'cascade':
            const content = (
                <>
                    <div className='flex-grow'>
                        <h2 dir={getTextDirection(structuredHeader.companyName)} className="text-slate-800" style={getStyleFromSettings(typography.headerCompany)}>{structuredHeader.companyName}</h2>
                        {structuredHeader.addressLine && <p dir={getTextDirection(structuredHeader.addressLine)} className="text-slate-700 mt-2 max-w-xs" style={getStyleFromSettings(typography.headerMeta)}>{structuredHeader.addressLine}</p>}
                    </div>
                    <div className='text-sm text-slate-800 flex-shrink-0' style={getStyleFromSettings(typography.headerMeta)}>
                       {metaInfo}
                    </div>
                </>
            );
            return (
                <div className={`relative ${documentLanguage === 'fa' ? 'pr-5' : 'pl-5'} pb-4 mb-4 flex justify-between items-start gap-8`}>
                   <div className={`absolute top-0 bottom-0 w-1.5 ${documentLanguage === 'fa' ? 'right-0' : 'left-0'}`} style={{backgroundColor: accentColor}}></div>
                   {logo && <img src={logo} alt="company logo" className="max-h-20 w-20 object-contain"/>}
                   {content}
                </div>
            )
        case 'folio':
            return (
                 <div className="flex justify-between items-start pb-4 mb-4">
                     <div>
                        <h2 dir={getTextDirection(structuredHeader.companyName)} className="text-slate-800" style={getStyleFromSettings(typography.headerCompany)}>{structuredHeader.companyName}</h2>
                        {structuredHeader.addressLine && <p dir={getTextDirection(structuredHeader.addressLine)} className="text-slate-700 mt-2" style={getStyleFromSettings(typography.headerMeta)}>{structuredHeader.addressLine}</p>}
                     </div>
                     <div className='text-sm text-slate-800' style={getStyleFromSettings(typography.headerMeta)}>
                        {metaInfo}
                     </div>
                 </div>
            )
        default: return null;
    }
  }
  
  const exportOptions = [
    { format: 'pdf', label: 'PDF Document', icon: <PdfIcon className="w-6 h-6 text-red-600"/>, handler: handleGeneratePdf },
    { format: 'pdfa', label: 'PDF/A (Archive)', icon: <PdfaIcon className="w-6 h-6 text-red-800"/>, handler: handleGeneratePdfA },
    { format: 'docx', label: 'Word (DOCX)', icon: <DocxIcon className="w-6 h-6 text-blue-700"/>, handler: handleGenerateDocx },
    { format: 'png', label: 'PNG Image', icon: <PngIcon className="w-6 h-6 text-blue-500"/>, handler: handleGeneratePng },
    { format: 'jpeg', label: 'JPEG Image', icon: <JpegIcon className="w-6 h-6 text-yellow-500"/>, handler: handleGenerateJpeg },
    { format: 'svg', label: 'SVG Image', icon: <SvgIcon className="w-6 h-6 text-orange-500"/>, handler: handleGenerateSvg },
    { format: 'html', label: 'HTML File', icon: <HtmlIcon className="w-6 h-6 text-orange-600"/>, handler: handleGenerateHtml },
    { format: 'md', label: 'Markdown', icon: <MdIcon className="w-6 h-6 text-gray-800"/>, handler: handleGenerateMd },
    { format: 'xlsx', label: 'Excel (XLSX)', icon: <XlsxIcon className="w-6 h-6 text-green-700"/>, handler: handleGenerateXlsx },
    { format: 'csv', label: 'CSV Data', icon: <CsvIcon className="w-6 h-6 text-green-600"/>, handler: handleGenerateCsv },
    { format: 'txt', label: 'Plain Text (TXT)', icon: <TxtIcon className="w-6 h-6 text-slate-600"/>, handler: handleGenerateTxt },
  ];


  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col font-sans">
      <header className="bg-white/80 backdrop-blur-lg border-b border-slate-200/80 sticky top-0 z-20">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex justify-between items-center">
          <h1 className="text-xl font-bold text-slate-900">سند ساز حرفه‌ای</h1>
          <div className="flex items-center gap-3">
             <div className="relative" ref={exportMenuRef}>
                <button
                    onClick={() => setIsExportMenuOpen(prev => !prev)}
                    disabled={isActionDisabled}
                    className="flex items-center justify-center px-4 py-2 bg-gray-800 text-white font-semibold rounded-lg hover:bg-gray-900 disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                    <DownloadIcon className="w-5 h-5" />
                    <span className="mr-2">دانلود خروجی</span>
                    <ChevronDownIcon className={`w-4 h-4 mr-1 transition-transform ${isExportMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                {isExportMenuOpen && (
                    <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-56 bg-white rounded-md shadow-lg z-30 border border-slate-200/80">
                        <ul className="py-1">
                          {exportOptions.map(({ format, label, icon, handler }) => (
                            <li key={format}>
                                <button
                                    onClick={() => { handler(); setIsExportMenuOpen(false); }}
                                    disabled={exportingFormat !== null}
                                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-800 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed text-right font-medium"
                                >
                                    {exportingFormat === format 
                                        ? <Spinner className="text-slate-700 w-6 h-6"/> 
                                        : icon
                                    }
                                    <span>{label}</span>
                                </button>
                            </li>
                          ))}
                        </ul>
                    </div>
                )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-grow max-w-screen-2xl mx-auto w-full grid grid-cols-12 gap-6 items-start">
          {/* --- Content & Preview --- */}
          <div className="col-span-12 lg:col-span-8 xl:col-span-9 p-4 sm:p-6 lg:p-8 h-full overflow-y-auto">
             <div className="bg-white/80 backdrop-blur-lg rounded-xl shadow-md p-4 mb-6 border border-slate-200/80">
                <label htmlFor="fileName" className="flex items-center text-sm font-semibold text-slate-700 mb-2"><FileIcon className="w-4 h-4 ml-2" />نام فایل خروجی</label>
                <input id="fileName" type="text" value={fileName} onChange={(e) => setFileName(e.target.value)} className="w-full md:w-1/2 px-4 py-2 text-slate-700 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-[var(--accent-color)] transition text-sm shadow-inner" />
              </div>

            <textarea
              dir="auto"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="متن خود را اینجا وارد یا جای‌گذاری کنید..."
              rows={12}
              className="w-full p-5 text-slate-800 bg-white/90 border border-slate-300 rounded-xl focus:ring-2 focus:ring-[var(--accent-color)] transition-all text-base leading-relaxed shadow-lg mb-6"
              style={getStyleFromSettings(typography.body)}
            />
            
            <div className="w-full py-8 bg-slate-200/60 rounded-xl flex justify-center items-start">
                <div
                  ref={previewRef}
                  dir={documentLanguage === 'fa' ? 'rtl' : 'ltr'}
                  className={`
                    w-full ${pageAspectRatio[pageSize]} bg-white rounded-lg shadow-2xl 
                    flex flex-col transition-all duration-300 overflow-hidden 
                    relative origin-top max-w-4xl
                    ${pageSize === 'a4' ? 'scale-100' : 'scale-[0.85]'}
                  `}
                  style={{ fontFamily: fontFamilies[typography.body.fontFamily] }}
                >
                  <div className="flex-grow flex flex-col" style={{ ...getPreviewPadding() }}>
                      <header className='w-full h-auto'>
                          {renderHeader()}
                      </header>
                      
                        <p dir={getTextDirection(documentTitle)} className="text-center mb-4" style={getStyleFromSettings(typography.title)}>{documentTitle}</p>
                        <div className="flex-grow" style={{...getStyleFromSettings(typography.body), lineHeight}}>
                          {documentBody.split('\n').map((line, index) => {
                                const trimmedLine = line.trim();
                                const isListItem = trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ');
                                const isHeadingWithColon = trimmedLine.endsWith(':');
                                const isHeadingWithoutColon = !isListItem && (trimmedLine.length > 1 && trimmedLine.length < 50 && !trimmedLine.includes('.'));
                                const lineDir = getTextDirection(line);

                                // HEADING
                                if (isHeadingWithColon || isHeadingWithoutColon) {
                                  return (
                                    <p key={index} dir={lineDir} className="pb-1 pt-3" style={getStyleFromSettings(typography.bodyHeading)}>
                                      {line}
                                    </p>
                                  );
                                }
                                // LIST ITEM
                                if (isListItem) {
                                  return (
                                    <div key={index} dir={lineDir} className="flex items-start pb-1.5">
                                      <span className="w-5 text-center text-slate-800 pt-1" style={{ fontSize: `${typography.body.fontSize}pt`, lineHeight: 1.2 }}>•</span>
                                      <p className="flex-1" style={{ minHeight: `${typography.body.fontSize * lineHeight * 0.4}px` }}>
                                        {line.substring(2)}
                                      </p>
                                    </div>
                                  );
                                }
                                // PARAGRAPH
                                return (
                                  <p key={index} dir={lineDir} className="pb-1" style={{ minHeight: `${typography.body.fontSize * lineHeight * 0.4}px`}}>
                                    {line || '\u00A0'} 
                                  </p>
                                );
                            })}
                        </div>
                        <div className="mt-auto pt-8">
                            <div className="flex justify-between items-end" dir={documentLanguage === 'fa' ? 'rtl' : 'ltr'}>
                                {/* Seal Block */}
                                <div className="text-center">
                                     <div className="w-24 h-24 border-2 border-dashed border-slate-300/80 rounded-full flex items-center justify-center text-slate-400 text-xs opacity-90 select-none">
                                        {documentLanguage === 'fa' ? 'محل مهر' : 'Seal / Stamp'}
                                    </div>
                                </div>

                                {/* Signature Text Block */}
                                <div className="text-center" style={getStyleFromSettings(typography.signature)}>
                                    <p className="text-xs text-slate-500 mb-1">{documentLanguage === 'fa' ? 'محل امضا' : 'Signature'}</p>
                                    <div className="w-48 h-px border-b-2 border-dotted border-slate-400 mx-auto mb-2"></div>
                                    {signatureLines.map((line, index) => (
                                        <p key={index} dir={getTextDirection(line)} className="text-slate-800">
                                            {line}
                                        </p>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                  {footerText && (
                      <footer className="text-center mt-auto border-t border-slate-200/80" style={{paddingBottom: `${margins.bottom / 2}mm`, paddingTop: '2mm', paddingRight: `${margins.right}mm`, paddingLeft: `${margins.left}mm`}}>
                          <p dir={getTextDirection(footerText)} style={getStyleFromSettings(typography.footer)}>{footerText}</p>
                      </footer>
                  )}
                   {pageBorder && <div className="absolute top-0 left-0 right-0 bottom-0 border border-slate-400 pointer-events-none" style={{ margin: `${margins.top - 2}mm ${margins.right - 2}mm ${margins.bottom - 2}mm ${margins.left - 2}mm` }}></div>}
                </div>
            </div>
          </div>
          
          {/* --- Settings Sidebar --- */}
          <aside className="col-span-12 lg:col-span-4 xl:col-span-3 bg-white/70 backdrop-blur-lg border-l border-slate-200/80 p-6 h-full overflow-y-auto">
             <SettingsSection title="تنظیمات کلی سند" icon={<SettingsIcon className="w-4 h-4" />}>
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-2 block">زبان / جهت سند</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => handleLanguageChange('fa')} className={`${buttonStyles} ${documentLanguage === 'fa' ? activeBtnStyles : inactiveBtnStyles}`}>فارسی (راست‌چین)</button>
                    <button onClick={() => handleLanguageChange('en')} className={`${buttonStyles} ${documentLanguage === 'en' ? activeBtnStyles : inactiveBtnStyles}`}>English (LTR)</button>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-2 block">سایز صفحه</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => setPageSize('a4')} className={`${buttonStyles} ${pageSize === 'a4' ? activeBtnStyles : inactiveBtnStyles}`}><PageA4Icon className="w-4 h-4" /> A4</button>
                    <button onClick={() => setPageSize('a5')} className={`${buttonStyles} ${pageSize === 'a5' ? activeBtnStyles : inactiveBtnStyles}`}><PageA5Icon className="w-4 h-4" /> A5</button>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-2 block">حاشیه‌ها (mm)</label>
                  <div className="grid grid-cols-2 gap-3">
                      <input name="top" type="number" value={margins.top} onChange={handleMarginChange} className={inputStyles} placeholder="بالا" />
                      <input name="bottom" type="number" value={margins.bottom} onChange={handleMarginChange} className={inputStyles} placeholder="پایین" />
                      <input name="left" type="number" value={margins.left} onChange={handleMarginChange} className={inputStyles} placeholder="چپ" />
                      <input name="right" type="number" value={margins.right} onChange={handleMarginChange} className={inputStyles} placeholder="راست" />
                  </div>
                </div>
                <div className="space-y-3">
                  <label className="flex items-center justify-between text-xs font-semibold text-slate-600 col-span-1">
                      <span>کادر صفحه</span>
                      <button onClick={() => setPageBorder(!pageBorder)} className={`${buttonStyles} ${pageBorder ? activeBtnStyles : inactiveBtnStyles} !px-2 !py-1 !text-xs`}>
                           {pageBorder ? 'فعال' : 'غیرفعال'}
                      </button>
                  </label>
                   <label className="flex items-center justify-between text-xs font-semibold text-slate-600 col-span-1">
                      <span>جاسازی فونت‌ها در PDF</span>
                      <button onClick={() => setEmbedFonts(!embedFonts)} className={`${buttonStyles} ${embedFonts ? activeBtnStyles : inactiveBtnStyles} !px-2 !py-1 !text-xs`}>
                           {embedFonts ? 'فعال' : 'غیرفعال'}
                      </button>
                  </label>
                  <p className="text-xs text-slate-500 -mt-1">فعال‌سازی این گزینه سازگاری نمایش PDF در تمام سیستم‌ها را تضمین می‌کند اما حجم فایل را افزایش می‌دهد.</p>
                </div>
             </SettingsSection>

            <SettingsSection title="سربرگ و پاصفحه" icon={<PaletteIcon className="w-4 h-4" />}>
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-2 block">قالب طراحی</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['official', 'metropolis', 'classic', 'cascade', 'folio'] as DesignTemplate[]).map(t => (
                      <button key={t} onClick={() => setTemplate(t)} className={`${buttonStyles} ${template === t ? activeBtnStyles : inactiveBtnStyles}`}>{templateNames[t]}</button>
                    ))}
                  </div>
                </div>
                 <div>
                    <label htmlFor="accentColor" className="text-xs font-semibold text-slate-600 mb-2 block">رنگ اصلی</label>
                    <input id="accentColor" type="color" value={accentColor} onChange={e => setAccentColor(e.target.value)} className="w-full h-10 p-1 bg-white border border-slate-300/70 rounded-lg cursor-pointer" />
                </div>
                <div>
                    <label className="text-xs font-semibold text-slate-600 mb-2 block">لوگوی شرکت</label>
                    <input type="file" ref={fileInputRef} onChange={handleLogoUpload} accept="image/png, image/jpeg" className="hidden" />
                    <div 
                      className={`relative w-full p-4 border-2 border-dashed rounded-lg text-center cursor-pointer transition-all duration-300
                        ${isDraggingOver ? 'border-[var(--accent-color)] bg-[var(--accent-color)]/10' : 'border-slate-300/70 bg-slate-50/70 hover:bg-slate-200/50'}`
                      }
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                    >
                      {isDraggingOver ? (
                          <div className="flex flex-col items-center justify-center text-[var(--accent-color)] font-semibold">
                              <UploadIcon className="w-8 h-8 mb-2" />
                              <p>فایل را اینجا رها کنید</p>
                          </div>
                      ) : (
                          <div className="text-slate-500">
                             <UploadIcon className="w-8 h-8 mx-auto mb-2" />
                             <p className="text-sm">فایل لوگو را بکشید و اینجا رها کنید<br/>یا برای انتخاب کلیک کنید</p>
                          </div>
                      )}
                    </div>
                    {logo && <img src={logo} alt="پیش‌نمایش لوگو" className="mt-3 max-h-12 mx-auto object-contain bg-white p-1 rounded-md shadow-sm" />}
                </div>
                 <div>
                    <label className="flex items-center text-xs font-semibold text-slate-600 mb-2"><MagicIcon className="w-4 h-4 mr-1" />طراح هوشمند سربرگ</label>
                    <textarea value={aiHeaderInput} onChange={(e) => setAiHeaderInput(e.target.value)} rows={4} className={`${inputStyles} text-xs !py-2`}></textarea>
                    <button onClick={handleGenerateHeader} disabled={isActionDisabled} className="w-full mt-2 text-sm px-4 py-2 bg-[var(--accent-color)] text-white font-semibold rounded-lg hover:opacity-90 disabled:bg-slate-400 disabled:cursor-not-allowed shadow">
                        {isGeneratingHeader ? <Spinner className="-ml-1 mr-3 text-white"/> : 'طراحی کن'}
                    </button>
                </div>
                 <div>
                    <label htmlFor="footerText" className="text-xs font-semibold text-slate-600 mb-2 block">متن پاصفحه (Footer)</label>
                    <textarea id="footerText" value={footerText} onChange={(e) => setFooterText(e.target.value)} rows={2} className={`${inputStyles} text-xs !py-2`}></textarea>
               </div>
            </SettingsSection>
            
            <SettingsSection title="دستیار هوشمند" icon={<SparklesIcon className="w-4 h-4" />}>
              <button onClick={handleAnalyzeAndSuggest} disabled={isActionDisabled} className="w-full flex items-center justify-center text-sm px-4 py-2 bg-[var(--accent-color)] text-white font-semibold rounded-lg hover:opacity-90 disabled:bg-slate-400 disabled:cursor-not-allowed shadow">
                {isAnalyzing ? <Spinner className="-ml-1 mr-3 text-white"/> : <><MagicIcon className="w-4 h-4 ml-2" /> تحلیل لحن و پیشنهاد بهبود</>}
              </button>
              {aiError && <p className="mt-2 text-sm text-red-600 bg-red-100 p-2 rounded-md">{aiError}</p>}
              {isAnalyzing && (
                <div className="mt-4 space-y-3 animate-pulse">
                  <div className="h-4 bg-slate-200 rounded w-1/3"></div>
                  <div className="h-3 bg-slate-200 rounded w-full"></div>
                  <div className="h-3 bg-slate-200 rounded w-5/6"></div>
                  <div className="h-3 bg-slate-200 rounded w-full"></div>
                </div>
              )}
              {aiAnalysisResult && (
                <div className="mt-4 text-sm space-y-4">
                  <div>
                    <h4 className="font-bold text-slate-700">لحن شناسایی شده:</h4>
                    <p className="mt-1 text-slate-600 bg-slate-100 px-2 py-1 rounded-md font-medium">{aiAnalysisResult.tone}</p>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-700">پیشنهادها:</h4>
                    <ul className="mt-1 list-disc list-inside space-y-1 text-slate-600">
                      {aiAnalysisResult.suggestions.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-700">نسخه بهبودیافته:</h4>
                    <div className="mt-1 p-2 border border-slate-200 rounded-md bg-slate-50 text-xs max-h-48 overflow-y-auto whitespace-pre-wrap">{aiAnalysisResult.improvedText}</div>
                    <button onClick={() => setText(aiAnalysisResult.improvedText)} className="w-full mt-2 text-sm px-4 py-1.5 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 disabled:bg-slate-400 disabled:cursor-not-allowed shadow">
                      جایگزین کردن متن
                    </button>
                  </div>
                </div>
              )}
            </SettingsSection>

            <SettingsSection title="تایپوگرافی و فونت‌ها" icon={<TypefaceIcon className="w-4 h-4" />}>
                 <FontEditor title="عنوان اصلی سند" value={typography.title} onChange={v => setTypography(s => ({...s, title: v}))} />
                 <FontEditor title="متن اصلی" value={typography.body} onChange={v => setTypography(s => ({...s, body: v}))} />
                 <FontEditor title="تیترهای داخلی متن" value={typography.bodyHeading} onChange={v => setTypography(s => ({...s, bodyHeading: v}))} />
                 <div>
                    <label htmlFor="lineHeight" className="text-xs font-semibold text-slate-600 mb-2 block">فاصله خطوط متن</label>
                    <input id="lineHeight" type="number" step="0.1" value={lineHeight} onChange={e => setLineHeight(Number(e.target.value))} className={inputStyles} />
                </div>
                 <FontEditor title="سربرگ (نام شرکت)" value={typography.headerCompany} onChange={v => setTypography(s => ({...s, headerCompany: v}))} />
                 <FontEditor title="سربرگ (اطلاعات)" value={typography.headerMeta} onChange={v => setTypography(s => ({...s, headerMeta: v}))} />
                 <FontEditor title="بخش امضا" value={typography.signature} onChange={v => setTypography(s => ({...s, signature: v}))} />
                 <FontEditor title="پاصفحه (Footer)" value={typography.footer} onChange={v => setTypography(s => ({...s, footer: v}))} />
            </SettingsSection>

          </aside>
        </main>
    </div>
  );
};

export default App;

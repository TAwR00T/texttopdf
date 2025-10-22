
import { VAZIRMATN_FONT_BASE64, VAZIRMATN_BOLD_FONT_BASE64 } from '../constants/fonts';
import type { HeaderData, DesignTemplate, DocumentFont, PageMargins, PageSize, TypographyStyles, DocumentLanguage } from '../App';

declare const jspdf: any;

export interface PdfOptions {
  template: DesignTemplate;
  accentColor: string;
  logo: string | null;
  typography: TypographyStyles;
  lineHeight: number;
  headerData: HeaderData | null;
  margins: PageMargins;
  footerText: string;
  pageSize: PageSize;
  pageBorder: boolean;
  embedFonts: boolean;
  documentLanguage: DocumentLanguage;
}

const fontMap: Record<DocumentFont, string> = {
    Vazirmatn: 'Vazirmatn',
    Sahel: 'Vazirmatn', 
    Estedad: 'Vazirmatn', 
    Tanha: 'Vazirmatn',
    Lalezar: 'Vazirmatn',
    IRANSans: 'Vazirmatn',
    Lato: 'Helvetica', 
    Lora: 'Times',
    Roboto: 'Helvetica',
    Montserrat: 'Helvetica',
    Arial: 'Helvetica',
    "Times New Roman": 'Times',
};

const PAGE_DIMENSIONS: Record<PageSize, { w: number, h: number }> = {
    a4: { w: 210, h: 297 },
    a5: { w: 148, h: 210 },
};

const getFontVariant = (weight: number, isItalic: boolean): string => {
    // Note: jsPDF has limited support for italic with custom fonts.
    // This implementation prioritizes weight (bold vs. normal).
    if (weight >= 600) return 'bold';
    return 'normal';
};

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


export const generatePdf = (
  text: string, 
  fileName: string, 
  options: PdfOptions,
  isPdfA: boolean = false
): Promise<void> => {
  return new Promise((resolve, reject) => {
    try {
      const { jsPDF } = jspdf;
      const { pageSize, margins, documentLanguage } = options;
      const embedFonts = isPdfA || options.embedFonts;
      const { w: pageWidth, h: pageHeight } = PAGE_DIMENSIONS[pageSize];
      
      const doc = new jsPDF({ 
        orientation: pageWidth > pageHeight ? 'l' : 'p', 
        unit: 'mm', 
        format: pageSize,
        putOnlyUsedFonts: true,
        compress: true,
        floatPrecision: 16,
      });

      if (isPdfA) {
        doc.setProperties({
            title: fileName,
            subject: 'Document created with سند ساز حرفه‌ای',
            author: 'Sandsaz Pro',
            keywords: 'pdf, pdfa, document',
            creator: 'Sandsaz Pro'
        });
      }

      // --- Font Registration ---
      if (embedFonts) {
        try {
            doc.addFileToVFS('Vazirmatn-Regular.ttf', VAZIRMATN_FONT_BASE64);
            doc.addFont('Vazirmatn-Regular.ttf', 'Vazirmatn', 'normal');
            
            doc.addFileToVFS('Vazirmatn-Bold.ttf', VAZIRMATN_BOLD_FONT_BASE64);
            doc.addFont('Vazirmatn-Bold.ttf', 'Vazirmatn', 'bold');
        } catch(e) {
            console.error("Font loading error:", e);
            reject(new Error("Failed to load custom fonts for PDF generation."));
            return;
        }
      }

      const {
        template, accentColor, logo, typography, lineHeight,
        headerData, footerText, pageBorder
      } = options;
      
      const { top, bottom, left, right } = margins;
      
      let headerHeight = top;
      
      const hexToRgb = (hex: string) => {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)] : [0, 0, 0];
      };
      const accentRgb = hexToRgb(accentColor);
      
      const addHeader = () => {
        if (!headerData) return;
        const isRTL = documentLanguage === 'fa';
        const companyStyle = typography.headerCompany;
        const metaStyle = typography.headerMeta;
        
        const infoData = [];
        if (isRTL) {
            if (headerData.date) infoData.push({ label: 'تاریخ:', value: headerData.date });
            if (headerData.referenceNumber) infoData.push({ label: 'شماره:', value: headerData.referenceNumber });
            if (headerData.attachmentInfo) infoData.push({ label: 'پیوست:', value: headerData.attachmentInfo });
        } else {
            if (headerData.date) infoData.push({ label: 'Date:', value: headerData.date });
            if (headerData.referenceNumber) infoData.push({ label: 'Ref:', value: headerData.referenceNumber });
            if (headerData.attachmentInfo) infoData.push({ label: 'Attachment:', value: headerData.attachmentInfo });
        }
        
        switch (template) {
            case 'official': {
                let currentY = top;

                if (isRTL) {
                    const companyBlockX_RightEdge = pageWidth - right;
                    const metaBlockX_LeftEdge = left;
                    
                    let companyTextStartX = companyBlockX_RightEdge;
                    if (logo) {
                        try {
                            const img = new Image();
                            img.src = logo;
                            const logoHeight = 18;
                            const aspectRatio = img.width / img.height;
                            const logoWidth = logoHeight * aspectRatio;
                            doc.addImage(logo, 'PNG', companyBlockX_RightEdge - logoWidth, top, logoWidth, logoHeight, undefined, 'NONE');
                            companyTextStartX -= (logoWidth + 4);
                        } catch(e) { console.error("Error adding logo to PDF:", e); }
                    }

                    doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
                    doc.setFont(fontMap[companyStyle.fontFamily], getFontVariant(companyStyle.fontWeight, companyStyle.isItalic));
                    doc.setFontSize(companyStyle.fontSize);
                    doc.setR2L(true);
                    doc.text(headerData.companyName || '', companyTextStartX, currentY + 6, { align: 'right', lang: 'fa' });
                    
                    currentY += 8;
                    doc.setFont(fontMap[metaStyle.fontFamily], getFontVariant(metaStyle.fontWeight, metaStyle.isItalic));
                    doc.setFontSize(metaStyle.fontSize);
                    doc.setTextColor(80, 80, 80);
                    if (headerData.addressLine) {
                         const addressLines = doc.splitTextToSize(headerData.addressLine, 80);
                         doc.setR2L(getTextDirection(headerData.addressLine) === 'rtl');
                         doc.text(addressLines, companyTextStartX, currentY, { align: 'right' });
                         currentY += addressLines.length * (metaStyle.fontSize * 0.35 * 1.4);
                    }
                } else {
                    const companyBlockX_LeftEdge = left;
                    let companyTextStartX = companyBlockX_LeftEdge;
                    if (logo) {
                        try {
                            const img = new Image();
                            img.src = logo;
                            const logoHeight = 18;
                            const aspectRatio = img.width / img.height;
                            const logoWidth = logoHeight * aspectRatio;
                            doc.addImage(logo, 'PNG', companyBlockX_LeftEdge, top, logoWidth, logoHeight, undefined, 'NONE');
                            companyTextStartX += (logoWidth + 4);
                        } catch(e) { console.error("Error adding logo to PDF:", e); }
                    }

                    doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
                    doc.setFont(fontMap[companyStyle.fontFamily], getFontVariant(companyStyle.fontWeight, companyStyle.isItalic));
                    doc.setFontSize(companyStyle.fontSize);
                    doc.setR2L(false);
                    doc.text(headerData.companyName || '', companyTextStartX, currentY + 6, { align: 'left' });
                    
                    currentY += 8;
                    doc.setFont(fontMap[metaStyle.fontFamily], getFontVariant(metaStyle.fontWeight, metaStyle.isItalic));
                    doc.setFontSize(metaStyle.fontSize);
                    doc.setTextColor(80, 80, 80);
                    if (headerData.addressLine) {
                         const addressLines = doc.splitTextToSize(headerData.addressLine, 80);
                         doc.setR2L(getTextDirection(headerData.addressLine) === 'rtl');
                         doc.text(addressLines, companyTextStartX, currentY, { align: 'left' });
                         currentY += addressLines.length * (metaStyle.fontSize * 0.35 * 1.4);
                    }
                }
                
                let metaBlockY = top + 2;
                doc.setFont(fontMap[metaStyle.fontFamily], getFontVariant(metaStyle.fontWeight, metaStyle.isItalic));
                doc.setFontSize(metaStyle.fontSize);

                infoData.forEach(item => {
                    const align = isRTL ? 'left' : 'right';
                    const xPos = isRTL ? left : pageWidth - right;
                    
                    doc.setR2L(isRTL);
                    doc.setFont(fontMap[metaStyle.fontFamily], 'bold');
                    doc.setTextColor(100, 100, 100);
                    doc.text(item.label, xPos, metaBlockY, { align, lang: isRTL ? 'fa' : undefined });
                    
                    const labelWidth = doc.getTextWidth(item.label);
                    const valueDir = getTextDirection(item.value);
                    doc.setFont(fontMap[metaStyle.fontFamily], 'normal');
                    doc.setTextColor(50, 50, 50);
                    doc.setR2L(valueDir === 'rtl');
                    
                    const valueXPos = isRTL ? xPos + labelWidth + 2 : xPos - labelWidth - 2;
                    doc.text(item.value, valueXPos, metaBlockY, { align: isRTL ? 'left' : 'right', lang: valueDir === 'rtl' ? 'fa' : undefined });
                    metaBlockY += 5;
                });
                headerHeight = Math.max(metaBlockY, currentY) + 5;

                doc.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
                doc.setLineWidth(0.3);
                doc.line(left, headerHeight, pageWidth - right, headerHeight);
                headerHeight += 10;
                break;
            }
            case 'metropolis': {
                doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
                doc.rect(0, 0, pageWidth, top, 'F');
                let currentY = top + 5;
                
                let companyTextStartX = left;
                if (logo) {
                    try {
                        const img = new Image();
                        img.src = logo;
                        const logoSize = 22;
                        doc.addImage(logo, 'PNG', isRTL ? pageWidth - right - logoSize : left, 8, logoSize, logoSize, undefined, 'NONE');
                        companyTextStartX += isRTL ? 0 : logoSize + 4;
                    } catch(e) { console.error("Error adding logo:", e); }
                }

                const companyX = isRTL ? pageWidth - right - (logo ? 26 : 0) : companyTextStartX;
                const companyAlign = isRTL ? 'right' : 'left';
                doc.setFont(fontMap[companyStyle.fontFamily], getFontVariant(companyStyle.fontWeight, companyStyle.isItalic));
                doc.setFontSize(companyStyle.fontSize);
                doc.setTextColor(40, 40, 40);
                doc.setR2L(isRTL);
                doc.text(headerData.companyName || '', companyX, currentY, { align: companyAlign, lang: 'fa' });
                
                doc.setFont(fontMap[metaStyle.fontFamily], getFontVariant(metaStyle.fontWeight, metaStyle.isItalic));
                doc.setFontSize(metaStyle.fontSize);
                if(headerData.slogan) {
                  currentY += 5;
                  doc.setTextColor(100, 100, 100);
                  doc.text(headerData.slogan, companyX, currentY, { align: companyAlign, lang: 'fa' });
                }
                
                let metaBlockY = top + 5;
                const metaX = isRTL ? left : pageWidth - right;
                infoData.forEach(item => {
                    const align = isRTL ? 'left' : 'right';
                    doc.setR2L(isRTL);
                    doc.setFont(fontMap[metaStyle.fontFamily], 'bold');
                    doc.setTextColor(100, 100, 100);
                    doc.text(item.label, metaX, metaBlockY, { align, lang: isRTL ? 'fa' : undefined });
                    
                    const labelWidth = doc.getTextWidth(item.label);
                    const valueDir = getTextDirection(item.value);
                    doc.setFont(fontMap[metaStyle.fontFamily], 'normal');
                    doc.setTextColor(50, 50, 50);
                    doc.setR2L(valueDir === 'rtl');
                    
                    const valueXPos = isRTL ? metaX + labelWidth + 2 : metaX - labelWidth - 2;
                    doc.text(item.value, valueXPos, metaBlockY, { align: isRTL ? 'left' : 'right', lang: valueDir === 'rtl' ? 'fa' : undefined });
                    metaBlockY += 5;
                });

                headerHeight = currentY + 10;
                break;
            }
            case 'classic': {
                let currentY = top;
                doc.setR2L(isRTL);
                if(logo) {
                    const img = new Image();
                    img.src = logo;
                    const logoHeight = 20;
                    const aspectRatio = img.width / img.height;
                    const logoWidth = logoHeight * aspectRatio;
                    doc.addImage(logo, 'PNG', (pageWidth - logoWidth) / 2, currentY, logoWidth, logoHeight, undefined, 'NONE');
                    currentY += logoHeight + 4;
                }
                
                doc.setFont(fontMap[companyStyle.fontFamily], getFontVariant(companyStyle.fontWeight, companyStyle.isItalic));
                doc.setFontSize(companyStyle.fontSize);
                doc.setTextColor(20, 20, 20);
                doc.text(headerData.companyName || '', pageWidth / 2, currentY, { align: 'center', lang: 'fa' });
                currentY += 6;
                
                doc.setDrawColor(180, 180, 180);
                doc.setLineWidth(0.2);
                doc.line(pageWidth / 2 - 40, currentY, pageWidth / 2 + 40, currentY);
                currentY += 6;

                doc.setFont(fontMap[metaStyle.fontFamily], getFontVariant(metaStyle.fontWeight, metaStyle.isItalic));
                doc.setFontSize(metaStyle.fontSize);
                let metaBlockY = currentY;
                const halfInfo = Math.ceil(infoData.length / 2);
                
                infoData.slice(0, halfInfo).forEach(item => {
                    const align = 'right';
                    const xPos = pageWidth / 2 - 2;
                    
                    doc.setR2L(true);
                    doc.setFont(fontMap[metaStyle.fontFamily], 'bold');
                    doc.setTextColor(100, 100, 100);
                    doc.text(item.label, xPos, metaBlockY, { align, lang: 'fa' });
                    
                    const valueDir = getTextDirection(item.value);
                    doc.setFont(fontMap[metaStyle.fontFamily], 'normal');
                    doc.setTextColor(50, 50, 50);
                    doc.setR2L(valueDir === 'rtl');
                    doc.text(item.value, xPos + 2, metaBlockY, { align: 'left', lang: valueDir === 'rtl' ? 'fa' : undefined });
                    metaBlockY += 5;
                });
                
                metaBlockY = currentY;
                infoData.slice(halfInfo).forEach(item => {
                    const align = 'right';
                    const xPos = pageWidth / 2 + 50;
                    
                    doc.setR2L(true);
                    doc.setFont(fontMap[metaStyle.fontFamily], 'bold');
                    doc.setTextColor(100, 100, 100);
                    doc.text(item.label, xPos, metaBlockY, { align, lang: 'fa' });
                    
                    const valueDir = getTextDirection(item.value);
                    doc.setFont(fontMap[metaStyle.fontFamily], 'normal');
                    doc.setTextColor(50, 50, 50);
                    doc.setR2L(valueDir === 'rtl');
                    doc.text(item.value, xPos + 2, metaBlockY, { align: 'left', lang: valueDir === 'rtl' ? 'fa' : undefined });
                    metaBlockY += 5;
                });

                headerHeight = metaBlockY + 5;
                break;
            }
            case 'cascade': {
                const barWidth = 2;
                const contentStartX = isRTL ? left : left + barWidth + 5;
                const barX = isRTL ? pageWidth - right : left;
                doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
                doc.rect(barX, top - 2, barWidth, 40, 'F');
                
                let currentY = top;

                if (logo) {
                     try {
                        const img = new Image();
                        img.src = logo;
                        const logoSize = 20;
                        doc.addImage(logo, 'PNG', contentStartX, currentY, logoSize, logoSize, undefined, 'NONE');
                        currentY += logoSize + 2;
                    } catch(e) { console.error("Error adding logo:", e); }
                }

                doc.setFont(fontMap[companyStyle.fontFamily], getFontVariant(companyStyle.fontWeight, companyStyle.isItalic));
                doc.setFontSize(companyStyle.fontSize);
                doc.setTextColor(40, 40, 40);
                doc.setR2L(isRTL);
                doc.text(headerData.companyName || '', contentStartX, currentY, { align: 'left', lang: 'fa' });

                let metaBlockY = top;
                const metaX = isRTL ? left : pageWidth - right;
                infoData.forEach(item => {
                    const align = isRTL ? 'left' : 'right';
                    doc.setR2L(isRTL);
                    doc.setFont(fontMap[metaStyle.fontFamily], 'bold');
                    doc.setTextColor(100, 100, 100);
                    doc.text(item.label, metaX, metaBlockY, { align, lang: isRTL ? 'fa' : undefined });
                    
                    const labelWidth = doc.getTextWidth(item.label);
                    const valueDir = getTextDirection(item.value);
                    doc.setFont(fontMap[metaStyle.fontFamily], 'normal');
                    doc.setTextColor(50, 50, 50);
                    doc.setR2L(valueDir === 'rtl');
                    
                    const valueXPos = isRTL ? metaX + labelWidth + 2 : metaX - labelWidth - 2;
                    doc.text(item.value, valueXPos, metaBlockY, { align: isRTL ? 'left' : 'right', lang: valueDir === 'rtl' ? 'fa' : undefined });
                    metaBlockY += 5;
                });

                headerHeight = Math.max(currentY, metaBlockY) + 10;
                break;
            }
            case 'folio': {
                 let currentY = top;
                 doc.setFont(fontMap[companyStyle.fontFamily], getFontVariant(companyStyle.fontWeight, companyStyle.isItalic));
                 doc.setFontSize(companyStyle.fontSize);
                 doc.setTextColor(40, 40, 40);
                 doc.setR2L(isRTL);
                 doc.text(headerData.companyName || '', isRTL ? pageWidth - right : left, currentY, { align: isRTL ? 'right' : 'left', lang: 'fa' });

                let metaBlockY = top;
                const metaX = isRTL ? left : pageWidth - right;
                infoData.forEach(item => {
                    const align = isRTL ? 'left' : 'right';
                    doc.setR2L(isRTL);
                    doc.setFont(fontMap[metaStyle.fontFamily], 'bold');
                    doc.setTextColor(100, 100, 100);
                    doc.text(item.label, metaX, metaBlockY, { align, lang: isRTL ? 'fa' : undefined });
                    
                    const labelWidth = doc.getTextWidth(item.label);
                    const valueDir = getTextDirection(item.value);
                    doc.setFont(fontMap[metaStyle.fontFamily], 'normal');
                    doc.setTextColor(50, 50, 50);
                    doc.setR2L(valueDir === 'rtl');
                    
                    const valueXPos = isRTL ? metaX + labelWidth + 2 : metaX - labelWidth - 2;
                    doc.text(item.value, valueXPos, metaBlockY, { align: isRTL ? 'left' : 'right', lang: valueDir === 'rtl' ? 'fa' : undefined });
                    metaBlockY += 5;
                });

                headerHeight = Math.max(currentY, metaBlockY) + 15;
                break;
            }
        }
        doc.setTextColor(0, 0, 0);
        doc.setR2L(isRTL);
      };
      
      const addPageBorder = () => {
          if (!pageBorder) return;
          doc.setDrawColor(150, 150, 150);
          doc.setLineWidth(0.2);
          doc.rect(margins.left / 2, margins.top / 2, pageWidth - margins.left, pageHeight - margins.top);
      }
      
      const addFooter = (pageNum: number, totalPages: number) => {
        const isRTL = documentLanguage === 'fa';
        const footerStyle = typography.footer;
        const footerY = pageHeight - bottom + 8;
        doc.setFont(fontMap[footerStyle.fontFamily], getFontVariant(footerStyle.fontWeight, footerStyle.isItalic));
        
        if (footerText) {
            doc.setDrawColor(200, 200, 200);
            doc.setLineWidth(0.2);
            doc.line(left, pageHeight - bottom, pageWidth - right, pageHeight - bottom);
            doc.setFontSize(footerStyle.fontSize);
            doc.setTextColor(128, 128, 128);
            
            const footerDir = getTextDirection(footerText);
            doc.setR2L(footerDir === 'rtl');
            doc.text(footerText, pageWidth / 2, footerY, { align: 'center', lang: footerDir === 'rtl' ? 'fa' : undefined });
        }
        doc.setR2L(false);
        doc.setFontSize(9);
        doc.setTextColor(128, 128, 128);
        const pageStr = `${pageNum} / ${totalPages}`;
        doc.text(pageStr, left, pageHeight - bottom + 8, { align: 'left' });
        doc.setR2L(isRTL);
      }

      // --- PDF Generation Starts Here ---

      addPageBorder();
      addHeader();
      
      let y = headerHeight;
      const bodyUsableWidth = pageWidth - left - right;
      
      const { title: titleStyle, body: bodyStyle, bodyHeading: bodyHeadingStyle, signature: signatureStyle } = typography;

      const paragraphsRaw = text.split('\n');
      
      const documentTitle = paragraphsRaw.shift() || '';

      const signatureBlockSeparator = documentLanguage === 'fa' ? 'با احترام' : 'Sincerely';
      const signatureStartIndex = paragraphsRaw.findIndex(line => line.trim().startsWith(signatureBlockSeparator));
      const bodyParagraphs = signatureStartIndex !== -1 
        ? paragraphsRaw.slice(0, signatureStartIndex) 
        : paragraphsRaw;
      const signatureLines = signatureStartIndex !== -1 
        ? paragraphsRaw.slice(signatureStartIndex) 
        : [];
      
      const calculatedLineHeight = (fontSize: number) => (fontSize * 0.352778) * lineHeight;

      if (documentTitle.trim()) {
        doc.setFont(fontMap[titleStyle.fontFamily], getFontVariant(titleStyle.fontWeight, titleStyle.isItalic));
        doc.setFontSize(titleStyle.fontSize);
        const titleDir = getTextDirection(documentTitle);
        doc.setR2L(titleDir === 'rtl');
        doc.text(documentTitle, pageWidth / 2, y, { align: 'center', lang: titleDir === 'rtl' ? 'fa' : undefined });
        y += calculatedLineHeight(titleStyle.fontSize) * 1.5;
      }
      
      doc.setFont(fontMap[bodyStyle.fontFamily], getFontVariant(bodyStyle.fontWeight, bodyStyle.isItalic));
      doc.setFontSize(bodyStyle.fontSize);
      const bodyLineHeightMM = calculatedLineHeight(bodyStyle.fontSize);

      const addNewPage = () => {
        doc.addPage();
        addPageBorder();
        y = top;
        doc.setFont(fontMap[bodyStyle.fontFamily], getFontVariant(bodyStyle.fontWeight, bodyStyle.isItalic));
        doc.setFontSize(bodyStyle.fontSize);
        doc.setR2L(documentLanguage === 'fa');
      };

      for (const para of bodyParagraphs) {
        if (y > pageHeight - bottom - bodyLineHeightMM * 3 && para.trim() !== '') { // Reserve more space
           addNewPage();
        }

        if (para.trim() === '') {
            y += bodyLineHeightMM / 2;
            continue;
        }
        
        const trimmedPara = para.trim();
        const isListItem = trimmedPara.startsWith('- ') || trimmedPara.startsWith('* ');
        const isHeadingWithColon = trimmedPara.endsWith(':');
        const isHeadingWithoutColon = !isListItem && (trimmedPara.length > 1 && trimmedPara.length < 50 && !trimmedPara.includes('.'));
        const paraDir = getTextDirection(para);

        if (isHeadingWithColon || isHeadingWithoutColon) {
            y += bodyLineHeightMM * 0.5;
            doc.setFont(fontMap[bodyHeadingStyle.fontFamily], getFontVariant(bodyHeadingStyle.fontWeight, bodyHeadingStyle.isItalic));
            doc.setFontSize(bodyHeadingStyle.fontSize);
            const headingLineHeightMM = calculatedLineHeight(bodyHeadingStyle.fontSize);
            
            const paraLines = doc.splitTextToSize(para, bodyUsableWidth);
            if (y + paraLines.length * headingLineHeightMM > pageHeight - bottom - 40) addNewPage();
            for (const line of paraLines) {
                if (paraDir === 'ltr') {
                    doc.setR2L(false);
                    doc.text(line, left, y, { align: 'left' });
                } else {
                    doc.setR2L(true);
                    doc.text(line, pageWidth - right, y, { align: 'right', lang: 'fa'});
                }
                y += headingLineHeightMM;
            }
            doc.setFont(fontMap[bodyStyle.fontFamily], getFontVariant(bodyStyle.fontWeight, bodyStyle.isItalic));
            doc.setFontSize(bodyStyle.fontSize);
        }
        else if (isListItem) {
            const itemText = trimmedPara.substring(2);
            const indent = 5;
            const paraLines = doc.splitTextToSize(itemText, bodyUsableWidth - indent);
            if (y + paraLines.length * bodyLineHeightMM > pageHeight - bottom - 40) addNewPage();
            
            for (let i = 0; i < paraLines.length; i++) {
                 if (paraDir === 'ltr') {
                    doc.setR2L(false);
                    if (i === 0) doc.text('•', left, y, { align: 'left' });
                    doc.text(paraLines[i], left + indent, y, { align: 'left', lang: 'en'});
                 } else {
                    doc.setR2L(true);
                    if (i === 0) doc.text('•', pageWidth - right, y, { align: 'right' });
                    doc.text(paraLines[i], pageWidth - right - indent, y, { align: 'right', lang: 'fa'});
                 }
                 y += bodyLineHeightMM;
            }
        }
        else {
            const paraLines = doc.splitTextToSize(para, bodyUsableWidth);
            if (y + paraLines.length * bodyLineHeightMM > pageHeight - bottom - 40) addNewPage();
            for (const line of paraLines) {
                 if (paraDir === 'ltr') {
                    doc.setR2L(false);
                    doc.text(line, left, y, { align: 'left' });
                } else {
                    doc.setR2L(true);
                    doc.text(line, pageWidth - right, y, { align: 'right', lang: 'fa'});
                }
                y += bodyLineHeightMM;
            }
        }
      }
      doc.setR2L(documentLanguage === 'fa');

      // --- Signature Block ---
      const signatureLineHeightMM = calculatedLineHeight(signatureStyle.fontSize);
      const requiredHeight = 35; // mm, approx height for the entire signature area

      if (y + requiredHeight > pageHeight - bottom) {
        addNewPage();
      }

      const blockBottomY = pageHeight - bottom - 5; 
      const signatureTextWidth = 50; // mm, width of signature block
      const sealDiameter = 24; // mm

      const isRTL = documentLanguage === 'fa';

      const sealCenterX = isRTL ? left + (sealDiameter / 2) + 5 : pageWidth - right - (sealDiameter / 2) - 5;
      const signatureCenterX = isRTL ? pageWidth - right - (signatureTextWidth / 2) - 5 : left + (signatureTextWidth / 2) + 5;

      // --- Draw Seal ---
      const sealBottomY = blockBottomY;
      const sealCenterY = sealBottomY - (sealDiameter / 2);
      doc.setLineDashPattern([1.5, 1.5], 0);
      doc.setDrawColor(180, 180, 180);
      doc.circle(sealCenterX, sealCenterY, sealDiameter / 2);
      doc.setLineDashPattern([], 0);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      const sealText = isRTL ? 'محل مهر' : 'Seal / Stamp';
      doc.setR2L(isRTL);
      doc.text(sealText, sealCenterX, sealCenterY, { align: 'center', lang: isRTL ? 'fa' : undefined });

      // --- Draw Signature ---
      let currentY = blockBottomY;

      // Signature text lines
      if (signatureLines.length > 0) {
          doc.setFont(fontMap[signatureStyle.fontFamily], getFontVariant(signatureStyle.fontWeight, signatureStyle.isItalic));
          doc.setFontSize(signatureStyle.fontSize);
          doc.setTextColor(50, 50, 50);
          
          let textY = currentY;
          [...signatureLines].reverse().forEach(line => {
              if (line.trim()) {
                  const lineDir = getTextDirection(line.trim());
                  doc.setR2L(lineDir === 'rtl');
                  doc.text(line.trim(), signatureCenterX, textY, { align: 'center', lang: lineDir === 'rtl' ? 'fa' : undefined });
                  textY -= signatureLineHeightMM;
              }
          });
      }
      currentY -= (signatureLines.length * signatureLineHeightMM) + 2; 

      // Dotted line for signature
      const signatureLineWidth = 48;
      doc.setLineDashPattern([1, 1], 0);
      doc.setDrawColor(128, 128, 128);
      doc.setLineWidth(0.3);
      doc.line(signatureCenterX - signatureLineWidth/2, currentY, signatureCenterX + signatureLineWidth/2, currentY);
      doc.setLineDashPattern([], 0);
      currentY -= 3; 

      // "Signature" label
      const signatureLabel = isRTL ? 'محل امضا' : 'Signature';
      doc.setR2L(isRTL);
      doc.setFont(fontMap[signatureStyle.fontFamily], getFontVariant(400, false));
      doc.setFontSize(signatureStyle.fontSize - 2);
      doc.setTextColor(128, 128, 128);
      doc.text(signatureLabel, signatureCenterX, currentY, { align: 'center', lang: isRTL ? 'fa' : undefined });


      const totalPages = doc.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        addFooter(i, totalPages);
      }

      doc.save(`${fileName.trim()}.pdf`);
      resolve();
    } catch (error) {
      console.error("Failed to generate PDF:", error);
      reject(error);
    }
  });
};
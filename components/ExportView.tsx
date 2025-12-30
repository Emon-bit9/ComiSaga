import React, { useState } from 'react';
import type { ComicPanel } from '../types';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { LoadingSpinner } from './LoadingSpinner';

interface ExportViewProps {
  panels: ComicPanel[];
  onBack: () => void;
  comicTitle: string;
  author: string;
}

const getTailPath = (panel: ComicPanel, parentWidth: number, parentHeight: number) => {
    const { bubbleState } = panel;
    const needsTail = !['thought', 'narration', 'internal'].includes(bubbleState.shape);
    if (!needsTail) return "";

    const bubbleCenterX = (bubbleState.x / 100) * parentWidth + bubbleState.width / 2;
    const bubbleCenterY = (bubbleState.y / 100) * parentHeight + bubbleState.height / 2;

    const tailTipX = (bubbleState.tail.x / 100) * parentWidth;
    const tailTipY = (bubbleState.tail.y / 100) * parentHeight;
    
    const dx = tailTipX - bubbleCenterX;
    const dy = tailTipY - bubbleCenterY;
    const angle = Math.atan2(dy, dx);
    
    const anchorX = bubbleCenterX + (bubbleState.width / 2) * Math.cos(angle);
    const anchorY = bubbleCenterY + (bubbleState.height / 2) * Math.sin(angle);
    
    const perpAngle = angle + Math.PI / 2;
    const tailWidth = 15;
    const baseP1X = anchorX + tailWidth * Math.cos(perpAngle);
    const baseP1Y = anchorY + tailWidth * Math.sin(perpAngle);
    const baseP2X = anchorX - tailWidth * Math.cos(perpAngle);
    const baseP2Y = anchorY - tailWidth * Math.sin(perpAngle);
    
    return `M${tailTipX},${tailTipY} L${baseP1X},${baseP1Y} L${baseP2X},${baseP2Y} Z`;
}

export const ExportView: React.FC<ExportViewProps> = ({ panels, onBack, comicTitle, author }) => {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    const pageElements = document.querySelectorAll('.pdf-page');
    if (pageElements.length === 0) return;

    setIsGeneratingPdf(true);
    
    const firstPageElement = pageElements[0] as HTMLElement;
    const pageWidth = firstPageElement.offsetWidth;
    const pageHeight = firstPageElement.offsetHeight;

    const pdf = new jsPDF({
        orientation: pageWidth > pageHeight ? 'landscape' : 'portrait',
        unit: 'px',
        format: [pageWidth, pageHeight],
    });

    for (let i = 0; i < pageElements.length; i++) {
        const pageElement = pageElements[i] as HTMLElement;
        try {
            const canvas = await html2canvas(pageElement, {
                scale: 2,
                backgroundColor: '#ffffff',
                useCORS: true,
                logging: false,
            });

            if (i > 0) {
                pdf.addPage([pageWidth, pageHeight], pageWidth > pageHeight ? 'landscape' : 'portrait');
            }
            
            const imgData = canvas.toDataURL('image/png');
            pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight);

        } catch (error) {
            console.error(`Error processing page ${i + 1}:`, error);
            alert(`Sorry, there was an error processing page ${i + 1}. The PDF could not be completed.`);
            setIsGeneratingPdf(false);
            return;
        }
    }

    pdf.save(`${comicTitle.replace(/\s+/g, '_').toLowerCase()}.pdf`);
    setIsGeneratingPdf(false);
  };

  const coverPanel = panels[0];
  const contentPanels = panels.slice(1);
  const pages: ComicPanel[][] = [];
  if (contentPanels.length > 0) {
      for (let i = 0; i < contentPanels.length; i += 4) {
          pages.push(contentPanels.slice(i, i + 4));
      }
  }

  // Page: 800x1066. Padding: 30px. Grid Gap: 30px.
  // Content area: 740x1006.
  // Cell width: (740 - 30) / 2 = 355
  // Cell height: (1006 - 30) / 2 = 488
  const GRID_CELL_WIDTH = 355;
  const GRID_CELL_HEIGHT = 488;

  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="flex flex-wrap justify-between items-center mb-8 gap-4 no-print">
        <h2 className="font-bangers text-5xl font-normal text-indigo-400">{comicTitle}</h2>
        <div className="flex gap-2 flex-wrap">
          <button onClick={onBack} className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded-lg">
            Back to Editor
          </button>
          <button onClick={handleDownloadPdf} disabled={isGeneratingPdf} className="bg-green-600 hover:bg-green-700 disabled:bg-green-800 text-white font-bold py-2 px-4 rounded-lg flex items-center justify-center min-w-[180px]">
            {isGeneratingPdf ? <><LoadingSpinner /> <span className="ml-2">Generating PDF...</span></> : 'Download as PDF'}
          </button>
        </div>
      </div>

      <div id="printable-area">
        {/* Cover Page */}
        {coverPanel && (
            <div id="page-container-1" className="pdf-page cover-page">
                <h1 className="cover-title">{comicTitle}</h1>
                <h2 className="cover-author">{author}</h2>
                <div className="cover-image-container">
                    <img src={`data:image/png;base64,${coverPanel.imageUrl}`} alt="Comic Cover" />
                </div>
            </div>
        )}

        {/* Content Pages */}
        {pages.map((pagePanels, pageIndex) => (
            <div key={pageIndex} id={`page-container-${pageIndex + 2}`} className="pdf-page grid-page">
                <div className="panel-grid">
                    {pagePanels.map((panel) => (
                        <div key={panel.id} className="grid-cell">
                            <div className="panel-content-wrapper">
                                <img src={`data:image/png;base64,${panel.imageUrl}`} alt={`Comic panel`} />
                                {panel.dialogue && (
                                    <>
                                        <div
                                            className={`speech-bubble ${panel.bubbleState.shape}-bubble export-bubble`}
                                            style={{
                                                left: `${panel.bubbleState.x}%`,
                                                top: `${panel.bubbleState.y}%`,
                                                width: `${panel.bubbleState.width}px`,
                                                height: `${panel.bubbleState.height}px`,
                                                transform: `rotate(${panel.bubbleState.rotation}deg)`,
                                            }}
                                        >
                                            <div className="dialogue-text">{panel.dialogue}</div>
                                        </div>
                                        <svg
                                            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 9, overflow: 'visible' }}
                                        >
                                            <path
                                                d={getTailPath(panel, GRID_CELL_WIDTH, GRID_CELL_HEIGHT)}
                                                className={`bubble-tail ${panel.bubbleState.shape}-tail`}
                                            />
                                        </svg>
                                    </>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        ))}
      </div>
    </div>
  );
};
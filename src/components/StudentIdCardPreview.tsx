import React from 'react';
import { formatShsForm } from '../data/learningAreas';
import { STUDENT_PASSPORT_PHOTO } from '../data/seedData';
import { StudentProfile } from '../types';
import { TtuCrest } from './TtuCrest';

export interface IdCardMetadata {
  academicYear: string;
  issueDate: string;
  validUntil: string;
  boardingStatus?: string;
  registrarContact?: string;
  cardSerial?: string;
}

export function buildCardSerial(student: StudentProfile, academicYear: string): string {
  const yearToken = academicYear.split('/')[0]?.slice(-2) || '26';
  const cleanIdx = student.indexNumber.replace(/[^A-Z0-9]/gi, '').slice(-7);
  return `NATS-ID-${yearToken}-${cleanIdx}`;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildQrGrid(seedText: string, size = 21): boolean[][] {
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const drawFinder = (top: number, left: number) => {
    for (let r = 0; r < 7; r += 1) {
      for (let c = 0; c < 7; c += 1) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[top + r][left + c] = isBorder || isInner;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  let state = hashString(seedText) || 1337;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      grid[r][c] = (state & 1) === 1;
    }
  }
  return grid;
}

function buildBarcodeBars(seedText: string): number[] {
  const bars: number[] = [];
  for (let i = 0; i < seedText.length; i += 1) {
    const code = seedText.charCodeAt(i);
    bars.push((code % 3) + 1);
    bars.push(((code >> 2) % 2) + 1);
    bars.push(((code >> 4) % 3) + 1);
  }
  return bars;
}

export const VerificationQrMatrix: React.FC<{
  value: string;
  size?: number;
  className?: string;
}> = ({ value, size = 56, className = '' }) => {
  const grid = React.useMemo(() => buildQrGrid(value, 21), [value]);
  const cell = 100 / 21;

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={`bg-white p-1 border border-[#CBD6CF] rounded-[3px] shrink-0 ${className}`}
      aria-label={`Verification QR code for ${value}`}
    >
      <rect width="100" height="100" fill="#FFFFFF" />
      {grid.map((row, rIdx) =>
        row.map((filled, cIdx) =>
          filled ? (
            <rect
              key={`${rIdx}-${cIdx}`}
              x={cIdx * cell}
              y={rIdx * cell}
              width={cell + 0.15}
              height={cell + 0.15}
              fill="#14221B"
            />
          ) : null
        )
      )}
    </svg>
  );
};

export const VerificationBarcode: React.FC<{ value: string }> = ({ value }) => {
  const bars = React.useMemo(() => buildBarcodeBars(value), [value]);
  let cursor = 4;
  const totalWidth = bars.reduce((sum, w) => sum + w * 2.2 + 1.8, 8);

  return (
    <div className="bg-white border border-[#DFE6E1] rounded-[3px] px-2.5 py-1.5 flex flex-col items-center">
      <svg
        viewBox={`0 0 ${Math.max(120, totalWidth)} 28`}
        className="w-full h-6"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {bars.map((w, idx) => {
          const x = cursor;
          const barW = w * 2.1;
          cursor += barW + 1.8;
          return idx % 2 === 0 ? (
            <rect key={idx} x={x} y={1} width={barW} height={26} fill="#14221B" />
          ) : null;
        })}
      </svg>
      <span className="text-[9.5px] font-mono-num tracking-[0.18em] text-[#14221B] mt-0.5">
        *{value}*
      </span>
    </div>
  );
};

export const StudentIdCardFront: React.FC<{
  student: StudentProfile;
  meta: IdCardMetadata;
}> = ({ student, meta }) => {
  const serial = meta.cardSerial || buildCardSerial(student, meta.academicYear);
  const standingText = student.inSchool
    ? 'ACTIVE STUDENT'
    : student.isAlumni
    ? `ALUMNI · ${student.alumniYear || 'GRADUATED'}`
    : 'COMPLETED';

  return (
    <div className="w-full max-w-[380px] aspect-[1.586/1] bg-white border border-[#B8C7BD] rounded-[10px] overflow-hidden shadow-xs flex flex-col justify-between text-[#14221B] select-none print:shadow-none">
      {/* Header Band */}
      <div className="bg-[#134229] text-white px-3.5 py-2 border-b-[3px] border-[#E8CA43] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <TtuCrest variant="dark" className="w-8 h-8 shrink-0" />
          <div className="min-w-0 leading-tight">
            <p className="font-display font-bold text-[10.5px] tracking-wide uppercase truncate">
              Nkroful Agric Technical SHS
            </p>
            <p className="text-[9px] text-[#F2DC5D] uppercase tracking-[0.14em] font-semibold">
              Official Student Identity Card
            </p>
          </div>
        </div>
        <span className="text-[9px] font-mono-num text-white/90 shrink-0">
          {meta.academicYear}
        </span>
      </div>

      {/* Body */}
      <div className="flex-1 px-3.5 py-2.5 flex items-center gap-3 min-h-0">
        {/* Passport Photo */}
        <div className="shrink-0 flex flex-col items-center gap-1">
          <div className="w-[74px] h-[92px] rounded-[4px] overflow-hidden border border-[#9EB8A7] bg-[#F4F7F5]">
            <img
              src={student.photoUrl || STUDENT_PASSPORT_PHOTO}
              alt={student.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <span
            className={`text-[8px] font-bold uppercase tracking-wider ${
              student.inSchool ? 'text-[#134229]' : 'text-amber-700'
            }`}
          >
            {standingText}
          </span>
        </div>

        {/* Identity Details */}
        <div className="flex-1 min-w-0 space-y-1 text-[10.5px]">
          <div>
            <p className="text-[8.5px] uppercase tracking-wider text-[#56665D]">
              Student Name
            </p>
            <p className="font-display font-bold text-[12px] text-[#14221B] uppercase leading-tight truncate">
              {student.name}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <div className="min-w-0">
              <p className="text-[8px] uppercase tracking-wider text-[#56665D]">
                Index No.
              </p>
              <p className="font-mono-num font-bold text-[10.5px] text-[#134229] truncate">
                {student.indexNumber}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[8px] uppercase tracking-wider text-[#56665D]">
                Form / Class
              </p>
              <p className="font-semibold text-[10px] text-[#14221B] truncate">
                {formatShsForm(student.level)}
                {student.className ? ` · ${student.className}` : ''}
              </p>
            </div>
          </div>

          <div>
            <p className="text-[8px] uppercase tracking-wider text-[#56665D]">
              Learning Area / Programme
            </p>
            <p className="text-[9.5px] font-medium text-[#2D3C34] uppercase leading-tight line-clamp-1">
              {student.programme}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5 text-[9px] text-[#4B5B52]">
            <span>
              Sex: <strong className="text-[#14221B]">{student.gender || 'N/A'}</strong>
            </span>
            <span>
              Valid: <strong className="font-mono-num text-[#14221B]">{meta.validUntil}</strong>
            </span>
          </div>
        </div>

        {/* QR Code */}
        <div className="shrink-0 flex flex-col items-center gap-0.5">
          <VerificationQrMatrix
            value={`${student.indexNumber}|${student.name}|${meta.academicYear}`}
            size={48}
          />
          <span className="text-[7.5px] font-mono-num text-[#56665D]">VERIFY</span>
        </div>
      </div>

      {/* Footer Strip */}
      <div className="bg-[#F4F7F5] px-3.5 py-1.5 border-t border-[#DFE6E1] flex items-center justify-between text-[9px] text-[#4B5B52]">
        <span className="font-mono-num">SN: {serial}</span>
        <span className="font-semibold text-[#134229]">
          {meta.boardingStatus || 'Nkroful Campus · Western Region'}
        </span>
      </div>
    </div>
  );
};

export const StudentIdCardBack: React.FC<{
  student: StudentProfile;
  meta: IdCardMetadata;
}> = ({ student, meta }) => {
  return (
    <div className="w-full max-w-[380px] aspect-[1.586/1] bg-white border border-[#B8C7BD] rounded-[10px] overflow-hidden shadow-xs flex flex-col justify-between text-[#14221B] select-none print:shadow-none">
      {/* Top Strip */}
      <div className="bg-[#134229] text-white px-3.5 py-1.5 border-b-2 border-[#E8CA43] flex items-center justify-between text-[9.5px]">
        <span className="font-display font-bold tracking-wider uppercase">
          Knowledge, Integrity, Service
        </span>
        <span className="text-[#F2DC5D] font-mono-num">
          Issued {meta.issueDate}
        </span>
      </div>

      {/* Middle Policy & Signatures */}
      <div className="flex-1 px-4 py-2.5 flex flex-col justify-between gap-2 text-[9.5px]">
        <p className="text-[#4B5B52] leading-snug text-center">
          This card identifies the bearer as a registered member of{' '}
          <strong className="text-[#14221B]">
            Nkroful Agricultural Senior High Technical School
          </strong>
          . It is non-transferable and remains the property of the School. If found,
          return immediately to the Registrar&rsquo;s Office, P.O. Box 12, Nkroful,
          Western Region.
        </p>

        <VerificationBarcode value={student.indexNumber} />

        <div className="grid grid-cols-2 gap-4 items-end pt-0.5 text-[9px]">
          <div>
            <p className="text-[#56665D]">Registrar Desk:</p>
            <p className="font-semibold text-[#14221B] font-mono-num">
              {meta.registrarContact || '+233 (0) 31 209 4120'}
            </p>
          </div>
          <div className="text-right">
            <div className="border-b border-[#6E8076] pb-0.5 font-display italic text-[10.5px] text-[#134229]">
              Registrar / Headmaster
            </div>
            <p className="text-[8px] uppercase tracking-wider text-[#56665D] mt-0.5">
              Authorized Signature
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Strip */}
      <div className="bg-[#F4F7F5] px-3.5 py-1.5 border-t border-[#DFE6E1] flex items-center justify-between text-[9px] text-[#4B5B52]">
        <span className="font-mono-num">{student.indexNumber}</span>
        <span>Valid Until {meta.validUntil}</span>
      </div>
    </div>
  );
};

function loadHtmlImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function downloadStudentIdCardPng(params: {
  student: StudentProfile;
  meta: IdCardMetadata;
  includeBack?: boolean;
}): Promise<void> {
  const { student, meta, includeBack = true } = params;
  const cardW = 1012;
  const cardH = 638;
  const pad = 40;
  const gap = 36;
  const totalW = cardW + pad * 2;
  const totalH = includeBack ? cardH * 2 + gap + pad * 2 : cardH + pad * 2;

  const canvas = document.createElement('canvas');
  canvas.width = totalW;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#F4F6F4';
  ctx.fillRect(0, 0, totalW, totalH);

  const [photoImg, crestImg] = await Promise.all([
    loadHtmlImage(student.photoUrl || STUDENT_PASSPORT_PHOTO),
    loadHtmlImage('/assets/aistudio/logo_e477c03a.jpg'),
  ]);

  const drawFront = (ox: number, oy: number) => {
    ctx.save();
    drawRoundedRect(ctx, ox, oy, cardW, cardH, 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#B8C7BD';
    ctx.stroke();
    ctx.clip();

    // Header band
    ctx.fillStyle = '#134229';
    ctx.fillRect(ox, oy, cardW, 118);
    ctx.fillStyle = '#E8CA43';
    ctx.fillRect(ox, oy + 118, cardW, 7);

    if (crestImg) {
      ctx.save();
      drawRoundedRect(ctx, ox + 32, oy + 20, 78, 78, 39);
      ctx.clip();
      ctx.drawImage(crestImg, ox + 32, oy + 20, 78, 78);
      ctx.restore();
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('NKROFUL AGRIC TECHNICAL SHS', ox + 130, oy + 56);
    ctx.fillStyle = '#F2DC5D';
    ctx.font = '600 18px "Public Sans", sans-serif';
    ctx.fillText('OFFICIAL STUDENT IDENTITY CARD', ox + 130, oy + 88);

    ctx.fillStyle = '#E2ECE6';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(meta.academicYear, ox + cardW - 34, oy + 68);
    ctx.textAlign = 'left';

    // Passport frame
    const px = ox + 36;
    const py = oy + 158;
    const pw = 216;
    const ph = 270;
    ctx.fillStyle = '#F4F7F5';
    drawRoundedRect(ctx, px, py, pw, ph, 10);
    ctx.fill();
    if (photoImg) {
      ctx.save();
      drawRoundedRect(ctx, px, py, pw, ph, 10);
      ctx.clip();
      const srcRatio = photoImg.width / Math.max(1, photoImg.height);
      const dstRatio = pw / ph;
      let sx = 0;
      let sy = 0;
      let sw = photoImg.width;
      let sh = photoImg.height;
      if (srcRatio > dstRatio) {
        sw = photoImg.height * dstRatio;
        sx = (photoImg.width - sw) / 2;
      } else {
        sh = photoImg.width / dstRatio;
        sy = 0;
      }
      ctx.drawImage(photoImg, sx, sy, sw, sh, px, py, pw, ph);
      ctx.restore();
    }
    ctx.strokeStyle = '#9EB8A7';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, px, py, pw, ph, 10);
    ctx.stroke();

    const standingText = student.inSchool
      ? 'ACTIVE STUDENT'
      : student.isAlumni
      ? `ALUMNI · ${student.alumniYear || 'GRADUATED'}`
      : 'COMPLETED';
    ctx.fillStyle = student.inSchool ? '#134229' : '#B45309';
    ctx.font = '700 17px "Public Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(standingText, px + pw / 2, py + ph + 30);
    ctx.textAlign = 'left';

    // Student details
    const dx = ox + 284;
    ctx.fillStyle = '#56665D';
    ctx.font = '600 16px "Public Sans", sans-serif';
    ctx.fillText('STUDENT NAME', dx, oy + 178);
    ctx.fillStyle = '#14221B';
    ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(student.name.toUpperCase().slice(0, 30), dx, oy + 214);

    ctx.fillStyle = '#56665D';
    ctx.font = '600 16px "Public Sans", sans-serif';
    ctx.fillText('INDEX NUMBER', dx, oy + 266);
    ctx.fillStyle = '#134229';
    ctx.font = '700 25px "JetBrains Mono", monospace';
    ctx.fillText(student.indexNumber, dx, oy + 300);

    ctx.fillStyle = '#56665D';
    ctx.font = '600 16px "Public Sans", sans-serif';
    ctx.fillText('FORM & CLASS', dx + 275, oy + 266);
    ctx.fillStyle = '#14221B';
    ctx.font = '600 22px "Public Sans", sans-serif';
    const formClass = `${formatShsForm(student.level)}${
      student.className ? ` · ${student.className}` : ''
    }`;
    ctx.fillText(formClass.slice(0, 22), dx + 275, oy + 300);

    ctx.fillStyle = '#56665D';
    ctx.font = '600 16px "Public Sans", sans-serif';
    ctx.fillText('LEARNING AREA / PROGRAMME', dx, oy + 354);
    ctx.fillStyle = '#2D3C34';
    ctx.font = '600 22px "Public Sans", sans-serif';
    ctx.fillText(student.programme.toUpperCase().slice(0, 34), dx, oy + 388);

    ctx.fillStyle = '#4B5B52';
    ctx.font = '500 18px "Public Sans", sans-serif';
    ctx.fillText(`Gender: ${student.gender || 'N/A'}`, dx, oy + 444);
    ctx.fillText(`Valid Until: ${meta.validUntil}`, dx + 220, oy + 444);

    // QR Code on right
    const qrGrid = buildQrGrid(
      `${student.indexNumber}|${student.name}|${meta.academicYear}`,
      21
    );
    const qrSize = 148;
    const qx = ox + cardW - qrSize - 36;
    const qy = oy + 340;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qx - 8, qy - 8, qrSize + 16, qrSize + 16);
    ctx.strokeStyle = '#CBD6CF';
    ctx.lineWidth = 2;
    ctx.strokeRect(qx - 8, qy - 8, qrSize + 16, qrSize + 16);
    const cell = qrSize / 21;
    ctx.fillStyle = '#14221B';
    qrGrid.forEach((row, rIdx) => {
      row.forEach((filled, cIdx) => {
        if (filled) {
          ctx.fillRect(
            qx + cIdx * cell,
            qy + rIdx * cell,
            Math.ceil(cell),
            Math.ceil(cell)
          );
        }
      });
    });

    // Footer bar
    ctx.fillStyle = '#F4F7F5';
    ctx.fillRect(ox, oy + cardH - 64, cardW, 64);
    ctx.strokeStyle = '#DFE6E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox, oy + cardH - 64);
    ctx.lineTo(ox + cardW, oy + cardH - 64);
    ctx.stroke();

    const serial = meta.cardSerial || buildCardSerial(student, meta.academicYear);
    ctx.fillStyle = '#4B5B52';
    ctx.font = '600 19px "JetBrains Mono", monospace';
    ctx.fillText(`SN: ${serial}`, ox + 36, oy + cardH - 25);
    ctx.fillStyle = '#134229';
    ctx.font = '600 19px "Public Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(
      meta.boardingStatus || 'Nkroful Campus · Western Region',
      ox + cardW - 36,
      oy + cardH - 25
    );
    ctx.textAlign = 'left';
    ctx.restore();
  };

  const drawBack = (ox: number, oy: number) => {
    ctx.save();
    drawRoundedRect(ctx, ox, oy, cardW, cardH, 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#B8C7BD';
    ctx.stroke();
    ctx.clip();

    ctx.fillStyle = '#134229';
    ctx.fillRect(ox, oy, cardW, 74);
    ctx.fillStyle = '#E8CA43';
    ctx.fillRect(ox, oy + 74, cardW, 6);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('KNOWLEDGE, INTEGRITY, SERVICE', ox + 36, oy + 46);
    ctx.fillStyle = '#F2DC5D';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`ISSUED ${meta.issueDate}`, ox + cardW - 36, oy + 46);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#4B5B52';
    ctx.font = '500 22px "Public Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'This card identifies the bearer as a registered member of',
      ox + cardW / 2,
      oy + 148
    );
    ctx.fillStyle = '#14221B';
    ctx.font = '700 23px "Public Sans", sans-serif';
    ctx.fillText(
      'Nkroful Agricultural Senior High Technical School.',
      ox + cardW / 2,
      oy + 184
    );
    ctx.fillStyle = '#4B5B52';
    ctx.font = '500 21px "Public Sans", sans-serif';
    ctx.fillText(
      "If found, return immediately to the Registrar's Office, P.O. Box 12, Nkroful.",
      ox + cardW / 2,
      oy + 220
    );

    // Barcode box
    const bars = buildBarcodeBars(student.indexNumber);
    const bx = ox + 110;
    const by = oy + 266;
    const bw = cardW - 220;
    const bh = 124;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#DFE6E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);

    const rawTotal = bars.reduce((s, w) => s + w * 2.1 + 1.8, 0);
    const scale = (bw - 80) / Math.max(1, rawTotal);
    let cursor = bx + 40;
    ctx.fillStyle = '#14221B';
    bars.forEach((w, idx) => {
      const segW = w * 2.1 * scale;
      if (idx % 2 === 0) {
        ctx.fillRect(cursor, by + 18, Math.max(2, segW), 62);
      }
      cursor += segW + 1.8 * scale;
    });

    ctx.fillStyle = '#14221B';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(`*${student.indexNumber}*`, ox + cardW / 2, by + 108);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#56665D';
    ctx.font = '500 19px "Public Sans", sans-serif';
    ctx.fillText('Registrar Desk:', ox + 42, oy + 462);
    ctx.fillStyle = '#14221B';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(
      meta.registrarContact || '+233 (0) 31 209 4120',
      ox + 42,
      oy + 494
    );

    ctx.textAlign = 'right';
    ctx.fillStyle = '#134229';
    ctx.font = 'italic 600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Registrar / Headmaster', ox + cardW - 42, oy + 478);
    ctx.strokeStyle = '#6E8076';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox + cardW - 340, oy + 488);
    ctx.lineTo(ox + cardW - 42, oy + 488);
    ctx.stroke();
    ctx.fillStyle = '#56665D';
    ctx.font = '600 16px "Public Sans", sans-serif';
    ctx.fillText('AUTHORIZED SIGNATURE', ox + cardW - 42, oy + 514);
    ctx.textAlign = 'left';

    // Footer bar
    ctx.fillStyle = '#F4F7F5';
    ctx.fillRect(ox, oy + cardH - 64, cardW, 64);
    ctx.strokeStyle = '#DFE6E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox, oy + cardH - 64);
    ctx.lineTo(ox + cardW, oy + cardH - 64);
    ctx.stroke();
    ctx.fillStyle = '#4B5B52';
    ctx.font = '600 19px "JetBrains Mono", monospace';
    ctx.fillText(student.indexNumber, ox + 36, oy + cardH - 25);
    ctx.textAlign = 'right';
    ctx.font = '600 19px "Public Sans", sans-serif';
    ctx.fillText(`Valid Until ${meta.validUntil}`, ox + cardW - 36, oy + cardH - 25);
    ctx.textAlign = 'left';
    ctx.restore();
  };

  drawFront(pad, pad);
  if (includeBack) {
    drawBack(pad, pad + cardH + gap);
  }

  const safeIdx = student.indexNumber.replace(/[^A-Za-z0-9_-]/g, '_');
  const link = document.createElement('a');
  link.download = `NATS_Student_ID_${safeIdx}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

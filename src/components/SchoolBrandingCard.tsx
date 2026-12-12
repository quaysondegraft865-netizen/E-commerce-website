import React, { useEffect, useState } from 'react';
import { Check, Trash2, Upload } from 'lucide-react';
import { SchoolTenant } from '../types';
import { processSchoolLogoUpload } from '../utils/imageUpload';
import { SCHOOL_THEME_PRESETS } from '../utils/tenantDatabase';
import { SchoolLogo } from './SchoolLogo';

interface SchoolBrandingCardProps {
  school: SchoolTenant;
  onSave: (updates: Partial<SchoolTenant>) => void;
}

export const SchoolBrandingCard: React.FC<SchoolBrandingCardProps> = ({
  school,
  onSave,
}) => {
  const [shortName, setShortName] = useState(school.shortName);
  const [motto, setMotto] = useState(school.motto || '');
  const [primaryColor, setPrimaryColor] = useState(school.primaryColor);
  const [accentColor, setAccentColor] = useState(school.accentColor);
  const [logoUrl, setLogoUrl] = useState<string | undefined>(school.logoUrl);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setShortName(school.shortName);
    setMotto(school.motto || '');
    setPrimaryColor(school.primaryColor);
    setAccentColor(school.accentColor);
    setLogoUrl(school.logoUrl);
    setError(null);
    setSavedNotice(null);
  }, [school.id, school.shortName, school.motto, school.primaryColor, school.accentColor, school.logoUrl]);

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setSavedNotice(null);
    setUploading(true);
    try {
      const result = await processSchoolLogoUpload(file);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setLogoUrl(result.dataUrl);
      onSave({ logoUrl: result.dataUrl });
      setSavedNotice('School logo updated across login, sidebars, and the school switcher.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveLogo = () => {
    setLogoUrl('');
    onSave({ logoUrl: '' });
    setSavedNotice('Custom logo removed. Default crest restored.');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    onSave({
      shortName: shortName.trim() || school.shortName,
      motto: motto.trim(),
      primaryColor,
      accentColor,
      logoUrl: logoUrl ?? '',
    });
    setSavedNotice('School branding saved.');
  };

  const previewSchool = {
    ...school,
    shortName: shortName || school.shortName,
    primaryColor,
    accentColor,
    logoUrl,
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-[#DFE6E1] rounded-[4px] p-6 space-y-5"
    >
      <div className="border-b border-slate-100 pb-3">
        <h2 className="font-display font-semibold text-base text-[#1E293B]">
          School Logo &amp; Brand Identity
        </h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          Upload your official school crest (PNG, JPG, WebP, or SVG) and manage colours shown on
          your dedicated login page, sidebars, and landing page card.
        </p>
      </div>

      {error && (
        <p className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-[4px]">
          {error}
        </p>
      )}
      {savedNotice && (
        <p className="p-3 text-xs text-[#134229] bg-[#EAF2EC] border border-[#C6DBC9] rounded-[4px] flex items-center gap-2">
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>{savedNotice}</span>
        </p>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="flex items-center gap-3 shrink-0">
          <SchoolLogo school={previewSchool} variant="light" className="w-16 h-16" />
          <div
            className="px-3.5 py-2.5 rounded-[4px] flex items-center gap-2.5 text-white max-w-[220px]"
            style={{
              backgroundColor: primaryColor,
              borderBottom: `2px solid ${accentColor}`,
            }}
          >
            <SchoolLogo school={previewSchool} variant="dark" className="w-10 h-10 shrink-0" />
            <span className="font-display font-bold text-[10.5px] leading-tight line-clamp-2">
              {previewSchool.shortName}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#134229] hover:bg-[#0D301D] text-white font-semibold rounded-[4px] cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? 'Processing logo...' : 'Upload School Logo'}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleLogoFile}
              disabled={uploading}
              className="hidden"
            />
          </label>
          {logoUrl && (
            <button
              type="button"
              onClick={handleRemoveLogo}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-[4px] font-medium cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove Logo</span>
            </button>
          )}
          <span className="text-[11px] text-[#64748B] w-full">
            Automatically resized to fit cleanly without distorting the crest. Max upload 5 MB.
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs pt-2 border-t border-slate-100">
        <label className="space-y-1">
          <span className="font-medium text-[#475569]">Short Display Name</span>
          <input
            type="text"
            value={shortName}
            onChange={(e) => setShortName(e.target.value)}
            maxLength={60}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-[4px]"
          />
        </label>
        <label className="space-y-1">
          <span className="font-medium text-[#475569]">School Motto</span>
          <input
            type="text"
            value={motto}
            onChange={(e) => setMotto(e.target.value)}
            maxLength={120}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-[4px]"
          />
        </label>
        <label className="space-y-1">
          <span className="font-medium text-[#475569]">Primary Colour</span>
          <input
            type="color"
            value={primaryColor}
            onChange={(e) => setPrimaryColor(e.target.value)}
            className="w-full h-[38px] px-1 py-0.5 border border-slate-300 rounded-[4px] bg-white cursor-pointer"
          />
        </label>
        <label className="space-y-1">
          <span className="font-medium text-[#475569]">Accent Colour</span>
          <input
            type="color"
            value={accentColor}
            onChange={(e) => setAccentColor(e.target.value)}
            className="w-full h-[38px] px-1 py-0.5 border border-slate-300 rounded-[4px] bg-white cursor-pointer"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {SCHOOL_THEME_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              title={preset.label}
              onClick={() => {
                setPrimaryColor(preset.primary);
                setAccentColor(preset.accent);
              }}
              className="w-6 h-6 rounded-[3px] border border-slate-300 cursor-pointer"
              style={{
                backgroundColor: preset.primary,
                borderBottom: `4px solid ${preset.accent}`,
              }}
            />
          ))}
        </div>
        <button
          type="submit"
          className="px-4 py-2 text-xs font-semibold text-white rounded-[4px] hover:opacity-95 cursor-pointer"
          style={{ backgroundColor: primaryColor }}
        >
          Save Branding
        </button>
      </div>
    </form>
  );
};

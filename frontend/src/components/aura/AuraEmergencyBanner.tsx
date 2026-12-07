import React from 'react';
import { AlertTriangle, MailCheck, PhoneCall } from 'lucide-react';
import type { ChatMessage } from '../../types';

export interface EmailedContactSummary {
  name: string;
  email: string;
  phone?: string;
}

export function extractSosAttachmentInfo(msg: ChatMessage): {
  isSosAttachment: boolean;
  emailedContacts: EmailedContactSummary[];
  sosEventId?: string;
} {
  const sosAtt = msg.attachments?.find((a) => a.type === 'sos');
  if (!sosAtt) {
    return { isSosAttachment: false, emailedContacts: [] };
  }
  try {
    const parsed = JSON.parse(sosAtt.name);
    return {
      isSosAttachment: true,
      sosEventId: parsed?.sosEventId,
      emailedContacts: Array.isArray(parsed?.emailedContacts) ? parsed.emailedContacts : [],
    };
  } catch {
    return { isSosAttachment: true, emailedContacts: [] };
  }
}

export function isEmergencyMessage(msg: ChatMessage): boolean {
  if (msg.sender === 'user') return false;
  if (msg.attachments?.some((a) => a.type === 'sos')) return true;
  return (
    msg.content.includes('URGENT HEALTH ALERT') ||
    msg.content.includes('EMERGENCY MEDICAL WARNING') ||
    msg.content.includes('అత్యవసర ఆరోగ్య హెచ్చరిక') ||
    (msg.content.includes('112') && msg.content.includes('Ambulance'))
  );
}

interface AuraEmergencyBannerProps {
  message: ChatMessage;
  language?: 'en' | 'te';
}

export const AuraEmergencyBanner: React.FC<AuraEmergencyBannerProps> = ({
  message,
  language = 'en',
}) => {
  const { emailedContacts } = extractSosAttachmentInfo(message);

  return (
    <div className="mt-3 p-3 rounded-xl bg-white border border-red-300 shadow-xs space-y-2.5">
      <div className="flex items-center gap-2 text-red-700 font-bold text-xs pb-1.5 border-b border-red-100">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>
          {language === 'te'
            ? 'తక్షణ అత్యవసర వైద్య సహాయం (India Hotlines)'
            : 'Immediate Medical Hotlines (India)'}
        </span>
      </div>

      {emailedContacts.length > 0 && (
        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          <div className="flex items-center gap-1.5 font-bold text-emerald-800 mb-1">
            <MailCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              {language === 'te'
                ? 'అత్యవసర కుటుంబ సభ్యులకు ఇమెయిల్ పంపబడింది:'
                : 'Emergency Email Alerts Sent Automatically:'}
            </span>
          </div>
          <ul className="space-y-0.5 pl-5 list-disc text-[11px]">
            {emailedContacts.map((c, idx) => (
              <li key={idx}>
                <span className="font-semibold">{c.name}</span> ({c.email})
                {c.phone ? ` • ${c.phone}` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <a
          href="tel:112"
          className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-800 font-bold text-center border border-red-200 transition-colors flex items-center justify-center gap-1.5"
        >
          <PhoneCall className="w-3.5 h-3.5 shrink-0" />
          <span>112 (Emergency)</span>
        </a>
        <a
          href="tel:102"
          className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-800 font-bold text-center border border-red-200 transition-colors flex items-center justify-center gap-1.5"
        >
          <PhoneCall className="w-3.5 h-3.5 shrink-0" />
          <span>102 / 108 (Ambulance)</span>
        </a>
        <a
          href="tel:14567"
          className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-800 font-bold text-center border border-red-200 transition-colors flex items-center justify-center gap-1.5"
        >
          <PhoneCall className="w-3.5 h-3.5 shrink-0" />
          <span>14567 (Elderline)</span>
        </a>
      </div>
    </div>
  );
};

export default AuraEmergencyBanner;


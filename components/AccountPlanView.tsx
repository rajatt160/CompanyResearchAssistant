'use client';

import { AccountPlan } from '@/types';
import { useState } from 'react';

interface AccountPlanViewProps {
  plan: AccountPlan;
  onUpdate?: (updates: Partial<AccountPlan>) => void;
  editable?: boolean;
}

export default function AccountPlanView({ plan, onUpdate, editable = false }: AccountPlanViewProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [editingSection, setEditingSection] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const sections = [
    { key: 'company_overview', label: 'Company Overview' },
    { key: 'industry_and_market', label: 'Industry & Market' },
    { key: 'strategic_initiatives', label: 'Strategic Initiatives' },
    { key: 'key_stakeholders', label: 'Key Stakeholders' },
    { key: 'pain_points', label: 'Pain Points' },
    { key: 'opportunities_for_us', label: 'Opportunities for Us' },
    { key: 'risks_and_objections', label: 'Risks & Objections' },
    { key: 'entry_strategy_and_next_steps', label: 'Entry Strategy & Next Steps' },
  ];

  const handleEdit = (sectionKey: string) => {
    const value = (plan as any)[sectionKey] || '';
    setEditValue(typeof value === 'string' ? value : JSON.stringify(value, null, 2));
    setEditingSection(sectionKey);
  };

  const handleSave = () => {
    if (editingSection && onUpdate) {
      let parsedValue: any = editValue;
      if (editingSection === 'key_stakeholders') {
        try {
          parsedValue = JSON.parse(editValue);
        } catch {
          // Keep as string if invalid JSON
        }
      }
      onUpdate({ [editingSection]: parsedValue });
    }
    setEditingSection(null);
    setEditValue('');
  };

  const handleCancel = () => {
    setEditingSection(null);
    setEditValue('');
  };

  return (
    <div className="bg-[rgba(255,255,255,0.5)] border border-solid border-white box-border rounded-[8px] p-[10px] w-full">
      <div className="flex justify-between items-center mb-[10px]">
        <h3 className="text-[14px] font-normal text-[#160211] leading-[normal]">Account Plan: {plan.company_id}</h3>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-[11px] font-medium text-[rgba(0,0,0,0.6)] hover:text-[#160211] uppercase"
        >
          {isExpanded ? 'Collapse' : 'Expand'}
        </button>
      </div>

      {isExpanded && (
        <div className="space-y-[10px] mt-[10px]">
          {sections.map(section => {
            const value = (plan as any)[section.key];
            const isEmpty = !value || (Array.isArray(value) && value.length === 0);

            return (
              <div key={section.key} className="border-b border-white border-opacity-20 pb-[10px] last:border-b-0">
                <div className="flex justify-between items-center mb-1">
                  <h4 className="font-medium text-[11px] text-[rgba(0,0,0,0.6)] uppercase leading-[normal]">{section.label}</h4>
                  {editable && (
                    <button
                      onClick={() => handleEdit(section.key)}
                      className="text-[11px] font-medium text-[rgba(0,0,0,0.6)] hover:text-[#160211] uppercase"
                    >
                      Edit
                    </button>
                  )}
                </div>
                {editingSection === section.key ? (
                  <div className="space-y-2 mt-2">
                    <textarea
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="w-full p-[10px] border border-[rgba(22,2,17,0.3)] rounded-[8px] text-[14px] text-[#160211] bg-white bg-opacity-80"
                      rows={4}
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={handleSave}
                        className="px-3 py-1 bg-[#160211] text-white rounded-[8px] text-[14px] hover:opacity-80"
                      >
                        Save
                      </button>
                      <button
                        onClick={handleCancel}
                        className="px-3 py-1 bg-[rgba(255,255,255,0.5)] border border-white rounded-[8px] text-[14px] text-[#160211] hover:opacity-80"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-[14px] text-[#160211] leading-[normal] mt-2">
                    {isEmpty ? (
                      <span className="italic text-[rgba(0,0,0,0.4)]">Not filled yet</span>
                    ) : section.key === 'key_stakeholders' ? (
                      <ul className="space-y-1">
                        {(value as any[]).map((stakeholder, idx) => (
                          <li key={idx} className="whitespace-pre-wrap">
                            {stakeholder.name} - {stakeholder.role}
                            {stakeholder.department && ` (${stakeholder.department})`}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="whitespace-pre-wrap leading-[normal]">{value}</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}


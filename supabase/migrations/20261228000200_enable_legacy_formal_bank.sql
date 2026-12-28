update public.assessment_instruments
set
  status = 'active',
  review_status = 'expert_reviewed',
  approved_at = coalesce(approved_at, now())
where version = 'P102-MCQ-2026-01'
  and bank_type = 'formal';

update public.mcq_questions
set
  status = 'active',
  review_status = 'expert_reviewed'
where instrument_version = 'P102-MCQ-2026-01'
  and bank_type = 'formal';

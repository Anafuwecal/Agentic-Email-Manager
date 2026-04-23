export interface EmailTemplate {
  name: string;
  description: string;
  subject: string;
  body: string;
  variables: string[];
}

export const emailTemplates: Record<string, EmailTemplate> = {
  meeting_request: {
    name: 'Meeting Request',
    description: 'Request a meeting with someone',
    subject: 'Meeting Request - [TOPIC]',
    body: `Hi [NAME],

I hope this email finds you well. I would like to schedule a meeting with you to discuss [TOPIC].

Would you be available for a [DURATION] meeting sometime [TIMEFRAME]? I'm flexible with timing and happy to work around your schedule.

Please let me know what works best for you.

Looking forward to hearing from you.`,
    variables: ['NAME', 'TOPIC', 'DURATION', 'TIMEFRAME'],
  },
  
  follow_up: {
    name: 'Follow-up',
    description: 'Follow up on a previous conversation',
    subject: 'Following up on [TOPIC]',
    body: `Hi [NAME],

I wanted to follow up on our conversation about [TOPIC].

[DETAILS]

Please let me know if you have any questions or need any additional information.`,
    variables: ['NAME', 'TOPIC', 'DETAILS'],
  },
  
  thank_you: {
    name: 'Thank You',
    description: 'Send a thank you note',
    subject: 'Thank you - [REASON]',
    body: `Hi [NAME],

I wanted to take a moment to thank you for [REASON].

[ADDITIONAL_MESSAGE]

I truly appreciate your [QUALITY] and look forward to [FUTURE_ACTION].

Best regards,`,
    variables: ['NAME', 'REASON', 'ADDITIONAL_MESSAGE', 'QUALITY', 'FUTURE_ACTION'],
  },
  
  introduction: {
    name: 'Introduction',
    description: 'Introduce yourself or someone else',
    subject: 'Introduction - [YOUR_NAME] from [COMPANY]',
    body: `Hi [NAME],

My name is [YOUR_NAME] and I'm [YOUR_ROLE] at [COMPANY].

[PURPOSE]

I'd love to connect and discuss [TOPIC]. Would you be open to a brief call or email exchange?

Looking forward to connecting.`,
    variables: ['NAME', 'YOUR_NAME', 'YOUR_ROLE', 'COMPANY', 'PURPOSE', 'TOPIC'],
  },
  
  job_application: {
    name: 'Job Application',
    description: 'Apply for a job position',
    subject: 'Application for [POSITION] - [YOUR_NAME]',
    body: `Dear Hiring Manager,

I am writing to express my interest in the [POSITION] position at [COMPANY].

With [YEARS] years of experience in [FIELD], I believe I would be a strong fit for this role. [KEY_QUALIFICATIONS]

I have attached my resume for your review. I would welcome the opportunity to discuss how my skills and experience align with your needs.

Thank you for considering my application.

Sincerely,
[YOUR_NAME]`,
    variables: ['POSITION', 'YOUR_NAME', 'COMPANY', 'YEARS', 'FIELD', 'KEY_QUALIFICATIONS'],
  },
};

export function getTemplate(templateName: string): EmailTemplate | null {
  return emailTemplates[templateName] || null;
}

export function fillTemplate(template: EmailTemplate, variables: Record<string, string>): string {
  let body = template.body;
  let subject = template.subject;
  
  // Replace all variables
  for (const [key, value] of Object.entries(variables)) {
    const placeholder = `[${key}]`;
    body = body.replace(new RegExp(placeholder, 'g'), value);
    subject = subject.replace(new RegExp(placeholder, 'g'), value);
  }
  
  return `Subject: ${subject}\n\n${body}`;
}

export function listTemplates(): string {
  return Object.entries(emailTemplates)
    .map(([key, template]) => `- ${key}: ${template.description}`)
    .join('\n');
}
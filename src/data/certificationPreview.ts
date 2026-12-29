export interface CertificationDomainWeight {
  id: string;
  number: number;
  name: string;
  weightPercent: number;
  focus: string;
}

export interface CertificationExamFormat {
  durationMinutes: number;
  totalQuestions: number;
  scoredQuestions: number;
  unscoredQuestions: number;
  questionFormats: string[];
  passingScore: string;
  scoringModel: string;
  officialGuideUrl: string;
  officialPageUrl: string;
}

export interface CertificationTrackPreview {
  id: string;
  examCode: string;
  title: string;
  provider: string;
  level: 'Foundational';
  status: 'Coming Soon';
  overview: string;
  intendedLearner: string;
  prerequisites: string;
  domains: CertificationDomainWeight[];
  includedFeatures: string[];
  examFormat: CertificationExamFormat;
}

export const CERTIFICATION_LAB_VISION = {
  eyebrow: 'NEW PRODUCT CATEGORY · COMING SOON',
  title: 'Certification Lab',
  statusLabel: 'COMING SOON',
  sectionTitle: 'Certification Tracks',
  sectionIntro:
    'Prepare for the certifications that matter. Explore structured learning pathways designed around official certification objectives, practical understanding and focused examination preparation.',
  summary:
    'An independent learning pathway within Engineering Lab dedicated to structured preparation for professional technology certifications—built separately from Books, Packs, and Projects with its own objective-driven learning and mock-examination model.',
  independenceNote:
    'Certification Lab is independent of Books, Packs, and Projects. It reuses Engineering Lab’s local-first browser workspace while maintaining its own exam-blueprint content model.',
  plannedCapabilities: [
    'Exam-aligned learning material mapped to official domain objectives',
    'Structured certification objectives and task checklists',
    'Detailed architectural and service explanations',
    'Side-by-side service and technology comparisons',
    'Scenario-based practice exercises',
    'Original assessment question banks',
    'Timed mock examinations',
    'Domain-level performance analytics',
    'Local-first revision and readiness tracking',
  ],
} as const;

export const PILOT_CERTIFICATION_TRACK: CertificationTrackPreview = {
  id: 'aws-clf-c02',
  examCode: 'CLF-C02',
  title: 'AWS Certified Cloud Practitioner',
  provider: 'Amazon Web Services',
  level: 'Foundational',
  status: 'Coming Soon',
  overview:
    'Designed to help learners build an accurate mental model of AWS cloud fundamentals—value proposition, shared security responsibility, core cloud services, and cloud economics—and prepare systematically for the CLF-C02 examination.',
  intendedLearner:
    'Intended for learners who want to understand cloud computing and AWS fundamentals, including engineering students, developers new to cloud infrastructure, and beginners starting their cloud journey.',
  prerequisites:
    'Foundational track — no mandatory technical prerequisites. General familiarity with software or web applications is helpful but not required.',
  domains: [
    {
      id: 'clf-domain-1',
      number: 1,
      name: 'Cloud Concepts',
      weightPercent: 24,
      focus:
        'Cloud computing value proposition, AWS Cloud Adoption Framework (CAF), cloud architecture design principles, and cloud economics.',
    },
    {
      id: 'clf-domain-2',
      number: 2,
      name: 'Security and Compliance',
      weightPercent: 30,
      focus:
        'AWS Shared Responsibility Model, IAM identity and access management, security/governance services, and compliance concepts.',
    },
    {
      id: 'clf-domain-3',
      number: 3,
      name: 'Cloud Technology and Services',
      weightPercent: 34,
      focus:
        'AWS global infrastructure, core compute, storage, database, networking, deployment, and observability/operations services.',
    },
    {
      id: 'clf-domain-4',
      number: 4,
      name: 'Billing, Pricing, and Support',
      weightPercent: 12,
      focus:
        'AWS pricing models, billing & budget management tools, account structures, and AWS Support options & documentation resources.',
    },
  ],
  includedFeatures: [
    'Exam-aligned learning modules',
    'AWS service explanations and comparisons',
    'Scenario-based practice',
    'Domain-specific assessments',
    'Timed mock examinations',
    'Revision and readiness tracking',
  ],
  examFormat: {
    durationMinutes: 90,
    totalQuestions: 65,
    scoredQuestions: 50,
    unscoredQuestions: 15,
    questionFormats: [
      'Multiple choice (1 correct response, 3 distractors)',
      'Multiple response (2 or more correct responses out of 5 or more options)',
    ],
    passingScore: '700 on a 100–1,000 scaled score',
    scoringModel: 'Compensatory scaled scoring (official AWS CLF-C02 Exam Guide)',
    officialGuideUrl:
      'https://d1.awsstatic.com/onedam/marketing-channels/website/aws/en_US/certification/approved/pdfs/docs-cloud-practitioner/AWS-Certified-Cloud-Practitioner_Exam-Guide.pdf',
    officialPageUrl: 'https://aws.amazon.com/certification/certified-cloud-practitioner/',
  },
};

export const FUTURE_CERTIFICATION_DIRECTIONS = [
  'AWS certifications',
  'Microsoft Azure certifications',
  'Linux certifications',
  'Database certifications',
  'Other relevant technology certifications',
] as const;

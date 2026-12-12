export interface Experience {
  role: string;
  organization: string;
  period: string;
  location?: string;
  photo?: { src: string; alt: string };
  description: string[];
  tags: string[];
}

export const experiences: Experience[] = [
  {
    role: 'Software Development Engineer, Amazon S3',
    organization: 'Amazon Web Services (AWS)',
    period: 'Nov 2026 – Present',
    location: 'Seattle, WA',
    photo: { src: '/portfolio/kenzo-aws.jpg', alt: 'Kenzo Ku sitting beneath the illuminated AWS logo' },
    description: [
      'I work on Integration Hub for S3 Server Access Logging. It lets customers switch from plain-text logs to Parquet files stored in Apache Iceberg tables. Customers can also send their logs to Amazon CloudWatch Logs or an Amazon Data Firehose stream.',
      'For S3 Lifecycle, I use Apache Spark on Amazon EMR clusters to find objects that have expired under customer-defined rules and queue them for deletion.',
      'I’m adding checkpoints so that if a worker fails, it can resume from its last saved position without queuing the same objects again.',
    ],
    tags: ['Amazon S3', 'Apache Spark', 'Amazon EMR', 'Apache Iceberg', 'Parquet', 'AWS CDK', 'Amazon CloudWatch Logs', 'Amazon Data Firehose'],
  },
  {
    role: 'Associate Software Engineer, Stream Connect',
    organization: 'ServiceNow',
    period: 'Jan 2025 – Nov 2026',
    location: 'San Diego, CA',
    description: [
      'Built a Kafka AI agent that let users manage schemas, producers, and consumers through natural language.',
      'Developed Stream Connect features that let ServiceNow users publish and subscribe to Kafka event streams within their workflows.',
      'Worked with T-Mobile and DISH Network engineers to validate Stream Connect before production deployments.',
      'Maintained Java and JavaScript services, using SQL for schema management and Docker for local development.',
    ],
    tags: ['Apache Kafka', 'Java', 'JavaScript', 'SQL', 'Docker', 'AI Agent', 'Windsurf', 'Claude Code'],
  },
  {
    role: 'Software Engineer Intern, Security / Data Encryption',
    organization: 'ServiceNow',
    period: 'June 2024 – September 2024',
    description: [
      'Designed and implemented Column-Level Encryption (CLE) for sensitive database fields, enabling field-level encryption at rest with configurable key management across ServiceNow instances',
      'Built a migration pipeline to retroactively encrypt existing plaintext data in MariaDB tables with zero downtime, handling millions of rows using batched transactions and rollback safety',
      'Developed Java REST APIs to expose encryption configuration and status endpoints, integrated with ServiceNow\'s internal security framework and tested via JUnit',
      'Used Gradle and Maven for build automation and dependency management across the security module codebase',
    ],
    tags: ['Java', 'MariaDB', 'REST APIs', 'Gradle', 'Maven', 'JUnit', 'Security'],
  },
  {
    role: 'Software Engineer Intern, iOS Developer',
    organization: 'Whova Inc.',
    period: 'July 2023 – September 2023',
    description: [
      'Built a native calendar integration UI in Objective-C using EventKitUI, allowing conference attendees to add sessions directly to their iOS calendar with a single tap',
      'Optimized the app launch screen, reducing perceived load time by 70% through lazy initialization and asset preloading techniques using UILaunchScreen configuration',
      'Shipped an offline map feature with cached venue floor plans and navigation, increasing in-app map engagement by 40% measured over the first two weeks post-release',
      'Worked in an Agile environment with two-week sprints, daily standups, and code reviews using GitHub pull requests',
    ],
    tags: ['Objective-C', 'Swift', 'iOS', 'EventKitUI', 'UILaunchScreen', 'Agile'],
  },
];

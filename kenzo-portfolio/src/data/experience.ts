export interface Experience {
  role: string;
  organization: string;
  period: string;
  description: string[];
  tags: string[];
}

export const experiences: Experience[] = [
  {
    role: 'Associate Software Engineer, Stream Connect',
    organization: 'ServiceNow',
    period: 'Jan 2025 – Present',
    description: [
      'Building a Kafka AI Agent that dynamically generates and manages Kafka topic schemas, producers, and consumers using natural language, enabling non-technical users to interact with streaming infrastructure',
      'Developing Stream Connect features that allow ServiceNow platform users to publish and subscribe to real-time Kafka event streams from within workflows and integrations',
      'Collaborating directly with T-Mobile and DISH Network engineering teams to validate Stream Connect use cases and ensure production-readiness for enterprise-scale deployments',
      'Writing and maintaining backend services in Java and JavaScript, with SQL for schema management and Docker for local development environments',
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

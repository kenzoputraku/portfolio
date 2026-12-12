export interface SkillGroup {
  category: string;
  items: string[];
}

export const skillGroups: SkillGroup[] = [
  {
    category: 'languages',
    items: ['Python', 'Java', 'C', 'C++', 'SQL', 'HTML', 'CSS', 'JavaScript', 'Swift', 'Objective-C', 'ARM Assembly', 'LaTeX', 'Markdown'],
  },
  {
    category: 'developer tools',
    items: ['VS Code', 'XCode', 'Git', 'Overleaf', 'Figma', 'DevTools', 'Fork', 'IntelliJ'],
  },
  {
    category: 'cloud / data systems',
    items: ['Amazon S3', 'Apache Spark', 'Amazon EMR', 'Apache Iceberg', 'Parquet', 'AWS CDK', 'CloudWatch'],
  },
  {
    category: 'technologies / frameworks',
    items: ['Linux', 'GitHub', 'Apache Kafka', 'Docker', 'JUnit', 'Jest', 'Puppeteer', 'Jira', 'Maven', 'Gradle'],
  },
];

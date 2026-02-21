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
    category: 'technologies / frameworks',
    items: ['Linux', 'GitHub', 'Apache Kafka', 'Docker', 'JUnit', 'Jest', 'Puppeteer', 'Jira', 'Maven', 'Gradle'],
  },
];

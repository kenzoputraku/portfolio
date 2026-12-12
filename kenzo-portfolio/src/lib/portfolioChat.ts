import type { DestinationId } from '../components/world/destinations';
import { education } from '../data/education';
import { experiences, type Experience } from '../data/experience';
import { projects } from '../data/projects';
import { skillGroups } from '../data/skills';
import { OWNER } from './constants';

export interface PortfolioAnswer {
  text: string;
  section?: DestinationId;
  followUps?: string[];
  flyTo?: DestinationId;
}

const current = experiences.find(job => job.period.includes('Present'));
const streamConnect = experiences.find(job => job.role.includes('Stream Connect'));

function period(job?: Experience) {
  return job ? ' (' + job.period + ')' : '';
}

function experience(text: string, followUps = ['AWS S3', 'ServiceNow', 'Internships']): PortfolioAnswer {
  return { section: 'experience', text, followUps };
}

const contact: PortfolioAnswer = {
  section: 'contact',
  text: 'You can email Kenzo directly or find him on LinkedIn and GitHub.',
  followUps: ['Experience', 'Projects'],
};

const about: PortfolioAnswer = {
  section: 'about',
  text: `${OWNER.name} is a software engineer based in ${OWNER.location}. He works on Amazon S3 at AWS and enjoys building iOS apps and training machine learning models.`,
  followUps: ['Experience', 'Education', 'Projects'],
};

const projectTopics: [RegExp, string][] = [
  [/\b(nutrition|meals?|macros|calories|ios app)\b/, 'Nutrition'],
  [/\b(images? (detector|classifier|detection)|generated images?|cnn|pytorch|cuda)\b/, 'Image Detector'],
  [/\b(books?|recommender|recommendation)\b/, 'Book'],
  [/\b(compress\w*|huffman|decompress\w*)\b/, 'Compressor'],
  [/\b(arm assembly|encrypter|decrypter|cipher|raspberry pi)\b/, 'Encrypter'],
  [/\b(ticket\w*|office hours|min heap)\b/, 'Ticket'],
];

function normalize(value: string) {
  return value.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9+#]+/g, ' ').trim()
    .replace(/\bservice now\b/g, 'servicenow');
}

// Only public portfolio facts are returned. Questions stay in the browser.
export function answerPortfolio(question: string, previous?: PortfolioAnswer): PortfolioAnswer {
  const q = normalize(question);
  // Match a request to move without redirecting questions like "Where did he go to school?"
  const command = q.replace(/^(?:hey |hi |dragon |please |can you |could you |would you |can we |lets |i want to |id like to )+/, '');
  const navigate = /^(?:take|fly|bring|guide|lead|send|navigate|go|travel|head) (?:me |us |the dragon )?(?:straight |directly |over )?(?:to|there)\b|^visit\b/.test(command);
  if (!navigate) return respond(q, previous);
  const answer = /\babout (me|island|page)\b|\bto (the )?about$/.test(command) ? about : respond(command, previous);
  const section = /\bthere\b/.test(command) ? previous?.section : answer.section;
  if (!section) return { text: 'Which island should we fly to?', followUps: ['Fly to experience', 'Fly to projects', 'Fly to education', 'Fly to contact'] };
  return { ...answer, section, flyTo: section, text: 'Let’s fly to the ' + section + ' island.' };
}

function respond(q: string, previous?: PortfolioAnswer): PortfolioAnswer {
  if (/^(?:tell me |show me |any |what |can you tell me )?(more|more details|else|details|go on|elaborate|what did he do there)$/.test(q)) {
    q = normalize(previous?.followUps?.[0] ?? 'about Kenzo');
  }

  if (/\b(phone|home address|salary|compensation|private|birthday|age|visa)\b/.test(q)) {
    return { ...contact, text: 'That detail isn’t listed in Kenzo’s portfolio. You can ask him directly.' };
  }
  if (/\b(why .*(hire|recruit|choose|consider)|why kenzo|good fit|strong candidate|stands? out|strengths?)\b/.test(q)) {
    return experience('Kenzo has taken backend features from design through testing, release and customer support. At ServiceNow, he owned the Stream Connect Store app as adoption grew from 2 to 50 customers. He built 9 schema registry endpoints with 58 integration tests and mentored three engineers moving into development. He now works on distributed storage at AWS.',
      ['Distributed systems', 'Hardest problem', 'Contact']);
  }
  if (/\b(hardest|toughest|biggest|challeng\w*|difficult|complex problem|debugg\w*|consumer lag)\b/.test(q)) {
    return experience('One challenging problem was a Kafka stream that stalled under heavy load. Kenzo reproduced the stall and found that messages expired before consumers could read them. Extending retention cleared the backlog. He also added per-stream polling controls so one busy stream could be tuned without restarting other consumers.',
      ['Direct Kafka', 'S3 Lifecycle', 'Why hire Kenzo?']);
  }
  if (/\b(distributed (systems?|computing|storage)|large scale|scalability|data pipelines?|backend experience)\b/.test(q)) {
    return experience('At AWS, Kenzo uses Apache Spark on Amazon EMR to find expired S3 objects and queue them for deletion. His team is adding checkpoints so workers can resume after failures. At ServiceNow, he built change data capture for Kafka and investigated consumer lag under load.',
      ['S3 Lifecycle', 'Hardest problem', 'Take me to AWS']);
  }
  if (/\b(summar\w*|30 ?s|30 seconds?|thirty seconds?|elevator pitch|quick (overview|intro|bio)|in a nutshell|tldr)\b/.test(q)) {
    return experience('Kenzo Ku is a software engineer on Amazon S3 in Seattle. He works on server access logging and S3 Lifecycle. Previously, he helped grow ServiceNow’s Stream Connect from 2 to 50 customers, built Kafka features and developed an AI troubleshooting agent. He graduated cum laude in computer science from UC San Diego.',
      ['Distributed systems', 'Hardest problem', 'Projects', 'Skills']);
  }
  if (/\b(contact\w*|e ?mail\w*|mail|reach|in touch|linked ?in|github|git hub|socials?|connect with|hire|hiring|available|collaborate|opportunities|resume|cv)\b/.test(q)) {
    return contact;
  }
  if (/\b(speak\w*|spoken|bahasa|english|indonesian)\b/.test(q)) {
    return { section: 'about', text: 'Kenzo speaks English and Bahasa Indonesia.', followUps: ['Programming languages', 'Education'] };
  }
  if (/\b(coursework|courses?|classes|curriculum|subjects)\b/.test(q)) {
    return { section: 'education', text: `At UC San Diego, Kenzo studied ${education.coursework.join(', ')}.`, followUps: ['Education', 'Projects'] };
  }
  if (/\b(education\w*|academic\w*|school|college|university|ucsd|uc san diego|degree|major\w*|stud(y|ied|ies)|graduat\w*|gpa|honors?|laude)\b/.test(q)) {
    return {
      section: 'education',
      text: `Kenzo graduated ${education.honors.toLowerCase()} from the ${education.school} in ${education.graduation} with a ${education.degree}. His GPA was ${education.gpa}.`,
      followUps: ['Coursework', 'Internships', 'Skills'],
    };
  }
  if (/\b(whova|intern(s|ed|ship|ships)?|encryption|mariadb)\b/.test(q)) {
    const security = experiences.find(job => job.role.includes('Encryption'));
    const ios = experiences.find(job => job.organization.includes('Whova'));
    const securityWork = `At ServiceNow${period(security)}, Kenzo built column-level encryption and migrated existing data without downtime.`;
    const iosWork = `At Whova${period(ios)}, Kenzo built iOS calendar integration and offline maps, and reduced perceived launch time by 70%.`;
    if (q.includes('whova')) return experience(iosWork, ['ServiceNow internship', 'Projects']);
    if (/\b(servicenow|encryption|mariadb)\b/.test(q)) return experience(securityWork, ['Whova', 'ServiceNow']);
    return experience(securityWork + '\n\n' + iosWork, ['ServiceNow', 'Projects']);
  }
  if (/\b(tools|stack|technologies|skills|languages)\b/.test(q)) {
    const job = /\b(servicenow|stream connect)\b/.test(q) ? streamConnect : /\b(aws|amazon|s3)\b/.test(q) ? current : undefined;
    if (job) return experience(`At ${job.organization}, Kenzo’s work includes ${job.tags.join(', ')}.`);
  }
  if (/\b(direct kafka|hermes|on prem\w*)\b/.test(q)) {
    return experience('Direct Kafka connects customers’ on-premises Kafka clusters to topics on Hermes, ServiceNow’s internal Kafka cluster. That lets data flow into and out of ServiceNow. Kenzo also backported the feature to the Australia release.', ['Stream Producer', 'ServiceNow']);
  }
  if (/\b(stream producer|change data capture|cdc)\b/.test(q)) {
    return experience('Kenzo built change data capture for Stream Producer so customers can publish changes to ServiceNow records as Kafka events.', ['Direct Kafka', 'ServiceNow']);
  }
  if (/\b(ai agent|claude|mcp|diagnos\w*|troubleshoot\w*)\b/.test(q)) {
    return experience('At ServiceNow, Kenzo built an AI agent to diagnose Kafka failures and suggest fixes. He also helped connect Claude Code to support records using MCP and trained the team to investigate issues using past cases.', ['Direct Kafka', 'ServiceNow']);
  }
  if (/\b(service ?now|kafka|stream connect|previous (job|role)|before (aws|amazon))\b/.test(q)) {
    return experience(`Kenzo worked on Stream Connect at ServiceNow${period(streamConnect)}. He owned the Store app’s development, testing and releases, helped grow adoption from 2 to 50 customers, and was a core contributor to Direct Kafka and Stream Producer.`, ['Direct Kafka', 'Stream Producer', 'AI agent']);
  }
  if (/\b(lifecycle|expired|deletion|checkpoint\w*|object discovery|spark|emr)\b/.test(q)) {
    return experience('For S3 Lifecycle, Kenzo uses Apache Spark on Amazon EMR to find expired objects and queue them for deletion. His team is adding checkpoints so interrupted jobs can resume without queuing the same objects twice.', ['Server access logs', 'ServiceNow']);
  }
  if (/\b(logs?|logging|parquet|iceberg|cloudwatch|firehose|integration hub)\b/.test(q)) {
    return experience('Kenzo works on S3 Server Access Logging. Customers can store logs as Parquet in Apache Iceberg tables or send them to Amazon CloudWatch Logs or Amazon Data Firehose.', ['S3 Lifecycle', 'ServiceNow']);
  }
  if (/\b(aws|amazon|s3|current (role|job|work|company|position|employer)|where (does he|do you|does kenzo) (currently )?work|work(ing)? (now|today))\b/.test(q)) {
    return experience(`Kenzo is a Software Development Engineer on the Amazon S3 team at AWS in Seattle${period(current)}. He works on server access logging and on finding expired objects for deletion.`, ['Server access logs', 'S3 Lifecycle', 'ServiceNow']);
  }
  if (/\b(location|located|based|live|living|city|seattle|where is kenzo|where are you)\b/.test(q)) {
    return { section: 'about', text: `Kenzo is based in ${OWNER.location}, where he works on Amazon S3.`, followUps: ['AWS S3', 'Contact'] };
  }

  const title = projectTopics.find(([pattern]) => pattern.test(q))?.[1];
  const project = projects.find(item => title && item.title.includes(title));
  if (project) {
    return { section: 'projects', text: project.title + '\n' + project.description, followUps: ['Projects', 'Skills'] };
  }
  if (/\b(projects?|built|build|apps?|portfolio|personal work|machine learning|ai|ml|ios)\b/.test(q)) {
    return {
      section: 'projects',
      text: 'Kenzo’s featured projects include ' + projects.filter(p => p.featured).map(p => p.title).join(', ') + '. Which one would you like to explore?',
      followUps: ['Nutrition app', 'Image detector', 'Book recommendations'],
    };
  }
  const group = skillGroups.find(item => normalize(item.category).split(' ').some(label =>
    ['languages', 'tools', 'cloud', 'frameworks', 'technologies'].includes(label)
      && q.split(' ').some(word => word === label || word + 's' === label)));
  if (group) {
    return { section: 'skills', text: `Kenzo’s ${group.category} include ${group.items.join(', ')}.`, followUps: ['Projects', 'Experience'] };
  }
  const matches = (item: string) => (' ' + q + ' ').includes(' ' + normalize(item) + ' ');
  const skill = skillGroups.flatMap(group => group.items).filter(matches).sort((a, b) => b.length - a.length)[0];
  if (skill) {
    const example = projects.find(p => p.tech.includes(skill));
    const job = experiences.find(job => job.tags.includes(skill));
    const detail = example ? ` He used it for his ${example.title} project.`
      : job ? ` He used it at ${job.organization.replace(/\.$/, '')}.` : '';
    return { section: 'skills', text: `${skill} is one of Kenzo’s listed skills.${detail}`, followUps: ['Projects', 'Programming languages'] };
  }
  if (/\b(skills?|tech|technical|stack|programming|coding|code|expertise|technolog\w*)\b/.test(q)) {
    return { section: 'skills', text: 'Kenzo uses Java and JavaScript for backend services, Python for machine learning, and Swift for iOS. His data systems experience includes Kafka, Amazon S3, Apache Spark and Iceberg.', followUps: ['Programming languages', 'Developer tools', 'Cloud / data systems'] };
  }
  if (/\b(experience|work\w*|developer|engineer|career|employ\w*|jobs?|roles?|companies|positions?|professional|what (does|do) (kenzo|he|you) do)\b/.test(q)) {
    return experience('Kenzo works on Amazon S3 at AWS in Seattle. Before that, he built Kafka integrations at ServiceNow and interned at ServiceNow and Whova.');
  }
  if (/^(hello|hi|hey|help|about|kenzo|who are you)\b|\b(whos? (is )?(kenzo|he)|about (him|kenzo|yourself)|background|interests?|hobbies|introduce|name)\b/.test(q)) return about;
  if (/^thank(s| you)\b/.test(q)) return { text: 'You’re welcome! Enjoy the flight.' };
  return { text: 'I don’t have that answer in Kenzo’s portfolio. Try a topic below, or ask Kenzo directly.', followUps: ['Experience', 'Education', 'Projects', 'Contact'] };
}

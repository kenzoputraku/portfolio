import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

// Load the same TypeScript sources as the static site without a runtime loader.
function moduleUrl(file) {
  const source = readFileSync(file, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.ES2020 },
  });
  const code = outputText.replace(/from '(\.[^']+)'/g, (_, path) =>
    "from '" + moduleUrl(new URL(path + '.ts', file)) + "'");
  return 'data:text/javascript;base64,' + Buffer.from(code).toString('base64');
}

const { answerPortfolio: ask } = await import(moduleUrl(new URL('../src/lib/portfolioChat.ts', import.meta.url)));

test('questions link to the right island and include relevant public information', () => {
  for (const [question, section, content] of [
    ['Who is Kenzo?', 'about', /Kenzo Ku/],
    ['Where has Kenzo worked?', 'experience', /AWS.*ServiceNow.*Whova/],
    ['Where does he currently work?', 'experience', /Amazon S3.*Seattle.*2026/],
    ['What did he do at Service Now?', 'experience', /2 to 50/],
    ['Tell me about his ServiceNow internship', 'experience', /column-level encryption/],
    ['What is Direct Kafka?', 'experience', /Hermes/],
    ['What has he done at AWS with S3 Lifecycle?', 'experience', /Spark.*EMR/],
    ['What technologies does he use at AWS?', 'experience', /Iceberg/],
    ['What did he study?', 'education', /California, San Diego.*Computer Science/],
    ['What was his GPA?', 'education', /3\.94/],
    ['What projects has he built?', 'projects', /Nutrition.*Image Detector/],
    ['What are his skills?', 'skills', /Python/],
    ['Programming languages', 'skills', /C\+\+/],
    ['Does he speak any other languages?', 'about', /Bahasa Indonesia/],
    ['How can I contact him?', 'contact', /email/],
    ['Can I have his LinkedIn?', 'contact', /LinkedIn/],
  ]) {
    const answer = ask(question);
    assert.equal(answer.section, section, question);
    assert.match(answer.text, content, question);
  }
});

test('follow-up chips point to real answers and can be explored in sequence', () => {
  const visited = new Set();
  const queue = ['About', 'Skills', 'Contact', 'Projects', 'Experience', 'Education'];
  while (queue.length) {
    const topic = queue.shift();
    if (visited.has(topic)) continue;
    visited.add(topic);
    const answer = ask(topic);
    assert.ok(answer.section, topic);
    assert.doesNotMatch(answer.text, /undefined|null/);
    queue.push(...(answer.followUps ?? []));
  }
  assert.ok(visited.has('Direct Kafka'));
  assert.match(ask('Tell me more', ask('Education')).text, /Algorithms/);
  assert.match(ask('Image detector').text, /87\.8%/);
});

test('off-topic and unlisted personal details get a fallback', () => {
  assert.equal(ask('How is the weather?').section, undefined);
  assert.match(ask('What is his phone number?').text, /isn’t listed/);
});

test('recruiter questions give specific answers and leave flight up to the visitor', () => {
  for (const [question, content] of [
    ['Why should we hire Kenzo?', /Stream Connect.*2 to 50.*mentored/],
    ['What distributed systems experience does he have?', /Spark.*EMR.*checkpoints.*Kafka/],
    ['What was his most challenging engineering problem?', /Kafka.*expired.*retention/],
    ['Summarize his experience in 30 seconds.', /Amazon S3.*ServiceNow.*UC San Diego/],
  ]) {
    const answer = ask(question);
    assert.equal(answer.section, 'experience', question);
    assert.match(answer.text, content, question);
    assert.equal(answer.flyTo, undefined);
    for (const topic of answer.followUps) assert.ok(ask(topic, answer).section, topic);
  }
  assert.ok(ask('30-second summary').text.split(/\s+/).length <= 75);
});

test('guide follows explicit flight directions, including contextual destinations', () => {
  for (const [question, section] of [
    ['Take me to his AWS experience.', 'experience'],
    ['Could you please fly me to his About Me island?', 'about'],
    ['Visit the Projects island', 'projects'],
    ['Go to education', 'education'],
    ['Bring me to his skills', 'skills'],
    ['Fly the dragon over to Contact', 'contact'],
  ]) assert.equal(ask(question).flyTo, section, question);
  assert.equal(ask('Fly there', ask('What did he study?')).flyTo, 'education');
  assert.equal(ask('Where did Kenzo go to school?').flyTo, undefined);
  assert.equal(ask('Take me to the moon').flyTo, undefined);
  assert.equal(ask('Fly there').flyTo, undefined);
});

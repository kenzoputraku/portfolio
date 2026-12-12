'use client';

import Image from 'next/image';
import { memo, useEffect, useRef, useState } from 'react';
import { FiArrowRight, FiArrowUp, FiBookOpen, FiBriefcase, FiClock, FiNavigation, FiGithub, FiLinkedin, FiMail, FiRotateCcw, FiX } from 'react-icons/fi';
import { OWNER } from '@/lib/constants';
import { answerPortfolio, type PortfolioAnswer } from '@/lib/portfolioChat';
import { destinations, type DestinationId } from './destinations';

type ChatProps = {
  visible: boolean;
  onNavigate: (panel: 'chat' | DestinationId | null) => void;
  onFly?: (id: DestinationId) => void;
};

const prompts = [
  { icon: FiClock, question: 'Summarize his experience in 30 seconds' },
  { icon: FiBriefcase, question: 'Why should we hire Kenzo?' },
  { icon: FiBookOpen, question: 'What did he study?' },
  { icon: FiNavigation, question: 'Take me to his AWS experience' },
  { icon: FiMail, question: 'How can I contact him?' },
];

function Portrait() {
  return <Image className="guide-portrait" src="/portfolio/dragon-guide.webp" width={52} height={52} alt="" unoptimized />;
}

function ContactLinks() {
  return (
    <div className="guide-links">
      <a href={'mailto:' + OWNER.email}><FiMail aria-hidden />{OWNER.email}</a>
      <a href={OWNER.linkedin} target="_blank" rel="noopener noreferrer"><FiLinkedin aria-hidden />LinkedIn</a>
      <a href={OWNER.github} target="_blank" rel="noopener noreferrer"><FiGithub aria-hidden />GitHub</a>
    </div>
  );
}

function Reply({ answer, onNavigate, onFly }: { answer: PortfolioAnswer } & Omit<ChatProps, 'visible'>) {
  const destination = destinations.find(item => item.id === answer.section);
  return (
    <div className="guide-reply">
      <span className="sr-only">Dragon: </span>{answer.text}
      {answer.section === 'contact' && <ContactLinks />}
      {destination && (
        <div className="guide-destinations">
          <button className="guide-story" onClick={() => onNavigate(destination.id)}>
            View {destination.title.toLowerCase()} <FiArrowRight aria-hidden />
          </button>
          {onFly && <button className="guide-story" onClick={() => onFly(destination.id)}>
            <FiNavigation aria-hidden /> Fly there
          </button>}
        </div>
      )}
    </div>
  );
}

function DragonChat({ visible, onNavigate, onFly }: ChatProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const [chat, setChat] = useState<{ question: string; answer: PortfolioAnswer }[]>([]);
  const [draft, setDraft] = useState('');
  const last = chat[chat.length - 1]?.answer;

  useEffect(() => {
    const panel = dialog.current;
    if (!panel || !visible) return;
    panel.showModal();
    if (window.matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true });
    return () => panel.close();
  }, [visible]);

  useEffect(() => {
    if (visible && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [chat, visible]);

  function ask(value: string) {
    const question = value.trim();
    if (!question) return;
    const answer = answerPortfolio(question, last);
    setChat([...chat, { question, answer }]);
    setDraft('');
    if (answer.flyTo) {
      (onFly ?? onNavigate)(answer.flyTo);
      return;
    }
    if (window.matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true });
  }

  function clearChat() {
    setChat([]);
    setDraft('');
    input.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <button className="guide-launch" aria-label="Ask more about me" aria-haspopup="dialog"
        aria-controls="dragon-chat" aria-expanded={visible} onClick={() => onNavigate('chat')}>
        <span className="guide-medallion"><Portrait /></span>
        <span className="guide-bubble">Ask more about me</span>
      </button>
      <dialog id="dragon-chat" className="guide-dialog" ref={dialog} aria-labelledby="guide-title"
        onCancel={event => { event.preventDefault(); onNavigate(null); }}
        onClick={event => { if (event.target === event.currentTarget) onNavigate(null); }}>
        <div className="guide-panel">
          <header className="guide-header">
            <Portrait />
            <div>
              <span>Portfolio guide</span>
              <h2 id="guide-title">Kenzo’s dragon</h2>
            </div>
            {(chat.length > 0 || draft) && (
              <button type="button" className="guide-icon" onClick={clearChat} aria-label="Clear chat" title="Clear chat"><FiRotateCcw /></button>
            )}
            <button type="button" className="guide-icon" onClick={() => onNavigate(null)} aria-label="Close chat" title="Close chat (Esc)"><FiX size={21} /></button>
          </header>
          <div className="guide-scroll" ref={scroll}>
            <div className="guide-welcome">Hi! I’m Kenzo’s dragon. What would you like to know about him?</div>
            <div role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions">
              {chat.map(({ question, answer }, index) => (
                <div className="guide-turn" key={index}>
                  <div className="guide-question"><span className="sr-only">You: </span>{question}</div>
                  <Reply answer={answer} onNavigate={onNavigate} onFly={onFly} />
                </div>
              ))}
            </div>
            {!chat.length ? (
              <div className="guide-starters" aria-label="Suggested questions" role="group">
                {prompts.map(({ question, icon: Icon }) => (
                  <button key={question} onClick={() => ask(question)}>
                    <Icon aria-hidden />{question}<FiArrowRight aria-hidden />
                  </button>
                ))}
              </div>
            ) : (
              <div className="guide-topics" aria-label="Follow-up topics" role="group">
                {(last.followUps ?? ['Experience', 'Education', 'Contact']).map(topic => (
                  <button key={topic} onClick={() => ask(topic)}>{topic}</button>
                ))}
              </div>
            )}
          </div>
          <form className="guide-composer" onSubmit={event => { event.preventDefault(); ask(draft); }}>
            <input ref={input} type="text" autoComplete="off" maxLength={400} enterKeyHint="send"
              placeholder="Ask about Kenzo…" aria-label="Ask about Kenzo" value={draft}
              onChange={event => setDraft(event.target.value)} />
            <button type="submit" disabled={!draft.trim()} aria-label="Send question"><FiArrowUp size={20} /></button>
          </form>
        </div>
      </dialog>
    </>
  );
}

export default memo(DragonChat);
